/**
 * ApiError — Custom Error Class
 *
 * WHY THIS EXISTS:
 * Node's built-in Error class only carries a `message` and a `stack`.
 * It has no concept of HTTP status codes, which means your error handler
 * has no way to distinguish a "400 Bad Request" from a "500 Server Error".
 *
 * By extending Error, we create a class that carries:
 *  - statusCode  → what HTTP status to send
 *  - message     → what to show the client
 *  - isOperational → flag to distinguish "expected" errors (wrong input, not found)
 *                    from "unexpected" errors (bugs, crashes)
 *
 * INDUSTRY USAGE:
 * Every mature Express/Node API has something like this.
 * Libraries like Boom (hapi), http-errors, etc. do the same thing.
 * We build our own so you understand the concept from scratch.
 *
 * USAGE:
 *   throw new ApiError(400, 'Email already registered')
 *   throw new ApiError(404, 'Interview not found')
 *   throw new ApiError(401, 'Not authorized')
 */
class ApiError extends Error {
  constructor(statusCode, message) {
    // Call the parent Error constructor — this sets this.message
    super(message)

    this.statusCode = statusCode
    this.isOperational = true  // marks this as an "expected" error

    // Captures the stack trace, excluding this constructor from it
    // This makes stack traces cleaner and easier to debug
    Error.captureStackTrace(this, this.constructor)
  }
}

export default ApiError
