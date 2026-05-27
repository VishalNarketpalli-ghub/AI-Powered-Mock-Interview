/**
 * roomController.js — Room REST API Controllers
 *
 * Three thin controllers:
 *   1. createRoom   — POST /api/rooms
 *   2. getRoom      — GET  /api/rooms/:roomId
 *   3. executeCode  — POST /api/rooms/execute (JDoodle proxy)
 *
 * ARCHITECTURE REMINDER — Why separate controller from route?
 * The controller handles HTTP request/response (req, res).
 * Business logic (e.g., if you later add room history or analytics)
 * would live in a roomService.js (same pattern as interviewService.js).
 * For Phase 5, the room logic is simple enough to live directly here.
 *
 * JDOODLE PROXY PATTERN:
 * The client sends { script, language, versionIndex, stdin } to our server.
 * Our server adds { clientId, clientSecret } from env vars and forwards to JDoodle.
 * The client NEVER sees the credentials. This is the "backend-as-proxy" pattern
 * for hiding third-party API keys from the browser — a critical security practice.
 */

import Room from '../models/Room.js'
import ApiError from '../utils/ApiError.js'
import fetch from 'node-fetch'

// ─── Helper: generate a unique 6-char room code ────────────────────────────────
/**
 * generateRoomId()
 *
 * HOW IT WORKS:
 * Math.random()           → float 0–1    e.g., 0.7234891
 * .toString(36)           → base-36 str  e.g., "0.q1mz4k"
 * .substring(2, 8)        → skip "0."   e.g., "q1mz4k"
 * .toUpperCase()          → uppercase    e.g., "Q1MZ4K"
 *
 * WHY BASE-36?
 * Base-36 uses digits 0-9 and letters a-z (36 chars total).
 * 6 base-36 chars → 36^6 = ~2.17 billion possible codes.
 * Collision probability is negligibly small for a portfolio app.
 *
 * PRODUCTION NOTE:
 * For production with millions of rooms, use crypto.randomBytes() +
 * a retry loop that checks DB uniqueness before returning.
 */
const generateRoomId = () =>
    Math.random().toString(36).substring(2, 8).toUpperCase()


// ─── Controller 1: Create Room ─────────────────────────────────────────────────
/**
 * POST /api/rooms
 *
 * Creates a new room and adds the creator as the first participant.
 *
 * Flow:
 *   1. Generate a unique 6-char room code
 *   2. Create Room document with creator as first participant
 *   3. Return { roomId } to the client
 *
 * Why return just roomId (not the full Room doc)?
 * The client only needs the code to redirect to /room/:roomId.
 * Minimising payload follows the principle of least privilege for data.
 */
export const createRoom = async (req, res) => {
    const { _id: userId, name } = req.user

    // Generate a unique code (retry on the rare collision)
    let roomId
    let attempts = 0
    while (attempts < 5) {
        const candidate = generateRoomId()
        const exists = await Room.findOne({ roomId: candidate })
        if (!exists) {
            roomId = candidate
            break
        }
        attempts++
    }

    if (!roomId) {
        throw new ApiError(500, 'Failed to generate unique room ID. Please try again.')
    }

    const room = await Room.create({
        roomId,
        createdBy: userId,
        participants: [{ userId, name }],
        status: 'waiting',
    })

    res.status(201).json({
        success: true,
        roomId: room.roomId,
        message: 'Room created successfully',
    })
}


// ─── Controller 2: Get Room ─────────────────────────────────────────────────────
/**
 * GET /api/rooms/:roomId
 *
 * Returns room metadata for validation before joining.
 * Used by the RoomLobby to confirm a room exists before navigating.
 *
 * Error cases:
 *   - 404: Room code doesn't exist (typo or stale link)
 *   - 403: Room already has 2 participants AND user isn't one of them
 *          → prevents a third person from forcing their way in
 */
export const getRoom = async (req, res) => {
    const { roomId } = req.params
    const userId = req.user._id.toString()

    const room = await Room.findOne({ roomId: roomId.toUpperCase() })
        .populate('createdBy', 'name email')

    if (!room) {
        throw new ApiError(404, `Room "${roomId.toUpperCase()}" does not exist. Check the code and try again.`)
    }

    // Check if user is already a participant (re-joining after refresh is OK)
    const isParticipant = room.participants.some(p => p.userId.toString() === userId)

    // If room is full and user is NOT already in it, reject
    if (room.participants.length >= 2 && !isParticipant) {
        throw new ApiError(403, 'This room is full. It is a 1-on-1 session.')
    }

    // If room has ended, still allow viewing (graceful handling)
    res.json({
        success: true,
        room: {
            roomId: room.roomId,
            status: room.status,
            language: room.language,
            createdBy: room.createdBy,
            participants: room.participants,
            participantCount: room.participants.length,
            createdAt: room.createdAt,
        },
    })
}


// ─── Controller 3: Execute Code (JDoodle Proxy) ────────────────────────────────
/**
 * POST /api/rooms/execute
 *
 * WHAT IS A PROXY?
 * A proxy is a server that forwards requests on behalf of a client.
 * Here, our Express server sits between the browser and JDoodle.
 *
 *   Browser → POST /api/rooms/execute (no credentials)
 *           → Express adds clientId + clientSecret from .env
 *           → POST https://api.jdoodle.com/v1/execute
 *           → Response forwarded back to browser
 *
 * WHY NOT CALL JDOODLE DIRECTLY FROM THE BROWSER?
 * The browser is a public environment. Anyone can open DevTools and
 * inspect every network request, including request headers and bodies.
 * If clientId/clientSecret were sent from the browser, ANY user could
 * steal them and exhaust your free tier quota.
 *
 * STDIN SUPPORT:
 * JDoodle's /v1/execute endpoint accepts an optional `stdin` field.
 * We pass it through from the client request body.
 * This allows programs like:
 *
 *   Python: name = input("Enter name: ")  ← reads from stdin
 *   Java:   Scanner sc = new Scanner(System.in);
 *
 * JDOODLE RESPONSE SHAPE:
 * {
 *   output: "Hello World\n",
 *   statusCode: 200,
 *   memory: "7876 KB",
 *   cpuTime: "0.07"
 * }
 *
 * RATE LIMIT AWARENESS:
 * JDoodle free tier = 200 credits/day. Each execution = 1 credit.
 * We forward their statusCode — if it's 429, tell the user the limit is hit.
 */
export const executeCode = async (req, res) => {
    const { script, language, versionIndex, stdin } = req.body

    if (!script || !language || versionIndex === undefined) {
        throw new ApiError(400, 'script, language, and versionIndex are required')
    }

    const JDOODLE_API = 'https://api.jdoodle.com/v1/execute'

    const payload = {
        clientId: process.env.JDOODLE_CLIENT_ID,
        clientSecret: process.env.JDOODLE_CLIENT_SECRET,
        script,
        language,
        versionIndex: String(versionIndex),
        ...(stdin !== undefined && { stdin }), // only include stdin if provided
    }

    const response = await fetch(JDOODLE_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    })

    const data = await response.json()

    // JDoodle may return non-200 for quota exceeded or auth errors
    if (!response.ok) {
        throw new ApiError(
            response.status,
            data?.error || 'Code execution failed. Check JDoodle quota.'
        )
    }

    res.json({
        success: true,
        output: data.output,
        statusCode: data.statusCode,
        memory: data.memory,
        cpuTime: data.cpuTime,
    })
}
