/**
 * useSocket.js — Socket.IO lifecycle management hook
 *
 * ════════════════════════════════════════════════════════
 * WHAT THIS HOOK DOES
 * ════════════════════════════════════════════════════════
 *
 * This hook encapsulates everything Socket.IO related for a room:
 *   1. Creates and connects the socket when the component mounts
 *   2. Emits room:join to subscribe to the room's channel
 *   3. Listens for incoming events (chat, user join/leave, code sync, WebRTC)
 *   4. Provides functions to emit events
 *   5. Cleans up (disconnects socket) when the component unmounts
 *
 * WHY A HOOK INSTEAD OF A COMPONENT?
 * Hooks let you extract stateful logic that doesn't render UI.
 * The socket connection has no visual representation — it's pure logic.
 * Putting it in a hook makes Room.jsx cleaner and lets us reuse the
 * socket logic independently of the UI.
 *
 * WHY useRef FOR THE SOCKET?
 * socket.io-client connections must be stable references — we don't
 * want to reconnect on every render. useRef persists a value across
 * renders without causing re-renders when changed. useState would
 * cause an infinite re-render loop here.
 *
 * CLEANUP — WHY IT MATTERS:
 * If we don't disconnect the socket in the cleanup function, it lingers
 * open after the component unmounts (e.g., user navigates away). This
 * causes memory leaks and ghost event listeners that fire on stale state.
 *
 * ════════════════════════════════════════════════════════
 * USAGE
 * ════════════════════════════════════════════════════════
 *
 * const {
 *   socket,
 *   isConnected,
 *   peers,        // [{ socketId, name }] - other users in room
 *   messages,     // chat messages
 *   remoteCode,   // latest code from the other user
 *   remoteLang,   // language switch from the other user
 *   sendMessage,
 *   emitCodeChange,
 *   emitLanguageChange,
 * } = useSocket(roomId, user)
 */

import { useEffect, useRef, useState, useCallback } from 'react'
import { io } from 'socket.io-client'

// ─── Language config ───────────────────────────────────────────────────────────
/**
 * SUPPORTED_LANGUAGES maps our UI display options to:
 *   - label:        displayed in the language dropdown
 *   - jdoodle:      language code sent to JDoodle API
 *   - versionIndex: which compiler version to use (check JDoodle docs for updates)
 *   - monaco:       Monaco Editor syntax highlighting ID
 *
 * HOW TO ADD A NEW LANGUAGE:
 * 1. Find the language code and versionIndex at https://www.jdoodle.com/compiler-api
 * 2. Find the Monaco language ID at https://microsoft.github.io/monaco-editor/
 * 3. Add an entry here
 * 4. Add it to the validation whitelist in server/routes/roomRoutes.js
 */
export const SUPPORTED_LANGUAGES = [
    { label: 'JavaScript', jdoodle: 'nodejs',      versionIndex: '4', monaco: 'javascript' },
    { label: 'Python 3',   jdoodle: 'python3',     versionIndex: '4', monaco: 'python'     },
    { label: 'Java',       jdoodle: 'java',         versionIndex: '4', monaco: 'java'       },
    { label: 'C++ 17',     jdoodle: 'cpp17',        versionIndex: '1', monaco: 'cpp'        },
    { label: 'C',          jdoodle: 'c',            versionIndex: '5', monaco: 'c'          },
    { label: 'TypeScript', jdoodle: 'typescript',   versionIndex: '1', monaco: 'typescript' },
    { label: 'Go',         jdoodle: 'go',           versionIndex: '4', monaco: 'go'         },
    { label: 'Rust',       jdoodle: 'rust',         versionIndex: '4', monaco: 'rust'       },
    { label: 'Ruby',       jdoodle: 'ruby',         versionIndex: '4', monaco: 'ruby'       },
]

