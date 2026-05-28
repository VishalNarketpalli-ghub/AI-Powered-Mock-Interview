/**
 * authMiddleware.js — protect
 *
 * WHAT CHANGED FROM PHASE 3:
 * Removed the try/catch block and inline res.status() calls.
 * Now throws ApiError instead — which flows to the centralized errorMiddleware.
 *
 * WHY THIS MATTERS:
 * In Phase 3, this middleware had its own error responses:
 *   res.status(401).json({ message: 'Not authorized, no token' })
 *
 * That bypasses the centralized error handler entirely. It means:
 *   - Error responses have a different shape than the rest of the API
 *   - No stack trace in development
 *   - Can't hook into error logging or monitoring later
 *
 * By throwing ApiError and letting express-async-errors catch it,
 * ALL errors — auth, validation, AI, DB — now go through one path.
 * This is a key principle of clean Express architecture.
 *
 * HOW express-async-errors WORKS HERE:
 * Because we imported 'express-async-errors' at the top of index.js,
 * any async function used as Express middleware is automatically wrapped.
 * An uncaught throw inside an async middleware becomes next(err),
 * which flows to errorMiddleware.
 *
 * WHAT protect DOES:
 * 1. Reads the JWT from the httpOnly cookie (not Authorization header)
 * 2. Verifies it with JWT_SECRET
 * 3. Loads the user from MongoDB (excluding password)
 * 4. Attaches req.user so downstream controllers can use it
 */
import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import ApiError from '../utils/ApiError.js'

const protect = async (req, res, next) => {
  // Read the token from the httpOnly cookie OR authorization header
  // Mobile browsers block third-party cookies, so the frontend will send it in the header
  let token = req.cookies.token

  if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1]
  }

  if (!token) {
    throw new ApiError(401, 'Not authorized — no token provided')
  }

  // jwt.verify throws JsonWebTokenError or TokenExpiredError if invalid
  // Those are caught by errorMiddleware and translated to clean 401 responses
  const decoded = jwt.verify(token, process.env.JWT_SECRET)

  // Load fresh user from DB — this ensures deleted/banned users can't still auth
  // .select('-password') excludes the hashed password from req.user
  req.user = await User.findById(decoded.id).select('-password')

  if (!req.user) {
    throw new ApiError(401, 'User belonging to this token no longer exists')
  }

  next()
}

export default protect