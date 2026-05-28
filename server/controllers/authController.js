/**
 * authController.js
 *
 * WHAT CHANGED FROM PHASE 3:
 * 1. Removed all try-catch blocks — express-async-errors handles this now
 * 2. Replaced `res.status(400).json(...)` with `throw new ApiError(...)`
 * 3. getMe() no longer re-queries the database — user is already on req.user
 *    (put there by the protect middleware just moments before)
 * 4. Consistent `success: true` in all responses
 *
 * WHY NO TRY-CATCH?
 * express-async-errors patches Express so that any unhandled promise rejection
 * in an async function automatically calls next(err), which flows to our
 * centralized errorHandler middleware. You get clean error propagation
 * without repetitive try-catch blocks.
 *
 * WHY throw ApiError INSTEAD OF res.status()?
 * Controller functions should not be responsible for sending error responses.
 * Their job is to run business logic. When something goes wrong, they throw
 * and let the dedicated error handler deal with the response.
 * This is the Single Responsibility Principle in action.
 */
import User from '../models/User.js'
import generateToken from '../utils/generateToken.js'
import ApiError from '../utils/ApiError.js'

// ─── Helper ───────────────────────────────────────────────────────────────────
/**
 * sendTokenCookie — Sets the JWT as an httpOnly cookie
 *
 * WHY httpOnly COOKIES INSTEAD OF localStorage?
 * - localStorage tokens can be stolen by XSS (Cross-Site Scripting) attacks.
 *   If any injected script runs on your page, it can read localStorage.
 * - httpOnly cookies cannot be read by JavaScript AT ALL — only sent by the browser.
 * - With SameSite: 'strict', the cookie is never sent on cross-site requests,
 *   which defeats CSRF (Cross-Site Request Forgery) attacks.
 *
 * This is the industry-standard approach for web authentication.
 */
const sendTokenCookie = (res, token) => {
    // If deployed on Render/Vercel, we need secure and sameSite: 'none'
    // Even if NODE_ENV isn't explicitly set to 'production' on Render
    const isProd = process.env.NODE_ENV === 'production' || 
                   (process.env.CLIENT_URL && process.env.CLIENT_URL.includes('vercel.app'));

    res.cookie('token', token, {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? 'none' : 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,  // 7 days in milliseconds
    })
}

// ─── @route  POST /api/auth/register ─────────────────────────────────────────
export const register = async (req, res) => {
    // Input validation is handled upstream by express-validator in the route file.
    // By the time we reach here, name/email/password are guaranteed to be valid.
    const { name, email, password } = req.body

    // Check for duplicate email
    const existingUser = await User.findOne({ email })
    if (existingUser) {
        throw new ApiError(400, 'Email already registered')
    }

    // Create user — password hashing happens automatically in the pre('save') hook
    const user = await User.create({ name, email, password })
    const token = generateToken(user._id)

    sendTokenCookie(res, token)

    // Return only what the frontend needs — never include password or internal fields
    res.status(201).json({
        success: true,
        token,
        user: {
            _id: user._id,
            name: user.name,
            email: user.email,
            avatar: user.avatar,
            role: user.role,
        },
    })
}

// ─── @route  POST /api/auth/login ────────────────────────────────────────────
export const login = async (req, res) => {
    const { email, password } = req.body

    // We need to explicitly select password here because schema has select: false
    const user = await User.findOne({ email }).select('+password')

    // Use a generic message — never tell the user whether the email or password was wrong.
    // Specific messages help attackers enumerate valid emails ("oh, that email exists!").
    if (!user) {
        throw new ApiError(401, 'Invalid email or password')
    }

    const isMatch = await user.comparePassword(password)
    if (!isMatch) {
        throw new ApiError(401, 'Invalid email or password')
    }

    const token = generateToken(user._id)
    sendTokenCookie(res, token)

    res.status(200).json({
        success: true,
        token,
        user: {
            _id: user._id,
            name: user.name,
            email: user.email,
            avatar: user.avatar,
            role: user.role,
        },
    })
}

// ─── @route  GET /api/auth/me ─────────────────────────────────────────────────
export const getMe = async (req, res) => {
    // req.user is already set by the protect middleware — no need to query DB again.
    // protect() already did: req.user = await User.findById(decoded.id).select('-password')
    // Querying DB again here was a redundant round-trip — fixed!
    res.status(200).json({
        success: true,
        user: req.user,
    })
}

// ─── @route  POST /api/auth/logout ───────────────────────────────────────────
export const logout = (req, res) => {
    const isProd = process.env.NODE_ENV === 'production' || 
                   (process.env.CLIENT_URL && process.env.CLIENT_URL.includes('vercel.app'));

    // Overwrite the cookie with an empty value and an expired date
    // The browser immediately removes cookies that are past their expiry
    res.cookie('token', '', {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? 'none' : 'strict',
        expires: new Date(0),
    })
    res.status(200).json({ success: true, message: 'Logged out successfully' })
}