/**
 * resumeRoutes.js — Routes for Resume Analysis
 *
 * Routes:
 *   POST   /api/resume/analyze   — Upload PDF + analyze (review or JD-match)
 *   GET    /api/resume/history   — Get user's analysis history
 *   DELETE /api/resume/:id       — Delete a specific analysis entry
 *
 * Security:
 *   - All routes protected by JWT auth (protect middleware)
 *   - multer configured for memory storage (PDF only, 5 MB max)
 *   - AI rate limiter applied to the analyze endpoint (10 req / 15 min)
 */
import express from 'express'
import multer from 'multer'
import rateLimit from 'express-rate-limit'
import protect from '../middleware/authMiddleware.js'
import {
  analyzeResume,
  getHistory,
  deleteAnalysis,
} from '../controllers/resumeController.js'

const router = express.Router()

// ─── Multer: memory storage, PDF only, 5 MB max ──────────────────────────────
const storage = multer.memoryStorage()

const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true)
  } else {
    cb(new Error('Only PDF files are accepted.'), false)
  }
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
})

// Multer error handler — converts multer errors to JSON responses
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ success: false, message: 'File too large. Maximum size is 5 MB.' })
    }
    return res.status(400).json({ success: false, message: err.message })
  }
  if (err) {
    return res.status(400).json({ success: false, message: err.message })
  }
  next()
}

// ─── AI Rate Limiter (protect Gemini quota) ───────────────────────────────────
const resumeAnalysisLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 10,
  message: { success: false, message: 'Too many analysis requests. Please wait 15 minutes and try again.' },
  standardHeaders: true,
  legacyHeaders: false,
})

// ─── Routes ───────────────────────────────────────────────────────────────────
router.post(
  '/analyze',
  resumeAnalysisLimiter,
  protect,
  upload.single('resume'),  // field name must be 'resume' in FormData
  handleMulterError,
  analyzeResume,
)

router.get('/history', protect, getHistory)

router.delete('/:id', protect, deleteAnalysis)

export default router
