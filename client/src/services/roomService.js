/**
 * roomService.js — API calls for Practice Rooms
 *
 * Three functions:
 *   createRoom()              → POST /api/rooms
 *   getRoom(roomId)           → GET  /api/rooms/:roomId
 *   executeCode(payload)      → POST /api/rooms/execute
 *
 * WHY PROXY THROUGH OUR SERVER INSTEAD OF CALLING JDOODLE DIRECTLY?
 * See roomController.js for a full explanation.
 * Short version: JDoodle credentials must stay server-side. The browser
 * is a public environment — DevTools exposes every network request.
 */

import api from './api'

/**
 * createRoom — Create a new practice room
 * Returns { roomId } — the 6-char code to share with the other user
 */
export const createRoom = async () => {
    const { data } = await api.post('/api/rooms')
    return data // { success, roomId, message }
}

/**
 * getRoom — Validate and fetch room metadata before joining
 * Used by RoomLobby to confirm the room exists before navigating.
 *
 * @param {string} roomId - the 6-char room code (case-insensitive)
 */
export const getRoom = async (roomId) => {
    const { data } = await api.get(`/api/rooms/${roomId.toUpperCase()}`)
    return data.room // { roomId, status, language, participants, ... }
}

/**
 * executeCode — Run code via our server-side JDoodle proxy
 *
 * @param {object} payload
 * @param {string} payload.script       - the source code to execute
 * @param {string} payload.language     - JDoodle language code (e.g., 'nodejs', 'python3')
 * @param {string} payload.versionIndex - JDoodle version index (e.g., '4')
 * @param {string} [payload.stdin]      - optional stdin input for the program
 *
 * Returns { output, statusCode, memory, cpuTime }
 *
 * JDOODLE LANGUAGE CODES:
 * ┌──────────────────────┬──────────────┬──────────────┐
 * │ Language             │ code         │ versionIndex │
 * ├──────────────────────┼──────────────┼──────────────┤
 * │ JavaScript (Node.js) │ nodejs       │ 4            │
 * │ Python 3             │ python3      │ 4            │
 * │ Java                 │ java         │ 4            │
 * │ C++ 17               │ cpp17        │ 1            │
 * │ C                    │ c            │ 5            │
 * │ TypeScript           │ typescript   │ 1            │
 * │ Go                   │ go           │ 4            │
 * │ Rust                 │ rust         │ 4            │
 * │ Ruby                 │ ruby         │ 4            │
 * └──────────────────────┴──────────────┴──────────────┘
 *
 * FREE TIER:
 * 200 credits/day. 1 execution = 1 credit.
 * Check usage at: https://www.jdoodle.com/compiler-api#
 */
export const executeCode = async ({ script, language, versionIndex, stdin }) => {
    const { data } = await api.post('/api/rooms/execute', {
        script,
        language,
        versionIndex,
        ...(stdin !== undefined && { stdin }),
    })
    return data // { success, output, statusCode, memory, cpuTime }
}