export default function useSocket(roomId, user, options = {}) {
    const socketRef = useRef(null)
    const [isConnected, setIsConnected] = useState(false)

    // Peers in the room (other users, not self)
    const [peers, setPeers] = useState([])

    // Chat messages array: [{ sender, text, timestamp }]
    const [messages, setMessages] = useState([])

    // Remote code sync state
    const [remoteCode, setRemoteCode] = useState(null)
    const [remoteLang, setRemoteLang] = useState(null)

    // Remote execution state
    const [remoteRunning, setRemoteRunning] = useState(false)
    const [remoteOutput, setRemoteOutput] = useState(null)

    // Incoming WebRTC signals — consumed by useWebRTC
    const [incomingOffer, setIncomingOffer] = useState(null)
    const [incomingAnswer, setIncomingAnswer] = useState(null)
    const [incomingIce, setIncomingIce] = useState(null)

    // ── Connect on mount ─────────────────────────────────────────────────────
    useEffect(() => {
        if (!roomId || !user) return

        /**
         * io(url, options) — create a Socket.IO connection
         *
         * autoConnect: false — we call socket.connect() manually after setting
         *   up event listeners. This prevents missing events that fire before
         *   listeners are registered.
         *
         * withCredentials: true — needed to send the httpOnly JWT cookie
         *   cross-origin (same as our Axios config).
         */
        const socket = io(import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000', {
            withCredentials: true,
            autoConnect: false,
        })

        socketRef.current = socket

        // ── Connect/Disconnect events ─────────────────────────────────────────
        socket.on('connect', () => {
            console.log('[Socket] Connected:', socket.id)
            setIsConnected(true)

            // Join the room channel immediately after connecting
            socket.emit('room:join', {
                roomId,
                user: { _id: user._id, name: user.name },
            })
        })

        socket.on('disconnect', (reason) => {
            console.log('[Socket] Disconnected:', reason)
            setIsConnected(false)
        })

        socket.on('connect_error', (err) => {
            console.error('[Socket] Connection error:', err.message)
        })

        // ── Presence events ───────────────────────────────────────────────────
        socket.on('room:user-joined', ({ user: joinedUser, socketId }) => {
            console.log('[Socket] User joined:', joinedUser.name)
            setPeers(prev => {
                // Avoid duplicates if the event fires multiple times
                if (prev.find(p => p.socketId === socketId)) return prev
                return [...prev, { socketId, name: joinedUser.name, _id: joinedUser._id, shouldInitiate: true }]
            })
            if (options.onUserJoined) options.onUserJoined(joinedUser.name)
        })

        socket.on('room:existing-peers', ({ peers: existingPeers }) => {
            console.log('[Socket] Existing peers received:', existingPeers)
            setPeers(existingPeers.map(p => ({
                socketId: p.socketId,
                name: p.name,
                _id: p._id,
                shouldInitiate: false
            })))
        })

        socket.on('room:user-left', ({ user: leftUser, socketId }) => {
            console.log('[Socket] User left:', leftUser.name)
            setPeers(prev => prev.filter(p => p._id !== leftUser._id))
            if (options.onUserLeft) options.onUserLeft(leftUser.name)
            if (options.onCursorLeave && socketId) {
                options.onCursorLeave(socketId)
            }
        })

        // Existing peer receives this when a new user joins — push current code to them
        socket.on('code:request', ({ targetSocketId }) => {
            if (options.onCodeRequest) options.onCodeRequest(targetSocketId)
        })

        // Existing peer receives this when a new user joins — push current language to them
        socket.on('lang:request', ({ targetSocketId }) => {
            if (options.onLangRequest) options.onLangRequest(targetSocketId)
        })

        // New joiner receives this with the existing peer's current code
        socket.on('code:sync', ({ code }) => {
            if (options.onCodeSync) options.onCodeSync(code)
        })

        // New joiner receives this with the existing peer's current language
        socket.on('lang:sync', ({ language, versionIndex }) => {
            if (options.onLangSync) options.onLangSync({ language, versionIndex })
        })

        socket.on('cursor:update', ({ socketId, userName, position }) => {
            if (options.onCursorUpdate) {
                options.onCursorUpdate({ socketId, userName, position })
            }
        })

        socket.on('room:error', ({ message }) => {
            console.error('[Socket] Room error:', message)
        })

        // ── WebRTC signaling events ───────────────────────────────────────────
        socket.on('webrtc:offer', ({ offer, from }) => {
            setIncomingOffer({ offer, from })
        })

        socket.on('webrtc:answer', ({ answer, from }) => {
            setIncomingAnswer({ answer, from })
        })

        socket.on('webrtc:ice-candidate', ({ candidate, from }) => {
            setIncomingIce({ candidate, from })
        })

        // ── Code sync events ──────────────────────────────────────────────────
        socket.on('code:update', ({ code }) => {
            setRemoteCode(code)
        })

        socket.on('code:language', ({ language, versionIndex }) => {
            setRemoteLang({ language, versionIndex })
        })

        socket.on('code:run-start', () => {
            console.log('[Socket] Partner started running code')
            setRemoteRunning(true)
            setRemoteOutput(null)
        })

        socket.on('code:output', ({ result }) => {
            console.log('[Socket] Partner execution finished')
            setRemoteRunning(false)
            setRemoteOutput(result)
        })

        // ── Chat events ───────────────────────────────────────────────────────
        socket.on('chat:message', (msg) => {
            setMessages(prev => [...prev, msg])
        })

        // Connect after all listeners are registered
        socket.connect()

        // ── Cleanup on unmount ────────────────────────────────────────────────
        return () => {
            socket.emit('room:leave', { roomId })
            socket.disconnect()
            console.log('[Socket] Cleaned up')
        }
    }, [roomId, user?._id]) // re-run only if roomId or userId changes

    // ── Emit helpers ─────────────────────────────────────────────────────────
    const sendMessage = useCallback((text) => {
        if (!socketRef.current?.connected) return
        socketRef.current.emit('chat:message', {
            roomId,
            text,
            sender: user?.name || 'Anonymous',
        })
    }, [roomId, user?.name])

    const emitCodeChange = useCallback((code) => {
        if (!socketRef.current?.connected) return
        socketRef.current.emit('code:change', { roomId, code })
    }, [roomId])

    const emitLanguageChange = useCallback((language, versionIndex) => {
        if (!socketRef.current?.connected) return
        socketRef.current.emit('code:language', { roomId, language, versionIndex })
    }, [roomId])

    const emitRunStart = useCallback(() => {
        if (!socketRef.current?.connected) return
        socketRef.current.emit('code:run-start', { roomId })
    }, [roomId])

    const emitCodeOutput = useCallback((result) => {
        if (!socketRef.current?.connected) return
        socketRef.current.emit('code:output', { roomId, result })
    }, [roomId])

    const emitCursorMove = useCallback((position) => {
        if (!socketRef.current?.connected) return
        socketRef.current.emit('cursor:move', { roomId, position })
    }, [roomId])

    const emitCodeSync = useCallback((code, targetSocketId) => {
        if (!socketRef.current?.connected) return
        socketRef.current.emit('code:sync', { code, targetSocketId })
    }, [])

    const emitLangSync = useCallback((language, versionIndex, targetSocketId) => {
        if (!socketRef.current?.connected) return
        socketRef.current.emit('lang:sync', { language, versionIndex, targetSocketId })
    }, [])

    const emitOffer = useCallback((offer, to) => {
        socketRef.current?.emit('webrtc:offer', { offer, to, roomId })
    }, [roomId])

    const emitAnswer = useCallback((answer, to) => {
        socketRef.current?.emit('webrtc:answer', { answer, to })
    }, [])

    const emitIceCandidate = useCallback((candidate, to) => {
        socketRef.current?.emit('webrtc:ice-candidate', { candidate, to })
    }, [])

    return {
        socket: socketRef.current,
        isConnected,
        peers,
        messages,
        remoteCode,
        remoteLang,
        remoteRunning,
        remoteOutput,
        incomingOffer,
        incomingAnswer,
        incomingIce,
        sendMessage,
        emitCodeChange,
        emitLanguageChange,
        emitRunStart,
        emitCodeOutput,
        emitCursorMove,
        emitCodeSync,
        emitLangSync,
        emitOffer,
        emitAnswer,
        emitIceCandidate,
    }
}
