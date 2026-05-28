import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Editor, { loader } from "@monaco-editor/react";
import * as monacoEditor from "monaco-editor";
import { useAuth } from "../context/AuthContext";
import useSocket, { SUPPORTED_LANGUAGES } from "../hooks/useSocket";
import useWebRTC from "../hooks/useWebRTC";
import { executeCode } from "../services/roomService";
import toast from "react-hot-toast";

// ─── Use locally installed monaco-editor instead of CDN ──────────────────────
// This prevents browser Tracking Prevention warnings (Edge/Firefox) that fire
// when @monaco-editor/react tries to load from cdn.jsdelivr.net.
// Since monaco-editor@0.55.1 is already in node_modules (bundled by Vite),
// we tell the loader to use that instance directly.
loader.config({ monaco: monacoEditor });
import {
    Mic, MicOff, Video, VideoOff, PhoneOff,
    Play, ChevronDown, Send, Terminal,
    Copy, Check, Users, Wifi, WifiOff,
    ChevronUp, Clock, Cpu, MemoryStick,
} from "lucide-react";

// ─── Default starter code per language ──────────────────────────────────────
const STARTER_CODE = {
    nodejs: `// JavaScript (Node.js)
const readline = require('readline');
const rl = readline.createInterface({ input: process.stdin });

// Read one line of stdin input
rl.once('line', (input) => {
    console.log('Hello,', input);
    rl.close();
});`,
    python3: `# Python 3
import sys

# Read from stdin
name = input("Enter your name: ")
print(f"Hello, {name}!")`,
    java: `// Java
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String name = sc.nextLine();
        System.out.println("Hello, " + name + "!");
    }
}`,
    cpp17: `// C++ 17
#include <iostream>
#include <string>
using namespace std;

int main() {
    string name;
    getline(cin, name);
    cout << "Hello, " << name << "!" << endl;
    return 0;
}`,
    c: `// C
#include <stdio.h>
int main() {
    char name[100];
    fgets(name, sizeof(name), stdin);
    printf("Hello, %s", name);
    return 0;
}`,
    typescript: `// TypeScript
const name: string = "World";
console.log(\`Hello, \${name}!\`);`,
    go: `// Go
package main

import (
    "bufio"
    "fmt"
    "os"
)

func main() {
    reader := bufio.NewReader(os.Stdin)
    name, _ := reader.ReadString('\\n')
    fmt.Printf("Hello, %s!", name)
}`,
    rust: `// Rust
use std::io;
fn main() {
    let mut name = String::new();
    io::stdin().read_line(&mut name).unwrap();
    println!("Hello, {}!", name.trim());
}`,
    ruby: `# Ruby
name = gets.chomp
puts "Hello, #{name}!"`,
};

// ─── Video box ────────────────────────────────────────────────────────────────
const VideoBox = ({ stream, label, muted = false, isVideoOn = true }) => {
    const videoRef = useRef(null);

    useEffect(() => {
        if (videoRef.current && stream) {
            videoRef.current.srcObject = stream;
        }
    }, [stream]);

    return (
        <div className="relative bg-gray-950 rounded-xl overflow-hidden aspect-video border border-gray-800">
            {stream && isVideoOn ? (
                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted={muted}
                    className="w-full h-full object-cover"
                />
            ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center">
                        <VideoOff className="w-4 h-4 text-gray-500" />
                    </div>
                    <span className="text-xs text-gray-600">Camera off</span>
                </div>
            )}
            <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-sm text-xs text-white px-2 py-0.5 rounded-md">
                {label}
            </div>
        </div>
    );
};

