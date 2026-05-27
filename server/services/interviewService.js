/**
 * interviewService.js — Interview Business Logic Layer
 *
 * WHY THIS LAYER EXISTS:
 * ──────────────────────
 * The service layer contains ALL business logic for interviews.
 * The controller layer contains ZERO business logic — it only handles HTTP.
 *
 * "Thin controllers, fat services" is the industry standard for scalable Express apps.
 *
 * WHAT COUNTS AS "BUSINESS LOGIC"?
 * ──────────────────────────────────
 * - Deciding HOW to build the AI prompt
 * - Calling the AI provider
 * - Parsing and validating the AI response
 * - Saving to the database
 * - Ownership checks ("can THIS user access THAT interview?")
 * - Filtering, sorting, aggregation
 *
 * WHAT STAYS IN THE CONTROLLER?
 * ───────────────────────────────
 * - Extract data from req.body, req.params, req.query, req.user
 * - Call service functions
 * - Send res.json() with the result
 *
 * WHY OWNERSHIP CHECKS IN THE SERVICE?
 * ──────────────────────────────────────
 * If you put ownership checks in the route (via middleware), you're coupling
 * authorization logic to HTTP middleware, making it hard to reuse in:
 *   - WebSocket handlers (Phase 5)
 *   - Background jobs / cron tasks
 *   - Internal admin operations
 *
 * In the service, ownership checks are just business rules — testable,
 * reusable, and independent of the transport layer.
 *
 * INTERVIEW GENERATION FLOW:
 * ───────────────────────────
 *   1. Build prompt from config (promptBuilder)
 *   2. Call AI provider (geminiProvider)
 *   3. Parse AI response (aiResponseParser)
 *   4. Save interview + questions to MongoDB
 *   5. Return saved document
 *
 * This entire sequence is atomic from the service's perspective.
 * If step 2 or 3 fails, we throw an error and nothing is saved to DB.
 * (No orphaned documents in the database.)
 */
import Interview from '../models/Interview.js'
import { generateAIContent } from '../providers/geminiProvider.js'
import { buildPrompt } from '../utils/promptBuilder.js'
import { parseQuestions } from '../utils/aiResponseParser.js'
import { buildEvaluationPrompt } from '../utils/evaluationPromptBuilder.js'
import { parseFeedback } from '../utils/feedbackParser.js'
import ApiError from '../utils/ApiError.js'

// ─── Generate Interview ────────────────────────────────────────────────────────

/**
 * generateInterview
 * -----------------
 * Core Phase 4 function. Orchestrates the entire AI generation pipeline.
 *
 * @param {string} userId         — MongoDB ObjectId of the authenticated user
 * @param {Object} config         — Interview configuration from request body
 * @param {string} config.role    — Job role (e.g., "Frontend Developer")
 * @param {string} config.difficulty — "easy" | "medium" | "hard"
 * @param {string[]} config.techStack — Array of technologies
 * @param {string} config.type    — "technical" | "behavioral" | "mixed"
 * @param {number} [config.questionCount=8] — Number of questions to generate
 * @returns {Promise<Object>} — The saved Interview document from MongoDB
 */
export const generateInterview = async (userId, config) => {
  const { role, difficulty, techStack, type, questionCount = 8 } = config

  // ── Step 1: Build the prompt ───────────────────────────────────────────────
  // Pure function — no side effects, safe to call synchronously
  const prompt = buildPrompt({ role, difficulty, techStack, type, questionCount })

  // ── Step 2: Call AI provider ───────────────────────────────────────────────
  // geminiProvider.generateAIContent() is the ONLY place Gemini is called.
  // If Gemini fails → ApiError(503) is thrown here → flows to errorMiddleware
  const rawAIResponse = await generateAIContent(prompt)

  // ── Step 3: Parse & validate AI response ──────────────────────────────────
  // parseQuestions strips markdown, extracts JSON, validates each field.
  // If parsing fails → ApiError(502) is thrown here → flows to errorMiddleware
  const questions = parseQuestions(rawAIResponse)

  // ── Step 4: Save to MongoDB ────────────────────────────────────────────────
  // At this point we have a validated array of question objects.
  // status: 'pending' = interview generated but not started yet
  const interview = await Interview.create({
    userId,
    role,
    difficulty,
    techStack: techStack || [],
    type,
    questions,
    status: 'pending',
  })

  return interview
}

// ─── Get All Interviews (for a user) ──────────────────────────────────────────

