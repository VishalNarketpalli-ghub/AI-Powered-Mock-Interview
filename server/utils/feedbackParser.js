/**
 * feedbackParser.js — AI Evaluation Response Parser
 *
 * WHY THIS EXISTS (mirrors aiResponseParser.js, but for a different shape):
 * ──────────────────────────────────────────────────────────────────────────
 * aiResponseParser.js  → parses a JSON *array* (list of questions)
 * feedbackParser.js    → parses a JSON *object* (evaluation report)
 *
 * Same defensive philosophy:
 *   - Never trust raw LLM output
 *   - Strip markdown fences before parsing
 *   - Validate every field's type and presence
 *   - Throw structured ApiError on failure (not crash the server)
 *
 * ERROR CODE RATIONALE:
 * ──────────────────────
 * 502 Bad Gateway: Gemini returned a response, but it was malformed.
 * This is downstream garbage — not our code's fault (500) and not the
 * client's fault (4xx). 502 is the correct HTTP semantics here.
 *
 * CLAMPING:
 * ──────────
 * Even if Gemini returns a score of 11 or -1, we clamp values to valid
 * ranges to prevent corrupted data from reaching MongoDB and the UI.
 */
import ApiError from './ApiError.js'

/**
 * parseFeedback
 * -------------
 * Parses and validates the raw text response from Gemini's evaluation call.
 *
 * @param {string} rawText   — Raw string returned by geminiProvider.generateAIContent()
 * @param {Array}  questions — The original question documents (to validate IDs against)
 * @returns {Object} — Validated feedback object ready to save to MongoDB
 * @throws {ApiError} 502 — If the response cannot be parsed or fails validation
 */
export const parseFeedback = (rawText, questions) => {
  // ── Step 1: Strip markdown fences ─────────────────────────────────────────
  // Gemini sometimes wraps JSON in ```json ... ``` despite instructions not to
  let cleaned = rawText
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/gi, '')
    .trim()

  // ── Step 2: Extract outermost { } boundary ─────────────────────────────────
  // Handles cases where Gemini prepends or appends stray text around the JSON
  const start = cleaned.indexOf('{')
  const end   = cleaned.lastIndexOf('}')

  if (start === -1 || end === -1 || end <= start) {
    throw new ApiError(
      502,
      'AI evaluation response did not contain a valid JSON object. Please try again.'
    )
  }

  cleaned = cleaned.slice(start, end + 1)

  // ── Step 3: Parse JSON ──────────────────────────────────────────────────────
  let parsed
  try {
    parsed = JSON.parse(cleaned)
  } catch {
    throw new ApiError(
      502,
      'AI evaluation response could not be parsed as JSON. Please try again.'
    )
  }

  // ── Step 4: Validate top-level fields ──────────────────────────────────────
  if (!Array.isArray(parsed.questions)) {
    throw new ApiError(502, 'AI evaluation missing "questions" array field.')
  }
  if (typeof parsed.overallScore !== 'number') {
    throw new ApiError(502, 'AI evaluation missing "overallScore" field.')
  }
  if (!Array.isArray(parsed.strengths))   parsed.strengths   = []
  if (!Array.isArray(parsed.weaknesses))  parsed.weaknesses  = []
  if (!Array.isArray(parsed.suggestions)) parsed.suggestions = []

  // ── Step 5: Validate + clamp per-question entries ─────────────────────────
  // Build a Set of valid question IDs for fast O(1) lookup
  const validIds = new Set(questions.map((q) => q._id.toString()))

  const validatedQuestions = parsed.questions
    .filter((entry) => {
      // Skip entries with invalid or missing IDs
      if (!entry.id || !validIds.has(entry.id.toString())) return false
      return true
    })
    .map((entry) => ({
      id:       entry.id.toString(),
      score:    Math.min(10, Math.max(0, Math.round(Number(entry.score) || 0))),
      feedback: typeof entry.feedback === 'string' ? entry.feedback.trim() : '',
    }))

  // ── Step 6: Clamp overall score to 0–100 ───────────────────────────────────
  const overallScore = Math.min(100, Math.max(0, Math.round(Number(parsed.overallScore) || 0)))

  // ── Step 7: Sanitize string arrays (ensure they contain only strings) ──────
  const sanitizeStringArray = (arr) =>
    arr.filter((item) => typeof item === 'string' && item.trim()).map((s) => s.trim())

  return {
    questions:    validatedQuestions,
    overallScore,
    strengths:    sanitizeStringArray(parsed.strengths),
    weaknesses:   sanitizeStringArray(parsed.weaknesses),
    suggestions:  sanitizeStringArray(parsed.suggestions),
  }
}
