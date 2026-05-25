/**
 * validate — express-validator Result Checker Middleware
 *
 * HOW express-validator WORKS (Two-Step Pattern):
 *
 * Step 1: Define validation rules as middleware in your route file.
 *         These run BEFORE your controller and mark errors but do NOT stop the request.
 *
 *   Example:
 *     body('email').isEmail().withMessage('Invalid email')
 *     body('password').isLength({ min: 6 }).withMessage('Too short')
 *
 * Step 2: Check if any errors were found using validationResult(req).
 *         If there are errors, you reject the request here.
 *         If no errors, call next() to pass control to the controller.
 *
 * THIS FILE is Step 2 — it's a reusable middleware that performs the check.
 * Instead of calling validationResult(req) in every controller, we do it once here.
 *
 * WHY VALIDATE AT THE ROUTE LEVEL (not controller level)?
 * The controller should trust that the data is already valid by the time it runs.
 * This is the "fail fast" principle — reject bad input as early as possible.
 * This keeps controllers focused on business logic, not input checking.
 *
 * USAGE in route files:
 *   router.post('/register', [
 *     body('email').isEmail(),
 *     body('password').isLength({ min: 6 })
 *   ], validate, register)
 *
 * The array of validators runs → then validate runs → then register runs (if valid)
 */
import { validationResult } from 'express-validator'
import ApiError from '../utils/ApiError.js'

const validate = (req, res, next) => {
  const errors = validationResult(req)

  if (!errors.isEmpty()) {
    // Collect all error messages from all failing fields into a single string
    // errors.array() returns: [{ field: 'email', msg: 'Invalid email' }, ...]
    const messages = errors
      .array()
      .map((e) => e.msg)
      .join(', ')

    // Throw an ApiError — this flows to our centralized error handler
    // The controller never runs if there are validation errors
    throw new ApiError(400, messages)
  }

  next()
}

export default validate