/**
 * getInterviews
 * -------------
 * Returns all interviews for a user, with optional filtering.
 * Always scoped to the requesting user — users can NEVER see other users' interviews.
 *
 * @param {string} userId          — MongoDB ObjectId of the authenticated user
 * @param {Object} [filters={}]    — Optional query filters
 * @param {string} [filters.status]     — Filter by status ("pending", "in-progress", "completed")
 * @param {string} [filters.difficulty] — Filter by difficulty
 * @param {string} [filters.type]       — Filter by interview type
 * @returns {Promise<Array>} — Array of interview documents, newest first
 */
export const getInterviews = async (userId, filters = {}) => {
  // Always start the query with userId — this is non-negotiable
  // Prevents IDOR (Insecure Direct Object Reference) attacks
  const query = { userId }

  // Optionally layer on additional filters from query string
  if (filters.status) query.status = filters.status
  if (filters.difficulty) query.difficulty = filters.difficulty
  if (filters.type) query.type = filters.type

  // Sort by newest first (compound index { userId: 1, createdAt: -1 } covers this)
  const interviews = await Interview.find(query)
    .sort({ createdAt: -1 })
    .select('-questions') // Exclude full questions array from list view (perf optimization)
    // The detail endpoint returns full questions when user opens a specific interview

  return interviews
}

// ─── Get Single Interview ─────────────────────────────────────────────────────

/**
 * getInterviewById
 * ----------------
 * Returns a single interview WITH full questions array.
 * Validates that the interview belongs to the requesting user.
 *
 * @param {string} userId       — MongoDB ObjectId of the authenticated user
 * @param {string} interviewId  — MongoDB ObjectId of the interview to fetch
 * @returns {Promise<Object>} — Full interview document including questions
 * @throws {ApiError} 404 — if interview doesn't exist
 * @throws {ApiError} 403 — if interview belongs to a different user
 */
export const getInterviewById = async (userId, interviewId) => {
  const interview = await Interview.findById(interviewId)

  if (!interview) {
    throw new ApiError(404, 'Interview not found')
  }

  // Authorization check: ensure the interview belongs to THIS user
  // interview.userId is a MongoDB ObjectId — .toString() needed for comparison
  if (interview.userId.toString() !== userId.toString()) {
    // Return 403 Forbidden (not 401 — user IS authenticated, just not authorized)
    // IMPORTANT: We do NOT say "interview belongs to another user" — that leaks info
    // A professional API says "not found" or "forbidden" without explaining why
    throw new ApiError(403, 'You are not authorized to access this interview')
  }

  return interview
}

// ─── Delete Interview ─────────────────────────────────────────────────────────

/**
 * deleteInterview
 * ---------------
 * Deletes an interview after validating ownership.
 *
 * @param {string} userId       — MongoDB ObjectId of the authenticated user
 * @param {string} interviewId  — MongoDB ObjectId of the interview to delete
 * @returns {Promise<void>}
 * @throws {ApiError} 404 — if interview doesn't exist
 * @throws {ApiError} 403 — if interview belongs to a different user
 */
export const deleteInterview = async (userId, interviewId) => {
  const interview = await Interview.findById(interviewId)

  if (!interview) {
    throw new ApiError(404, 'Interview not found')
  }

  if (interview.userId.toString() !== userId.toString()) {
    throw new ApiError(403, 'You are not authorized to delete this interview')
  }

  await interview.deleteOne()
}

// ─── Start Interview ───────────────────────────────────────────────────────────

/**
 * startInterview
 * --------------
 * Transitions an interview from 'pending' → 'in-progress'.
 * Idempotent: if already 'in-progress', returns it unchanged.
 * Guards against re-starting a completed interview.
 *
 * Called when the user clicks "Begin Interview" on InterviewDetail and the
 * InterviewSession page mounts. This marks the official start of the session.
 *
 * @param {string} userId       — MongoDB ObjectId of the authenticated user
 * @param {string} interviewId  — MongoDB ObjectId of the interview
 * @returns {Promise<Object>}   — The updated interview document
 * @throws {ApiError} 404       — Interview not found
 * @throws {ApiError} 403       — Ownership mismatch
 * @throws {ApiError} 400       — Interview already completed
 */
export const startInterview = async (userId, interviewId) => {
  const interview = await Interview.findById(interviewId)

  if (!interview) {
    throw new ApiError(404, 'Interview not found')
  }

  if (interview.userId.toString() !== userId.toString()) {
    throw new ApiError(403, 'You are not authorized to access this interview')
  }

  // Guard: can't restart a finished interview
  if (interview.status === 'completed') {
    throw new ApiError(400, 'This interview has already been completed')
  }

  // Idempotent: already in-progress → just return it (no unnecessary DB write)
  if (interview.status === 'in-progress') {
    return interview
  }

  interview.status = 'in-progress'
  await interview.save()

  return interview
}

