import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import { getInterviewById } from "../services/interviewService";
import toast from "react-hot-toast";
import {
    ArrowLeft,
    ChevronDown,
    ChevronUp,
    RotateCcw,
    Trophy,
    TrendingUp,
    AlertCircle,
    Lightbulb,
    CheckCircle2,
    XCircle,
    Sparkles,
    Clock,
    HelpCircle,
} from "lucide-react";

// ─── Score Ring Component ────────────────────────────────────────────────────
const ScoreRing = ({ score }) => {
    const size = 140;
    const strokeWidth = 10;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (score / 100) * circumference;

    const color =
        score >= 75 ? "#10b981" : score >= 50 ? "#f59e0b" : "#ef4444";

    const label =
        score >= 75 ? "Excellent" : score >= 50 ? "Good" : score >= 25 ? "Needs Work" : "Try Again";

    return (
        <div className="flex flex-col items-center gap-3">
            <div className="relative" style={{ width: size, height: size }}>
                {/* Background ring */}
                <svg width={size} height={size} className="rotate-[-90deg]">
                    <circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="none"
                        stroke="#1f2937"
                        strokeWidth={strokeWidth}
                    />
                    {/* Score arc */}
                    <circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="none"
                        stroke={color}
                        strokeWidth={strokeWidth}
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        style={{ transition: "stroke-dashoffset 1s ease-out" }}
                    />
                </svg>
                {/* Score text overlay */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold text-white">{score}</span>
                    <span className="text-xs text-gray-400">/ 100</span>
                </div>
            </div>
            <span className="text-sm font-semibold" style={{ color }}>
                {label}
            </span>
        </div>
    );
};

// ─── Per-question score badge ────────────────────────────────────────────────
const QuestionScore = ({ score }) => {
    if (score === undefined || score === null) return null;
    const color =
        score >= 8
            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
            : score >= 5
              ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
              : "bg-red-500/10 text-red-400 border-red-500/20";
    return (
        <span className={`text-xs px-2 py-0.5 rounded-full border font-semibold ${color}`}>
            {score}/10
        </span>
    );
};

// ─── Main Component ──────────────────────────────────────────────────────────
const InterviewFeedback = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [interview, setInterview] = useState(null);
    const [loading, setLoading] = useState(true);
    const [expandedIdx, setExpandedIdx] = useState(null);

    useEffect(() => {
        const fetchFeedback = async () => {
            try {
                const data = await getInterviewById(id);
                // If not completed yet, redirect back to session
                if (data.status !== "completed") {
                    toast.error("This interview hasn't been submitted yet.");
                    navigate(`/interviews/${id}/session`, { replace: true });
                    return;
                }
                setInterview(data);
            } catch (err) {
                toast.error(err.response?.data?.message || "Failed to load feedback");
                navigate("/interviews");
            } finally {
                setLoading(false);
            }
        };
        fetchFeedback();
    }, [id, navigate]);

    const toggleQuestion = (idx) => {
        setExpandedIdx((prev) => (prev === idx ? null : idx));
    };

    // ── Loading ──────────────────────────────────────────────────────────────
    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center h-[70vh]">
                    <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
                </div>
            </DashboardLayout>
        );
    }

    if (!interview) return null;

    const { feedback, score, questions, role, difficulty, type, duration } = interview;

    return (
        <DashboardLayout>
            <div className="max-w-4xl mx-auto space-y-6">

                {/* ── Back navigation ──────────────────────────────────────── */}
                <div className="flex items-center justify-between">
                    <Link
                        to="/interviews"
                        className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Interviews
                    </Link>
                    <button
                        onClick={() => navigate(`/interviews/${id}`)}
                        className="text-xs text-gray-400 hover:text-white transition"
                    >
                        View workspace →
                    </button>
                </div>

                {/* ── Score Hero ────────────────────────────────────────────── */}
                <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 relative overflow-hidden">
                    {/* Subtle background glow */}
                    <div
                        className="absolute -top-10 -right-10 w-48 h-48 rounded-full blur-3xl opacity-10"
                        style={{
                            background:
                                score >= 75
                                    ? "#10b981"
                                    : score >= 50
                                      ? "#f59e0b"
                                      : "#ef4444",
                        }}
                    />
                    <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-8">
                        <ScoreRing score={score} />

                        <div className="flex-1 text-center sm:text-left space-y-3">
                            <div className="flex items-center gap-2 justify-center sm:justify-start flex-wrap">
                                <Trophy className="w-5 h-5 text-brand-400" />
                                <h1 className="text-xl font-bold text-white">
                                    Interview Complete
                                </h1>
                            </div>
                            <p className="text-gray-400 text-sm">
                                <span className="text-white font-medium">{role}</span>
                                {" · "}
                                <span className="capitalize">{difficulty}</span>
                                {" · "}
                                <span className="capitalize">{type}</span>
                            </p>

                            {/* Meta stats */}
                            <div className="flex flex-wrap gap-4 justify-center sm:justify-start pt-1">
                                <div className="flex items-center gap-1.5 text-xs text-gray-400">
                                    <HelpCircle className="w-3.5 h-3.5 text-gray-500" />
                                    {questions.length} Questions
                                </div>
                                {duration > 0 && (
                                    <div className="flex items-center gap-1.5 text-xs text-gray-400">
                                        <Clock className="w-3.5 h-3.5 text-gray-500" />
                                        {duration} min
                                    </div>
                                )}
                                <div className="flex items-center gap-1.5 text-xs text-gray-400">
                                    <TrendingUp className="w-3.5 h-3.5 text-gray-500" />
                                    Avg {score}/100
                                </div>
                            </div>

                            {/* Retake CTA */}
                            <div className="pt-2">
                                <button
                                    onClick={() => navigate("/interviews/new")}
                                    className="inline-flex items-center gap-2 text-sm bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 rounded-xl font-medium transition"
                                >
                                    <RotateCcw className="w-4 h-4" />
                                    Start New Interview
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── Summary Cards: Strengths / Weaknesses / Suggestions ───── */}
                {(feedback?.strengths?.length > 0 ||
                    feedback?.weaknesses?.length > 0 ||
                    feedback?.suggestions?.length > 0) && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                        {/* Strengths */}
                        <div className="bg-emerald-950/30 border border-emerald-900/40 rounded-xl p-5 space-y-3">
                            <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
                                <CheckCircle2 className="w-4 h-4" />
                                Strengths
                            </div>
                            {feedback?.strengths?.length > 0 ? (
                                <ul className="space-y-2">
                                    {feedback.strengths.map((s, i) => (
                                        <li key={i} className="flex items-start gap-2 text-xs text-gray-300 leading-relaxed">
                                            <span className="text-emerald-400 mt-0.5 flex-shrink-0">✓</span>
                                            {s}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-xs text-gray-500 italic">No strengths noted</p>
                            )}
                        </div>

                        {/* Weaknesses */}
                        <div className="bg-red-950/20 border border-red-900/30 rounded-xl p-5 space-y-3">
                            <div className="flex items-center gap-2 text-red-400 text-sm font-semibold">
                                <XCircle className="w-4 h-4" />
                                Areas to Improve
                            </div>
                            {feedback?.weaknesses?.length > 0 ? (
                                <ul className="space-y-2">
                                    {feedback.weaknesses.map((w, i) => (
                                        <li key={i} className="flex items-start gap-2 text-xs text-gray-300 leading-relaxed">
                                            <span className="text-red-400 mt-0.5 flex-shrink-0">✗</span>
                                            {w}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-xs text-gray-500 italic">No weaknesses noted</p>
                            )}
                        </div>

                        {/* Suggestions */}
                        <div className="bg-amber-950/20 border border-amber-900/30 rounded-xl p-5 space-y-3">
                            <div className="flex items-center gap-2 text-amber-400 text-sm font-semibold">
                                <Lightbulb className="w-4 h-4" />
                                Suggestions
                            </div>
                            {feedback?.suggestions?.length > 0 ? (
                                <ul className="space-y-2">
                                    {feedback.suggestions.map((s, i) => (
                                        <li key={i} className="flex items-start gap-2 text-xs text-gray-300 leading-relaxed">
                                            <span className="text-amber-400 mt-0.5 flex-shrink-0">→</span>
                                            {s}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-xs text-gray-500 italic">No suggestions noted</p>
                            )}
                        </div>
                    </div>
                )}

                {/* ── Per-Question Breakdown ────────────────────────────────── */}
                <div>
                    <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                        <AlertCircle className="w-5 h-5 text-brand-400" />
                        Question-by-Question Breakdown
                    </h2>

                    <div className="space-y-3">
                        {questions.map((q, idx) => {
                            const isExpanded = expandedIdx === idx;
                            const scoreVal = q.score;

                            return (
                                <div
                                    key={q._id || idx}
                                    className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden"
                                >
                                    {/* Accordion header */}
                                    <button
                                        onClick={() => toggleQuestion(idx)}
                                        className="w-full flex items-start justify-between gap-4 p-5 text-left hover:bg-gray-800/40 transition"
                                    >
                                        <div className="flex-1 space-y-2">
                                            <div className="flex items-center gap-3 flex-wrap">
                                                <span className="text-xs font-semibold text-brand-400">
                                                    Q{idx + 1}
                                                </span>
                                                {q.topic && (
                                                    <span className="text-[10px] bg-gray-800 border border-gray-700 text-gray-400 px-2 py-0.5 rounded-md">
                                                        {q.topic}
                                                    </span>
                                                )}
                                                <QuestionScore score={scoreVal} />
                                            </div>
                                            <p className="text-sm font-medium text-white leading-relaxed">
                                                {q.question}
                                            </p>
                                            {/* AI feedback summary (always visible) */}
                                            {q.feedback && (
                                                <p className="text-xs text-gray-400 italic">
                                                    {q.feedback}
                                                </p>
                                            )}
                                        </div>
                                        <div className="text-gray-500 flex-shrink-0 mt-1">
                                            {isExpanded ? (
                                                <ChevronUp className="w-4 h-4" />
                                            ) : (
                                                <ChevronDown className="w-4 h-4" />
                                            )}
                                        </div>
                                    </button>

                                    {/* Expanded content */}
                                    {isExpanded && (
                                        <div className="border-t border-gray-800 divide-y divide-gray-800">
                                            {/* Your answer */}
                                            <div className="p-5 space-y-2">
                                                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                                                    Your Answer
                                                </p>
                                                <p className="text-sm text-gray-300 leading-relaxed bg-gray-950/60 rounded-xl p-4 border border-gray-800">
                                                    {q.answer?.trim()
                                                        ? q.answer
                                                        : <span className="text-gray-600 italic">No answer provided</span>}
                                                </p>
                                            </div>

                                            {/* AI ideal answer */}
                                            <div className="p-5 space-y-2">
                                                <p className="text-xs font-semibold text-brand-400 uppercase tracking-wider flex items-center gap-1.5">
                                                    <Sparkles className="w-3.5 h-3.5" />
                                                    AI Ideal Answer
                                                </p>
                                                <p className="text-sm text-gray-300 leading-relaxed bg-gray-950/60 rounded-xl p-4 border border-gray-800">
                                                    {q.aiAnswer}
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* ── Bottom CTA row ────────────────────────────────────────── */}
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button
                        onClick={() => navigate("/interviews/new")}
                        className="flex-1 flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold py-3 rounded-xl transition"
                    >
                        <RotateCcw className="w-4 h-4" />
                        Start New Interview
                    </button>
                    <button
                        onClick={() => navigate("/interviews")}
                        className="flex-1 flex items-center justify-center gap-2 bg-gray-800 hover:bg-gray-700 text-white text-sm font-medium py-3 rounded-xl transition"
                    >
                        Back to All Interviews
                    </button>
                </div>

            </div>
        </DashboardLayout>
    );
};

export default InterviewFeedback;
