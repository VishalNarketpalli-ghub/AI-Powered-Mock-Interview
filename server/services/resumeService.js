/**
 * resumeService.js — Resume Analysis Orchestrator
 *
 * Responsibilities:
 *  1. Extract text from PDF buffer using pdf-parse v2
 *  2. Guard against image-only PDFs (no extractable text)
 *  3. Select the correct prompt builder based on mode
 *  4. Call the Gemini provider
 *  5. Parse and validate the AI response
 *  6. Save the result to ResumeAnalysis collection
 *  7. Return the saved document to the controller
 *
 * Designed to be independent of Express (no req/res) so it
 * could be called from a cron job, socket handler, or test.
 *
 * NOTE: pdf-parse v2 uses a class-based ESM API:
 *   new PDFParse({ data: buffer }) → .getText() → { text }
 * NOT the v1 function-call API: pdfParse(buffer) → { text }
 */
import { PDFParse } from 'pdf-parse'
import { generateAIContent } from '../providers/geminiProvider.js'
import { buildReviewPrompt, buildJDMatchPrompt } from '../utils/resumePromptBuilder.js'
import { parseResumeResponse } from '../utils/resumeResponseParser.js'
import ResumeAnalysis from '../models/ResumeAnalysis.js'
import ApiError from '../utils/ApiError.js'

/**
 * analyzeResumeService
 * --------------------
 * @param {Object} params
 * @param {Buffer} params.fileBuffer  - Raw PDF file buffer from multer memoryStorage
 * @param {string} params.filename    - Original filename from the upload
 * @param {string} params.role        - Optional target role
 * @param {string} params.mode        - 'review' | 'jd-match'
 * @param {string} params.jobDescription - JD text (required if mode === 'jd-match')
 * @param {string} params.userId      - Authenticated user's MongoDB ObjectId
 * @returns {Promise<Object>} The saved ResumeAnalysis document
 */
export const analyzeResumeService = async ({
  fileBuffer,
  filename,
  role,
  mode,
  jobDescription,
  userId,
}) => {
  // ── 1. Extract text from PDF using pdf-parse v2 class API ────────────────────
  let resumeText
  const parser = new PDFParse({ data: fileBuffer })
  try {
    const textResult = await parser.getText()
    resumeText = textResult.text?.trim()
  } catch (err) {
    throw new ApiError(422, 'Could not parse the PDF. Please ensure it is a valid, text-based PDF file.')
  } finally {
    await parser.destroy()
  }

  // ── 2. Guard against image-only PDFs ────────────────────────────────────────
  if (!resumeText || resumeText.length < 100) {
    throw new ApiError(422, 'No readable text found in this PDF. Please upload a text-based PDF (not a scanned image).')
  }

  // ── 3. Validate JD-match requirements ───────────────────────────────────────
  if (mode === 'jd-match' && (!jobDescription || jobDescription.trim().length < 50)) {
    throw new ApiError(400, 'Job description must be at least 50 characters for a JD match analysis.')
  }

  // ── 4. Build the prompt ──────────────────────────────────────────────────────
  const prompt = mode === 'jd-match'
    ? buildJDMatchPrompt({ resumeText, jobDescription: jobDescription.trim(), role })
    : buildReviewPrompt({ resumeText, role })

  // ── 5. Call Gemini ───────────────────────────────────────────────────────────
  const rawResponse = await generateAIContent(prompt)

  // ── 6. Parse & validate the response ────────────────────────────────────────
  const analysis = parseResumeResponse(rawResponse, mode)

  // ── 7. Save to database ──────────────────────────────────────────────────────
  const saved = await ResumeAnalysis.create({
    userId,
    filename:   filename || 'resume.pdf',
    role:       role?.trim() || '',
    mode,

    // Shared fields
    atsScore:        analysis.atsScore,
    sections:        analysis.sections,
    foundKeywords:   analysis.foundKeywords,
    missingKeywords: analysis.missingKeywords,
    strengths:       analysis.strengths,
    weaknesses:      analysis.weaknesses,
    suggestions:     analysis.suggestions,
    quickTips:       analysis.quickTips,

    // JD-match fields (will be empty defaults for 'review' mode)
    jobDescription:        jobDescription?.trim() || '',
    jdMatchScore:          analysis.jdMatchScore          ?? 0,
    matchedRequirements:   analysis.matchedRequirements   ?? [],
    unmatchedRequirements: analysis.unmatchedRequirements ?? [],
    rewriteSuggestions:    analysis.rewriteSuggestions    ?? [],
  })

  return saved
}

/**
 * getResumeHistoryService
 * -----------------------
 * Fetches the last 20 analyses for a user, newest first.
 * Excludes jobDescription and resume text to keep payload light.
 */
export const getResumeHistoryService = async (userId) => {
  return ResumeAnalysis.find({ userId })
    .sort({ createdAt: -1 })
    .limit(20)
    .select('-jobDescription')  // JD text can be large — omit from list view
    .lean()
}

/**
 * deleteResumeAnalysisService
 * ---------------------------
 * IDOR-safe delete: validates that the document belongs to the requesting user
 * before deleting. Returns null if not found (controller handles 404).
 */
export const deleteResumeAnalysisService = async (analysisId, userId) => {
  const analysis = await ResumeAnalysis.findOne({ _id: analysisId, userId })
  if (!analysis) return null
  await analysis.deleteOne()
  return true
}
