import { useState, useEffect, useRef, useCallback } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import { analyzeResume, getResumeHistory, deleteResumeAnalysis } from "../services/resumeService";
import toast from "react-hot-toast";
import {
  Upload, FileText, Trash2, ChevronDown, ChevronUp,
  Sparkles, Target, CheckCircle2, XCircle, Lightbulb,
  Zap, Clock, BarChart2, Briefcase, Plus, ArrowRight,
  History, X, FileSearch, RefreshCw,
} from "lucide-react";

// ─── Constants ────────────────────────────────────────────────────────────────
const ANALYSIS_STEPS = [
  { label: "Extracting PDF content", icon: FileText },
  { label: "Analysing resume structure & sections", icon: BarChart2 },
  { label: "Checking ATS compatibility signals", icon: Target },
  { label: "Running keyword gap analysis", icon: FileSearch },
  { label: "Generating improvement report", icon: Sparkles },
];

const SECTION_LABELS = {
  summary: "Summary / Objective",
  experience: "Work Experience",
  skills: "Skills",
  education: "Education",
  projects: "Projects",
};

// ─── Score Ring (reused from InterviewFeedback pattern) ───────────────────────
const ScoreRing = ({ score, label, size = 120, strokeWidth = 9, colorOverride }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = colorOverride || (score >= 75 ? "#10b981" : score >= 50 ? "#f59e0b" : "#ef4444");
  const grade = score >= 75 ? "Excellent" : score >= 50 ? "Good" : score >= 25 ? "Needs Work" : "Poor";

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="rotate-[-90deg]">
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#1f2937" strokeWidth={strokeWidth} />
          <circle
            cx={size / 2} cy={size / 2} r={radius} fill="none"
            stroke={color} strokeWidth={strokeWidth} strokeLinecap="round"
            strokeDasharray={circumference} strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 1s ease-out" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-white">{score}</span>
          <span className="text-[10px] text-gray-400">/100</span>
        </div>
      </div>
      <div className="text-center">
        <p className="text-xs font-semibold" style={{ color }}>{grade}</p>
        <p className="text-[10px] text-gray-500 mt-0.5">{label}</p>
      </div>
    </div>
  );
};

// ─── Section Rating Bar ───────────────────────────────────────────────────────
const SectionBar = ({ label, score }) => {
  const pct = (score / 10) * 100;
  const color = score >= 8 ? "#10b981" : score >= 6 ? "#f59e0b" : score >= 4 ? "#f97316" : "#ef4444";
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-gray-300">{label}</span>
        <span className="font-semibold" style={{ color }}>{score}/10</span>
      </div>
      <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
};

