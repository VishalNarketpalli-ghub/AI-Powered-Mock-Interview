/**
 * userRoutes.js
 *
 * WHAT CHANGED FROM PHASE 3:
 * 1. Added express-validator validation for the updateProfile route
 * 2. validate middleware added
 *
 * PHASE 5 ADDITION:
 * 3. GET /api/user/analytics — returns full analytics data for the dashboard
 */
import express from 'express'
import { body } from 'express-validator'
import { getDashboardStats, updateProfile, getAnalytics } from '../controllers/userController.js'
import protect from '../middleware/authMiddleware.js'
import validate from '../middleware/validate.js'

const router = express.Router()

// ─── Validation for Profile Update ────────────────────────────────────────────
const profileValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name cannot be empty')
    .isLength({ max: 50 }).withMessage('Name must be 50 characters or less'),

  body('avatar')
    .optional()  // avatar is optional — user may not be changing it
    .trim()
    .isURL().withMessage('Avatar must be a valid URL'),
]

// ─── Routes ────────────────────────────────────────────────────────────────────
router.get('/dashboard', protect, getDashboardStats)
router.get('/analytics', protect, getAnalytics)
router.put('/profile', protect, profileValidation, validate, updateProfile)

export default router
