/**
 * index.js — Server Entry Point
 *
 * The order of middleware registration matters in Express.
 * Express processes requests top-to-bottom through your middleware chain.
 *
 * ORDER:
 * 1. import 'express-async-errors'  ← MUST be first so it patches Express before routes load
 * 2. Security middleware (helmet, cors, rate limiter)
 * 3. Utility middleware (morgan, json parser, cookie parser)
 * 4. Routes
 * 5. 404 handler (catches any route not matched above)
 * 6. Error handler (catches all errors thrown in routes/controllers)
 *
 * WHY express-async-errors MUST BE FIRST:
 * It monkey-patches Express's internal routing to wrap async functions.
 * If you import it after routes, those routes are already bound and won't be patched.
 */

// MUST be imported before everything else — patches Express's async handling
import 'express-async-errors'

import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import morgan from 'morgan'
import { createServer } from 'http'
import { Server } from 'socket.io'

import connectDB from './config/db.js'
import authRoutes from './routes/authRoutes.js'
import userRoutes from './routes/userRoutes.js'
import interviewRoutes from './routes/interviewRoutes.js'
import resumeRoutes from './routes/resumeRoutes.js'
import roomRoutes from './routes/roomRoutes.js'
import initSockets from './sockets/index.js'
import errorHandler from './middleware/errorMiddleware.js'

dotenv.config()
connectDB()

const app = express()
app.set('trust proxy', 1)
const httpServer = createServer(app)

// ─── Socket.IO ────────────────────────────────────────────────────────────────
const io = new Server(httpServer, {
    cors: {
        origin: [process.env.CLIENT_URL],
        methods: ['GET', 'POST'],
        credentials: true,
    },
})

// ─── Security Middleware ───────────────────────────────────────────────────────
/**
 * helmet() automatically sets ~15 HTTP security headers, including:
 *   - X-Content-Type-Options: nosniff      → prevents MIME-type sniffing attacks
 *   - X-Frame-Options: DENY               → prevents clickjacking
 *   - Strict-Transport-Security           → forces HTTPS in browsers (prod only)
 *   - X-XSS-Protection                   → enables browser XSS filter
 *   - Content-Security-Policy            → controls what resources can be loaded
 *   - Removes X-Powered-By: Express      → hides your tech stack from attackers
 */
app.use(helmet())

app.use(
    cors({
        origin: process.env.CLIENT_URL || 'http://localhost:5173',
        credentials: true, // required for cookies to be sent cross-origin
    })
)

// ─── Logging Middleware ────────────────────────────────────────────────────────
/**
 * morgan logs every HTTP request in development.
 * 'dev' format: "GET /api/auth/me 200 12ms"
 * 'combined' format: Apache-style logs for production log aggregation
 * Only log in development — production uses external logging services (Datadog, etc.)
 */
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'))
}

// ─── Body & Cookie Parsing ────────────────────────────────────────────────────
app.use(express.json())           // parses application/json request bodies
app.use(cookieParser())           // parses cookies from Cookie header into req.cookies

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes)
app.use('/api/user', userRoutes)
app.use('/api/interviews', interviewRoutes)
app.use('/api/resume', resumeRoutes)
app.use('/api/rooms', roomRoutes)

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
    res.json({ message: 'Interview Platform API is running', env: process.env.NODE_ENV })
})

// ─── Socket.IO ────────────────────────────────────────────────────────────────
// Phase 5: All socket event handlers are managed in sockets/index.js
// initSockets(io) registers all room:join, webrtc:*, code:*, chat:* events
initSockets(io)

// ─── 404 Handler ──────────────────────────────────────────────────────────────
// This runs if NO route above matched the request URL.
// Must be AFTER all routes but BEFORE the error handler.
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route ${req.method} ${req.url} not found`,
    })
})

// ─── Centralized Error Handler ─────────────────────────────────────────────────
// MUST be last. Express identifies error handlers by the 4-parameter signature.
// Any error thrown anywhere in the app flows here.
app.use(errorHandler)

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000
httpServer.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`)
})