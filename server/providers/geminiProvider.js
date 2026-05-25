/**
 * geminiProvider.js — AI Provider Layer
 *
 * WHY THIS FILE EXISTS (Architecture Deep Dive):
 * ─────────────────────────────────────────────
 * This is the ONLY file in the entire codebase that imports @google/generative-ai.
 * Every other file is completely unaware of which AI company powers this app.
 *
 * This is called the "Provider Pattern" (also known as Adapter Pattern in GoF).
 *
 * REAL-WORLD EXAMPLE:
 * Stripe's payment SDK is one "provider". PayPal is another.
 * A well-architected e-commerce app never calls Stripe directly from controllers.
 * It calls paymentService.charge(), which internally calls the active provider.
 * Switching from Stripe to PayPal = update one file. Everything else stays the same.
 *
 * WE DO THE SAME THING HERE:
 * interviewService calls generateAIContent(prompt)
 * geminiProvider.js implements generateAIContent using Gemini
 * Tomorrow: claudeProvider.js implements generateAIContent using Anthropic
 * Update one import in interviewService.js → done. No controller changes.
 *
 * WHY gemini-1.5-flash (not pro)?
 * ────────────────────────────────
 * - flash: ~1-2 second response time, 15 RPM free, 1M tokens/day free
 * - pro:   slower, lower free limits, higher quality (overkill for Q generation)
 * For structured JSON generation (our use case), flash is perfect.
 *
 * SAFETY SETTINGS:
 * ─────────────────
 * Gemini has built-in content filtering that can block responses it deems
 * "harmful". For interview questions about technical topics, we NEVER want
 * Gemini to block a response because it contains the word "attack" (as in
 * "SQL injection attack", "XSS attack", etc.).
 *
 * We set BLOCK_ONLY_HIGH for all safety categories to maximize the chance of
 * getting responses for legitimate technical interview content.
 *
 * GENERATION CONFIG:
 * ───────────────────
 * - temperature: 0.7 → balanced creativity. 0 = robotic/repetitive, 1 = too random
 * - maxOutputTokens: 4096 → sufficient for 8 detailed questions with answers
 * - responseMimeType: 'application/json' → tells Gemini to return raw JSON (newer models)
 *
 * ERROR HANDLING STRATEGY:
 * ─────────────────────────
 * We throw ApiError(503) for Gemini failures — NOT 500.
 * - 500 = YOUR server has a bug
 * - 503 = a downstream dependency (Gemini) is unavailable
 * This distinction matters for:
 *   - Client retry logic (503 = retry later, 500 = report a bug)
 *   - Monitoring/alerting (503 spike = Gemini is down, not our fault)
 *   - On-call incident response (different teams handle different error types)
 */
import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai'
import ApiError from '../utils/ApiError.js'

// Initialize the SDK lazily (not at module load time)
// This is critical because in ES modules, imports are resolved before dotenv.config() runs in index.js
let genAIInstance = null

const getGenAIClient = () => {
  if (!genAIInstance) {
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      throw new ApiError(503, 'AI service configuration error: GEMINI_API_KEY is missing from environment.')
    }
    genAIInstance = new GoogleGenerativeAI(apiKey)
  }
  return genAIInstance
}

// Safety settings — relaxed for technical content (SQL injection, XSS attacks, etc.)
const safetySettings = [
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
]

// Generation configuration
const generationConfig = {
  temperature: 0.7,       // 0 = deterministic, 1 = very creative
  maxOutputTokens: 4096,  // enough for 8 detailed Q&A pairs
  topP: 0.9,             // nucleus sampling — quality over randomness
  topK: 40,              // limits token sampling pool
}

/**
 * generateAIContent
 * -----------------
 * The single exported function this provider exposes.
 * All callers use this — they never touch the Gemini SDK directly.
 *
 * @param {string} prompt — The complete prompt string from promptBuilder.js
 * @returns {Promise<string>} — Raw text response from Gemini
 * @throws {ApiError} 503 — if Gemini API is unreachable or returns an error
 * @throws {ApiError} 502 — if Gemini returns a blocked/empty response
 */
export const generateAIContent = async (prompt) => {
  try {
    const model = getGenAIClient().getGenerativeModel({
      model: 'gemini-flash-latest',
      safetySettings,
      generationConfig,
    })

    const result = await model.generateContent(prompt)
    const response = result.response

    // Check if the response was blocked by safety filters
    const finishReason = response.candidates?.[0]?.finishReason
    if (finishReason === 'SAFETY' || finishReason === 'RECITATION') {
      throw new ApiError(502, 'AI content was blocked by safety filters. Please adjust your prompt.')
    }

    const text = response.text()

    if (!text || text.trim() === '') {
      throw new ApiError(502, 'AI returned an empty response. Please try again.')
    }

    return text
  } catch (error) {
    // If it's already an ApiError we threw above, re-throw it unchanged
    if (error instanceof ApiError) throw error

    // Gemini SDK errors: network failure, invalid API key, quota exceeded, etc.
    // We wrap them in a safe 503 so internals are never exposed to clients
    const message = error.message || 'AI service unavailable'
    const status = error.status || error.statusCode

    // Detect quota exceeded specifically (429)
    if (
      status === 429 ||
      message.toLowerCase().includes('quota') ||
      message.toLowerCase().includes('rate limit') ||
      message.includes('429')
    ) {
      throw new ApiError(429, 'AI quota exceeded. Please wait a moment and try again.')
    }

    // Detect invalid API key or permission denied (401/403)
    if (
      status === 401 ||
      status === 403 ||
      message.toLowerCase().includes('api_key') ||
      message.toLowerCase().includes('key not valid') ||
      message.toLowerCase().includes('unauthorized')
    ) {
      throw new ApiError(503, 'AI service authentication failed. Please check if your GEMINI_API_KEY is correct and active.')
    }

    // Detect model not found / unsupported method (404)
    if (status === 404 || message.toLowerCase().includes('not found')) {
      throw new ApiError(503, 'Requested AI model not found. Please verify your API key access or model permissions.')
    }

    throw new ApiError(503, `AI service error: ${message}`)
  }
}
