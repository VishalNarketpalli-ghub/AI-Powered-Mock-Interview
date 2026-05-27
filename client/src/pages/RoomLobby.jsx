import { useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import { createRoom, getRoom } from "../services/roomService";
import toast from "react-hot-toast";
import {
    Video,
    Plus,
    ArrowRight,
    Code2,
    MessageSquare,
    Zap,
    Users,
    Lock,
} from "lucide-react";

// ─── Feature Card ────────────────────────────────────────────────────────────
const FeatureCard = ({ icon: Icon, title, desc, color }) => (
    <div className="flex items-start gap-4 p-4 rounded-xl bg-gray-900/50 border border-gray-800">
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${color}`}>
            <Icon className="w-4 h-4" />
        </div>
        <div>
            <p className="text-sm font-medium text-white mb-0.5">{title}</p>
            <p className="text-xs text-gray-500 leading-relaxed">{desc}</p>
        </div>
    </div>
);

// ─── Room Lobby ───────────────────────────────────────────────────────────────
const RoomLobby = () => {
    const navigate = useNavigate();
    const [joinCode, setJoinCode] = useState("");
    const [creating, setCreating] = useState(false);
    const [joining, setJoining] = useState(false);

    const handleCreateRoom = async () => {
        setCreating(true);
        try {
            const { roomId } = await createRoom();
            toast.success(`Room created! Code: ${roomId}`);
            navigate(`/room/${roomId}`);
        } catch (err) {
            toast.error(err.response?.data?.message || "Failed to create room");
            setCreating(false);
        }
    };

    const handleJoinRoom = async (e) => {
        e.preventDefault();
        const code = joinCode.trim().toUpperCase();
        if (code.length !== 6) {
            toast.error("Room code must be exactly 6 characters");
            return;
        }

        setJoining(true);
        try {
            await getRoom(code); // validates room exists and isn't full
            navigate(`/room/${code}`);
        } catch (err) {
            toast.error(err.response?.data?.message || "Room not found");
            setJoining(false);
        }
    };

    return (
        <DashboardLayout>
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-9 h-9 rounded-xl bg-brand-600/15 border border-brand-600/20 flex items-center justify-center">
                            <Video className="w-4 h-4 text-brand-400" />
                        </div>
                        <h1 className="text-2xl font-bold text-white">Practice Room</h1>
                    </div>
                    <p className="text-gray-400 text-sm ml-12">
                        Live 1-on-1 peer interviews with video, a shared code editor, and chat.
                    </p>
                </div>

                <div className="grid md:grid-cols-2 gap-6 mb-8">
                    {/* Create Room */}
                    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 flex flex-col">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-xl bg-brand-600/15 border border-brand-600/20 flex items-center justify-center">
                                <Plus className="w-5 h-5 text-brand-400" />
                            </div>
                            <div>
                                <h2 className="text-base font-semibold text-white">Create a Room</h2>
                                <p className="text-xs text-gray-500">You'll get a 6-char invite code</p>
                            </div>
                        </div>

                        <p className="text-sm text-gray-400 mb-6 leading-relaxed">
                            Start a new interview room and share the code with your practice partner.
                            The room is private — only people with the code can join.
                        </p>

                        <div className="mt-auto">
                            <button
                                id="create-room-btn"
                                onClick={handleCreateRoom}
                                disabled={creating}
                                className="w-full flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-xl transition"
                            >
                                {creating ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        Creating Room...
                                    </>
                                ) : (
                                    <>
                                        <Plus className="w-4 h-4" />
                                        Create New Room
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Join Room */}
                    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 flex flex-col">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                                <ArrowRight className="w-5 h-5 text-emerald-400" />
                            </div>
                            <div>
                                <h2 className="text-base font-semibold text-white">Join a Room</h2>
                                <p className="text-xs text-gray-500">Enter the 6-char code</p>
                            </div>
                        </div>

                        <p className="text-sm text-gray-400 mb-4 leading-relaxed">
                            Got an invite code from your partner? Enter it below to jump into their room.
                        </p>

                        <form onSubmit={handleJoinRoom} className="mt-auto space-y-3">
                            <div>
                                <label className="block text-xs font-medium text-gray-400 mb-1.5">
                                    Room Code
                                </label>
                                <input
                                    id="room-code-input"
                                    type="text"
                                    value={joinCode}
                                    onChange={(e) =>
                                        setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))
                                    }
                                    placeholder="e.g. XK92TZ"
                                    maxLength={6}
                                    className="w-full bg-gray-800 border border-gray-700 focus:border-emerald-500 rounded-xl px-4 py-3 text-white text-center text-lg font-mono tracking-[0.25em] uppercase focus:outline-none transition placeholder-gray-600"
                                />
                                <p className="text-xs text-gray-600 mt-1 text-right">
                                    {joinCode.length}/6
                                </p>
                            </div>
                            <button
                                id="join-room-btn"
                                type="submit"
                                disabled={joining || joinCode.length !== 6}
                                className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-xl transition"
                            >
                                {joining ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        Joining...
                                    </>
                                ) : (
                                    <>
                                        <ArrowRight className="w-4 h-4" />
                                        Join Room
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </div>

                {/* Features grid */}
                <div>
                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                        What's in a Practice Room
                    </h3>
                    <div className="grid sm:grid-cols-2 gap-3">
                        <FeatureCard
                            icon={Video}
                            title="Live Video & Audio"
                            desc="WebRTC peer-to-peer video and audio. No server sees your video — it's direct between both browsers."
                            color="bg-violet-500/10 border border-violet-500/20 text-violet-400"
                        />
                        <FeatureCard
                            icon={Code2}
                            title="Collaborative Code Editor"
                            desc="Monaco Editor (same as VS Code) with real-time code sync. Supports 9 languages."
                            color="bg-brand-500/10 border border-brand-500/20 text-brand-400"
                        />
                        <FeatureCard
                            icon={Zap}
                            title="Live Code Execution"
                            desc="Run code with stdin support via JDoodle API. See output, CPU time and memory usage."
                            color="bg-amber-500/10 border border-amber-500/20 text-amber-400"
                        />
                        <FeatureCard
                            icon={MessageSquare}
                            title="Live Chat"
                            desc="Text chat alongside the editor — great for hints, question links, or feedback."
                            color="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
                        />
                        <FeatureCard
                            icon={Lock}
                            title="Invite-Only Access"
                            desc="Rooms are protected by a 6-char code. Only people you share it with can join."
                            color="bg-rose-500/10 border border-rose-500/20 text-rose-400"
                        />
                        <FeatureCard
                            icon={Users}
                            title="1-on-1 Format"
                            desc="Designed for a candidate and interviewer. Exactly mirrors a real technical interview."
                            color="bg-sky-500/10 border border-sky-500/20 text-sky-400"
                        />
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default RoomLobby;
