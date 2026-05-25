/**
 * Centralized Error Handler Middleware
 *
 * WHY THIS EXISTS:
 * Without this, every controller needs its own try-catch that independently
 * decides what status code and message to send. That means:
 *   - Repetitive boilerplate in every function
 *   - Inconsistent error response shapes
 *   - Leaking raw error.message to clients (can expose DB names, file paths)
 *
 * With this, ALL errors — whether thrown manually (throw new ApiError(...))
 * or thrown by Express async failures — funnel through ONE place.
 *
 * HOW EXPRESS ERROR MIDDLEWARE WORKS:
 * Express recognizes an error-handling middleware by its 4 parameters: (err, req, res, next).
 * It MUST have exactly 4 parameters, even if you don't use `next`.
 * Express only invokes this middleware when:
 *   1. next(err) is called — traditional error passing
 *   2. A sync throw happens inside a middleware
 *   3. express-async-errors patches async handlers to call next(err) automatically
 *
 * IMPORTANT: This middleware must be registered AFTER all routes in index.js.
 * Express processes middleware top-to-bottom, so any route that throws will
 * "fall through" to this at the bottom.
 *
 * OPERATIONAL vs PROGRAMMING ERRORS:
 * - Operational: Expected errors. User sent bad input, resource not found, auth failed.
 *                We show these to the client. (isOperational = true in ApiError)
 * - Programming: Unexpected bugs. Null reference, DB connection drop, logic errors.
 *                We hide these from the client for security, log them internally.
 */
const errorHandler = (err, req, res, next) => {
  // Default to 500 if no statusCode was set
  let statusCode = err.statusCode || 500
  let message = err.message || 'Internal Server Error'

  // Handle Mongoose CastError (e.g., invalid MongoDB ObjectId in URL)
  // Example: GET /api/interviews/not-a-valid-id → CastError
  if (err.name === 'CastError') {
    statusCode = 400
    message = `Invalid ${err.path}: ${err.value}`
  }

  // Handle Mongoose Duplicate Key Error (code 11000)
  // Example: trying to register with an email that already exists in DB
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0]
    statusCode = 400
    message = `${field} already exists`
  }

  // Handle Mongoose Validation Errors (schema-level validation failure)
  if (err.name === 'ValidationError') {
    statusCode = 400
    message = Object.values(err.errors).map((e) => e.message).join(', ')
  }

  // Handle JWT-specific errors from jsonwebtoken library
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401
    message = 'Invalid token'
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401
    message = 'Token expired, please log in again'
  }

  // Send the final error response
  res.status(statusCode).json({
    success: false,
    message,
    // Only include stack trace in development — never in production!
    // Stack traces expose your file structure and internal logic to attackers.
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  })
}

export default errorHandler
