/**
 * resumeResponseParser.js — Sanitize & Validate Gemini's Resume Analysis Output
 *
 * Mirrors the pattern in aiResponseParser.js used for interview questions.
 * LLMs frequently wrap JSON in markdown fences or add preamble text —
 * this parser strips all of that and validates the required fields.
 *
 * Throws ApiError(502) with a descriptive message if Gemini returns
 * something we cannot safely use, so the error surfaces cleanly to the client.
 */
import ApiError from './ApiError.js'

// Fields required in both modes
const REQUIRED_BASE_FIELDS = [
  'atsScore',
  'sections',
  'foundKeywords',
  'missingKeywords',
  'strengths',
  'weaknesses',
  'suggestions',
  'quickTips',
]

const REQUIRED_SECTION_KEYS = ['summary', 'experience', 'skills', 'education', 'projects']

// Fields additionally required in JD-match mode
const REQUIRED_JD_FIELDS = [
  'jdMatchScore',
  'matchedRequirements',
  'unmatchedRequirements',
  'rewriteSuggestions',
]

export const parseResumeResponse = (rawText, mode = 'review') => {
  // ── Step 1: Strip markdown fences ───────────────────────────────────────────
  let cleaned = rawText
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/gi, '')
    .trim()

  // ── Step 2: Extract JSON object boundaries ───────────────────────────────────
  const start = cleaned.indexOf('{')
  const end   = cleaned.lastIndexOf('}')

  if (start === -1 || end === -1) {
    throw new ApiError(502, 'AI returned an invalid resume analysis format. Please try again.')
  }

  cleaned = cleaned.slice(start, end + 1)

  // ── Step 3: Parse ────────────────────────────────────────────────────────────
  let parsed
  try {
    parsed = JSON.parse(cleaned)
  } catch {
    throw new ApiError(502, 'AI returned malformed JSON in resume analysis. Please try again.')
  }

  // ── Step 4: Validate base fields ─────────────────────────────────────────────
  for (const field of REQUIRED_BASE_FIELDS) {
    if (parsed[field] === undefined || parsed[field] === null) {
      throw new ApiError(502, `AI resume analysis is missing required field: "${field}". Please try again.`)
    }
  }

  // Validate sections sub-keys
  if (typeof parsed.sections !== 'object') {
    throw new ApiError(502, 'AI resume analysis has invalid "sections" field. Please try again.')
  }
  for (const key of REQUIRED_SECTION_KEYS) {
    if (typeof parsed.sections[key] !== 'number') {
      parsed.sections[key] = 0  // graceful default rather than crashing
    }
  }

  // Ensure array fields are actually arrays
  const arrayFields = [
    'foundKeywords', 'missingKeywords', 'strengths',
    'weaknesses', 'suggestions', 'quickTips',
  ]
  for (const field of arrayFields) {
    if (!Array.isArray(parsed[field])) {
      parsed[field] = []
    }
  }

  // Clamp atsScore to 0–100
  parsed.atsScore = Math.min(100, Math.max(0, Number(parsed.atsScore) || 0))

  // ── Step 5: Validate JD-match extra fields ───────────────────────────────────
  if (mode === 'jd-match') {
    for (const field of REQUIRED_JD_FIELDS) {
      if (parsed[field] === undefined || parsed[field] === null) {
        // Graceful default for optional JD fields rather than hard fail
        if (field === 'jdMatchScore')          parsed.jdMatchScore = 0
        if (field === 'matchedRequirements')   parsed.matchedRequirements = []
        if (field === 'unmatchedRequirements') parsed.unmatchedRequirements = []
        if (field === 'rewriteSuggestions')    parsed.rewriteSuggestions = []
      }
    }

    parsed.jdMatchScore = Math.min(100, Math.max(0, Number(parsed.jdMatchScore) || 0))

    if (!Array.isArray(parsed.rewriteSuggestions)) {
      parsed.rewriteSuggestions = []
    }

    // Validate each rewrite suggestion has the required shape
    parsed.rewriteSuggestions = parsed.rewriteSuggestions
      .filter(s => s && typeof s.section === 'string' && typeof s.improved === 'string')
      .map(s => ({
        section:  s.section  || '',
        original: s.original || '',
        improved: s.improved || '',
      }))
  }

  return parsed
}
