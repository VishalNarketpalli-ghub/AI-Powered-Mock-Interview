/**
 * interviewRoutes.js — Interview API Routes
 *
 * MIDDLEWARE EXECUTION ORDER (per request):
 * ──────────────────────────────────────────
 *   aiLimiter → protect → [validators] → validate → controller
 *
 * WHY THIS ORDER?
 * - aiLimiter FIRST: Reject rate-limited requests before any auth DB lookup
 *   (Don't waste DB calls on spammers)
 * - protect SECOND: Reject unauthenticated requests before running validators
 *   (Don't waste CPU on invalid tokens)
 * - validators THIRD: Check input shape before hitting the controller
 * - validate FOURTH: Collect validator errors and throw ApiError(400)
 * - controller LAST: Runs only if all guards pass
 *
 * WHY A SEPARATE AI RATE LIMITER?
 * ─────────────────────────────────
 * The auth limiter (10 req/15min) is for brute-force prevention.
 * The AI limiter (10 req/15min) is for quota protection.
 *
 * Two different concerns — always use separate limiters.
 * In production, you'd use a Redis-backed limiter scoped per userId
 * (not per IP) so users can't abuse from different IPs.
 * For portfolio: per-IP in-memory is appropriate.
 *
 * WHY 10 requests per 15 minutes?
 * Each interview generation = 1 Gemini API call.
 * Free tier = 15 RPM. 10 req/15min per user is conservative but fair.
 *
 * VALIDATION RULES:
 * ──────────────────
 * role:        required, non-empty string, max 100 chars
 * difficulty:  required, must be one of: easy, medium, hard
 * type:        required, must be one of: technical, behavioral, mixed
 * techStack:   optional array of strings (can be empty for behavioral interviews)
 * questionCount: optional integer 1-20 (default 8 in service)
 *
 * TECH STACK VALIDATION STRATEGY:
 * ─────────────────────────────────
 * We accept an array of strings — each item sanitized individually.
 * We don't restrict what technologies can be named (future-proof).
 * A behavioral interview with no tech stack is perfectly valid.
 *
 * QUERY PARAM VALIDATION (GET /):
 * ─────────────────────────────────
 * Status, difficulty, type in query string are optional.
 * We use .optional() so they're only validated if present.
 * Invalid values are rejected (prevents malformed DB queries).
 */
import express from 'express'
import { body, query, param } from 'express-validator'
import rateLimit from 'express-rate-limit'
import protect from '../middleware/authMiddleware.js'
import validate from '../middleware/validate.js'
import {
  createInterview,
  getInterviews,
  getInterview,
  deleteInterview,
  startInterview,
  submitInterview,
} from '../controllers/interviewController.js'

const router = express.Router()

// ─── AI Rate Limiter ──────────────────────────────────────────────────────────
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 10,                    // 10 AI generations per 15 minutes per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many interview generation requests. Please wait 15 minutes.',
  },
})

// ─── Validation Chains ────────────────────────────────────────────────────────
const createInterviewValidation = [
  body('role')
    .trim()
    .notEmpty().withMessage('Role is required')
    .isLength({ max: 100 }).withMessage('Role must be 100 characters or less')
    .escape(),  // Prevents XSS / prompt injection from user input

  body('difficulty')
    .trim()
    .notEmpty().withMessage('Difficulty is required')
    .isIn(['easy', 'medium', 'hard']).withMessage('Difficulty must be easy, medium, or hard'),

  body('type')
    .trim()
    .notEmpty().withMessage('Interview type is required')
    .isIn(['technical', 'behavioral', 'mixed']).withMessage('Type must be technical, behavioral, or mixed'),

  body('techStack')
    .optional()
    .isArray().withMessage('Tech stack must be an array')
    .custom((arr) => arr.length <= 15).withMessage('Tech stack cannot exceed 15 items'),

  body('techStack.*')
    .optional()
    .trim()
    .isString().withMessage('Each tech stack item must be a string')
    .isLength({ max: 50 }).withMessage('Each tech stack item must be 50 characters or less')
    .escape(),

  body('questionCount')
    .optional()
    .isInt({ min: 1, max: 20 }).withMessage('Question count must be between 1 and 20')
    .toInt(),
]

const getInterviewsValidation = [
  query('status')
    .optional()
    .isIn(['pending', 'in-progress', 'completed']).withMessage('Invalid status filter'),

  query('difficulty')
    .optional()
    .isIn(['easy', 'medium', 'hard']).withMessage('Invalid difficulty filter'),

  query('type')
    .optional()
    .isIn(['technical', 'behavioral', 'mixed']).withMessage('Invalid type filter'),
]

const interviewIdValidation = [
  param('id')
    .isMongoId().withMessage('Invalid interview ID'),
]

// ─── Routes ───────────────────────────────────────────────────────────────────
// All routes require authentication — protect on every route
router.post('/',aiLimiter,protect,createInterviewValidation,validate,createInterview)

router.get('/',protect,getInterviewsValidation,validate,getInterviews)

router.get('/:id',protect,interviewIdValidation,validate,getInterview)

router.delete('/:id',protect,interviewIdValidation,validate,deleteInterview)

// ─── PATCH /api/interviews/:id/start ─────────────────────────────────────────
// Marks the interview as 'in-progress'. Idempotent — safe to call on refresh.
router.patch('/:id/start',protect,interviewIdValidation,validate,startInterview)

// ─── POST /api/interviews/:id/submit ─────────────────────────────────────────
// Receives answers array, triggers Gemini evaluation, saves scores & feedback.
const submitInterviewValidation = [
  body('answers')
    .isArray({ min: 1 }).withMessage('Answers must be a non-empty array'),

  body('answers.*.questionId')
    .notEmpty().withMessage('Each answer must have a questionId')
    .isMongoId().withMessage('Each questionId must be a valid MongoDB ID'),

  body('answers.*.answer')
    .notEmpty().withMessage('Each answer must not be empty')
    .isString().withMessage('Each answer must be a string')
    .isLength({ max: 5000 }).withMessage('Each answer must be 5000 characters or less')
    .trim(),

  body('duration')
    .optional()
    .isInt({ min: 0, max: 300 }).withMessage('Duration must be between 0 and 300 minutes')
    .toInt(),
]

router.post('/:id/submit',protect, interviewIdValidation, submitInterviewValidation, validate, submitInterview)

export default router