// ─── Keyword Badge ────────────────────────────────────────────────────────────
const KeywordBadge = ({ word, found }) => (
  <span className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full border font-medium ${
    found
      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
      : "bg-red-500/10 text-red-400 border-red-500/20"
  }`}>
    {found ? "✓" : "✗"} {word}
  </span>
);

// ─── Rewrite Suggestion Card ──────────────────────────────────────────────────
const RewriteCard = ({ suggestion, index }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-gray-950 border border-gray-800 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(p => !p)}
        className="w-full flex items-center justify-between gap-3 p-4 text-left hover:bg-gray-900/60 transition"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-bold text-brand-400 flex-shrink-0">#{index + 1}</span>
          <span className="text-sm font-medium text-white truncate">{suggestion.section}</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-gray-500 flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-500 flex-shrink-0" />}
      </button>
      {open && (
        <div className="border-t border-gray-800 divide-y divide-gray-800">
          {suggestion.original && (
            <div className="p-4 space-y-1">
              <p className="text-[10px] font-semibold text-red-400 uppercase tracking-wider">Current</p>
              <p className="text-xs text-gray-400 leading-relaxed bg-red-950/20 border border-red-900/30 rounded-lg p-3">{suggestion.original}</p>
            </div>
          )}
          <div className="p-4 space-y-1">
            <p className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> AI Suggested Rewrite
            </p>
            <p className="text-xs text-gray-300 leading-relaxed bg-emerald-950/20 border border-emerald-900/30 rounded-lg p-3">{suggestion.improved}</p>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── History Entry ────────────────────────────────────────────────────────────
const HistoryEntry = ({ entry, onSelect, onDelete, isActive }) => {
  const modeColor = entry.mode === "jd-match" ? "text-purple-400 bg-purple-950/40 border-purple-900/40" : "text-brand-400 bg-brand-950/40 border-brand-900/40";
  return (
    <div className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
      isActive ? "border-brand-500/50 bg-brand-950/20" : "border-gray-800 hover:border-gray-700 hover:bg-gray-900/40"
    }`} onClick={() => onSelect(entry)}>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${modeColor}`}>
            {entry.mode === "jd-match" ? "JD Match" : "Review"}
          </span>
          <span className="text-xs font-bold text-white">{entry.atsScore}%</span>
          {entry.mode === "jd-match" && (
            <span className="text-xs text-purple-400">· {entry.jdMatchScore}% JD</span>
          )}
        </div>
        <p className="text-xs text-gray-400 truncate">{entry.filename || "resume.pdf"}</p>
        {entry.role && <p className="text-[10px] text-gray-600 truncate">{entry.role}</p>}
        <p className="text-[10px] text-gray-600 mt-0.5">{new Date(entry.createdAt).toLocaleDateString()}</p>
      </div>
      <button
        onClick={e => { e.stopPropagation(); onDelete(entry._id); }}
        className="text-gray-600 hover:text-red-400 transition flex-shrink-0 p-1"
        title="Delete"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

// ─── Upload Zone ──────────────────────────────────────────────────────────────
const UploadZone = ({ onFile, dragging, setDragging, fileInputRef }) => {
  const handleDrop = useCallback(e => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  }, [onFile, setDragging]);

  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
      className={`relative flex flex-col items-center justify-center gap-4 border-2 border-dashed rounded-2xl p-12 cursor-pointer transition-all duration-200 ${
        dragging
          ? "border-brand-500 bg-brand-500/5"
          : "border-gray-700 hover:border-brand-500/50 hover:bg-gray-900/40"
      }`}
    >
      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all ${
        dragging ? "bg-brand-500/20 border border-brand-500/40" : "bg-gray-900 border border-gray-800"
      }`}>
        <Upload className={`w-8 h-8 transition-colors ${dragging ? "text-brand-400" : "text-gray-500"}`} />
      </div>
      <div className="text-center">
        <p className="text-sm font-semibold text-white mb-1">
          {dragging ? "Drop your PDF here" : "Drag & drop your resume PDF"}
        </p>
        <p className="text-xs text-gray-500">or click to browse · PDF only · max 5 MB</p>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={e => { if (e.target.files?.[0]) onFile(e.target.files[0]); }}
      />
    </div>
  );
};