// ─── Chat panel ───────────────────────────────────────────────────────────────
const ChatPanel = ({ messages, onSend, currentUser }) => {
    const [text, setText] = useState("");
    const bottomRef = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const handleSend = (e) => {
        e.preventDefault();
        if (!text.trim()) return;
        onSend(text.trim());
        setText("");
    };

    const formatTime = (iso) => {
        const d = new Date(iso);
        return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    };

    return (
        <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-0">
                {messages.length === 0 ? (
                    <div className="flex items-center justify-center h-full">
                        <p className="text-xs text-gray-600">No messages yet</p>
                    </div>
                ) : (
                    messages.map((msg, i) => {
                        const isSelf = msg.sender === currentUser;
                        return (
                            <div key={i} className={`flex flex-col ${isSelf ? "items-end" : "items-start"}`}>
                                <div className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                                    isSelf
                                        ? "bg-brand-600 text-white"
                                        : "bg-gray-800 text-gray-200"
                                }`}>
                                    {!isSelf && (
                                        <p className="text-[10px] text-gray-400 mb-0.5 font-medium">{msg.sender}</p>
                                    )}
                                    {msg.text}
                                </div>
                                <span className="text-[9px] text-gray-600 mt-0.5 px-1">
                                    {formatTime(msg.timestamp)}
                                </span>
                            </div>
                        );
                    })
                )}
                <div ref={bottomRef} />
            </div>
            <form onSubmit={handleSend} className="p-2 border-t border-gray-800 flex gap-2">
                <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Message..."
                    className="flex-1 bg-gray-800 border border-gray-700 focus:border-brand-500 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none transition placeholder-gray-600"
                />
                <button
                    type="submit"
                    disabled={!text.trim()}
                    className="w-8 h-8 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 rounded-lg flex items-center justify-center transition flex-shrink-0"
                >
                    <Send className="w-3.5 h-3.5 text-white" />
                </button>
            </form>
        </div>
    );
};

// ─── Main Room Component ──────────────────────────────────────────────────────
const Room = () => {
    // ── Editor refs for remote cursors ─────────────────────────────────────────
    const editorRef = useRef(null);
    const monacoRef = useRef(null);
    const cursorDecorationsRef = useRef({});
    const cursorWidgetsRef = useRef({});
    const cursorTimeoutsRef = useRef({});

    // ── Collaborative Cursor Handlers ─────────────────────────────────────────
    const handleCursorLeave = useCallback((socketId) => {
        if (cursorTimeoutsRef.current[socketId]) {
            clearTimeout(cursorTimeoutsRef.current[socketId]);
            delete cursorTimeoutsRef.current[socketId];
        }

        // Sanitize socketId to match the CSS class names
        const safeSockId = socketId.replace(/[^a-zA-Z0-9]/g, '_');

        if (editorRef.current) {
            // Remove the decoration (the colored bar)
            if (cursorDecorationsRef.current[socketId]) {
                editorRef.current.deltaDecorations(cursorDecorationsRef.current[socketId], []);
                delete cursorDecorationsRef.current[socketId];
            }

            // Remove the Content Widget
            if (cursorWidgetsRef.current[socketId]) {
                editorRef.current.removeContentWidget(cursorWidgetsRef.current[socketId].widget);
                delete cursorWidgetsRef.current[socketId];
            }
        }

        // Remove the injected style element
        const styleEl = document.getElementById(`cursor-style-${safeSockId}`);
        if (styleEl) {
            styleEl.remove();
        }
    }, []);

    const handleCursorUpdate = useCallback(({ socketId, userName, position }) => {
        if (!editorRef.current || !monacoRef.current) return;

        const editor = editorRef.current;
        const monaco = monacoRef.current;

        // Assign a deterministic color based on the user's name
        const colors = ["#3b82f6", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#14b8a6"];
        let hash = 0;
        for (let i = 0; i < userName.length; i++) {
            hash = userName.charCodeAt(i) + ((hash << 5) - hash);
        }
        const color = colors[Math.abs(hash) % colors.length];

        // Sanitize socketId for use in CSS class names (replace non-alphanumeric chars)
        const safeSockId = socketId.replace(/[^a-zA-Z0-9]/g, '_');

        // 1. Inject/update dynamic CSS for this remote cursor bar
        const styleId = `cursor-style-${safeSockId}`;
        let styleEl = document.getElementById(styleId);
        if (!styleEl) {
            styleEl = document.createElement("style");
            styleEl.id = styleId;
            document.head.appendChild(styleEl);
        }
        styleEl.textContent = `
            .remote-cursor-${safeSockId} {
                border-left: 2px solid ${color} !important;
                position: absolute !important;
                z-index: 10;
            }
        `;

        // 2. Create/Update the decoration (cursor bar)
        const oldDecorations = cursorDecorationsRef.current[socketId] || [];
        const newDecorations = [
            {
                range: new monaco.Range(
                    position.lineNumber,
                    position.column,
                    position.lineNumber,
                    position.column
                ),
                options: {
                    className: `remote-cursor-${safeSockId}`,
                    stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
                },
            },
        ];

        cursorDecorationsRef.current[socketId] = editor.deltaDecorations(
            oldDecorations,
            newDecorations
        );

        // 3. Create or update the Content Widget for the floating name tag
        if (cursorWidgetsRef.current[socketId]) {
            // If the widget already exists, update coordinates and show it
            const entry = cursorWidgetsRef.current[socketId];
            entry.state.lineNumber = position.lineNumber;
            entry.state.column = position.column;
            entry.domNode.style.opacity = "1";
            editor.layoutContentWidget(entry.widget);
        } else {
            // First time seeing this user: build the DOM Node
            const state = { lineNumber: position.lineNumber, column: position.column };
            const domNode = document.createElement("div");
            domNode.textContent = userName.slice(0, 8); // truncate to 8 characters

            // Premium chip style matching the theme
            Object.assign(domNode.style, {
                background: color,
                color: "#ffffff",
                fontSize: "10px",
                fontWeight: "600",
                fontFamily: "Inter, system-ui, sans-serif",
                padding: "2px 6px",
                borderRadius: "3px 3px 3px 0",
                pointerEvents: "none",
                whiteSpace: "nowrap",
                zIndex: "100",
                boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
                transition: "opacity 0.2s ease",
                opacity: "1",
            });

            const widget = {
                getId: () => `cursor-label-${safeSockId}`,
                getDomNode: () => domNode,
                getPosition: () => ({
                    position: { lineNumber: state.lineNumber, column: state.column },
                    preference: [
                        monaco.editor.ContentWidgetPositionPreference.ABOVE, // Prefer drawing above the cursor
                        monaco.editor.ContentWidgetPositionPreference.BELOW  // Fallback to below if on line 1
                    ]
                })
            };

            editor.addContentWidget(widget);
            editor.layoutContentWidget(widget); // Force recalculation immediately
            cursorWidgetsRef.current[socketId] = { widget, state, domNode };
        }

        // 4. Auto-fade the name label after 3 seconds of cursor inactivity
        if (cursorTimeoutsRef.current[socketId]) {
            clearTimeout(cursorTimeoutsRef.current[socketId]);
        }

        cursorTimeoutsRef.current[socketId] = setTimeout(() => {
            if (cursorWidgetsRef.current[socketId]) {
                cursorWidgetsRef.current[socketId].domNode.style.opacity = "0";
            }
        }, 3000);
    }, []);

    const { roomId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    // ── Language state ────────────────────────────────────────────────────────
    const [selectedLang, setSelectedLang] = useState(SUPPORTED_LANGUAGES[0]);
    const [showLangMenu, setShowLangMenu] = useState(false);

    // Keep a ref so callbacks (onLangRequest) can read the latest language
    // without being recreated on every render.
    const selectedLangRef = useRef(SUPPORTED_LANGUAGES[0]);
    useEffect(() => {
        selectedLangRef.current = selectedLang;
    }, [selectedLang]);

    // ── Code state ────────────────────────────────────────────────────────────
    const [code, setCode] = useState(STARTER_CODE.nodejs);
    const isRemoteUpdate = useRef(false); // prevent echo loop

    // ── Execution state ───────────────────────────────────────────────────────
    const [stdin, setStdin] = useState("");
    const [showStdin, setShowStdin] = useState(false);
    const [running, setRunning] = useState(false);
    const [execResult, setExecResult] = useState(null);
    const [showOutput, setShowOutput] = useState(false);

    // ── Room invite copy ──────────────────────────────────────────────────────
    const [copied, setCopied] = useState(false);

    // ── Socket.IO hook ────────────────────────────────────────────────────────
    const {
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
    } = useSocket(roomId, user, {
        onUserJoined: (name) => toast.success(`${name} joined the room`),
        onUserLeft: (name) => toast.success(`${name} left the room`),
        onCodeRequest: (targetSocketId) => {
            // An existing peer receives this when someone joins. Push our current code to them.
            // Using a ref to access latest code state without needing to include it in useSocket deps.
            emitCodeSync(codeRef.current, targetSocketId);
        },
        onLangRequest: (targetSocketId) => {
            // An existing peer receives this when someone joins. Push our current language to them.
            // Use a ref so we always get the latest selectedLang without stale closure issues.
            const lang = selectedLangRef.current;
            emitLangSync(lang.jdoodle, lang.versionIndex, targetSocketId);
        },
        onCodeSync: (syncedCode) => {
            // New joiner receives this directly.
            isRemoteUpdate.current = true;
            setCode(syncedCode);
        },
        onLangSync: ({ language, versionIndex }) => {
            // New joiner receives the existing peer's current language.
            const lang = SUPPORTED_LANGUAGES.find(l => l.jdoodle === language);
            if (lang) {
                setSelectedLang(lang);
                // Also reset code to the starter for this language so the editor
                // language mode matches what the code:sync will deliver momentarily.
                isRemoteUpdate.current = true;
                setCode(STARTER_CODE[lang.jdoodle] || "");
            }
        },
        onCursorUpdate: handleCursorUpdate,
        onCursorLeave: handleCursorLeave,
    });

    // We need a ref for the code so that onCodeRequest can access the latest state 
    // inside the callback without recreating the useSocket hook.
    const codeRef = useRef(code);
    useEffect(() => {
        codeRef.current = code;
    }, [code]);

    // ── WebRTC hook ───────────────────────────────────────────────────────────
    const {
        localStream,
        remoteStream,
        isAudioOn,
        isVideoOn,
        toggleMic,
        toggleCamera,
    } = useWebRTC({
        peers,
        incomingOffer,
        incomingAnswer,
        incomingIce,
        emitOffer,
        emitAnswer,
        emitIceCandidate,
    });

    // ── Receive remote code changes ───────────────────────────────────────────
    useEffect(() => {
        if (remoteCode !== null) {
            isRemoteUpdate.current = true;
            setCode(remoteCode);
        }
    }, [remoteCode]);

    // ── Receive remote language changes ──────────────────────────────────────
    useEffect(() => {
        if (remoteLang) {
            const lang = SUPPORTED_LANGUAGES.find(l => l.jdoodle === remoteLang.language);
            if (lang) {
                setSelectedLang(lang);
                setCode(STARTER_CODE[lang.jdoodle] || "");
            }
        }
    }, [remoteLang]);

    // ── Receive remote execution states ───────────────────────────────────────
    useEffect(() => {
        if (remoteRunning) {
            setRunning(true);
            setExecResult(null);
            setShowOutput(true);
        }
    }, [remoteRunning]);

    useEffect(() => {
        if (remoteOutput) {
            setExecResult(remoteOutput);
            setRunning(false);
        }
    }, [remoteOutput]);

    // Ref to hold the cursor-position listener disposable for clean unmount
    const cursorDisposableRef = useRef(null);

    const handleEditorDidMount = (editor, monaco) => {
        editorRef.current = editor;
        monacoRef.current = monaco;

        // ── Register cursor-position listener HERE, not in a useEffect ──────────
        // A useEffect runs before Monaco has mounted, so editorRef.current is null
        // and the effect returns early — the listener would never be registered.
        // By hooking into onMount we are guaranteed the editor instance exists.
        cursorDisposableRef.current = editor.onDidChangeCursorPosition((e) => {
            emitCursorMove({
                lineNumber: e.position.lineNumber,
                column: e.position.column,
            });
        });
    };

    // ── Dispose cursor listener on unmount ────────────────────────────────────
    useEffect(() => {
        return () => {
            cursorDisposableRef.current?.dispose();
        };
    }, []);

    // ── Clean up remote cursors on unmount ─────────────────────────────────────
    useEffect(() => {
        return () => {
            const allSocketIds = new Set([
                ...Object.keys(cursorDecorationsRef.current),
                ...Object.keys(cursorWidgetsRef.current)
            ]);
            allSocketIds.forEach((sockId) => {
                handleCursorLeave(sockId);
            });
        };
    }, [handleCursorLeave]);

    // ── Handle local code changes ─────────────────────────────────────────────
    const handleCodeChange = useCallback((value) => {
        if (isRemoteUpdate.current) {
            isRemoteUpdate.current = false;
            return;
        }
        setCode(value || "");
        emitCodeChange(value || "");
    }, [emitCodeChange]);

    // ── Handle language change ────────────────────────────────────────────────
    const handleLangChange = (lang) => {
        setSelectedLang(lang);
        setShowLangMenu(false);
        setCode(STARTER_CODE[lang.jdoodle] || "");
        emitLanguageChange(lang.jdoodle, lang.versionIndex);
        setExecResult(null);
    };

    // ── Run code ──────────────────────────────────────────────────────────────
    const handleRun = async () => {
        if (!code.trim()) {
            toast.error("Nothing to run — write some code first");
            return;
        }
        setRunning(true);
        setExecResult(null);
        setShowOutput(true);
        emitRunStart();

        try {
            const result = await executeCode({
                script: code,
                language: selectedLang.jdoodle,
                versionIndex: selectedLang.versionIndex,
                stdin: stdin || undefined,
            });
            setExecResult(result);
            emitCodeOutput(result);
        } catch (err) {
            const errResult = {
                output: err.response?.data?.message || "Execution failed",
                statusCode: -1,
            };
            setExecResult(errResult);
            emitCodeOutput(errResult);
        } finally {
            setRunning(false);
        }
    };

    // ── Copy room code ────────────────────────────────────────────────────────
    const copyCode = () => {
        navigator.clipboard.writeText(roomId);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    // ── Leave room ────────────────────────────────────────────────────────────
    const handleLeave = () => {
        navigate("/room");
    };

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <div className="h-screen bg-gray-950 flex flex-col overflow-hidden">

            {/* ── Top Bar ─────────────────────────────────────────────────── */}
            <div className="relative z-50 flex-none flex items-center justify-between px-4 py-2 border-b border-gray-800 bg-gray-900/80 backdrop-blur-sm">
                {/* Left: Room info + status */}
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                        <div className={`w-2 h-2 rounded-full ${isConnected ? "bg-emerald-400 animate-pulse" : "bg-gray-600"}`} />
                        <span className="text-xs text-gray-400">
                            {isConnected ? "Connected" : "Connecting..."}
                        </span>
                    </div>

                    <div className="w-px h-4 bg-gray-700" />

                    {/* Room code + copy */}
                    <button
                        onClick={copyCode}
                        className="flex items-center gap-1.5 text-xs font-mono bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded-lg transition"
                        title="Copy room code"
                    >
                        Room: <span className="text-brand-400 font-bold tracking-wider">{roomId}</span>
                        {copied ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                            <Copy className="w-3 h-3" />
                        )}
                    </button>

                    {/* Peer count */}
                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <Users className="w-3.5 h-3.5" />
                        <span>{peers.length + 1}/2</span>
                        {peers.length === 0 && (
                            <span className="text-amber-400/80">— waiting for partner</span>
                        )}
                    </div>
                </div>

                {/* Right: Controls */}
                <div className="flex items-center gap-2">
                    {/* Language dropdown — z-[9999] to stay above Monaco editor layers */}
                    <div className="relative">
                        <button
                            id="lang-picker-btn"
                            onClick={() => setShowLangMenu(!showLangMenu)}
                            className="flex items-center gap-1.5 text-xs bg-gray-800 hover:bg-gray-700 text-gray-200 px-3 py-1.5 rounded-lg transition"
                        >
                            {selectedLang.label}
                            <ChevronDown className="w-3 h-3" />
                        </button>
                        {showLangMenu && (
                            <>
                                {/* Click-outside backdrop */}
                                <div
                                    className="fixed inset-0 z-[9998]"
                                    onClick={() => setShowLangMenu(false)}
                                />
                                <div className="absolute right-0 top-full mt-1 bg-gray-800 border border-gray-700 rounded-xl shadow-2xl overflow-hidden z-[9999] min-w-[160px]">
                                    {SUPPORTED_LANGUAGES.map((lang) => (
                                        <button
                                            key={lang.jdoodle}
                                            onClick={() => handleLangChange(lang)}
                                            className={`w-full text-left px-3 py-2 text-xs transition ${
                                                selectedLang.jdoodle === lang.jdoodle
                                                    ? "bg-brand-600/20 text-brand-300"
                                                    : "text-gray-300 hover:bg-gray-700"
                                            }`}
                                        >
                                            {lang.label}
                                        </button>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>

                    {/* Run button */}
                    <button
                        id="run-btn"
                        onClick={handleRun}
                        disabled={running}
                        className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition"
                    >
                        {running ? (
                            <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <Play className="w-3.5 h-3.5" />
                        )}
                        {running ? "Running..." : "Run"}
                    </button>

                    {/* Leave button */}
                    <button
                        id="leave-room-btn"
                        onClick={handleLeave}
                        className="flex items-center gap-1.5 bg-red-600/20 hover:bg-red-600/30 border border-red-600/30 text-red-400 text-xs font-semibold px-3 py-1.5 rounded-lg transition"
                    >
                        <PhoneOff className="w-3.5 h-3.5" />
                        Leave
                    </button>
                </div>
            </div>

            {/* ── Main Content Area ────────────────────────────────────────── */}
            <div className="flex-1 flex overflow-hidden min-h-0">

                {/* Left: Editor + Output ───────────────────────────────────── */}
                <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

                    {/* Monaco Editor */}
                    <div className="flex-1 min-h-0">
                        <Editor
                            height="100%"
                            language={selectedLang.monaco}
                            value={code}
                            onChange={handleCodeChange}
                            onMount={handleEditorDidMount}
                            theme="vs-dark"
                            options={{
                                fontSize: 14,
                                minimap: { enabled: false },
                                scrollBeyondLastLine: false,
                                padding: { top: 12, bottom: 12 },
                                lineNumbers: "on",
                                wordWrap: "on",
                                automaticLayout: true,
                                tabSize: 4,
                                renderWhitespace: "selection",
                                smoothScrolling: true,
                                // Required for content widgets (floating name tags) to
                                // render outside the editor's overflow:hidden boundary.
                                // Without this they get clipped at the editor edges.
                                fixedOverflowWidgets: true,
                            }}
                        />
                    </div>

                    {/* stdin + Output panel */}
                    <div className="flex-none border-t border-gray-800">
                        {/* stdin toggle */}
                        <button
                            onClick={() => setShowStdin(!showStdin)}
                            className="flex items-center gap-2 w-full px-4 py-2 text-xs text-gray-400 hover:text-gray-300 hover:bg-gray-900/50 transition"
                        >
                            <Terminal className="w-3.5 h-3.5" />
                            Standard Input (stdin)
                            {showStdin ? (
                                <ChevronUp className="w-3 h-3 ml-auto" />
                            ) : (
                                <ChevronDown className="w-3 h-3 ml-auto" />
                            )}
                            {stdin && <span className="ml-1 w-1.5 h-1.5 rounded-full bg-amber-400" />}
                        </button>

                        {showStdin && (
                            <div className="px-4 pb-2">
                                <textarea
                                    id="stdin-input"
                                    value={stdin}
                                    onChange={(e) => setStdin(e.target.value)}
                                    placeholder="Program input (one value per line)..."
                                    rows={3}
                                    className="w-full bg-gray-900 border border-gray-700 focus:border-amber-500/50 rounded-lg px-3 py-2 text-xs text-gray-300 font-mono focus:outline-none resize-none transition placeholder-gray-700"
                                />
                                <p className="text-[10px] text-gray-600 mt-1">
                                    This is passed as stdin to your program. For multiple inputs, put each on a new line.
                                </p>
                            </div>
                        )}

                        {/* Output panel */}
                        {showOutput && (
                            <div className="border-t border-gray-800 px-4 py-3 bg-gray-950 max-h-48 overflow-y-auto">
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                        <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                                        <span className="text-xs font-semibold text-gray-300">Output</span>
                                        {execResult && (
                                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                                                execResult.statusCode === 200 || execResult.statusCode === 0
                                                    ? "bg-emerald-500/15 text-emerald-400"
                                                    : "bg-red-500/15 text-red-400"
                                            }`}>
                                                {execResult.statusCode === 200 || execResult.statusCode === 0 ? "Success" : "Error"}
                                            </span>
                                        )}
                                    </div>
                                    {execResult && (
                                        <div className="flex items-center gap-3 text-[10px] text-gray-600">
                                            {execResult.cpuTime && (
                                                <span className="flex items-center gap-1">
                                                    <Clock className="w-3 h-3" />
                                                    {execResult.cpuTime}s
                                                </span>
                                            )}
                                            {execResult.memory && (
                                                <span className="flex items-center gap-1">
                                                    <Cpu className="w-3 h-3" />
                                                    {execResult.memory}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>
                                {running ? (
                                    <div className="flex items-center gap-2 text-xs text-gray-500">
                                        <div className="w-3 h-3 border border-gray-600 border-t-emerald-400 rounded-full animate-spin" />
                                        Executing...
                                    </div>
                                ) : (
                                    <pre className="text-xs text-gray-300 font-mono whitespace-pre-wrap break-all">
                                        {execResult?.output || "No output"}
                                    </pre>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right: Video + Chat ─────────────────────────────────────── */}
                <div className="w-72 flex-none flex flex-col border-l border-gray-800 bg-gray-900/30">

                    {/* Video panel */}
                    <div className="flex-none p-3 border-b border-gray-800 space-y-2">
                        <VideoBox
                            stream={remoteStream}
                            label={peers[0]?.name || "Partner"}
                            isVideoOn={!!remoteStream}
                        />
                        <VideoBox
                            stream={localStream}
                            label="You"
                            muted={true}
                            isVideoOn={isVideoOn}
                        />

                        {/* Media controls */}
                        <div className="flex items-center justify-center gap-2 pt-1">
                            <button
                                id="toggle-mic-btn"
                                onClick={toggleMic}
                                className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition font-medium ${
                                    isAudioOn
                                        ? "bg-gray-800 hover:bg-gray-700 text-gray-300"
                                        : "bg-red-600/20 border border-red-600/30 text-red-400"
                                }`}
                            >
                                {isAudioOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                                {isAudioOn ? "Mute" : "Unmute"}
                            </button>
                            <button
                                id="toggle-cam-btn"
                                onClick={toggleCamera}
                                className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition font-medium ${
                                    isVideoOn
                                        ? "bg-gray-800 hover:bg-gray-700 text-gray-300"
                                        : "bg-red-600/20 border border-red-600/30 text-red-400"
                                }`}
                            >
                                {isVideoOn ? <Video className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5" />}
                                {isVideoOn ? "Cam off" : "Cam on"}
                            </button>
                        </div>
                    </div>

                    {/* Chat panel */}
                    <div className="flex-1 flex flex-col min-h-0">
                        <div className="px-3 py-2 border-b border-gray-800">
                            <p className="text-xs font-semibold text-gray-400">Chat</p>
                        </div>
                        <div className="flex-1 min-h-0">
                            <ChatPanel
                                messages={messages}
                                onSend={sendMessage}
                                currentUser={user?.name}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Room;
