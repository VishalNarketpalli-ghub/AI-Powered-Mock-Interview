/**
 * aiResponseParser.js — AI Output Sanitization & Validation
 *
 * WHY THIS FILE EXISTS:
 * ─────────────────────
 * Gemini (and all LLMs) are fundamentally unpredictable. Even with perfect prompts,
 * they WILL occasionally return malformed output. Some common failure modes:
 *
 * 1. MARKDOWN FENCES — Gemini wraps JSON in code blocks:
 *    ```json
 *    [{ "question": "..." }]
 *    ```
 *    JSON.parse() fails on this — it's not valid JSON.
 *
 * 2. LEADING TEXT — Gemini ignores "no preamble" and adds:
 *    "Sure! Here are your interview questions:\n[{ ... }]"
 *    JSON.parse() fails — the string doesn't start with [
 *
 * 3. TRAILING EXPLANATION — Gemini adds a note at the end:
 *    [{ ... }]\nNote: These questions are appropriate for a mid-level role.
 *    JSON.parse() fails — trailing text after the array.
 *
 * 4. SINGLE OBJECT INSTEAD OF ARRAY — Gemini returns {} instead of [{}]:
 *    Parses fine, but our code expects an array.
 *
 * 5. MISSING FIELDS — Gemini omits required fields:
 *    { "question": "..." } — missing "aiAnswer", "difficulty", "topic"
 *
 * 6. TRUNCATED RESPONSE — Token limit reached mid-JSON:
 *    [{ "question": "...", "aiAnswer": "... (truncated)
 *    JSON.parse() fails — unclosed string/array.
 *
 * OUR DEFENSE STRATEGY:
 * ──────────────────────
 * 1. Strip markdown fences (```json and ```)
 * 2. Extract JSON by finding first [ and last ] (handles leading/trailing text)
 * 3. JSON.parse() in try/catch → ApiError(502) on failure
 * 4. Validate result is an array
 * 5. Validate each item has required fields
 * 6. Sanitize string fields (trim whitespace)
 * 7. Return clean, validated array
 *
 * WHY ApiError(502) not ApiError(500)?
 * ──────────────────────────────────────
 * 502 = "Bad Gateway" — the upstream service (Gemini) returned an invalid response.
 * 500 = "Internal Server Error" — YOUR code crashed.
 * The distinction is important for:
 *   - Error monitoring (502 spike = Gemini issue, 500 spike = our bug)
 *   - Client retry behavior (502 = retry is reasonable)
 *   - Incident response (who to page)
 *
 * INDUSTRY CONTEXT:
 * ──────────────────
 * Any production system that integrates with an external API must have
 * a response parser like this. At Google, OpenAI, Anthropic scale, they
 * call this "output parsing" or "structured output extraction".
 * Modern Gemini models support `responseMimeType: 'application/json'` to
 * reduce (not eliminate) these failures — we still validate defensively.
 */
import ApiError from './ApiError.js'

/**
 * parseQuestions
 * --------------
 * Sanitizes and validates raw Gemini text → structured question array.
 *
 * @param {string} rawText — Raw string response from Gemini
 * @returns {Array} — Validated array of question objects
 * @throws {ApiError} 502 — if parsing or validation fails
 */
export const parseQuestions = (rawText) => {
  if (!rawText || typeof rawText !== 'string') {
    throw new ApiError(502, 'AI returned an invalid response type. Please try again.')
  }

  // ── Step 1: Strip markdown code fences ────────────────────────────────────
  // Gemini sometimes wraps JSON in ```json ... ``` or ``` ... ```
  let cleaned = rawText
    .replace(/```json\s*/gi, '')  // remove ```json (case-insensitive)
    .replace(/```\s*/g, '')       // remove closing ```
    .trim()

  // ── Step 2: Extract JSON array from the cleaned text ──────────────────────
  // Find the first '[' and last ']' to extract just the array
  // This handles leading text like "Here are your questions:\n[..."
  // and trailing text like "[...]\n\nNote: These are medium difficulty."
  const firstBracket = cleaned.indexOf('[')
  const lastBracket = cleaned.lastIndexOf(']')

  if (firstBracket === -1 || lastBracket === -1 || firstBracket >= lastBracket) {
    throw new ApiError(502, 'AI response did not contain a valid JSON array. Please try again.')
  }

  const jsonString = cleaned.slice(firstBracket, lastBracket + 1)

  // ── Step 3: Parse JSON ─────────────────────────────────────────────────────
  let parsed
  try {
    parsed = JSON.parse(jsonString)
  } catch (parseError) {
    throw new ApiError(502, 'AI returned malformed JSON. Please try again.')
  }

  // ── Step 4: Validate it's an array ────────────────────────────────────────
  if (!Array.isArray(parsed)) {
    throw new ApiError(502, 'AI response was not a JSON array. Please try again.')
  }

  if (parsed.length === 0) {
    throw new ApiError(502, 'AI returned an empty question list. Please try again.')
  }

  // ── Step 5: Validate & sanitize each question object ──────────────────────
  const requiredFields = ['question', 'aiAnswer', 'difficulty', 'topic']
  const validatedQuestions = []

  for (let i = 0; i < parsed.length; i++) {
    const item = parsed[i]

    // Check it's an object
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      throw new ApiError(502, `AI response item ${i + 1} is not a valid object. Please try again.`)
    }

    // Check all required fields exist and are non-empty strings
    for (const field of requiredFields) {
      if (!item[field] || typeof item[field] !== 'string' || item[field].trim() === '') {
        throw new ApiError(502, `AI response item ${i + 1} is missing required field: "${field}". Please try again.`)
      }
    }

    // Sanitize and add to validated array
    validatedQuestions.push({
      question: item.question.trim(),
      aiAnswer: item.aiAnswer.trim(),
      difficulty: item.difficulty.trim().toLowerCase(),
      topic: item.topic.trim(),
      // These will be populated during the interview session (Phase 5+)
      answer: '',
      score: null,
      feedback: '',
    })
  }

  return validatedQuestions
}
