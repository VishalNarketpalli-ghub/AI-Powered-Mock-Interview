import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import { getInterviews, deleteInterview } from "../services/interviewService";
import toast from "react-hot-toast";
import {
    Plus,
    Clock,
    ChevronRight,
    SlidersHorizontal,
    HelpCircle,
    Trash2,
    AlertCircle,
    Layers,
    Sparkles,
} from "lucide-react";

const Interviews = () => {
    const navigate = useNavigate();

    // Data State
    const [interviews, setInterviews] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filter States
    const [statusFilter, setStatusFilter] = useState("");
    const [difficultyFilter, setDifficultyFilter] = useState("");
    const [typeFilter, setTypeFilter] = useState("");

    const fetchInterviews = async () => {
        try {
            const filters = {};
            if (statusFilter) filters.status = statusFilter;
            if (difficultyFilter) filters.difficulty = difficultyFilter;
            if (typeFilter) filters.type = typeFilter;

            const data = await getInterviews(filters);
            setInterviews(data);
        } catch (error) {
            toast.error(
                error.response?.data?.message || "Failed to load interviews"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setLoading(true);
        fetchInterviews();
    }, [statusFilter, difficultyFilter, typeFilter]);

    const handleDeleteSession = async (e, id) => {
        e.stopPropagation();
        if (
            !window.confirm(
                "Are you sure you want to delete this interview session?"
            )
        ) {
            return;
        }

        try {
            await deleteInterview(id);
            toast.success("Interview session deleted");
            setInterviews((prev) => prev.filter((item) => item._id !== id));
        } catch (error) {
            toast.error(
                error.response?.data?.message || "Deletion failed"
            );
        }
    };

    const getDifficultyColor = (diff) => {
        switch (diff) {
            case "easy":
                return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
            case "hard":
                return "bg-red-500/10 text-red-400 border-red-500/20";
            case "medium":
            default:
                return "bg-amber-500/10 text-amber-400 border-amber-500/20";
        }
    };

    const getStatusConfig = (status) => {
        switch (status) {
            case "completed":
                return {
                    color: "text-emerald-400",
                    bg: "bg-emerald-500/10",
                    label: "Completed",
                };
            case "in-progress":
                return {
                    color: "text-amber-400",
                    bg: "bg-amber-500/10",
                    label: "In Progress",
                };
            case "pending":
            default:
                return {
                    color: "text-brand-400",
                    bg: "bg-brand-500/10",
                    label: "Ready to Start",
                };
        }
    };

    const getTypeLabel = (type) => {
        switch (type) {
            case "behavioral":
                return "Behavioral";
            case "mixed":
                return "Mixed";
            case "technical":
            default:
                return "Technical";
        }
    };

    const formatDate = (dateStr) => {
        const date = new Date(dateStr);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return "Just now";
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays < 7) return `${diffDays}d ago`;
        return date.toLocaleDateString();
    };

    return (
        <DashboardLayout>
            <div className="max-w-5xl mx-auto space-y-6">
                {/* Header Section */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-xl font-semibold text-white">
                            Interview Sessions
                        </h1>
                        <p className="text-sm text-gray-400 mt-1">
                            Your AI-generated mock interview workspaces. Click
                            to review questions or start practicing.
                        </p>
                    </div>
                    <button
                        onClick={() => navigate("/interviews/new")}
                        className="flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm px-4 py-2.5 rounded-lg font-medium transition self-start sm:self-center"
                    >
                        <Plus className="w-4 h-4" />
                        New Interview
                    </button>
                </div>

                {/* Filter Toolbar */}
                <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex flex-wrap gap-4 items-center">
                    <div className="flex items-center gap-2 text-gray-400 text-xs mr-2 font-medium">
                        <SlidersHorizontal className="w-4 h-4 text-gray-500" />
                        Filters:
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="bg-gray-950 border border-gray-800 text-gray-300 text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-brand-500 transition cursor-pointer"
                    >
                        <option value="">All Statuses</option>
                        <option value="pending">Pending</option>
                        <option value="in-progress">In-Progress</option>
                        <option value="completed">Completed</option>
                    </select>

                    <select
                        value={difficultyFilter}
                        onChange={(e) => setDifficultyFilter(e.target.value)}
                        className="bg-gray-950 border border-gray-800 text-gray-300 text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-brand-500 transition cursor-pointer"
                    >
                        <option value="">All Difficulties</option>
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                    </select>

                    <select
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                        className="bg-gray-950 border border-gray-800 text-gray-300 text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-brand-500 transition cursor-pointer"
                    >
                        <option value="">All Types</option>
                        <option value="technical">Technical</option>
                        <option value="behavioral">Behavioral</option>
                        <option value="mixed">Mixed</option>
                    </select>
                </div>

                {/* Sessions list */}
                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : interviews.length === 0 ? (
                    <div className="text-center py-20 bg-gray-900/40 border border-gray-800 border-dashed rounded-2xl">
                        <AlertCircle className="w-10 h-10 text-gray-500 mx-auto mb-3" />
                        <p className="text-gray-400 text-sm mb-1">
                            No interview sessions found.
                        </p>
                        <p className="text-gray-500 text-xs mb-5">
                            Generate your first AI-powered mock interview to
                            start practicing.
                        </p>
                        <button
                            onClick={() => navigate("/interviews/new")}
                            className="text-sm bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 rounded-lg font-medium transition inline-flex items-center gap-2"
                        >
                            <Sparkles className="w-4 h-4" />
                            Create your first interview
                        </button>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {interviews.map((session) => {
                            const statusConf = getStatusConfig(session.status);

                            return (
                                <div
                                    key={session._id}
                                    onClick={() =>
                                        navigate(
                                            `/interviews/${session._id}`
                                        )
                                    }
                                    className="bg-gray-900 hover:bg-gray-800/60 border border-gray-800 hover:border-gray-700 rounded-xl transition-all duration-200 cursor-pointer group"
                                >
                                    <div className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                                        {/* Left: Main info */}
                                        <div className="flex-1 min-w-0 space-y-2">
                                            {/* Title row */}
                                            <div className="flex items-center gap-3 flex-wrap">
                                                <h3 className="text-base font-semibold text-white group-hover:text-brand-400 transition-colors truncate">
                                                    {session.role}
                                                </h3>
                                                <span
                                                    className={`text-[10px] px-2 py-0.5 rounded-full border font-medium capitalize ${getDifficultyColor(session.difficulty)}`}
                                                >
                                                    {session.difficulty}
                                                </span>
                                            </div>

                                            {/* Meta row */}
                                            <div className="flex items-center gap-4 text-xs text-gray-400 flex-wrap">
                                                <span className="flex items-center gap-1.5">
                                                    <Layers className="w-3.5 h-3.5 text-gray-500" />
                                                    {getTypeLabel(
                                                        session.type
                                                    )}
                                                </span>
                                                <span className="flex items-center gap-1.5">
                                                    <Clock className="w-3.5 h-3.5 text-gray-500" />
                                                    {formatDate(
                                                        session.createdAt
                                                    )}
                                                </span>
                                                <span
                                                    className={`flex items-center gap-1.5 ${statusConf.color}`}
                                                >
                                                    <span
                                                        className={`w-1.5 h-1.5 rounded-full ${statusConf.bg} ring-2 ring-current`}
                                                    />
                                                    {statusConf.label}
                                                </span>
                                                {session.techStack &&
                                                    session.techStack.length >
                                                        0 && (
                                                        <span className="text-gray-500">
                                                            •{" "}
                                                            {session.techStack
                                                                .slice(0, 4)
                                                                .join(", ")}
                                                            {session.techStack
                                                                .length > 4
                                                                ? ` +${session.techStack.length - 4} more`
                                                                : ""}
                                                        </span>
                                                    )}
                                            </div>

                                            {/* Score bar (only shown when completed) */}
                                            {session.status === "completed" &&
                                                session.score > 0 && (
                                                    <div className="flex items-center gap-3 pt-1">
                                                        <div className="w-32 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                                                            <div
                                                                className={`h-full rounded-full ${
                                                                    session.score >=
                                                                    75
                                                                        ? "bg-emerald-500"
                                                                        : session.score >=
                                                                            50
                                                                          ? "bg-amber-500"
                                                                          : "bg-red-500"
                                                                }`}
                                                                style={{
                                                                    width: `${session.score}%`,
                                                                }}
                                                            />
                                                        </div>
                                                        <span className="text-xs font-semibold text-gray-300">
                                                            {session.score}%
                                                        </span>
                                                    </div>
                                                )}
                                        </div>

                                        {/* Right: Actions */}
                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            <button
                                                onClick={(e) =>
                                                    handleDeleteSession(
                                                        e,
                                                        session._id
                                                    )
                                                }
                                                className="p-2 rounded-lg text-gray-600 hover:text-red-400 hover:bg-gray-950 transition"
                                                title="Delete session"
                                                aria-label="Delete session"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                            <div className="w-9 h-9 rounded-lg bg-gray-950 border border-gray-800 flex items-center justify-center text-gray-400 group-hover:text-white group-hover:border-gray-600 transition">
                                                <ChevronRight className="w-4 h-4" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default Interviews;
