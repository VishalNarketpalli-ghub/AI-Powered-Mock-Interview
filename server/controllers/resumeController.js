/**
 * resumeController.js — Thin HTTP layer for resume analysis
 *
 * Three actions:
 *   analyzeResume  — POST /api/resume/analyze
 *   getHistory     — GET  /api/resume/history
 *   deleteAnalysis — DELETE /api/resume/:id
 *
 * All business logic lives in resumeService.js.
 * This file only: extracts params, calls service, sends response.
 */
import ApiError from '../utils/ApiError.js'
import {
  analyzeResumeService,
  getResumeHistoryService,
  deleteResumeAnalysisService,
} from '../services/resumeService.js'

// ─── POST /api/resume/analyze ─────────────────────────────────────────────────
export const analyzeResume = async (req, res) => {
  // multer puts the file on req.file
  if (!req.file) {
    throw new ApiError(400, 'No PDF file uploaded. Please attach a PDF file.')
  }

  const { role = '', mode = 'review', jobDescription = '' } = req.body

  if (!['review', 'jd-match'].includes(mode)) {
    throw new ApiError(400, 'Invalid mode. Must be "review" or "jd-match".')
  }

  const result = await analyzeResumeService({
    fileBuffer:     req.file.buffer,
    filename:       req.file.originalname,
    role:           role.trim(),
    mode,
    jobDescription: jobDescription.trim(),
    userId:         req.user._id,
  })

  res.status(201).json({
    success: true,
    analysis: result,
  })
}

// ─── GET /api/resume/history ──────────────────────────────────────────────────
export const getHistory = async (req, res) => {
  const history = await getResumeHistoryService(req.user._id)

  res.status(200).json({
    success: true,
    history,
  })
}

// ─── DELETE /api/resume/:id ───────────────────────────────────────────────────
export const deleteAnalysis = async (req, res) => {
  const deleted = await deleteResumeAnalysisService(req.params.id, req.user._id)

  if (!deleted) {
    throw new ApiError(404, 'Analysis not found or you do not have permission to delete it.')
  }

  res.status(200).json({
    success: true,
    message: 'Analysis deleted successfully.',
  })
}
