/**
 * sockets/index.js — Socket.IO Event Handler Registry
 *
 * ════════════════════════════════════════════════════════════
 * WHAT IS SOCKET.IO?
 * ════════════════════════════════════════════════════════════
 *
 * HTTP is a request-response protocol — the client always initiates.
 * This makes it impossible for the server to "push" data to the client
 * without the client asking first.
 *
 * Socket.IO builds on top of WebSocket (a browser-native protocol) to
 * create a persistent two-way connection. Once established:
 *   - Server can push to client at any time (no polling needed)
 *   - Client can emit events to server at any time
 *   - Both sides can listen to named events
 *
 * SOCKET.IO CONCEPTS:
 *
 *   socket       — represents ONE connected client (one tab/browser)
 *   io           — represents the entire server (all connected clients)
 *   room         — a named group of sockets (we use roomId as the group name)
 *   socket.join('XK92TZ')         → subscribe this socket to room "XK92TZ"
 *   socket.to('XK92TZ').emit()    → send event to everyone in room EXCEPT sender
 *   io.to('XK92TZ').emit()        → send event to everyone in room INCLUDING sender
 *
 * ════════════════════════════════════════════════════════════
 * WHAT IS WEBRTC?
 * ════════════════════════════════════════════════════════════
 *
 * WebRTC (Web Real-Time Communication) is a browser API for peer-to-peer
 * audio/video/data without going through a server.
 *
 * WHY PEER-TO-PEER?
 *   - Video/audio data is huge (megabits per second)
 *   - Routing it through a server would be expensive and slow
 *   - P2P is faster (lower latency) and cheaper (no bandwidth cost for media)
 *
 * THE PROBLEM — NAT Traversal:
 *   Both users are usually behind NAT (Network Address Translation) — a router
 *   that maps their private IP (e.g., 192.168.1.5) to a public IP.
 *   The two browsers don't know each other's public IPs.
 *
 * THE SOLUTION — STUN Servers:
 *   A STUN (Session Traversal Utilities for NAT) server is a public server
 *   that tells each peer "your public IP:port is X". Both peers discover
 *   their public addresses, then exchange them via the signaling server.
 *
 * THE SOLUTION — Signaling:
 *   "Signaling" = the process of exchanging connection metadata (offers,
 *   answers, ICE candidates) before the P2P connection is established.
 *   Our Socket.IO server is the signaling channel — it relays these messages.
 *   After the connection is set up, the server is no longer involved in media.
 *
 * WEBRTC HANDSHAKE SEQUENCE:
 *
 *   Peer A (caller)                Server               Peer B (callee)
 *   ─────────────────              ──────               ──────────────────
 *   getUserMedia()                                      getUserMedia()
 *   createOffer()                                       
 *   setLocalDescription(offer)                          
 *       ──── emit webrtc:offer ──► relay ──────────────►
 *                                                       setRemoteDescription(offer)
 *                                                       createAnswer()
 *                                                       setLocalDescription(answer)
 *                                  ◄── relay ◄─── emit webrtc:answer ───
 *   setRemoteDescription(answer)
 *
 *   [ICE candidates exchanged both ways simultaneously via socket]
 *
 *   ═══════ P2P connection established — video/audio flows directly ═══════
 *
 * TURN SERVERS (Future Improvement):
 *   STUN works when at least one peer can accept inbound connections.
 *   In some corporate networks, symmetric NAT blocks STUN entirely.
 *   In those cases, a TURN (Traversal Using Relays around NAT) server
 *   acts as a relay — media flows through it.
 *   TURN is expensive (you pay for bandwidth) — services like Twilio NTS
 *   or Metered.ca offer free/cheap TURN tiers.
 *   For a portfolio project on home networks, STUN is sufficient.
 *
 * ════════════════════════════════════════════════════════════
 * OUR SOCKET.IO EVENT PROTOCOL
 * ════════════════════════════════════════════════════════════
 *
 *   CLIENT → SERVER:
 *     room:join          { roomId, user: { _id, name } }
 *     room:leave         { roomId }
 *     webrtc:offer       { offer, to, roomId }
 *     webrtc:answer      { answer, to, roomId }
 *     webrtc:ice-candidate  { candidate, to, roomId }
 *     code:change        { roomId, code }
 *     code:language      { roomId, language, versionIndex }
 *     chat:message       { roomId, text, sender }
 *
 *   SERVER → CLIENT:
 *     room:user-joined   { user: { _id, name }, participantCount, socketId }
 *     room:user-left     { user: { _id, name }, participantCount }
 *     webrtc:offer       { offer, from }
 *     webrtc:answer      { answer, from }
 *     webrtc:ice-candidate { candidate, from }
 *     code:update        { code }
 *     code:language      { language, versionIndex }
 *     chat:message       { sender, text, timestamp }
 */

import Room from '../models/Room.js'

