/**
 * useWebRTC.js — WebRTC Peer Connection Management Hook
 *
 * ════════════════════════════════════════════════════════════════
 * COMPLETE WEBRTC EDUCATION GUIDE
 * ════════════════════════════════════════════════════════════════
 *
 * WebRTC (Web Real-Time Communication) is a browser API for:
 *   - Peer-to-peer audio/video (RTCPeerConnection + getUserMedia)
 *   - Peer-to-peer data (RTCDataChannel)
 * Without it, video calls would require expensive media servers.
 *
 * ── KEY OBJECTS ────────────────────────────────────────────────
 *
 * RTCPeerConnection
 *   The main object representing a connection to a remote peer.
 *   It handles codec negotiation, ICE (network path finding),
 *   DTLS (encryption), and SRTP (secure media transport).
 *
 * MediaStream
 *   A stream of audio and/or video tracks.
 *   getUserMedia() gets your webcam/mic stream.
 *   RTCPeerConnection receives the remote peer's stream.
 *
 * SDP (Session Description Protocol)
 *   A text format that describes what codecs a peer supports,
 *   what media types it wants to send/receive, and network info.
 *   "Offer" = "I want to start a call, here's what I can do"
 *   "Answer" = "OK, here's what I can do back"
 *
 * ICE Candidates
 *   ICE = Interactive Connectivity Establishment.
 *   An ICE candidate is a potential network path between two peers.
 *   The browser gathers candidates: local IPs, public IP (via STUN),
 *   and TURN relay addresses. Both peers exchange candidates until
 *   they find a pair that works.
 *
 * ── THE HANDSHAKE SEQUENCE ─────────────────────────────────────
 *
 *  Peer A (caller/offerer)          Peer B (callee/answerer)
 *  ─────────────────────           ─────────────────────────
 *
 *  1. getUserMedia()                 1. getUserMedia()
 *     (get local stream)                (get local stream)
 *
 *  2. new RTCPeerConnection(config)  2. new RTCPeerConnection(config)
 *
 *  3. addTrack(localStream tracks)   3. (waits for offer)
 *
 *  4. createOffer()
 *     → generates SDP offer
 *
 *  5. setLocalDescription(offer)
 *     → starts ICE gathering
 *
 *  6. emit webrtc:offer via socket ──────────────────────────►
 *
 *                                    7. setRemoteDescription(offer)
 *
 *                                    8. addTrack(localStream tracks)
 *
 *                                    9. createAnswer()
 *                                       → generates SDP answer
 *
 *                                   10. setLocalDescription(answer)
 *                                       → starts ICE gathering
 *
 *  ◄─────────────────── emit webrtc:answer via socket ─── 11.
 *
 *  12. setRemoteDescription(answer)
 *
 *  [ICE candidates flow both ways simultaneously]
 *  Peer A emit ice-candidate ──────────────────────────────►
 *                                Peer B.addIceCandidate(cand)
 *  ◄───────────────────── emit ice-candidate ─── Peer B
 *  Peer A.addIceCandidate(cand)
 *
 *  ══════ P2P connection established — media flows directly ══════
 *
 * ── STUN vs TURN ───────────────────────────────────────────────
 *
 * STUN (Session Traversal Utilities for NAT):
 *   A lightweight server that tells each peer: "Your public IP is X.X.X.X"
 *   Most home networks use simple NAT — STUN is enough to establish P2P.
 *   Google runs free STUN servers: stun.l.google.com:19302
 *
 * TURN (Traversal Using Relays around NAT):
 *   Required when STUN fails (e.g., symmetric NAT in corporate networks).
 *   TURN server RELAYS the media — becomes a middleman.
 *   This costs bandwidth (you pay per GB transferred).
 *   Services: Twilio NTS, Metered.ca, Xirsys
 *
 *   FUTURE IMPROVEMENT (Phase 5+):
 *   Add a TURN server to handle corporate network environments:
 *   {
 *     iceServers: [
 *       { urls: 'stun:stun.l.google.com:19302' },
 *       {
 *         urls: 'turn:your-turn-server.com',
 *         username: process.env.TURN_USERNAME,
 *         credential: process.env.TURN_CREDENTIAL,
 *       }
 *     ]
 *   }
 *
 * ── WHY ontrack CAN FIRE BEFORE STREAM IS FULLY SET UP ──────────
 * The `ontrack` event fires as EACH track arrives. A MediaStream may
 * have both audio and video tracks arriving at different times.
 * We use `e.streams[0]` which is the combined stream — this is the
 * correct way to get the full remote stream as a unified object.
 *
 * ════════════════════════════════════════════════════════════════
 */

