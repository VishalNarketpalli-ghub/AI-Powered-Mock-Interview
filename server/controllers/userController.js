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
 *
 * PHASE 5 ADDITION:
 * 7. getAnalytics — runs 4 parallel MongoDB aggregation pipelines in Promise.all
 *    for the full analytics dashboard. Each pipeline is optimised to compute
 *    aggregates on the database side, never fetching raw documents into Node memory.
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
  const [stats, recentInterviews, completedDates] = await Promise.all([
    Interview.aggregate([
      {
        $match: { userId: new mongoose.Types.ObjectId(userId) },
      },
      {
        $group: {
          _id: null,
          totalInterviews: { $sum: 1 },
          avgScore: { $avg: '$score' },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
        },
      },
    ]),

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
    Interview.find({ userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('role difficulty score status createdAt techStack'),

    // Fetch completion dates for streak calculation
    Interview.find({ userId, status: 'completed' })
      .sort({ createdAt: -1 })
      .select('createdAt')
      .lean(),
  ])

  // ── Streak calculation (consecutive calendar days) ─────────────────────────
  let streak = 0
  if (completedDates.length > 0) {
    const uniqueDays = [
      ...new Set(
        completedDates.map((i) =>
          new Date(i.createdAt).toISOString().slice(0, 10)
        )
      ),
    ].sort((a, b) => (a > b ? -1 : 1)) // newest first

    const today = new Date().toISOString().slice(0, 10)
    let expected = today
    for (const day of uniqueDays) {
      if (day === expected) {
        streak++
        const d = new Date(expected)
        d.setDate(d.getDate() - 1)
        expected = d.toISOString().slice(0, 10)
      } else {
        break
      }
    }
  }

  // ── Rank based on total completed interviews ───────────────────────────────
  const completedCount = stats?.[0]?.completed ?? 0
  const rank =
    completedCount >= 50 ? 'Expert'
    : completedCount >= 20 ? 'Advanced'
    : completedCount >= 10 ? 'Intermediate'
    : completedCount >= 3  ? 'Practitioner'
    : 'Beginner'

  res.status(200).json({
    success: true,
    stats: {
      totalInterviews: stats?.[0]?.totalInterviews ?? 0,
      avgScore: stats?.[0] ? Math.round(stats[0].avgScore) : 0,
      streak,
      rank,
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

// ─── @route  GET /api/user/analytics ─────────────────────────────────────────
/**
 * getAnalytics
 * ------------
 * Returns rich analytics data for the authenticated user's dashboard.
 * Runs 4 parallel aggregation pipelines via Promise.all — never loads raw
 * documents into Node memory for computation.
 *
 * Pipelines:
 *  1. scoreTrend   — weekly score averages for the last 12 weeks
 *  2. topicPerf    — average score grouped by question topic (across all interviews)
 *  3. difficultyDist — count of completed interviews by difficulty
 *  4. typeDist     — count of completed interviews by type
 *
 * Streak is computed in JS because "consecutive calendar days" requires
 * date arithmetic that MongoDB aggregations handle clumsily.
 */
export const getAnalytics = async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.user._id)

  // ── 1. Score trend: weekly average score over last 12 weeks ─────────────
  const twelveWeeksAgo = new Date()
  twelveWeeksAgo.setDate(twelveWeeksAgo.getDate() - 84) // 12 × 7

  const [scoreTrend, topicPerf, difficultyDist, typeDist, completedRaw] =
    await Promise.all([

      // Pipeline 1 — weekly score trend
      Interview.aggregate([
        {
          $match: {
            userId,
            status: 'completed',
            score: { $gt: 0 },
            createdAt: { $gte: twelveWeeksAgo },
          },
        },
        {
          $group: {
            _id: {
              // ISO week number + year gives unique week bucket
              week: { $isoWeek: '$createdAt' },
              year: { $isoWeekYear: '$createdAt' },
            },
            avgScore: { $avg: '$score' },
            count: { $sum: 1 },
            // Keep earliest date of the week for frontend label
            weekStart: { $min: '$createdAt' },
          },
        },
        { $sort: { weekStart: 1 } },
        {
          $project: {
            _id: 0,
            week: '$_id.week',
            year: '$_id.year',
            avgScore: { $round: ['$avgScore', 1] },
            count: 1,
            weekStart: 1,
          },
        },
      ]),

      // Pipeline 2 — topic performance (avg score per topic across all questions)
      Interview.aggregate([
        { $match: { userId, status: 'completed' } },
        { $unwind: '$questions' },
        {
          $match: {
            'questions.topic': { $exists: true, $ne: '' },
            'questions.score': { $exists: true, $gt: 0 },
          },
        },
        {
          $group: {
            _id: '$questions.topic',
            avgScore: { $avg: '$questions.score' }, // score is 0–10
            count: { $sum: 1 },
          },
        },
        { $sort: { avgScore: -1 } },
        { $limit: 8 }, // top 8 topics
        {
          $project: {
            _id: 0,
            topic: '$_id',
            // Normalise to 0–100 for consistent UI display
            score: { $round: [{ $multiply: ['$avgScore', 10] }, 1] },
            count: 1,
          },
        },
      ]),

      // Pipeline 3 — difficulty distribution
      Interview.aggregate([
        { $match: { userId, status: 'completed' } },
        { $group: { _id: '$difficulty', count: { $sum: 1 } } },
        { $project: { _id: 0, name: '$_id', value: '$count' } },
      ]),

      // Pipeline 4 — type distribution
      Interview.aggregate([
        { $match: { userId, status: 'completed' } },
        { $group: { _id: '$type', count: { $sum: 1 } } },
        { $project: { _id: 0, name: '$_id', value: '$count' } },
      ]),

      // Fetch just the completion dates for streak calculation
      Interview.find({ userId, status: 'completed' })
        .sort({ createdAt: -1 })
        .select('createdAt')
        .lean(),
    ])

  // ── Streak calculation (JS — consecutive calendar day logic) ─────────────
  let currentStreak = 0
  let longestStreak = 0

  if (completedRaw.length > 0) {
    // Deduplicate to one entry per calendar day (UTC)
    const uniqueDays = [
      ...new Set(
        completedRaw.map((i) =>
          new Date(i.createdAt).toISOString().slice(0, 10)
        )
      ),
    ].sort((a, b) => (a > b ? -1 : 1)) // newest first

    // Walk backwards from today counting consecutive days
    const today = new Date().toISOString().slice(0, 10)
    let streak = 0
    let expected = today

    for (const day of uniqueDays) {
      if (day === expected) {
        streak++
        // Move expected date one day earlier
        const d = new Date(expected)
        d.setDate(d.getDate() - 1)
        expected = d.toISOString().slice(0, 10)
      } else {
        break
      }
    }
    currentStreak = streak

    // Compute longest streak from all days (ascending)
    const ascDays = [...uniqueDays].sort()
    let run = 1
    longestStreak = 1
    for (let i = 1; i < ascDays.length; i++) {
      const prev = new Date(ascDays[i - 1])
      const curr = new Date(ascDays[i])
      const diff = (curr - prev) / 86400000
      if (diff === 1) {
        run++
        if (run > longestStreak) longestStreak = run
      } else {
        run = 1
      }
    }
  }

  // ── Summary stats (reuse aggregation already available) ──────────────────
  const [summaryStats] = await Interview.aggregate([
    { $match: { userId } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        completed: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
        },
        avgScore: {
          $avg: {
            $cond: [
              { $eq: ['$status', 'completed'] },
              '$score',
              null,
            ],
          },
        },
        bestScore: { $max: '$score' },
      },
    },
  ])

  res.status(200).json({
    success: true,
    analytics: {
      summary: {
        total: summaryStats?.total ?? 0,
        completed: summaryStats?.completed ?? 0,
        avgScore: summaryStats?.avgScore ? Math.round(summaryStats.avgScore) : 0,
        bestScore: summaryStats?.bestScore ?? 0,
        currentStreak,
        longestStreak,
      },
      scoreTrend,
      topicPerf,
      difficultyDist,
      typeDist,
    },
  })
}