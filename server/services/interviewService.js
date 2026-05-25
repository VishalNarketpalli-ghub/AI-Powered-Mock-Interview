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
