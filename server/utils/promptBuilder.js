/**
 * promptBuilder.js — AI Prompt Engineering Utility
 *
 * WHY PROMPT ENGINEERING IS A SKILL (not just string concatenation):
 * ──────────────────────────────────────────────────────────────────
 * Language models don't "understand" what you want — they predict the most
 * likely next token given your input. The quality of that prediction is
 * ENTIRELY determined by how you frame the prompt.
 *
 * A bad prompt:   "Give me interview questions for React"
 * Result:         Random mix, inconsistent depth, no JSON structure
 *
 * A good prompt:  Role-plays as an interviewer, specifies exact output format,
 *                 gives a JSON schema example, sets difficulty context, explicitly
 *                 says "return ONLY JSON — no markdown, no explanation"
 * Result:         Structured, consistent, parse-able output every time
 *
 * KEY PROMPTING TECHNIQUES WE USE:
 * ──────────────────────────────────
 * 1. ROLE ASSIGNMENT: "You are a senior technical interviewer at a top tech company"
 *    → Sets the tone and expertise level of the response
 *    → Models respond differently as "an expert" vs no role
 *
 * 2. EXPLICIT OUTPUT FORMAT: Tell Gemini EXACTLY what to return
 *    → "Return ONLY a valid JSON array"
 *    → "No explanation. No markdown fences. No preamble."
 *    → Models tend to add "Sure! Here are your questions:" — we forbid this
 *
 * 3. SCHEMA EXAMPLE: Show one example of the expected object shape
 *    → Models learn better from examples than from abstract descriptions
 *    → This is called "few-shot prompting" (one example = "one-shot")
 *
 * 4. CONTEXT INJECTION: Inject user's specific config (role, difficulty, stack)
 *    → Makes questions targeted and relevant, not generic
 *    → Medium React questions ≠ Hard React questions
 *
 * 5. CONSTRAINTS: Tell the model what NOT to do (often as important as what to do)
 *    → "Do not include questions outside the specified tech stack"
 *    → "Do not repeat questions"
 *
 * WHY THIS IS A PURE FUNCTION:
 * ─────────────────────────────
 * buildPrompt() takes config, returns a string. No side effects. No DB calls.
 * No network. Just string manipulation.
 *
 * Benefits:
 *   - Trivially unit testable (call it, check the output string)
 *   - Can be debugged in isolation (console.log the prompt to see what Gemini gets)
 *   - No mocking needed in tests
 *
 * QUESTION COUNT STRATEGY:
 * ─────────────────────────
 * Default: 8 questions
 * - Enough to cover breadth (different topics) and depth (follow-ups)
 * - Not so many that Gemini starts repeating or padding
 * - Completes in <2 seconds with gemini-1.5-flash
 * - Maps to a ~30 minute interview session (Phase 5)
 *
 * QUESTION DISTRIBUTION BY TYPE:
 * ────────────────────────────────
 * Technical:   8 technical questions
 * Behavioral:  8 behavioral questions (STAR format)
 * Mixed:       5 technical + 3 behavioral
 */

/**
 * buildPrompt
 * -----------
 * Pure function. Takes interview config, returns structured Gemini prompt.
 *
 * @param {Object} config
 * @param {string} config.role        — e.g., "Frontend Developer"
 * @param {string} config.difficulty  — "easy" | "medium" | "hard"
 * @param {string[]} config.techStack — e.g., ["React", "TypeScript", "CSS"]
 * @param {string} config.type        — "technical" | "behavioral" | "mixed"
 * @param {number} [config.questionCount=8] — number of questions to generate
 * @returns {string} — Complete prompt string ready to send to Gemini
 */
