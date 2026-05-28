import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
    BrainCircuit,
    ArrowRight,
    Mic,
    Code2,
    FileText,
    CheckCircle2,
    Terminal,
    Sparkles,
    Video,
    ChevronRight,
    ChevronDown,
    Users,
    Zap,
    Star,
    BarChart3,
    Globe,
    Menu,
    X,
} from "lucide-react";

const Landing = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState("interview");
    const [openFaq, setOpenFaq] = useState(null);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const tabs = [
        { id: "interview", label: "AI Interviewer",       icon: Mic },
        { id: "editor",    label: "Collaborative Editor", icon: Code2 },
        { id: "ats",       label: "ATS Analyzer",         icon: FileText },
    ];

    const faqs = [
        {
            q: "How does the AI feedback system evaluate my answers?",
            a: "We analyze your response using Google's Gemini API, scoring it across relevance, technical correctness, and depth. It breaks down what you did well, points out gaps, and offers optimal refactoring suggestions.",
        },
        {
            q: "How do collaborative rooms handle coding synchronization?",
            a: "Practice rooms use real-time WebRTC and Socket.io to synchronize Monaco Editor content, remote cursor positions, code run outputs, and text chat. Audio/video streams peer-to-peer for low latency.",
        },
        {
            q: "Can I run and execute code inside the interview rooms?",
            a: "Yes. We support compilation and execution for 9+ popular languages including JS, Python, Go, Rust, and Java using a secure compiler proxy, complete with custom test runner inputs.",
        },
        {
            q: "Is the ATS analyzer compatible with PDF resumes?",
            a: "Absolutely. The Resume Optimizer accepts PDF uploads, parses the contents, compares them against your target job description, and reports a compatibility rating with keyword recommendations.",
        },
        {
            q: "Is my data private and secure?",
            a: "Yes. All sessions and resume data are encrypted at rest and in transit. We never share your personal information or interview responses with third parties.",
        },
    ];

    return (
        <div className="min-h-screen bg-[#030712] text-gray-200 font-['Inter',sans-serif] selection:bg-brand-600 selection:text-white relative overflow-hidden">

            {/* ── Background Mesh ─────────────────────────────────── */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f29370a_1px,transparent_1px),linear-gradient(to_bottom,#1f29370a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

            {/* Glowing orbs */}
            <div className="absolute top-[-8%] left-[10%] w-[500px] h-[500px] rounded-full bg-brand-500/8 blur-[140px] pointer-events-none animate-blob" />
            <div className="absolute top-[25%] right-[5%] w-[550px] h-[550px] rounded-full bg-indigo-500/8 blur-[150px] pointer-events-none animate-blob delay-300" />
            <div className="absolute bottom-[15%] left-[2%] w-[400px] h-[400px] rounded-full bg-emerald-500/5 blur-[130px] pointer-events-none animate-blob delay-500" />

            {/* ── Navigation ──────────────────────────────────────── */}
            <header className="sticky top-0 z-50 w-full backdrop-blur-md bg-[#030712]/80 border-b border-gray-900/80">
                <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">

                    {/* Logo */}
                    <Link to="/" className="flex items-center gap-2.5">
                        <div className="p-1.5 bg-gradient-to-br from-brand-500 to-indigo-600 rounded-lg shadow-md shadow-brand-600/20">
                            <BrainCircuit className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-lg font-bold tracking-tight text-white">InterviewAI</span>
                    </Link>

                    {/* Desktop nav */}
                    <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-400">
                        <a href="#features" className="hover:text-white transition-colors duration-150">Features</a>
                        <a href="#demo"     className="hover:text-white transition-colors duration-150">Demo</a>
                        <a href="#how"      className="hover:text-white transition-colors duration-150">How It Works</a>
                        <a href="#faqs"     className="hover:text-white transition-colors duration-150">FAQ</a>
                        <span className="h-4 w-px bg-gray-800" />
                        <span className="text-[10px] text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded-md border border-brand-500/20 font-bold uppercase tracking-widest">
                            Beta
                        </span>
                    </nav>

                    {/* Auth actions */}
                    <div className="hidden md:flex items-center gap-3">
                        {user ? (
                            <Link
                                to="/dashboard"
                                className="flex items-center gap-1.5 bg-white hover:bg-gray-100 text-gray-950 text-xs font-semibold px-4 py-2 rounded-lg transition-all duration-150 shadow-sm"
                            >
                                Dashboard <ChevronRight className="w-3.5 h-3.5" />
                            </Link>
                        ) : (
                            <>
                                <Link to="/login"    className="text-xs font-semibold text-gray-400 hover:text-white transition-colors duration-150">
                                    Sign in
                                </Link>
                                <Link
                                    to="/register"
                                    className="flex items-center gap-1.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-all duration-150 shadow-md shadow-brand-600/20 hover:-translate-y-0.5"
                                >
                                    Start Free <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                            </>
                        )}
                    </div>

                    {/* Mobile hamburger */}
                    <button
                        className="md:hidden text-gray-400 hover:text-white transition"
                        onClick={() => setMobileMenuOpen((o) => !o)}
                        aria-label="Toggle menu"
                    >
                        {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                    </button>
                </div>

                {/* Mobile menu */}
                {mobileMenuOpen && (
                    <div className="md:hidden border-t border-gray-900 bg-[#030712]/95 px-6 py-4 space-y-4 animate-fadeIn">
                        {["features", "demo", "how", "faqs"].map((id) => (
                            <a
                                key={id}
                                href={`#${id}`}
                                className="block text-sm font-medium text-gray-400 hover:text-white transition capitalize"
                                onClick={() => setMobileMenuOpen(false)}
                            >
                                {id === "how" ? "How It Works" : id.charAt(0).toUpperCase() + id.slice(1)}
                            </a>
                        ))}
                        <div className="flex gap-3 pt-2 border-t border-gray-900">
                            <Link to="/login"    className="flex-1 text-center text-xs font-semibold text-gray-300 border border-gray-800 py-2.5 rounded-lg hover:border-gray-700 transition">Sign in</Link>
                            <Link to="/register" className="flex-1 text-center text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 py-2.5 rounded-lg transition">Start Free</Link>
                        </div>
                    </div>
                )}
            </header>

            {/* ── Hero ────────────────────────────────────────────── */}
            <section className="max-w-7xl mx-auto px-6 pt-20 pb-24 text-center">
                <div className="animate-fadeInUp space-y-6">
                    <div className="inline-flex items-center gap-2 bg-[#0f1523] border border-gray-800/80 px-4 py-2 rounded-full text-xs font-medium text-gray-300 shadow-sm">
                        <Sparkles className="w-3.5 h-3.5 text-brand-400" />
                        <span>Real-time technical interview simulator</span>
                        <span className="w-px h-3 bg-gray-700 mx-1" />
                        <span className="text-brand-400 font-semibold">Powered by Gemini AI</span>
                    </div>

                    <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-white leading-[1.08] max-w-4xl mx-auto">
                        Own your next{" "}
                        <br className="hidden sm:block" />
                        <span className="shimmer-text">engineering panel.</span>
                    </h1>

                    <p className="text-base md:text-lg text-gray-400 max-w-2xl mx-auto leading-relaxed">
                        Interactive coding simulators, automated ATS resume scoring, and live WebRTC collaboration — all in one platform. Elevate your readiness with actionable AI feedback.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                        {user ? (
                            <Link
                                to="/dashboard"
                                className="inline-flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-8 py-3.5 rounded-xl text-sm font-semibold shadow-lg shadow-brand-600/25 transition-all duration-200 hover:-translate-y-0.5"
                            >
                                Explore Workspace <ArrowRight className="w-4 h-4" />
                            </Link>
                        ) : (
                            <>
                                <Link
                                    to="/register"
                                    className="inline-flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-8 py-3.5 rounded-xl text-sm font-semibold shadow-lg shadow-brand-600/25 transition-all duration-200 hover:-translate-y-0.5"
                                >
                                    Create Free Account <ArrowRight className="w-4 h-4" />
                                </Link>
                                <Link
                                    to="/login"
                                    className="inline-flex items-center justify-center gap-2 bg-[#0f1523] hover:bg-[#161d2e] text-gray-300 border border-gray-800/80 px-8 py-3.5 rounded-xl text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5"
                                >
                                    Sign In
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </section>

            {/* ── Product Demo (Tabs) ──────────────────────────────── */}
            <section id="demo" className="max-w-5xl mx-auto px-6 py-24">
                <div className="text-center mb-12">
                    <h2 className="text-3xl font-extrabold text-white tracking-tight">See it in action</h2>
                    <p className="text-gray-400 text-sm mt-2 max-w-lg mx-auto">
                        Explore the core tools that make InterviewAI the most complete interview prep platform.
                    </p>
                </div>

                <div className="bg-[#0b0f19] border border-gray-800/80 rounded-2xl p-5 md:p-7 shadow-2xl relative">
                    <div className="absolute top-0 left-10 right-10 h-px bg-gradient-to-r from-transparent via-brand-500/25 to-transparent" />

                    {/* Tabs header */}
                    <div className="flex flex-wrap items-center justify-between border-b border-gray-800/80 pb-4 mb-6 gap-4">
                        <div className="flex gap-2 flex-wrap">
                            {tabs.map((tab) => {
                                const Icon = tab.icon;
                                return (
                                    <button
                                        key={tab.id}
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-150 ${
                                            activeTab === tab.id
                                                ? "bg-brand-600 text-white shadow-md shadow-brand-600/25"
                                                : "text-gray-400 hover:text-gray-200 hover:bg-[#111827]"
                                        }`}
                                    >
                                        <Icon className="w-3.5 h-3.5" />
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>
                        <div className="hidden sm:flex gap-1.5 px-2">
                            <span className="w-3 h-3 rounded-full bg-red-500/30 border border-red-500/40" />
                            <span className="w-3 h-3 rounded-full bg-yellow-500/30 border border-yellow-500/40" />
                            <span className="w-3 h-3 rounded-full bg-green-500/30 border border-green-500/40" />
                        </div>
                    </div>

                    {/* Tab content */}
                    <div className="min-h-[300px]">
                        {activeTab === "interview" && (
                            <div className="space-y-4 animate-fadeIn">
                                <div className="flex gap-3 items-start">
                                    <div className="w-8 h-8 rounded-full bg-brand-500/15 border border-brand-500/30 flex items-center justify-center text-brand-400 font-bold text-xs flex-shrink-0">AI</div>
                                    <div className="bg-[#111827] border border-gray-800/80 rounded-xl px-4 py-3 max-w-xl text-xs leading-relaxed text-gray-300">
                                        <span className="text-[10px] text-brand-400 uppercase tracking-widest font-bold block mb-1">System Architect Interview</span>
                                        Explain how you would design a rate limiter for a distributed API. What algorithms would you consider, and how would you store the state across multiple geographical regions?
                                    </div>
                                </div>
                                <div className="flex gap-3 items-start justify-end">
                                    <div className="bg-brand-600/10 border border-brand-600/20 rounded-xl px-4 py-3 max-w-xl text-xs leading-relaxed text-gray-300 text-left">
                                        I'd evaluate Token Bucket or Leaky Bucket. For distributed state, storing tokens in Redis with active-active replication yields low latency. We can sync using CRDTs to avoid conflicts...
                                    </div>
                                    <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">ME</div>
                                </div>
                                <div className="bg-[#020617] border border-brand-500/10 rounded-xl p-4 space-y-3 mt-2">
                                    <div className="flex items-center justify-between flex-wrap gap-2">
                                        <div className="flex items-center gap-2">
                                            <Sparkles className="w-4 h-4 text-yellow-400" />
                                            <span className="text-xs font-semibold text-white">AI Evaluation Score</span>
                                        </div>
                                        <span className="text-xs font-bold text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded">85% — Strong Answer</span>
                                    </div>
                                    <p className="text-[11px] text-gray-400 leading-relaxed">
                                        <strong className="text-white">Strengths:</strong> Correct identification of Token/Leaky bucket tradeoffs and geo-replication using Redis active-active sync.
                                        <br />
                                        <strong className="text-white">Improve:</strong> Mention token refill race conditions and how Lua scripts or atomic transactions solve concurrency issues.
                                    </p>
                                </div>
                            </div>
                        )}

                        {activeTab === "editor" && (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 animate-fadeIn">
                                <div className="lg:col-span-4 bg-[#111827] border border-gray-800/80 rounded-xl p-4 space-y-3">
                                    <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">Question 1</span>
                                    <h4 className="text-xs font-bold text-white">Merge K Sorted Lists</h4>
                                    <p className="text-[11px] text-gray-400 leading-relaxed">
                                        Given an array of <code className="text-brand-400 font-mono">k</code> linked lists sorted in ascending order, merge all into one sorted linked list.
                                    </p>
                                    <div className="text-[10px] text-gray-500">Constraints: k ≤ 10^4</div>
                                </div>
                                <div className="lg:col-span-8 bg-[#090d16] border border-gray-800/80 rounded-xl flex flex-col overflow-hidden">
                                    <div className="bg-[#111827] px-4 py-2 border-b border-gray-800 flex items-center justify-between text-[11px]">
                                        <div className="flex items-center gap-2">
                                            <Terminal className="w-3.5 h-3.5 text-gray-500" />
                                            <span className="text-gray-300 font-semibold font-mono">solution.js</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
                                            <span className="text-gray-500">Alex is editing…</span>
                                        </div>
                                    </div>
                                    <pre className="p-4 text-[11px] font-mono text-gray-300 overflow-x-auto leading-relaxed flex-1">
                                        <code>{`function mergeKLists(lists) {
  if (!lists.length) return null;
  
  const minHeap = new MinHeap();
  for (let list of lists) {
    if (list) minHeap.insert(list);
  }
  
  // Realtime changes syncing... |`}</code>
                                    </pre>
                                    <div className="bg-[#111827] p-3 border-t border-gray-800 text-[10px] font-mono text-emerald-400">
                                        &gt; npm run test<br />✓ 23/23 tests passed. (12ms)
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === "ats" && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
                                <div className="bg-[#111827] border-2 border-dashed border-gray-800 hover:border-brand-500/40 rounded-xl p-6 flex flex-col items-center justify-center text-center transition-colors cursor-pointer">
                                    <FileText className="w-10 h-10 text-gray-500 mb-3" />
                                    <span className="text-xs font-bold text-white mb-1">resume_senior_dev.pdf</span>
                                    <span className="text-[10px] text-gray-500">Parsed successfully (144.2 KB)</span>
                                </div>
                                <div className="bg-[#0b0f19] border border-gray-800 rounded-xl p-5 space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-white">Target Job: Lead Engineer</span>
                                        <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">Match: 88%</span>
                                    </div>
                                    <div className="w-full bg-gray-800 h-2 rounded-full overflow-hidden">
                                        <div className="bg-gradient-to-r from-emerald-600 to-emerald-400 h-full w-[88%] rounded-full" />
                                    </div>
                                    <div className="space-y-2 text-[11px] text-gray-400">
                                        <div className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /><span>Keywords: Kubernetes, Distributed Systems, CI/CD</span></div>
                                        <div className="flex items-center gap-2"><span className="w-1.5 h-1.5 bg-yellow-500 rounded-full mx-1" /><span>Missing: gRPC, Terraform</span></div>
                                        <div className="flex items-center gap-2"><span className="w-1.5 h-1.5 bg-indigo-500 rounded-full mx-1" /><span>Formatting: Clear, ATS-optimized layout</span></div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* ── Features (Bento Grid) ────────────────────────────── */}
            <section id="features" className="max-w-7xl mx-auto px-6 py-24 border-t border-gray-900/60">
                <div className="text-center mb-16">
                    <span className="inline-block text-xs font-bold text-brand-400 bg-brand-500/10 border border-brand-500/20 px-3 py-1 rounded-full mb-4 uppercase tracking-widest">Platform Features</span>
                    <h2 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
                        Built for modern engineering tracks
                    </h2>
                    <p className="text-gray-400 text-sm mt-3 max-w-xl mx-auto">
                        A structured suite of tools crafted for behavioral, system design, and algorithmic interview panels.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 max-w-6xl mx-auto">
                    {/* Card 1 — AI Voice Panels (Wide) */}
                    <div className="md:col-span-8 group bg-[#0b0f19] border border-gray-800/60 hover:border-gray-700/60 rounded-2xl p-7 md:p-9 flex flex-col justify-between transition-all duration-200 hover:shadow-xl hover:shadow-black/20">
                        <div className="space-y-4">
                            <div className="w-11 h-11 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-400 group-hover:bg-brand-500/15 transition-colors">
                                <Mic className="w-5 h-5" />
                            </div>
                            <h3 className="text-xl font-bold text-white">Interactive AI Voice Panels</h3>
                            <p className="text-gray-400 text-sm leading-relaxed max-w-xl">
                                Conduct realistic interviews using voice input or text. The simulator handles stateful, conversation-aware dialogs — grilling you on edge cases and depth just like in actual engineering loops.
                            </p>
                        </div>
                        <div className="mt-8 flex gap-2 flex-wrap select-none pointer-events-none opacity-60 group-hover:opacity-100 transition-opacity duration-300">
                            <span className="text-[10px] bg-gray-900 border border-gray-800 px-3 py-1.5 rounded-full font-mono text-gray-400">Speech-to-Text</span>
                            <span className="text-[10px] bg-gray-900 border border-gray-800 px-3 py-1.5 rounded-full font-mono text-gray-400">Tone analysis</span>
                            <span className="text-[10px] bg-brand-500/10 border border-brand-500/20 px-3 py-1.5 rounded-full font-mono text-brand-400">Gemini scoring</span>
                            <span className="text-[10px] bg-indigo-500/10 border border-indigo-500/20 px-3 py-1.5 rounded-full font-mono text-indigo-400">Topic matching</span>
                        </div>
                    </div>

                    {/* Card 2 — Compiler */}
                    <div className="md:col-span-4 group bg-[#0b0f19] border border-gray-800/60 hover:border-gray-700/60 rounded-2xl p-7 flex flex-col justify-between transition-all duration-200 hover:shadow-xl hover:shadow-black/20">
                        <div className="space-y-4">
                            <div className="w-11 h-11 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                                <Code2 className="w-5 h-5" />
                            </div>
                            <h3 className="text-xl font-bold text-white">Multi-language Compiler</h3>
                            <p className="text-gray-400 text-sm leading-relaxed">
                                Write code in 9+ languages with custom stdin and dynamic output console.
                            </p>
                        </div>
                        <div className="mt-8 flex items-center gap-1.5 font-mono text-[10px] text-indigo-400 bg-indigo-500/5 border border-indigo-500/10 px-3 py-2 rounded-lg w-fit">
                            <Terminal className="w-3 h-3" />
                            <span>System test runner active</span>
                        </div>
                    </div>

                    {/* Card 3 — WebRTC Rooms */}
                    <div className="md:col-span-4 group bg-[#0b0f19] border border-gray-800/60 hover:border-gray-700/60 rounded-2xl p-7 flex flex-col justify-between transition-all duration-200 hover:shadow-xl hover:shadow-black/20">
                        <div className="space-y-4">
                            <div className="w-11 h-11 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                                <Video className="w-5 h-5" />
                            </div>
                            <h3 className="text-xl font-bold text-white">WebRTC Peer Rooms</h3>
                            <p className="text-gray-400 text-sm leading-relaxed">
                                Share practice links, stream video/audio P2P, chat in real-time, and sync editor changes instantly.
                            </p>
                        </div>
                        <div className="mt-8 flex items-center gap-2">
                            <div className="flex -space-x-2">
                                <span className="w-7 h-7 rounded-full bg-brand-600 border-2 border-[#0b0f19] text-[10px] flex items-center justify-center font-bold text-white">A</span>
                                <span className="w-7 h-7 rounded-full bg-purple-600 border-2 border-[#0b0f19] text-[10px] flex items-center justify-center font-bold text-white">B</span>
                                <span className="w-7 h-7 rounded-full bg-indigo-600 border-2 border-[#0b0f19] text-[10px] flex items-center justify-center font-bold text-white">C</span>
                            </div>
                            <span className="text-[11px] text-gray-500 font-semibold">3 users in room</span>
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse ml-auto" />
                        </div>
                    </div>

                    {/* Card 4 — ATS Resume (Wide) */}
                    <div className="md:col-span-8 group bg-[#0b0f19] border border-gray-800/60 hover:border-gray-700/60 rounded-2xl p-7 md:p-9 flex flex-col justify-between transition-all duration-200 hover:shadow-xl hover:shadow-black/20">
                        <div className="space-y-4">
                            <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                                <FileText className="w-5 h-5" />
                            </div>
                            <h3 className="text-xl font-bold text-white">ATS Resume Optimizer</h3>
                            <p className="text-gray-400 text-sm leading-relaxed max-w-xl">
                                Parse resumes to find missing keywords, formatting issues, and layout errors. Gain a compatibility checklist to optimize your resume for recruiters before you ever hit apply.
                            </p>
                        </div>
                        <div className="mt-8 bg-gray-900/60 border border-gray-800/80 rounded-xl p-4 flex items-center justify-between gap-4 max-w-sm">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400 text-sm font-bold border border-emerald-500/20">A+</div>
                                <div>
                                    <p className="text-xs font-bold text-white">ATS Keyword Matcher</p>
                                    <p className="text-[10px] text-gray-500">12 matching keywords found</p>
                                </div>
                            </div>
                            <span className="text-sm font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">88%</span>
                        </div>
                    </div>

                    {/* Card 5 — Analytics */}
                    <div className="md:col-span-6 group bg-[#0b0f19] border border-gray-800/60 hover:border-gray-700/60 rounded-2xl p-7 flex flex-col justify-between transition-all duration-200 hover:shadow-xl hover:shadow-black/20">
                        <div className="space-y-4">
                            <div className="w-11 h-11 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center text-yellow-400">
                                <BarChart3 className="w-5 h-5" />
                            </div>
                            <h3 className="text-xl font-bold text-white">Performance Analytics</h3>
                            <p className="text-gray-400 text-sm leading-relaxed">
                                Track your improvement over time with score trends, topic breakdowns, and session history — all visualized on your personal dashboard.
                            </p>
                        </div>
                        <div className="mt-8 flex gap-2">
                            {[65, 72, 68, 80, 85, 82, 91].map((h, i) => (
                                <div key={i} className="flex-1 flex flex-col items-center justify-end gap-1">
                                    <div className="w-full rounded-sm bg-brand-600/30 hover:bg-brand-600/50 transition-colors" style={{ height: `${h * 0.5}px` }} />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Card 6 — Global */}
                    <div className="md:col-span-6 group bg-[#0b0f19] border border-gray-800/60 hover:border-gray-700/60 rounded-2xl p-7 flex flex-col justify-between transition-all duration-200 hover:shadow-xl hover:shadow-black/20">
                        <div className="space-y-4">
                            <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                                <Globe className="w-5 h-5" />
                            </div>
                            <h3 className="text-xl font-bold text-white">Global Practice Rooms</h3>
                            <p className="text-gray-400 text-sm leading-relaxed">
                                Connect with peers in collaborative practice rooms, share tips, and mock-interview each other for any tech stack.
                            </p>
                        </div>
                        <div className="mt-8 flex items-center gap-2">
                            <Users className="w-4 h-4 text-cyan-400" />
                            <span className="text-xs text-gray-400 font-medium">Collaborative environment</span>
                            <span className="ml-auto text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded font-semibold">● Live</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── How It Works ─────────────────────────────────────── */}
            <section id="how" className="max-w-5xl mx-auto px-6 py-24 border-t border-gray-900/60">
                <div className="text-center mb-16">
                    <span className="inline-block text-xs font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full mb-4 uppercase tracking-widest">Simple Process</span>
                    <h2 className="text-3xl font-extrabold text-white tracking-tight">Three steps to master the loop</h2>
                    <p className="text-gray-400 text-sm mt-3 max-w-md mx-auto">Practice structure that matches modern developer hiring rounds.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                        {
                            num: "01",
                            color: "text-brand-400",
                            bg: "bg-brand-500/10 border-brand-500/20",
                            title: "Select Tech Track",
                            desc: "Configure target profiles (Fullstack, DevOps, Systems), set languages, and choose difficulty levels.",
                        },
                        {
                            num: "02",
                            color: "text-indigo-400",
                            bg: "bg-indigo-500/10 border-indigo-500/20",
                            title: "Interactive Practice",
                            desc: "Simulate a live loop by writing compiler-valid code or explaining system design via transcripts.",
                        },
                        {
                            num: "03",
                            color: "text-emerald-400",
                            bg: "bg-emerald-500/10 border-emerald-500/20",
                            title: "Analyze AI Insights",
                            desc: "Gain section-by-section breakdowns, score evaluations, strengths, and optimal code refactoring tips.",
                        },
                    ].map((step) => (
                        <div key={step.num} className="relative bg-[#0b0f19] border border-gray-800/60 rounded-2xl p-7 group hover:border-gray-700/60 transition-all duration-200 overflow-hidden">
                            <span className={`text-7xl font-black absolute top-[-10px] right-[-4px] tracking-tighter select-none pointer-events-none opacity-10 group-hover:opacity-15 transition-opacity ${step.color}`}>
                                {step.num}
                            </span>
                            <div className={`w-9 h-9 rounded-lg border ${step.bg} flex items-center justify-center mb-4`}>
                                <Zap className={`w-4 h-4 ${step.color}`} />
                            </div>
                            <h4 className="text-sm font-bold text-white mb-2">{step.title}</h4>
                            <p className="text-gray-400 text-xs leading-relaxed">{step.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── FAQ ──────────────────────────────────────────────── */}
            <section id="faqs" className="max-w-3xl mx-auto px-6 py-24">
                <div className="text-center mb-12">
                    <span className="inline-block text-xs font-bold text-gray-400 bg-gray-800/60 border border-gray-700/60 px-3 py-1 rounded-full mb-4 uppercase tracking-widest">FAQ</span>
                    <h2 className="text-3xl font-extrabold text-white tracking-tight">Frequently Asked Questions</h2>
                    <p className="text-gray-400 text-sm mt-3">Have questions about the platform? We've got answers.</p>
                </div>

                <div className="space-y-3">
                    {faqs.map((faq, idx) => {
                        const isOpen = openFaq === idx;
                        return (
                            <div key={idx} className="bg-[#0b0f19] border border-gray-800/60 rounded-xl overflow-hidden transition-all duration-200 hover:border-gray-700/60">
                                <button
                                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                                    className="w-full px-5 py-4 flex items-center justify-between text-left text-sm font-semibold text-white hover:text-brand-400 transition-colors"
                                    aria-expanded={isOpen}
                                >
                                    <span>{faq.q}</span>
                                    <ChevronDown className={`w-4 h-4 text-gray-500 flex-shrink-0 ml-4 transition-transform duration-200 ${isOpen ? "rotate-180 text-brand-400" : ""}`} />
                                </button>
                                {isOpen && (
                                    <div className="px-5 pb-5 text-sm text-gray-400 leading-relaxed border-t border-gray-900/60 pt-3 bg-gray-950/30 animate-fadeIn">
                                        {faq.a}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* ── Final CTA ────────────────────────────────────────── */}
            <section className="max-w-4xl mx-auto px-6 pb-24">
                <div className="relative bg-gradient-to-br from-[#1a0a1e] to-[#0a0d1a] border border-brand-900/40 rounded-3xl p-10 md:p-16 text-center overflow-hidden">
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(227,11,92,0.08)_0%,transparent_60%)] pointer-events-none" />
                    <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-brand-500/30 to-transparent" />
                    <div className="relative space-y-5">
                        <div className="inline-flex items-center gap-2 bg-brand-500/10 border border-brand-500/20 px-3 py-1.5 rounded-full mb-2">
                            <Sparkles className="w-3.5 h-3.5 text-brand-400" />
                            <span className="text-xs font-semibold text-brand-300">Start free today</span>
                        </div>
                        <h2 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
                            Ready to ace your next interview?
                        </h2>
                        <p className="text-gray-400 text-sm max-w-md mx-auto leading-relaxed">
                            Refine behavioral communication, practice algorithms under real constraints, and verify resume compatibility — all in one place.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                            {user ? (
                                <button
                                    onClick={() => navigate("/dashboard")}
                                    className="inline-flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold px-8 py-3.5 rounded-xl shadow-lg shadow-brand-600/25 transition-all duration-200 hover:-translate-y-0.5"
                                >
                                    Open Workspace <ArrowRight className="w-4 h-4" />
                                </button>
                            ) : (
                                <>
                                    <Link
                                        to="/register"
                                        className="inline-flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold px-8 py-3.5 rounded-xl shadow-lg shadow-brand-600/25 transition-all duration-200 hover:-translate-y-0.5"
                                    >
                                        Sign Up for Free <ArrowRight className="w-4 h-4" />
                                    </Link>
                                    <Link
                                        to="/login"
                                        className="inline-flex items-center justify-center gap-2 bg-transparent border border-gray-700 hover:border-gray-600 text-gray-300 hover:text-white text-sm font-semibold px-8 py-3.5 rounded-xl transition-all duration-200 hover:-translate-y-0.5"
                                    >
                                        Sign In
                                    </Link>
                                </>
                            )}
                        </div>
                        <p className="text-[11px] text-gray-600 pt-1">No credit card required · Free forever plan</p>
                    </div>
                </div>
            </section>

            {/* ── Footer ───────────────────────────────────────────── */}
            <footer className="border-t border-gray-900/60 bg-[#02050c] py-10">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                        <div className="flex items-center gap-2.5">
                            <div className="p-1.5 bg-gradient-to-br from-brand-500 to-indigo-600 rounded-lg">
                                <BrainCircuit className="w-4 h-4 text-white" />
                            </div>
                            <span className="text-sm font-bold text-white">InterviewAI</span>
                        </div>

                        <div className="flex flex-wrap justify-center gap-6 text-xs text-gray-500">
                            <a href="#features" className="hover:text-white transition-colors">Features</a>
                            <a href="#demo"     className="hover:text-white transition-colors">Demo</a>
                            <a href="#faqs"     className="hover:text-white transition-colors">FAQ</a>
                            <a href="#"         className="hover:text-white transition-colors">Terms</a>
                            <a href="#"         className="hover:text-white transition-colors">Privacy</a>
                            <a href="#"         className="hover:text-white transition-colors">Support</a>
                        </div>

                        <p className="text-xs text-gray-600">
                             {new Date().getFullYear()} InterviewAI. All rights reserved.
                        </p>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default Landing;
