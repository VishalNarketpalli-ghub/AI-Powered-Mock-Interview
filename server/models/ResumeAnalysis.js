/**
 * ResumeAnalysis.js — Resume Analysis History Model
 *
 * Each document represents one resume analysis run for a user.
 * Stored separately from the User model so we can support full
 * history with per-entry delete without growing the User document.
 *
 * Two modes:
 *   'review'   — general ATS analysis, optional target role
 *   'jd-match' — JD-specific match score + rewrite suggestions
 */
import mongoose from 'mongoose'

const rewriteSuggestionSchema = new mongoose.Schema({
  section:  { type: String, required: true }, // e.g. "Skills" or "Experience – Acme Corp"
  original: { type: String, default: '' },
  improved: { type: String, required: true },
}, { _id: false })

const resumeAnalysisSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },

  filename: { type: String, default: 'resume.pdf' },
  role:     { type: String, default: '' },   // optional target role
  mode:     { type: String, enum: ['review', 'jd-match'], default: 'review' },

  // ── Shared fields (both modes) ───────────────────────────────────────────────
  atsScore: { type: Number, default: 0 },

  sections: {
    summary:    { type: Number, default: 0 },
    experience: { type: Number, default: 0 },
    skills:     { type: Number, default: 0 },
    education:  { type: Number, default: 0 },
    projects:   { type: Number, default: 0 },
  },

  foundKeywords:   [String],
  missingKeywords: [String],
  strengths:       [String],
  weaknesses:      [String],
  suggestions:     [String],
  quickTips:       [String],

  // ── JD-match only ────────────────────────────────────────────────────────────
  jobDescription:        { type: String, default: '' },
  jdMatchScore:          { type: Number, default: 0 },
  matchedRequirements:   [String],
  unmatchedRequirements: [String],
  rewriteSuggestions:    [rewriteSuggestionSchema],

}, {
  timestamps: true,  // adds createdAt, updatedAt
})

// Index for fetching user history efficiently
resumeAnalysisSchema.index({ userId: 1, createdAt: -1 })

const ResumeAnalysis = mongoose.model('ResumeAnalysis', resumeAnalysisSchema)
export default ResumeAnalysis
