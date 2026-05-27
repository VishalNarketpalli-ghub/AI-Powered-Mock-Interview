/**
 * resumePromptBuilder.js — Prompt Engineering for Resume Analysis
 *
 * Two exported pure functions:
 *   buildReviewPrompt({ resumeText, role })
 *   buildJDMatchPrompt({ resumeText, jobDescription, role })
 *
 * Both enforce a strict JSON-only response contract so the parser
 * never has to deal with prose or markdown wrapping.
 *
 * WHY PURE FUNCTIONS?
 * No side effects, no DB calls, no network. Easy to unit-test,
 * deterministic output given the same inputs.
 */

// ─── Shared JSON schema description (injected into both prompts) ──────────────
const SHARED_SCHEMA_RULES = `
Return ONLY a single valid JSON object — no markdown fences, no preamble, no explanation.

Required fields and their types:
{
  "atsScore":        number   (0–100, overall ATS compatibility score),
  "sections": {
    "summary":    number (0–10),
    "experience": number (0–10),
    "skills":     number (0–10),
    "education":  number (0–10),
    "projects":   number (0–10)
  },
  "foundKeywords":   string[] (keywords/technologies present in the resume),
  "missingKeywords": string[] (important keywords absent from the resume),
  "strengths":       string[] (2–4 concrete strengths observed),
  "weaknesses":      string[] (2–4 concrete weaknesses to address),
  "suggestions":     string[] (3–5 specific, actionable improvement suggestions),
  "quickTips":       string[] (3–5 quick wins the candidate can apply today)
}

Scoring guidance:
- atsScore: 80–100 = excellent, 60–79 = good, 40–59 = needs work, 0–39 = poor
- sections: 8–10 = excellent, 6–7 = good, 4–5 = needs improvement, 0–3 = missing/poor
- Keep all string values concise (1–2 sentences max)
`

// ─── Shared JD-match extra fields ────────────────────────────────────────────
const JD_SCHEMA_EXTRA = `
Additional required fields for JD match analysis:
{
  "jdMatchScore":          number  (0–100, how well the resume matches the JD),
  "matchedRequirements":   string[] (JD requirements the resume clearly satisfies),
  "unmatchedRequirements": string[] (JD requirements the resume does NOT satisfy),
  "rewriteSuggestions": [
    {
      "section":  string  (e.g. "Skills", "Summary", "Experience – Company Name"),
      "original": string  (current wording from the resume, or "" if section is missing),
      "improved": string  (specific rewrite suggestion to better match the JD)
    }
  ]
}

Provide 3–6 rewriteSuggestions targeting the most impactful gaps.
jdMatchScore guidance: 80+ = strong match, 60–79 = moderate match, below 60 = weak match.
`

// ─── Review Prompt ────────────────────────────────────────────────────────────
export const buildReviewPrompt = ({ resumeText, role }) => {
  const roleContext = role?.trim()
    ? `The candidate is targeting the role: "${role.trim()}". Tailor your keyword analysis and suggestions for this specific role.`
    : `No target role was specified. Perform a general ATS analysis suitable for software/tech roles.`

  return `
You are an expert resume analyst and ATS (Applicant Tracking System) specialist.
Analyze the following resume and provide a comprehensive evaluation.

${roleContext}

${SHARED_SCHEMA_RULES}

Focus on:
1. ATS compatibility (keyword density, formatting signals, section presence)
2. Content quality (measurable achievements, action verbs, specificity)
3. Structure and completeness
4. Role-relevant keyword gaps

Resume Text:
---
${resumeText.slice(0, 8000)}
---
`.trim()
}

// ─── JD Match Prompt ──────────────────────────────────────────────────────────
export const buildJDMatchPrompt = ({ resumeText, jobDescription, role }) => {
  const roleContext = role?.trim()
    ? `Target Role: "${role.trim()}"`
    : ''

  return `
You are an expert ATS analyst and technical recruiter.
Compare the candidate's resume against the provided job description and give a detailed match analysis.

${roleContext}

Your task:
1. Calculate an ATS score for the resume on its own (0–100)
2. Calculate a JD match score (0–100) based on how well the resume covers the JD requirements
3. List which JD requirements the resume satisfies vs. which it misses
4. Provide specific, actionable rewrite suggestions to increase the match score
5. Identify keyword gaps between the resume and the JD

${SHARED_SCHEMA_RULES}

${JD_SCHEMA_EXTRA}

Job Description:
---
${jobDescription.slice(0, 4000)}
---

Resume Text:
---
${resumeText.slice(0, 6000)}
---
`.trim()
}