// ─── Submit Interview ──────────────────────────────────────────────────────────

/**
 * submitInterview
 * ---------------
 * The Phase 5 core function. Accepts the user's answers, calls Gemini to
 * evaluate them against the ideal answers, and saves the complete feedback
 * report to MongoDB.
 *
 * SUBMISSION PIPELINE:
 * ─────────────────────
 *   1. Validate ownership + guard against double submission
 *   2. Merge userAnswers into interview.questions[].answer
 *   3. Build evaluation prompt (role + difficulty + all Q+A pairs)
 *   4. Call Gemini API for evaluation
 *   5. Parse + validate Gemini's feedback response
 *   6. Write per-question scores/feedback + overall score/feedback to MongoDB
 *   7. Set status → 'completed', set duration
 *   8. Return the fully updated interview document
 *
 * WHY NOT SAVE PARTIAL STATE?
 * ────────────────────────────
 * The entire submit is treated as atomic. We only write to the database
 * AFTER Gemini succeeds. If Gemini fails, the interview stays 'in-progress'
 * so the user can retry without losing their answers.
 *
 * @param {string} userId         — MongoDB ObjectId of the authenticated user
 * @param {string} interviewId    — MongoDB ObjectId of the interview
 * @param {Array}  userAnswers    — Array of { questionId: string, answer: string }
 * @param {number} [duration]     — Time taken in minutes (optional, from frontend timer)
 * @returns {Promise<Object>}     — The fully updated interview document
 * @throws {ApiError} 404         — Interview not found
 * @throws {ApiError} 403         — Ownership mismatch
 * @throws {ApiError} 400         — Already completed (prevents double-submit)
 * @throws {ApiError} 502         — Gemini returned unparseable evaluation
 * @throws {ApiError} 503         — Gemini API unreachable
 */
export const submitInterview = async (userId, interviewId, userAnswers, duration) => {
  // ── Step 1: Fetch + validate ownership ────────────────────────────────────
  const interview = await Interview.findById(interviewId)

  if (!interview) {
    throw new ApiError(404, 'Interview not found')
  }

  if (interview.userId.toString() !== userId.toString()) {
    throw new ApiError(403, 'You are not authorized to submit this interview')
  }

  // Guard: prevent double submission
  if (interview.status === 'completed') {
    throw new ApiError(400, 'This interview has already been submitted')
  }

  // ── Step 2: Merge user answers into questions ──────────────────────────────
  // Build a lookup map for O(1) answer retrieval by questionId
  const answerMap = new Map(
    userAnswers.map(({ questionId, answer }) => [questionId.toString(), answer])
  )

  // Mutate each question's answer field in-place
  interview.questions.forEach((q) => {
    const answer = answerMap.get(q._id.toString())
    if (answer !== undefined) {
      q.answer = answer.trim()
    }
  })

  // ── Step 3: Build evaluation prompt ───────────────────────────────────────
  const evaluationPrompt = buildEvaluationPrompt({
    role:       interview.role,
    difficulty: interview.difficulty,
    type:       interview.type,
    questions:  interview.questions,   // includes merged user answers
  })

  // ── Step 4: Call Gemini for evaluation ────────────────────────────────────
  // If Gemini is unreachable → geminiProvider throws ApiError(503)
  const rawEvaluation = await generateAIContent(evaluationPrompt)

  // ── Step 5: Parse + validate the evaluation response ──────────────────────
  // If Gemini returns garbage → feedbackParser throws ApiError(502)
  const feedback = parseFeedback(rawEvaluation, interview.questions)

  // ── Step 6: Apply scores and feedback to each question ────────────────────
  const scoreMap = new Map(
    feedback.questions.map(({ id, score, feedback: fb }) => [id, { score, feedback: fb }])
  )

  interview.questions.forEach((q) => {
    const eval_ = scoreMap.get(q._id.toString())
    if (eval_) {
      q.score    = eval_.score
      q.feedback = eval_.feedback
    }
  })

  // ── Step 7: Save overall results ──────────────────────────────────────────
  interview.score    = feedback.overallScore
  interview.feedback = {
    strengths:   feedback.strengths,
    weaknesses:  feedback.weaknesses,
    suggestions: feedback.suggestions,
  }
  interview.status   = 'completed'
  if (duration) interview.duration = duration

  // markModified tells Mongoose that the nested questions array has changed
  // (required when mutating subdocuments directly instead of using $set)
  interview.markModified('questions')
  await interview.save()

  return interview
}

