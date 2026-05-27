import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getInterviewById, startInterview, submitInterview } from "../services/interviewService";
import toast from "react-hot-toast";
import {
    ChevronRight,
    Send,
    AlertTriangle,
    Loader2,
    Clock,
    CheckCircle2,
} from "lucide-react";

// ─── Minimal session layout (no sidebar — full focus mode) ──────────────────
const SessionLayout = ({ children }) => (
    <div className="min-h-screen bg-gray-950 text-white">{children}</div>
);

const InterviewSession = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    // Data state
    const [interview, setInterview] = useState(null);
    const [loading, setLoading] = useState(true);

    // Session state
    const [currentIndex, setCurrentIndex] = useState(0);
    const [answers, setAnswers] = useState({}); // { [questionId]: string }
    const [submitting, setSubmitting] = useState(false);
    const [startTime] = useState(Date.now());
    const textareaRef = useRef(null);

    // ── Load interview + mark as in-progress on mount ──────────────────────
    useEffect(() => {
        const initSession = async () => {
            try {
                const data = await getInterviewById(id);

                // If already completed, redirect to feedback immediately
                if (data.status === "completed") {
                    navigate(`/interviews/${id}/feedback`, { replace: true });
                    return;
                }

                setInterview(data);

                // Mark as in-progress (idempotent — safe if already in-progress)
                await startInterview(id);
            } catch (err) {
                toast.error(err.response?.data?.message || "Failed to load session");
                navigate("/interviews");
            } finally {
                setLoading(false);
            }
        };

        initSession();
    }, [id, navigate]);

    // ── Auto-focus textarea when question changes ─────────────────────────
    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.focus();
        }
    }, [currentIndex]);

    // ── Warn user before navigating away mid-session ──────────────────────
    useEffect(() => {
        const handleBeforeUnload = (e) => {
            e.preventDefault();
            e.returnValue = "";
        };
        window.addEventListener("beforeunload", handleBeforeUnload);
        return () => window.removeEventListener("beforeunload", handleBeforeUnload);
    }, []);

    // ── Keyboard shortcut: Ctrl+Enter to advance ──────────────────────────
    const handleKeyDown = useCallback(
        (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                e.preventDefault();
                handleNext();
            }
        },
        [currentIndex, answers, interview] // eslint-disable-line
    );

    const currentQuestion = interview?.questions?.[currentIndex];
    const currentAnswer = answers[currentQuestion?._id] || "";
    const isLastQuestion = currentIndex === (interview?.questions?.length ?? 1) - 1;
    const totalQuestions = interview?.questions?.length ?? 0;
    const progressPercent = ((currentIndex + 1) / totalQuestions) * 100;

    const handleAnswerChange = (value) => {
        if (!currentQuestion) return;
        setAnswers((prev) => ({ ...prev, [currentQuestion._id]: value }));
    };

    const handleNext = () => {
        if (!currentAnswer.trim()) {
            toast.error("Please write an answer before continuing");
            return;
        }
        if (!isLastQuestion) {
            setCurrentIndex((prev) => prev + 1);
        }
    };

    const handleSubmit = async () => {
        if (!currentAnswer.trim()) {
            toast.error("Please write an answer before submitting");
            return;
        }

        // Check all questions have been answered
        const unanswered = interview.questions.filter(
            (q) => !answers[q._id]?.trim()
        );
        if (unanswered.length > 0) {
            toast.error(
                `${unanswered.length} question(s) still need an answer. Please go back and complete them.`
            );
            return;
        }

        setSubmitting(true);

        try {
            // Build the answers array expected by the backend
            const answersPayload = interview.questions.map((q) => ({
                questionId: q._id,
                answer: answers[q._id] || "",
            }));

            // Calculate duration in minutes
            const durationMinutes = Math.round((Date.now() - startTime) / 60000);

            await submitInterview(id, answersPayload, durationMinutes);

            toast.success("Interview submitted! Generating your feedback report...");
            navigate(`/interviews/${id}/feedback`);
        } catch (err) {
            toast.error(err.response?.data?.message || "Submission failed. Please try again.");
            setSubmitting(false);
        }
    };

    // ─── Loading state ──────────────────────────────────────────────────────
    if (loading) {
        return (
            <SessionLayout>
                <div className="flex flex-col items-center justify-center min-h-screen gap-4">
                    <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-gray-400 text-sm">Loading your interview session...</p>
                </div>
            </SessionLayout>
        );
    }

    if (!interview) return null;

    // ─── Submitting state (waiting for Gemini evaluation) ──────────────────
    if (submitting) {
        return (
            <SessionLayout>
                <div className="flex flex-col items-center justify-center min-h-screen gap-6 px-4 text-center max-w-md mx-auto">
                    <div className="relative">
                        <div className="absolute inset-0 bg-brand-500/20 blur-3xl rounded-full animate-pulse" />
                        <div className="relative w-20 h-20 rounded-2xl bg-gray-900 border border-brand-500/30 flex items-center justify-center">
                            <Loader2 className="w-10 h-10 text-brand-400 animate-spin" />
                        </div>
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-white mb-2">
                            Evaluating Your Answers
                        </h2>
                        <p className="text-gray-400 text-sm leading-relaxed">
                            Gemini AI is reviewing each of your answers against the ideal
                            responses and generating your personalised feedback report. This
                            usually takes 10–20 seconds.
                        </p>
                    </div>
                    <div className="w-full bg-gray-900 border border-gray-800 rounded-full h-1.5 overflow-hidden">
                        <div className="h-full bg-brand-500 rounded-full animate-pulse w-2/3" />
                    </div>
                </div>
            </SessionLayout>
        );
    }

    return (
        <SessionLayout>
            {/* ── Top Progress Bar ─────────────────────────────────────────── */}
            <div className="fixed top-0 left-0 right-0 z-50 bg-gray-950/95 border-b border-gray-800 backdrop-blur-sm">
                <div className="max-w-3xl mx-auto px-6 py-3 flex items-center gap-4">
                    {/* Role + status */}
                    <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-400 truncate">
                            <span className="text-brand-400 font-medium">{interview.role}</span>
                            {" · "}
                            <span className="capitalize">{interview.difficulty}</span>
                            {" · "}
                            <span className="capitalize">{interview.type}</span>
                        </p>
                    </div>

                    {/* Question counter */}
                    <div className="flex items-center gap-2 text-sm font-semibold text-white flex-shrink-0">
                        <span className="text-brand-400">{currentIndex + 1}</span>
                        <span className="text-gray-600">/</span>
                        <span>{totalQuestions}</span>
                    </div>
                </div>

                {/* Progress fill bar */}
                <div className="h-0.5 bg-gray-800">
                    <div
                        className="h-full bg-brand-500 transition-all duration-500 ease-out"
                        style={{ width: `${progressPercent}%` }}
                    />
                </div>
            </div>

            {/* ── Main Content ─────────────────────────────────────────────── */}
            <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-28 pb-16 flex flex-col min-h-screen">

                {/* Question breadcrumb dots */}
                <div className="flex items-center gap-1.5 mb-8">
                    {interview.questions.map((q, idx) => {
                        const answered = !!answers[q._id]?.trim();
                        const isActive = idx === currentIndex;
                        return (
                            <button
                                key={q._id}
                                onClick={() => {
                                    if (idx < currentIndex || answered) {
                                        setCurrentIndex(idx);
                                    }
                                }}
                                className={`transition-all duration-200 rounded-full ${
                                    isActive
                                        ? "w-6 h-2 bg-brand-500"
                                        : answered
                                          ? "w-2 h-2 bg-brand-600/60 hover:bg-brand-500 cursor-pointer"
                                          : "w-2 h-2 bg-gray-700"
                                }`}
                                title={`Question ${idx + 1}`}
                            />
                        );
                    })}
                </div>

                {/* Question card */}
                <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 sm:p-8 mb-6">
                    <div className="flex items-start gap-4">
                        <div className="w-9 h-9 rounded-xl bg-brand-600/10 border border-brand-600/20 flex items-center justify-center text-brand-400 font-bold text-sm flex-shrink-0">
                            {currentIndex + 1}
                        </div>
                        <div className="flex-1">
                            {currentQuestion?.topic && (
                                <span className="inline-block text-[10px] bg-gray-800 border border-gray-700 text-gray-400 px-2 py-0.5 rounded-md font-medium mb-3">
                                    {currentQuestion.topic}
                                </span>
                            )}
                            <p className="text-lg font-semibold text-white leading-relaxed">
                                {currentQuestion?.question}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Answer textarea */}
                <div className="flex-1 flex flex-col">
                    <label className="block text-xs font-medium text-gray-400 mb-2">
                        Your Answer
                        <span className="text-gray-600 ml-2 font-normal">
                            · Ctrl+Enter to {isLastQuestion ? "submit" : "continue"}
                        </span>
                    </label>
                    <textarea
                        ref={textareaRef}
                        value={currentAnswer}
                        onChange={(e) => handleAnswerChange(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Type your answer here. Be thorough — explain your reasoning, give examples, and mention trade-offs where relevant..."
                        maxLength={5000}
                        rows={10}
                        className="flex-1 w-full bg-gray-900 border border-gray-800 focus:border-brand-500 rounded-2xl px-5 py-4 text-white text-sm leading-relaxed resize-none focus:outline-none transition placeholder-gray-600 min-h-[200px]"
                    />

                    {/* Character count + warning */}
                    <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-1.5 text-xs text-gray-500">
                            {currentAnswer.length > 4500 && (
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                            )}
                            <span
                                className={currentAnswer.length > 4500 ? "text-amber-400" : ""}
                            >
                                {currentAnswer.length} / 5000
                            </span>
                        </div>
                        {currentAnswer.trim() && (
                            <div className="flex items-center gap-1 text-xs text-emerald-400">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Answer saved
                            </div>
                        )}
                    </div>
                </div>

                {/* Navigation */}
                <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-800">
                    {/* Back button */}
                    <button
                        onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                        disabled={currentIndex === 0}
                        className="text-sm text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition px-4 py-2.5 rounded-lg hover:bg-gray-800"
                    >
                        ← Previous
                    </button>

                    {/* Skip counter hint */}
                    <div className="flex items-center gap-2 text-xs text-gray-600">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                            {Object.values(answers).filter((a) => a?.trim()).length} of{" "}
                            {totalQuestions} answered
                        </span>
                    </div>

                    {/* Next / Submit */}
                    {isLastQuestion ? (
                        <button
                            onClick={handleSubmit}
                            disabled={!currentAnswer.trim()}
                            className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold px-6 py-2.5 rounded-xl transition shadow-lg shadow-brand-900/30"
                        >
                            <Send className="w-4 h-4" />
                            Submit Interview
                        </button>
                    ) : (
                        <button
                            onClick={handleNext}
                            disabled={!currentAnswer.trim()}
                            className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold px-6 py-2.5 rounded-xl transition"
                        >
                            Next Question
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>
        </SessionLayout>
    );
};

export default InterviewSession;
