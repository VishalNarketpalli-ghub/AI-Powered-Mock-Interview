/**
 * evaluationPromptBuilder.js — AI Evaluation Prompt Constructor
 *
 * WHY THIS IS A SEPARATE FILE (not merged into promptBuilder.js):
 * ─────────────────────────────────────────────────────────────────
 * Generation and evaluation are fundamentally different AI tasks:
 *   - Generation: "Create questions from scratch for a given role"
 *   - Evaluation:  "Score a candidate's answers against ideal answers"
 *
 * They need different prompt structures, different output schemas,
 * and will likely evolve independently as the product matures.
 * Keeping them separate upholds the Single Responsibility Principle.
 *
 * PROMPT ENGINEERING STRATEGY:
 * ──────────────────────────────
 * 1. Role assignment — "You are a senior technical interviewer..."
 *    Primes the model to respond with professional, critical judgment.
 *
 * 2. Context anchoring — We provide role, difficulty, type so the model
 *    calibrates its expectations appropriately (junior vs senior answers differ).
 *
 * 3. Strict output contract — We specify the exact JSON schema with a typed
 *    example so the model knows the precise shape to return.
 *
 * 4. Scoring rubric — Explicit criteria prevent the model from being
 *    uniformly lenient or uniformly harsh.
 *
 * 5. "No markdown, no explanation" — Critical. Without this instruction,
 *    Gemini often wraps JSON in ```json fences or adds preambles like
 *    "Here is my evaluation:" — both of which break JSON.parse().
 *
 * ANSWER TRUNCATION:
 * ──────────────────
 * Each candidate answer is capped at 2000 chars before being inserted
 * into the prompt. This prevents a single long answer from consuming
 * too many tokens and degrading evaluation quality for other questions.
 */

/**
 * buildEvaluationPrompt
 * ---------------------
 * Constructs a structured prompt for Gemini to evaluate a completed interview session.
 *
 * @param {Object} params
 * @param {string} params.role         — Job role (e.g., "Frontend Developer")
 * @param {string} params.difficulty   — "easy" | "medium" | "hard"
 * @param {string} params.type         — "technical" | "behavioral" | "mixed"
 * @param {Array}  params.questions    — Array of question objects from MongoDB
 *   Each item has: { _id, question, aiAnswer, answer (user's answer) }
 * @returns {string} — The complete evaluation prompt string
 */
export const buildEvaluationPrompt = ({ role, difficulty, type, questions }) => {
  // Build the per-question section of the prompt
  // Each entry gives the model: the question, the ideal answer, and the candidate's answer
  const questionBlock = questions
    .map((q, idx) => {
      const candidateAnswer = (q.answer || '').slice(0, 2000).trim()
      const idealAnswer     = (q.aiAnswer || '').slice(0, 1500).trim()

      return `Question ${idx + 1} [ID: ${q._id}]:
Question: ${q.question}
Ideal Answer: ${idealAnswer}
Candidate's Answer: ${candidateAnswer || '[No answer provided]'}`
    })
    .join('\n\n')

  // Scoring rubric makes the model's grading criteria explicit and consistent
  const scoringRubric = `
Scoring Rubric (per question, 0–10):
  10 — Perfect. Covers all key concepts, accurate, concise.
  7–9 — Good. Covers main concepts with minor gaps or imprecision.
  4–6 — Partial. Shows some understanding but misses important concepts.
  1–3 — Weak. Significant gaps, misconceptions, or mostly off-topic.
  0   — No answer, completely wrong, or irrelevant.`.trim()

  return `You are a senior technical interviewer evaluating a mock interview session.
Evaluate the candidate's answers against the ideal answers strictly and fairly.

Interview Context:
- Role: ${role}
- Difficulty: ${difficulty}
- Type: ${type}

${scoringRubric}

${questionBlock}

Return ONLY a valid JSON object. No explanation. No markdown. No preamble. No code fences.
The JSON must match this exact structure:
{
  "questions": [
    {
      "id": "<question _id string>",
      "score": <integer 0-10>,
      "feedback": "<one sentence: what was good or what was missing>"
    }
  ],
  "overallScore": <integer 0-100, weighted average of question scores scaled to 100>,
  "strengths": ["<strength 1>", "<strength 2>"],
  "weaknesses": ["<weakness 1>", "<weakness 2>"],
  "suggestions": ["<actionable suggestion 1>", "<actionable suggestion 2>"]
}`
}