// ─── Analyzing Stepper ────────────────────────────────────────────────────────
const AnalyzingScreen = ({ step, mode }) => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] text-center max-w-lg mx-auto px-4">
    <div className="relative mb-8">
      <div className="absolute inset-0 bg-brand-500/20 blur-3xl rounded-full animate-pulse" />
      <div className="relative w-20 h-20 rounded-2xl bg-gray-900 border border-brand-500/30 flex items-center justify-center">
        <Sparkles className="w-10 h-10 text-brand-400 animate-pulse" />
      </div>
    </div>
    <h2 className="text-2xl font-bold text-white mb-2">
      {mode === "jd-match" ? "Matching to Job Description" : "Analysing Your Resume"}
    </h2>
    <p className="text-gray-400 text-sm mb-10">
      Gemini AI is evaluating your resume. This usually takes 10–20 seconds.
    </p>
    <div className="w-full bg-gray-900/50 border border-gray-800 rounded-2xl p-6 text-left space-y-4">
      {ANALYSIS_STEPS.map((s, idx) => {
        const Icon = s.icon;
        const done = idx < step;
        const active = idx === step;
        return (
          <div key={idx} className="flex items-center gap-4">
            <div className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all ${
              done ? "bg-green-950/50 border-green-500/50 text-green-400"
                : active ? "bg-brand-950/50 border-brand-500 text-brand-400 animate-pulse scale-105"
                  : "bg-gray-950/50 border-gray-800 text-gray-600"
            }`}>
              {done ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
            </div>
            <p className={`text-sm font-medium ${
              done ? "text-gray-500 line-through decoration-gray-700/50"
                : active ? "text-brand-400"
                  : "text-gray-600"
            }`}>{s.label}</p>
          </div>
        );
      })}
    </div>
    <div className="w-full bg-gray-900 border border-gray-800 rounded-full h-1.5 mt-8 overflow-hidden">
      <div
        className="h-full bg-brand-500 rounded-full transition-all duration-700 ease-out"
        style={{ width: `${((step + 1) / ANALYSIS_STEPS.length) * 100}%` }}
      />
    </div>
  </div>
);

// ─── Results Dashboard ────────────────────────────────────────────────────────
const ResultsDashboard = ({ analysis, onNewAnalysis }) => {
  const isJD = analysis.mode === "jd-match";

  return (
    <div className="space-y-6">
      {/* Action bar */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-brand-400" />
            {analysis.filename || "resume.pdf"}
          </h2>
          <div className="flex items-center gap-2 mt-1">
            {analysis.role && (
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Briefcase className="w-3 h-3" /> {analysis.role}
              </span>
            )}
            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
              isJD ? "text-purple-400 bg-purple-950/40 border-purple-900/40" : "text-brand-400 bg-brand-950/40 border-brand-900/40"
            }`}>{isJD ? "JD Match" : "Review"}</span>
            <span className="text-[10px] text-gray-600">{new Date(analysis.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
        <button
          onClick={onNewAnalysis}
          className="flex items-center gap-2 text-sm bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-xl transition font-medium"
        >
          <Plus className="w-4 h-4" /> New Analysis
        </button>
      </div>

      {/* Score rings */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
        <div className={`flex ${isJD ? "gap-12 justify-center" : "justify-center"}`}>
          <ScoreRing score={analysis.atsScore} label="ATS Score" />
          {isJD && (
            <>
              <div className="w-px bg-gray-800" />
              <ScoreRing
                score={analysis.jdMatchScore}
                label="JD Match Score"
                colorOverride={analysis.jdMatchScore >= 75 ? "#8b5cf6" : analysis.jdMatchScore >= 50 ? "#06b6d4" : "#ef4444"}
              />
            </>
          )}
        </div>
      </div>

      {/* Section Ratings */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-brand-400" /> Section Ratings
        </h3>
        <div className="space-y-3">
          {Object.entries(SECTION_LABELS).map(([key, label]) => (
            <SectionBar key={key} label={label} score={analysis.sections?.[key] ?? 0} />
          ))}
        </div>
      </div>

      {/* Keyword Analysis */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Target className="w-4 h-4 text-brand-400" /> Keyword Analysis
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Found ({analysis.foundKeywords?.length ?? 0})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {analysis.foundKeywords?.length > 0
                ? analysis.foundKeywords.map(k => <KeywordBadge key={k} word={k} found />)
                : <p className="text-xs text-gray-600 italic">None detected</p>}
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-medium text-red-400 flex items-center gap-1">
              <XCircle className="w-3.5 h-3.5" /> Missing ({analysis.missingKeywords?.length ?? 0})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {analysis.missingKeywords?.length > 0
                ? analysis.missingKeywords.map(k => <KeywordBadge key={k} word={k} found={false} />)
                : <p className="text-xs text-emerald-400 italic">No gaps found!</p>}
            </div>
          </div>
        </div>
      </div>

      {/* JD Requirements Coverage */}
      {isJD && (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-purple-400" /> JD Requirements Coverage
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <p className="text-xs font-medium text-emerald-400">✓ Matched ({analysis.matchedRequirements?.length ?? 0})</p>
              <ul className="space-y-1.5">
                {analysis.matchedRequirements?.map((r, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-gray-300">
                    <span className="text-emerald-400 flex-shrink-0 mt-0.5">✓</span>{r}
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium text-red-400">✗ Missing ({analysis.unmatchedRequirements?.length ?? 0})</p>
              <ul className="space-y-1.5">
                {analysis.unmatchedRequirements?.map((r, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-gray-300">
                    <span className="text-red-400 flex-shrink-0 mt-0.5">✗</span>{r}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Strengths / Weaknesses / Suggestions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-emerald-950/30 border border-emerald-900/40 rounded-xl p-5 space-y-3">
          <p className="text-sm font-semibold text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Strengths
          </p>
          <ul className="space-y-2">
            {analysis.strengths?.map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-gray-300 leading-relaxed">
                <span className="text-emerald-400 flex-shrink-0 mt-0.5">✓</span>{s}
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-red-950/20 border border-red-900/30 rounded-xl p-5 space-y-3">
          <p className="text-sm font-semibold text-red-400 flex items-center gap-2">
            <XCircle className="w-4 h-4" /> Weaknesses
          </p>
          <ul className="space-y-2">
            {analysis.weaknesses?.map((w, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-gray-300 leading-relaxed">
                <span className="text-red-400 flex-shrink-0 mt-0.5">✗</span>{w}
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-amber-950/20 border border-amber-900/30 rounded-xl p-5 space-y-3">
          <p className="text-sm font-semibold text-amber-400 flex items-center gap-2">
            <Lightbulb className="w-4 h-4" /> Suggestions
          </p>
          <ul className="space-y-2">
            {analysis.suggestions?.map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-gray-300 leading-relaxed">
                <span className="text-amber-400 flex-shrink-0 mt-0.5">→</span>{s}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* JD Rewrite Suggestions */}
      {isJD && analysis.rewriteSuggestions?.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-400" /> AI Rewrite Suggestions
            <span className="text-xs text-gray-500 font-normal">— tailor your resume to this JD</span>
          </h3>
          <div className="space-y-3">
            {analysis.rewriteSuggestions.map((s, i) => (
              <RewriteCard key={i} suggestion={s} index={i} />
            ))}
          </div>
        </div>
      )}

      {/* Quick Tips */}
      {analysis.quickTips?.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Zap className="w-4 h-4 text-yellow-400" /> Quick Wins
          </h3>
          <ol className="space-y-2">
            {analysis.quickTips.map((tip, i) => (
              <li key={i} className="flex items-start gap-3 text-xs text-gray-300 leading-relaxed">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-[10px] font-bold flex items-center justify-center">{i + 1}</span>
                {tip}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────
const Resume = () => {
  // Upload state
  const [file, setFile] = useState(null);
  const [role, setRole] = useState("");
  const [mode, setMode] = useState("review"); // 'review' | 'jd-match'
  const [jobDescription, setJobDescription] = useState("");
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef(null);

  // Analyzing animation
  const [analyzing, setAnalyzing] = useState(false);
  const [step, setStep] = useState(0);

  // Results & history
  const [activeAnalysis, setActiveAnalysis] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [showHistory, setShowHistory] = useState(false);

  // Load history on mount
  useEffect(() => {
    getResumeHistory()
      .then(setHistory)
      .catch(() => {})
      .finally(() => setHistoryLoading(false));
  }, []);

  // Stepper animation while analyzing
  useEffect(() => {
    let interval;
    if (analyzing) {
      interval = setInterval(() => {
        setStep(p => (p < ANALYSIS_STEPS.length - 1 ? p + 1 : p));
      }, 2800);
    } else {
      setStep(0);
    }
    return () => clearInterval(interval);
  }, [analyzing]);

  const handleFile = useCallback((f) => {
    if (f.type !== "application/pdf") {
      toast.error("Only PDF files are accepted.");
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      toast.error("File size exceeds 5 MB limit.");
      return;
    }
    setFile(f);
  }, []);

  const handleAnalyze = async () => {
    if (!file) { toast.error("Please upload a PDF resume first."); return; }
    if (mode === "jd-match" && jobDescription.trim().length < 50) {
      toast.error("Please paste a job description (at least 50 characters) for JD Match mode.");
      return;
    }
    setAnalyzing(true);
    try {
      const result = await analyzeResume(file, role, mode, jobDescription);
      setActiveAnalysis(result);
      setHistory(prev => [result, ...prev]);
      toast.success("Analysis complete!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Analysis failed. Please try again.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteResumeAnalysis(id);
      setHistory(prev => prev.filter(h => h._id !== id));
      if (activeAnalysis?._id === id) setActiveAnalysis(null);
      toast.success("Analysis deleted.");
    } catch {
      toast.error("Could not delete analysis.");
    }
  };

  const handleNewAnalysis = () => {
    setActiveAnalysis(null);
    setFile(null);
    setRole("");
    setJobDescription("");
    setMode("review");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-xl font-semibold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-brand-400" /> Resume Analyzer
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            AI-powered ATS scoring, keyword gap analysis &amp; job description matching
          </p>
        </div>
        <button
          onClick={() => setShowHistory(p => !p)}
          className={`flex items-center gap-2 text-sm px-4 py-2 rounded-xl border transition ${
            showHistory ? "bg-brand-600/20 border-brand-500 text-brand-400" : "bg-gray-900 border-gray-800 text-gray-400 hover:text-white hover:border-gray-700"
          }`}
        >
          <History className="w-4 h-4" />
          History {history.length > 0 && <span className="text-xs bg-brand-600 text-white rounded-full px-1.5 py-0.5">{history.length}</span>}
        </button>
      </div>

      <div className={`flex gap-6 ${showHistory ? "items-start" : ""}`}>
        {/* ── Main Content ───────────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0">
          {analyzing ? (
            <AnalyzingScreen step={step} mode={mode} />
          ) : activeAnalysis ? (
            <ResultsDashboard analysis={activeAnalysis} onNewAnalysis={handleNewAnalysis} />
          ) : (
            /* ── Upload Panel ─────────────────────────────────────────────── */
            <div className="space-y-5 max-w-2xl mx-auto">
              {/* Upload Zone */}
              <UploadZone
                onFile={handleFile}
                dragging={dragging}
                setDragging={setDragging}
                fileInputRef={fileInputRef}
              />

              {/* Selected file pill */}
              {file && (
                <div className="flex items-center gap-3 bg-gray-900 border border-brand-500/30 rounded-xl px-4 py-3">
                  <FileText className="w-4 h-4 text-brand-400 flex-shrink-0" />
                  <span className="text-sm text-white flex-1 truncate">{file.name}</span>
                  <span className="text-xs text-gray-500">{(file.size / 1024).toFixed(0)} KB</span>
                  <button onClick={handleNewAnalysis} className="text-gray-500 hover:text-red-400 transition">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Config panel */}
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-5">
                {/* Target Role */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-gray-400 flex items-center gap-1">
                    Target Role
                    <span className="text-gray-600 font-normal">(optional — improves keyword matching)</span>
                  </label>
                  <input
                    type="text"
                    value={role}
                    onChange={e => setRole(e.target.value)}
                    placeholder="e.g. Senior Frontend Developer"
                    className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-brand-500 transition placeholder-gray-600"
                  />
                </div>

                {/* Mode selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-gray-400">Analysis Mode</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => setMode("review")}
                      className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-medium transition ${
                        mode === "review"
                          ? "bg-brand-600/10 border-brand-500 text-white"
                          : "bg-gray-950 border-gray-800 text-gray-400 hover:border-gray-700"
                      }`}
                    >
                      <FileSearch className="w-4 h-4" />
                      <div className="text-left">
                        <p className="text-sm font-medium">Resume Review</p>
                        <p className="text-[10px] text-gray-500 font-normal">ATS score + general analysis</p>
                      </div>
                    </button>
                    <button
                      onClick={() => setMode("jd-match")}
                      className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-medium transition ${
                        mode === "jd-match"
                          ? "bg-purple-600/10 border-purple-500 text-white"
                          : "bg-gray-950 border-gray-800 text-gray-400 hover:border-gray-700"
                      }`}
                    >
                      <Target className="w-4 h-4" />
                      <div className="text-left">
                        <p className="text-sm font-medium">JD Match</p>
                        <p className="text-[10px] text-gray-500 font-normal">Compare against job description</p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* JD textarea (JD match only) */}
                {mode === "jd-match" && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-gray-400 flex items-center gap-1">
                      <Briefcase className="w-3 h-3" />
                      Job Description <span className="text-red-400">*</span>
                    </label>
                    <textarea
                      value={jobDescription}
                      onChange={e => setJobDescription(e.target.value)}
                      placeholder="Paste the full job description here. Include requirements, responsibilities, and preferred skills for the best match analysis..."
                      rows={7}
                      className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-purple-500 transition placeholder-gray-600 resize-none"
                    />
                    <p className="text-[10px] text-gray-600">{jobDescription.length} characters · min 50 required</p>
                  </div>
                )}

                {/* Submit */}
                <button
                  onClick={handleAnalyze}
                  disabled={!file}
                  className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition ${
                    mode === "jd-match"
                      ? "bg-gradient-to-r from-purple-600 to-brand-600 hover:from-purple-700 hover:to-brand-700 disabled:opacity-40 text-white shadow-lg shadow-purple-900/20"
                      : "bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-700 hover:to-brand-800 disabled:opacity-40 text-white shadow-lg shadow-brand-900/20"
                  } disabled:cursor-not-allowed`}
                >
                  <Sparkles className="w-4 h-4" />
                  {mode === "jd-match" ? "Match to Job Description" : "Analyse Resume"}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── History Sidebar ────────────────────────────────────────────────── */}
        {showHistory && (
          <div className="w-72 flex-shrink-0">
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 space-y-3 sticky top-6">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <History className="w-4 h-4 text-brand-400" /> Past Analyses
                </h3>
                <button onClick={() => setShowHistory(false)} className="text-gray-600 hover:text-white transition">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {historyLoading ? (
                <div className="flex justify-center py-6">
                  <div className="w-5 h-5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : history.length === 0 ? (
                <p className="text-xs text-gray-600 text-center py-6 italic">No analyses yet</p>
              ) : (
                <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
                  {history.map(entry => (
                    <HistoryEntry
                      key={entry._id}
                      entry={entry}
                      onSelect={setActiveAnalysis}
                      onDelete={handleDelete}
                      isActive={activeAnalysis?._id === entry._id}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Resume;
