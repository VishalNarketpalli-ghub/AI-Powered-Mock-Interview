/**
 * Interview Model
 *
 * WHAT CHANGED FROM PHASE 3:
 * Added compound indexes for query performance.
 *
 * WHY INDEXES?
 * Without an index, MongoDB does a "collection scan" — it reads every single
 * document to find matches. Like scanning an entire book to find a word.
 *
 * With an index, MongoDB builds a sorted B-tree data structure.
 * Finding documents by indexed fields is like using a book's index —
 * jump directly to the right page. O(log n) vs O(n).
 *
 * COMPOUND INDEX: An index on multiple fields.
 *   { userId: 1, createdAt: -1 }
 *   → 1 means ascending, -1 means descending
 *   → This index makes "find by userId, sorted by newest first" very fast
 *   → Matches our most common query in getDashboardStats
 *
 *   { userId: 1, status: 1 }
 *   → For filtering "completed" or "pending" interviews by user (Phase 4+)
 *
 * WHEN TO ADD INDEXES:
 * Add indexes on fields you frequently query with .find(), .sort(), or aggregate $match.
 * Too many indexes slow down writes (MongoDB must update all indexes on insert/update).
 * Rule of thumb: index fields you filter/sort by, not every field.
 */
import mongoose from 'mongoose'

const interviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      required: [true, 'Role is required'],  // e.g., "Frontend Developer"
      trim: true,
    },
    techStack: [String],  // e.g., ["React", "JavaScript", "CSS"]
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
    },
    type: {
      type: String,
      enum: ['technical', 'behavioral', 'mixed'],
      default: 'technical',
    },
    questions: [
      {
        question: { type: String, required: true },
        topic:    { type: String, default: '' },        // e.g. "React Hooks" — from Gemini
        answer: { type: String, default: '' },          // user's typed answer
        aiAnswer: { type: String, default: '' },        // ideal answer from Gemini
        score: { type: Number, min: 0, max: 10 },       // per-question score
        feedback: { type: String, default: '' },        // per-question AI feedback
      },
    ],
    score: {
      type: Number,
      default: 0,   // overall score 0-100
      min: 0,
      max: 100,
    },
    feedback: {
      strengths: [String],
      weaknesses: [String],
      suggestions: [String],
    },
    status: {
      type: String,
      enum: ['pending', 'in-progress', 'completed'],
      default: 'pending',
    },
    duration: {
      type: Number,  // minutes taken (set on completion)
    },
  },
  { timestamps: true }
)

// ─── Indexes ──────────────────────────────────────────────────────────────────
// Most common query: "find interviews for this user, newest first"
interviewSchema.index({ userId: 1, createdAt: -1 })

// For filtering by status later (e.g., "show only completed interviews")
interviewSchema.index({ userId: 1, status: 1 })

const Interview = mongoose.model('Interview', interviewSchema)
export default Interview