/**
 * interviewController.js — HTTP Layer for Interviews
 *
 * THIN CONTROLLER PRINCIPLE:
 * ───────────────────────────
 * Each function here does exactly 3 things:
 *   1. Extract data from req (body, params, query, user)
 *   2. Call the service
 *   3. Send res.json()
 *
 * No business logic. No DB queries. No AI calls. No if-chains.
 * If you find yourself writing complex logic here, it belongs in the service.
 *
 * WHY THIN CONTROLLERS MATTER IN INTERVIEWS:
 * ─────────────────────────────────────────────
 * Senior engineers always ask: "Where do you put business logic?"
 * The answer: "In the service layer, not the controller."
 *
 * Thick controllers are:
 *   - Hard to unit test (you need a full HTTP context to test them)
 *   - Hard to reuse (logic is tied to req/res)
 *   - Hard to maintain (all logic in one place = God Object anti-pattern)
 *
 * Thin controllers are:
 *   - Easy to test (just mock the service function)
 *   - Easy to read (3-4 lines per function)
 *   - Decoupled from transport (service works the same via HTTP or WebSocket)
 *
 * STATUS CODE RATIONALE:
 * ───────────────────────
 * 201 Created → POST that creates a resource (new interview)
 * 200 OK      → GET, DELETE responses
 * 204 No Content → alternative for DELETE (we use 200 with message for clarity)
 */
import * as interviewService from '../services/interviewService.js'

// ─── POST /api/interviews ─────────────────────────────────────────────────────
/**
 * createInterview
 * ---------------
 * Generates a new AI-powered interview and saves it to the database.
 * The heavy lifting is entirely in interviewService.generateInterview().
 */
export const createInterview = async (req, res) => {
  const { role, difficulty, techStack, type, questionCount } = req.body

  const interview = await interviewService.generateInterview(req.user._id, {
    role,
    difficulty,
    techStack,
    type,
    questionCount,
  })

  res.status(201).json({
    success: true,
    message: 'Interview generated successfully',
    interview,
  })
}

// ─── GET /api/interviews ──────────────────────────────────────────────────────
/**
 * getInterviews
 * -------------
 * Returns all interviews for the authenticated user.
 * Supports optional query string filters: ?status=completed&difficulty=hard
 */
export const getInterviews = async (req, res) => {
  const { status, difficulty, type } = req.query

  const interviews = await interviewService.getInterviews(req.user._id, {
    status,
    difficulty,
    type,
  })

  res.status(200).json({
    success: true,
    count: interviews.length,
    interviews,
  })
}

// ─── GET /api/interviews/:id ──────────────────────────────────────────────────
/**
 * getInterview
 * ------------
 * Returns a single interview with full questions array.
 * Service handles ownership validation.
 */
export const getInterview = async (req, res) => {
  const interview = await interviewService.getInterviewById(
    req.user._id,
    req.params.id
  )

  res.status(200).json({
    success: true,
    interview,
  })
}

// ─── DELETE /api/interviews/:id ───────────────────────────────────────────────
/**
 * deleteInterview
 * ---------------
 * Deletes an interview after service validates ownership.
 */
export const deleteInterview = async (req, res) => {
  await interviewService.deleteInterview(req.user._id, req.params.id)

  res.status(200).json({
    success: true,
    message: 'Interview deleted successfully',
  })
}

// ─── PATCH /api/interviews/:id/start ─────────────────────────────────────────
/**
 * startInterview
 * --------------
 * Marks interview as 'in-progress'. Called when the session room mounts.
 * Idempotent — safe to call multiple times (e.g., on browser refresh).
 */
export const startInterview = async (req, res) => {
  const interview = await interviewService.startInterview(
    req.user._id,
    req.params.id
  )

  res.status(200).json({
    success: true,
    message: 'Interview session started',
    interview,
  })
}

// ─── POST /api/interviews/:id/submit ─────────────────────────────────────────
/**
 * submitInterview
 * ---------------
 * Receives user answers, triggers Gemini evaluation, saves results.
 * Returns the fully updated interview document including feedback report.
 */
export const submitInterview = async (req, res) => {
  const { answers, duration } = req.body

  const interview = await interviewService.submitInterview(
    req.user._id,
    req.params.id,
    answers,
    duration
  )

  res.status(200).json({
    success: true,
    message: 'Interview submitted and evaluated successfully',
    interview,
  })
}

