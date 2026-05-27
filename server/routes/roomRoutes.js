/**
 * roomRoutes.js — REST API Routes for Practice Rooms
 *
 * All routes require authentication (JWT cookie via `protect` middleware).
 * This ensures anonymous users cannot create or join rooms.
 *
 * Routes:
 *   POST /api/rooms            → Create a new room
 *   GET  /api/rooms/:roomId    → Get room metadata (validate before joining)
 *   POST /api/rooms/execute    → Execute code via JDoodle (server-side proxy)
 *
 * IMPORTANT — Route ordering:
 * Express matches routes top-to-bottom in registration order.
 * "/execute" must come BEFORE "/:roomId" or Express would treat
 * the string "execute" as a dynamic :roomId parameter.
 *
 * Example of the bug if ordering is wrong:
 *   GET /api/rooms/execute → Express sees roomId = "execute" → wrong handler
 */

import express from 'express'
import { body, param } from 'express-validator'
import protect from '../middleware/authMiddleware.js'
import validate from '../middleware/validate.js'
import { createRoom, getRoom, executeCode } from '../controllers/roomController.js'
import rateLimit from 'express-rate-limit'

const router = express.Router()

// ─── Rate Limiter for code execution ──────────────────────────────────────────
/**
 * WHY RATE LIMIT EXECUTION?
 *
 * JDoodle free tier = 200 credits/day.
 * Without a rate limiter, a single malicious or buggy user could:
 *   - Spam 200 executions in minutes → you hit your daily limit
 *   - Affect all other users for the rest of the day
 *
 * This limiter allows 30 executions per 15 minutes per IP.
 * For normal interview practice, this is more than sufficient.
 *
 * HOW express-rate-limit WORKS:
 * It keeps an in-memory counter (or Redis in production) per IP address.
 * Each request increments the counter. When windowMs expires, it resets.
 *
 * PRODUCTION UPGRADE:
 * Use a Redis store (rate-limit-redis) so limits persist across server restarts
 * and work correctly across multiple server instances (horizontal scaling).
 */
const executeLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30,                   // 30 executions per IP per window
    message: {
        success: false,
        message: 'Too many code executions. Please wait 15 minutes before trying again.',
    },
    standardHeaders: true,
    legacyHeaders: false,
})

// ─── Validation Chains ─────────────────────────────────────────────────────────
/**
 * VALIDATION PHILOSOPHY:
 * We validate at the route level (not the controller level).
 * This keeps controllers free of validation boilerplate.
 * The `validate` middleware collects all errors and throws a 400 if any fail.
 */

const executeCodeValidation = [
    body('script')
        .notEmpty()
        .withMessage('script is required')
        .isString()
        .withMessage('script must be a string')
        .isLength({ max: 50000 })
        .withMessage('script is too large (max 50,000 characters)'),

    body('language')
        .notEmpty()
        .withMessage('language is required')
        .isIn(['nodejs', 'python3', 'java', 'cpp17', 'c', 'typescript', 'go', 'rust', 'ruby'])
        .withMessage('Unsupported language'),

    body('versionIndex')
        .notEmpty()
        .withMessage('versionIndex is required'),

    body('stdin')
        .optional()
        .isString()
        .withMessage('stdin must be a string')
        .isLength({ max: 10000 })
        .withMessage('stdin is too large (max 10,000 characters)'),
]

const roomIdValidation = [
    param('roomId')
        .isLength({ min: 6, max: 6 })
        .withMessage('Room ID must be exactly 6 characters')
        .isAlphanumeric()
        .withMessage('Room ID must contain only letters and numbers'),
]

// ─── Routes ───────────────────────────────────────────────────────────────────

// POST /api/rooms — create a new room
router.post('/', protect, createRoom)

// POST /api/rooms/execute — proxy code execution to JDoodle
// NOTE: Declared BEFORE /:roomId to avoid "execute" being captured as a param
router.post('/execute', executeLimiter, protect, executeCodeValidation, validate, executeCode)

// GET /api/rooms/:roomId — get room details + validate before joining
router.get('/:roomId', protect, roomIdValidation, validate, getRoom)

export default router