export default function initSockets(io) {
    /**
     * socketUserMap — maps socket.id → { userId, name, roomId }
     *
     * WHY DO WE NEED THIS?
     * When a socket disconnects unexpectedly (browser closed, network dropped),
     * the 'disconnect' event fires but gives us no info about WHICH room the user
     * was in. We store this mapping so we can look up their room and broadcast
     * a "user left" event to the other participant.
     *
     * WHY IN-MEMORY (not database)?
     * Socket connections are transient — they only live as long as the server runs.
     * Storing them in-memory is fine for a single-server setup.
     *
     * PRODUCTION SCALING NOTE:
     * With multiple server instances (horizontal scaling), a user on Server 1
     * and a user on Server 2 would be in different Socket.IO instances and
     * can't reach each other. The solution is Socket.IO Redis Adapter, which
     * uses Redis pub/sub to bridge events across servers.
     */
    const socketUserMap = new Map()

    io.on('connection', (socket) => {
        console.log(`[Socket] Connected: ${socket.id}`)

        // ── room:join ──────────────────────────────────────────────────────────
        /**
         * Fired when a user navigates to /room/:roomId
         *
         * Steps:
         * 1. socket.join(roomId) — subscribe to Socket.IO room
         * 2. Update Room doc in DB (add participant if new)
         * 3. Store socket→user mapping
         * 4. Broadcast to other user that someone joined
         * 5. Emit back to joiner with current participant count (for UI display)
         */
        socket.on('room:join', async ({ roomId, user }) => {
            try {
                socket.join(roomId)

                // Track this socket's identity
                socketUserMap.set(socket.id, { userId: user._id, name: user.name, roomId })

                // Update DB: add as participant if not already in list
                const room = await Room.findOne({ roomId })
                if (room) {
                    const alreadyIn = room.participants.some(
                        (p) => p.userId.toString() === user._id.toString()
                    )
                    if (!alreadyIn && room.participants.length < 2) {
                        room.participants.push({ userId: user._id, name: user.name })
                    }
                    if (room.participants.length === 2) {
                        room.status = 'active'
                    }
                    await room.save()
                }

                // Tell OTHERS in the room someone joined (they'll initiate WebRTC offer)
                socket.to(roomId).emit('room:user-joined', {
                    user: { _id: user._id, name: user.name },
                    socketId: socket.id,
                })

                /**
                 * Tell the JOINER about peers who are already in the room.
                 * Also ask each existing peer to push their current code to the
                 * new joiner so the joiner always starts with up-to-date code.
                 */
                const existingPeers = []
                for (const [sockId, info] of socketUserMap.entries()) {
                    if (info.roomId === roomId && sockId !== socket.id) {
                        existingPeers.push({
                            socketId: sockId,
                            name: info.name,
                            _id: info.userId,
                        })
                    }
                }
                if (existingPeers.length > 0) {
                    socket.emit('room:existing-peers', { peers: existingPeers })
                    console.log(`[Socket] Sent ${existingPeers.length} existing peer(s) to ${user.name}`)

                    // Ask each existing peer to send their current code AND language to the new joiner
                    for (const peer of existingPeers) {
                        io.to(peer.socketId).emit('code:request', { targetSocketId: socket.id })
                        io.to(peer.socketId).emit('lang:request', { targetSocketId: socket.id })
                    }
                }

                console.log(`[Socket] ${user.name} joined room ${roomId}`)
            } catch (err) {
                console.error('[Socket] room:join error:', err.message)
                socket.emit('room:error', { message: 'Failed to join room' })
            }
        })

        // ── room:leave ─────────────────────────────────────────────────────────
        socket.on('room:leave', async ({ roomId }) => {
            await handleLeave(socket, roomId)
        })

        // ── WebRTC Signaling ───────────────────────────────────────────────────
        /**
         * RELAY PATTERN:
         * Our server is a "dumb pipe" — it forwards signaling messages
         * without understanding or modifying them.
         *
         * The `to` field contains the target socket.id of the other peer.
         * We use io.to(socketId) to target a specific socket (not a room).
         *
         * WHY INCLUDE `from`?
         * The receiving peer needs to know WHO sent the offer/answer/candidate
         * so it can reply back to the right socket.
         */
        socket.on('webrtc:offer', ({ offer, to, roomId }) => {
            console.log(`[WebRTC] Offer from ${socket.id} → ${to}`)
            io.to(to).emit('webrtc:offer', { offer, from: socket.id })
        })

        socket.on('webrtc:answer', ({ answer, to }) => {
            console.log(`[WebRTC] Answer from ${socket.id} → ${to}`)
            io.to(to).emit('webrtc:answer', { answer, from: socket.id })
        })

        socket.on('webrtc:ice-candidate', ({ candidate, to }) => {
            io.to(to).emit('webrtc:ice-candidate', { candidate, from: socket.id })
        })

        // ── Code sync ──────────────────────────────────────────────────────────
        /**
         * WHY BROADCAST CODE CHANGES VIA SOCKET?
         *
         * We could use a CRDT (Conflict-free Replicated Data Type) like Yjs or
         * Automerge for operational-transform-style collaborative editing.
         * That's the approach used by production tools like Google Docs.
         *
         * For Phase 5, we use simpler "last-writer-wins" approach:
         * - User A types → emit full code string to server → broadcast to B
         * - No conflict resolution needed (1-on-1, typically one "driver" at a time)
         * - Simple, fast, sufficient for interview practice
         *
         * FUTURE IMPROVEMENT:
         * Integrate Yjs (Y.Doc + y-monaco) for true real-time collaborative editing
         * with proper cursor position tracking and conflict resolution.
         */
        socket.on('code:change', ({ roomId, code }) => {
            socket.to(roomId).emit('code:update', { code })
        })

        /**
         * code:sync — point-to-point code push when a new joiner arrives
         * The existing peer calls emitCodeSync(code, targetSocketId).
         * We relay it only to that specific socket (not the whole room).
         */
        socket.on('code:sync', ({ code, targetSocketId }) => {
            io.to(targetSocketId).emit('code:sync', { code })
        })

        /**
         * lang:sync — point-to-point language push when a new joiner arrives.
         * The existing peer calls emitLangSync(language, versionIndex, targetSocketId).
         * We relay it only to that specific socket so only the new joiner is updated.
         */
        socket.on('lang:sync', ({ language, versionIndex, targetSocketId }) => {
            io.to(targetSocketId).emit('lang:sync', { language, versionIndex })
        })

        socket.on('code:language', ({ roomId, language, versionIndex }) => {
            // Persist language change in DB for session restore
            Room.findOneAndUpdate({ roomId }, { language }).catch(console.error)
            socket.to(roomId).emit('code:language', { language, versionIndex })
        })

        // ── Chat ───────────────────────────────────────────────────────────────
        /**
         * WHY NOT PERSIST CHAT MESSAGES?
         * Chat messages are ephemeral — they only exist during the session.
         * Persisting them adds a Message model, DB writes on every message,
         * and a fetch-on-join to restore history. That complexity isn't
         * worth it for Phase 5.
         *
         * FUTURE IMPROVEMENT: Store messages in a Message collection,
         * fetch last N messages on room:join, and display chat history.
         */
        socket.on('chat:message', ({ roomId, text, sender }) => {
            const timestamp = new Date().toISOString()
            // Broadcast to everyone in room INCLUDING sender (for their own UI update)
            io.to(roomId).emit('chat:message', { sender, text, timestamp })
        })

        // ── Code execution output broadcast ────────────────────────────────────
        /**
         * code:output — Share execution results with the other participant
         *
         * When User A clicks Run:
         *   1. A's browser calls JDoodle API (via our proxy)
         *   2. A gets the result
         *   3. A emits code:output to us
         *   4. We broadcast it to B
         *   5. B's output panel updates automatically
         *
         * WHY NOT LET BOTH SIDES CALL JDOODLE INDEPENDENTLY?
         *   - Wastes 2 credits per run (we only have 200/day free)
         *   - Results might differ if code changed between clicks
         *   - One authoritative result is simpler and correct
         */
        socket.on('code:output', ({ roomId, result }) => {
            socket.to(roomId).emit('code:output', { result })
        })

        socket.on('code:run-start', ({ roomId }) => {
            socket.to(roomId).emit('code:run-start')
        })

        socket.on('cursor:move', ({ roomId, position }) => {
            const info = socketUserMap.get(socket.id)
            if (info) {
                socket.to(roomId).emit('cursor:update', {
                    socketId: socket.id,
                    userName: info.name,
                    position,
                })
            }
        })

        // ── disconnect ─────────────────────────────────────────────────────────
        /**
         * The 'disconnect' event fires automatically when:
         *   - User closes the browser tab
         *   - User's internet drops
         *   - User calls socket.disconnect()
         *
         * We look up which room this socket was in from our socketUserMap
         * and broadcast a departure notice to the remaining participant.
         */
        socket.on('disconnect', async () => {
            const info = socketUserMap.get(socket.id)
            if (info) {
                await handleLeave(socket, info.roomId, info)
            }
            socketUserMap.delete(socket.id)
            console.log(`[Socket] Disconnected: ${socket.id}`)
        })
    })

    // ── Shared leave logic ─────────────────────────────────────────────────────
    async function handleLeave(socket, roomId, userInfo = null) {
        const info = userInfo || socketUserMap.get(socket.id)
        if (!info) return

        // Prevent double leaving by removing the socket from the map immediately
        socketUserMap.delete(socket.id)

        socket.leave(roomId)

        try {
            // Mark room as ended in DB
            await Room.findOneAndUpdate({ roomId }, { status: 'ended' })
        } catch (err) {
            console.error('[Socket] handleLeave DB error:', err.message)
        }

        // Notify other participants
        socket.to(roomId).emit('room:user-left', {
            user: { _id: info.userId, name: info.name },
            socketId: socket.id,
        })

        console.log(`[Socket] ${info.name} left room ${roomId}`)
    }
}
