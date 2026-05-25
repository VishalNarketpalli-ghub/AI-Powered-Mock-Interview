/**
 * userController.js
 *
 * WHAT CHANGED FROM PHASE 3:
 * 1. Removed try-catch — express-async-errors handles this
 * 2. getDashboardStats uses MongoDB Aggregation Pipeline instead of fetching
 *    all interviews into Node memory and calculating in JavaScript
 * 3. recentInterviews uses .limit(5) at database level — not .slice(0, 5) in JS
 * 4. updateProfile validates that name is not empty before updating
 * 5. updateProfile uses { runValidators: true } so Mongoose schema rules apply
 * 6. Both responses use consistent `success: true` shape
 */
import mongoose from 'mongoose'
import User from '../models/User.js'
import Interview from '../models/Interview.js'
import ApiError from '../utils/ApiError.js'

// ─── @route  GET /api/user/dashboard ─────────────────────────────────────────
export const getDashboardStats = async (req, res) => {
  const userId = req.user._id

  /**
   * WHY AGGREGATION INSTEAD OF JS CALCULATION?
   *
   * OLD WAY (what we had before):
   *   const interviews = await Interview.find({ userId })  // fetches ALL documents
   *   const total = interviews.length                       // JS calculation
   *   const avg = interviews.reduce(...)                    // JS calculation
   *
   * PROBLEM: If a user has 500 interviews, we're transferring 500 full documents
   * from MongoDB → Node → memory, then doing math in JavaScript.
   * This is wasteful in network, memory, and CPU.
   *
   * AGGREGATION WAY (what we have now):
   * MongoDB does ALL the counting and averaging on the database server.
   * Only the final result (1 small object) comes back to Node.
   *
   * $match  → filter documents (like WHERE in SQL)
   * $group  → group documents and compute aggregate values (like GROUP BY in SQL)
   * $sum: 1 → counts documents
   * $avg    → calculates average of a field
   *
   * This is how production dashboards work — never load raw data to compute stats.
   */
  const [stats] = await Interview.aggregate([
    {
      $match: { userId: new mongoose.Types.ObjectId(userId) },
    },
    {
      $group: {
        _id: null,                        // group ALL matching documents together
        totalInterviews: { $sum: 1 },     // count every document
        avgScore: { $avg: '$score' },     // average the 'score' field
      },
    },
  ])

  /**
   * WHY .limit(5) IN THE QUERY instead of .slice(0, 5) in JS?
   *
   * .slice(0, 5) in JS only trims the array AFTER fetching ALL documents.
   * .limit(5) at the database level tells MongoDB to return ONLY 5 documents.
   * The other documents never leave the database. Massively more efficient.
   *
   * .select('role difficulty score status createdAt') — only fetch the fields
   * the frontend actually needs, not the entire document (which includes
   * the full questions array that could be very large).
   */
  const recentInterviews = await Interview.find({ userId })
    .sort({ createdAt: -1 })
    .limit(5)
    .select('role difficulty score status createdAt techStack')

  res.status(200).json({
    success: true,
    stats: {
      totalInterviews: stats?.totalInterviews ?? 0,
      avgScore: stats ? Math.round(stats.avgScore) : 0,
      streak: 0,        // Placeholder — build in Phase 9 analytics
      rank: 'Beginner', // Placeholder — build rank system in Phase 9
    },
    recentInterviews,
  })
}

// ─── @route  PUT /api/user/profile ───────────────────────────────────────────
export const updateProfile = async (req, res) => {
  const { name, avatar } = req.body

  // Validation is handled in the route file via express-validator,
  // but we do a final safety check here for critical fields
  if (!name?.trim()) {
    throw new ApiError(400, 'Name cannot be empty')
  }

  /**
   * { new: true }      → return the UPDATED document, not the old one
   * { runValidators: true } → run Mongoose schema validators on update
   *                           Without this, required/minlength rules are IGNORED on update!
   *                           This is a common beginner mistake.
   */
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { name: name.trim(), avatar },
    { new: true, runValidators: true }
  )

  res.status(200).json({
    success: true,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      role: user.role,
    },
  })
}