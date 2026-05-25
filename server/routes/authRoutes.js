/**
 * authRoutes.js
 *
 * WHAT CHANGED FROM PHASE 3:
 * 1. Added rate limiter on login and register — prevents brute force
 * 2. Added express-validator validation chains before controllers
 * 3. Added `validate` middleware to check results and reject invalid input
 *
 * MIDDLEWARE EXECUTION ORDER per route:
 *   authLimiter → validator chain → validate → controller
 *
 * If rate limit exceeded: authLimiter responds with 429
 * If validation fails: validate throws ApiError(400)
 * If validation passes: controller runs
 *
 * ─── express-validator Cheat Sheet ───────────────────────────────────────────
 *
 * VALIDATORS (check the value):
 *   .notEmpty()              → value must not be an empty string
 *   .isEmail()               → must be valid email format
 *   .isLength({ min, max })  → string length constraints
 *   .isNumeric()             → must be a number
 *   .isIn(['a', 'b'])        → must be one of these values
 *   .isStrongPassword()      → enforces uppercase, number, symbol requirements
 *
 * SANITIZERS (transform the value — run before validators usually):
 *   .trim()                  → removes leading/trailing whitespace
 *   .normalizeEmail()        → lowercases email, removes dots in Gmail, etc.
 *   .escape()                → converts <, >, &, etc. to HTML entities (XSS prevention)
 *   .toInt()                 → converts string to integer
 *   .toLowerCase()           → lowercases the value
 *
 * ERROR MESSAGES:
 *   .withMessage('...')      → custom message for the PREVIOUS validator
 *
 * You can chain as many validators/sanitizers as you want.
 * They run left-to-right. If one fails, the error is recorded but
 * subsequent validators still run (to collect ALL errors at once).
 *
 * IMPORTANT: sanitizers like .trim() and .normalizeEmail() actually
 * MODIFY req.body in place. So req.body.email becomes the normalized version.
 */
import express from 'express'
import { body } from 'express-validator'
import rateLimit from 'express-rate-limit'
import { register, login, getMe, logout } from '../controllers/authController.js'
import protect from '../middleware/authMiddleware.js'
import validate from '../middleware/validate.js'

const router = express.Router()

// ─── Rate Limiter ──────────────────────────────────────────────────────────────
/**
 * WHY RATE LIMITING?
 * Without it, an attacker can try millions of password combinations per second.
 * This is called a "brute force attack".
 *
 * windowMs: 15 minutes — the time window to track requests
 * max: 10 — maximum 10 requests in that window per IP address
 *
 * After 10 attempts, the IP gets a 429 Too Many Requests response.
 * The counter resets after 15 minutes.
 *
 * standardHeaders: true → sends RateLimit-* headers so clients know their status
 * legacyHeaders: false  → disables older X-RateLimit-* headers
 *
 * In production at companies: they use Redis-backed rate limiters so limits
 * persist across multiple server instances. For now, in-memory is fine.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many attempts. Please wait 15 minutes before trying again.',
  },
})

// ─── Validation Chains ─────────────────────────────────────────────────────────
const registerValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ max: 50 }).withMessage('Name must be 50 characters or less'),

  body('email')
    .trim()
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail(),  // "User@Gmail.com" → "user@gmail.com"

  body('password')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
]

const loginValidation = [
  body('email')
    .trim()
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required'),
]

// ─── Routes ────────────────────────────────────────────────────────────────────
router.post('/register', authLimiter, registerValidation, validate, register)
router.post('/login', authLimiter, loginValidation, validate, login)
router.post('/logout', protect, logout)
router.get('/me', protect, getMe)

export default router