export const buildPrompt = ({ role, difficulty, techStack, type, questionCount = 8 }) => {
  const stackString = techStack && techStack.length > 0
    ? techStack.join(', ')
    : 'General Software Engineering'

  // Adjust instructions based on interview type
  const typeInstructions = getTypeInstructions(type, questionCount)

  // Difficulty context — gives Gemini a clear signal about depth
  const difficultyContext = getDifficultyContext(difficulty)

  return `You are a senior technical interviewer at a top-tier technology company conducting a real job interview.

Your task is to generate exactly ${questionCount} interview questions for the following candidate:

ROLE: ${role}
DIFFICULTY: ${difficulty.toUpperCase()} — ${difficultyContext}
TECH STACK: ${stackString}
INTERVIEW TYPE: ${type}

${typeInstructions}

CRITICAL INSTRUCTIONS:
- Return ONLY a valid JSON array. Nothing else.
- Do NOT include markdown code fences (\`\`\`json or \`\`\`).
- Do NOT include any explanation, preamble, or summary.
- Do NOT repeat questions.
- Make questions specific to the tech stack provided.
- Scale question complexity to the ${difficulty} difficulty level.
- The "aiAnswer" must be a thorough model answer (3-6 sentences minimum).
- The "topic" field should be the specific concept being tested.

REQUIRED JSON FORMAT — each element must match this exact structure:
[
  {
    "question": "Explain the virtual DOM and how React uses it to optimize rendering.",
    "aiAnswer": "The virtual DOM is a lightweight JavaScript representation of the real DOM. When state changes, React creates a new virtual DOM tree and compares it with the previous one using a diffing algorithm called reconciliation. Only the differences (deltas) are then applied to the real DOM in a process called patching. This minimizes expensive DOM operations since direct DOM manipulation is slow — browsers need to recalculate layout and repaint. This approach makes React highly performant for dynamic UIs.",
    "difficulty": "${difficulty}",
    "topic": "Virtual DOM & Reconciliation"
  }
]

Generate exactly ${questionCount} questions following this format. Return only the JSON array.`
}

/**
 * getTypeInstructions
 * --------------------
 * Returns specific instructions based on interview type.
 * Behavioral questions require STAR format guidance.
 * Mixed splits the count between technical and behavioral.
 */
const getTypeInstructions = (type, questionCount) => {
  switch (type) {
    case 'behavioral':
      return `QUESTION TYPE: Behavioral only.
Generate ${questionCount} behavioral/situational questions.
Focus on: teamwork, conflict resolution, leadership, problem-solving approach, past experiences.
Expected answer format: STAR method (Situation, Task, Action, Result).
The "aiAnswer" should demonstrate an ideal STAR-format response.`

    case 'mixed':
      const techCount = Math.ceil(questionCount * 0.6)  // 60% technical
      const behCount = questionCount - techCount          // 40% behavioral
      return `QUESTION TYPE: Mixed (${techCount} technical + ${behCount} behavioral).
Generate ${techCount} technical questions about the specified tech stack.
Generate ${behCount} behavioral/situational questions.
Mix them throughout the array — do not group them all together.`

    case 'technical':
    default:
      return `QUESTION TYPE: Technical only.
Generate ${questionCount} technical questions about the specified tech stack.
Focus on: core concepts, system design, problem-solving, code architecture, best practices, trade-offs.
Avoid trivial syntax questions — ask about understanding and decision-making.`
  }
}

/**
 * getDifficultyContext
 * ---------------------
 * Gives Gemini precise expectations for each difficulty level.
 * Without this, "easy" and "medium" questions often look the same.
 */
const getDifficultyContext = (difficulty) => {
  switch (difficulty) {
    case 'easy':
      return 'Entry-level questions. Test fundamental understanding of core concepts. Suitable for junior developers (0-1 year experience). Avoid advanced patterns or system design.'
    case 'hard':
      return 'Senior-level questions. Focus on deep internals, system design, performance optimization, architectural trade-offs, and edge cases. Suitable for senior developers (5+ years experience).'
    case 'medium':
    default:
      return 'Mid-level questions. Test practical knowledge and applied understanding. Suitable for developers with 2-4 years of experience. Include some architectural and trade-off questions.'
  }
}