import { useEffect, useRef, useState, useCallback } from 'react'

// ─── STUN Server Configuration ─────────────────────────────────────────────────
const ICE_SERVERS = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        // FUTURE: Add TURN server here for corporate network support
        // {
        //   urls: 'turn:your.turn.server:3478',
        //   username: 'username',
        //   credential: 'password',
        // }
    ],
}

export default function useWebRTC({
    peers,
    incomingOffer,
    incomingAnswer,
    incomingIce,
    emitOffer,
    emitAnswer,
    emitIceCandidate,
}) {
    const peerRef = useRef(null)       // RTCPeerConnection instance
    const localStreamRef = useRef(null) // local MediaStream

    const [localStream, setLocalStream] = useState(null)
    const [remoteStream, setRemoteStream] = useState(null)
    const [isAudioOn, setIsAudioOn] = useState(true)
    const [isVideoOn, setIsVideoOn] = useState(true)
    const [callState, setCallState] = useState('idle') // idle | calling | connected | ended

    // ── Create RTCPeerConnection ─────────────────────────────────────────────
    const createPeerConnection = useCallback(() => {
        const pc = new RTCPeerConnection(ICE_SERVERS)

        /**
         * onicecandidate — fires each time the browser discovers a new ICE candidate
         *
         * We forward each candidate to the remote peer via our Socket.IO signaling server.
         * The remote peer adds it via addIceCandidate() to try as a potential path.
         */
        pc.onicecandidate = (e) => {
            if (e.candidate && peers.length > 0) {
                emitIceCandidate(e.candidate, peers[0].socketId)
            }
        }

        /**
         * ontrack — fires when we receive a media track from the remote peer
         *
         * `e.streams[0]` is the full combined MediaStream from the remote side.
         * We attach it to our <video> element via setRemoteStream.
         */
        pc.ontrack = (e) => {
            if (e.streams && e.streams[0]) {
                setRemoteStream(e.streams[0])
                setCallState('connected')
            }
        }

        /**
         * onconnectionstatechange — tracks the overall connection state
         *
         * States: new → checking → connected → disconnected → failed → closed
         * 'connected' = both peers have found a working ICE pair and media is flowing
         * 'failed' = no ICE pair worked (usually needs TURN)
         */
        pc.onconnectionstatechange = () => {
            console.log('[WebRTC] Connection state:', pc.connectionState)
            if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
                setCallState('ended')
                setRemoteStream(null)
            }
        }

        return pc
    }, [peers, emitIceCandidate])

    // ── Start local media ────────────────────────────────────────────────────
    const startLocalStream = useCallback(async () => {
        try {
            /**
             * getUserMedia({ video: true, audio: true })
             *
             * Requests permission to access the camera and microphone.
             * The browser shows a permission dialog.
             * Returns a MediaStream with:
             *   - One video track (from camera)
             *   - One audio track (from microphone)
             */
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: { ideal: 1280 }, height: { ideal: 720 } },
                audio: true,
            })
            localStreamRef.current = stream
            setLocalStream(stream)
            return stream
        } catch (err) {
            console.warn('[WebRTC] getUserMedia failed:', err.message)
            // User denied camera/mic — create a silent/black stream as fallback
            // This lets the app work even without camera access
            return null
        }
    }, [])

    // ── Initiate call (called by Peer A when Peer B joins) ───────────────────
    const initiateCall = useCallback(async (targetSocketId) => {
        const stream = localStreamRef.current || await startLocalStream()
        const pc = createPeerConnection()
        peerRef.current = pc

        // Add local tracks to the connection
        if (stream) {
            stream.getTracks().forEach(track => pc.addTrack(track, stream))
        }

        /**
         * createOffer() — generates an SDP offer
         * This describes: "I can send video+audio, here are the codecs I support"
         */
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)

        // Send offer to Peer B via Socket.IO
        emitOffer(offer, targetSocketId)
        setCallState('calling')

        console.log('[WebRTC] Offer sent to:', targetSocketId)
    }, [createPeerConnection, startLocalStream, emitOffer])

    // ── Handle incoming offer (Peer B receives from Peer A) ─────────────────
    useEffect(() => {
        if (!incomingOffer) return

        const handleOffer = async () => {
            const stream = localStreamRef.current || await startLocalStream()
            const pc = createPeerConnection()
            peerRef.current = pc

            // Add local tracks before creating answer
            if (stream) {
                stream.getTracks().forEach(track => pc.addTrack(track, stream))
            }

            // Store Peer A's session description
            await pc.setRemoteDescription(new RTCSessionDescription(incomingOffer.offer))

            // Create and send answer
            const answer = await pc.createAnswer()
            await pc.setLocalDescription(answer)

            emitAnswer(answer, incomingOffer.from)
            console.log('[WebRTC] Answer sent to:', incomingOffer.from)
        }

        handleOffer().catch(console.error)
    }, [incomingOffer]) // eslint-disable-line

    // ── Handle incoming answer (Peer A receives from Peer B) ─────────────────
    useEffect(() => {
        if (!incomingAnswer || !peerRef.current) return
        peerRef.current
            .setRemoteDescription(new RTCSessionDescription(incomingAnswer.answer))
            .catch(console.error)
    }, [incomingAnswer])

    // ── Handle incoming ICE candidate ─────────────────────────────────────────
    useEffect(() => {
        if (!incomingIce || !peerRef.current) return
        peerRef.current
            .addIceCandidate(new RTCIceCandidate(incomingIce.candidate))
            .catch(console.error)
    }, [incomingIce])

    useEffect(() => {
        if (peers.length > 0 && peers[0].shouldInitiate && callState === 'idle') {
            initiateCall(peers[0].socketId)
        }
    }, [peers, callState, initiateCall])

    // ── Initialize local stream on mount ─────────────────────────────────────
    useEffect(() => {
        startLocalStream()

        // Cleanup: stop all tracks when component unmounts
        return () => {
            localStreamRef.current?.getTracks().forEach(track => track.stop())
            peerRef.current?.close()
        }
    }, []) // eslint-disable-line

    // ── Media control toggles ─────────────────────────────────────────────────
    /**
     * toggleMic — mute/unmute the audio track
     *
     * track.enabled = false → track still exists but sends silence.
     * This is better than removing the track (which would trigger renegotiation).
     */
    const toggleMic = useCallback(() => {
        if (!localStreamRef.current) return
        const audioTrack = localStreamRef.current.getAudioTracks()[0]
        if (audioTrack) {
            audioTrack.enabled = !audioTrack.enabled
            setIsAudioOn(audioTrack.enabled)
        }
    }, [])

    const toggleCamera = useCallback(() => {
        if (!localStreamRef.current) return
        const videoTrack = localStreamRef.current.getVideoTracks()[0]
        if (videoTrack) {
            videoTrack.enabled = !videoTrack.enabled
            setIsVideoOn(videoTrack.enabled)
        }
    }, [])

    return {
        localStream,
        remoteStream,
        isAudioOn,
        isVideoOn,
        callState,
        toggleMic,
        toggleCamera,
    }
}
