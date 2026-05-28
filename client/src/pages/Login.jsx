import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";
import {
    BrainCircuit,
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    Sparkles,
    CheckCircle2,
    Mic,
    Code2,
    FileText,
} from "lucide-react";

const features = [
    { icon: Mic,      label: "AI Voice Interviews",     desc: "Realistic panel simulations with instant scoring" },
    { icon: Code2,    label: "Collaborative Editor",    desc: "Multi-language compiler with live peer sync" },
    { icon: FileText, label: "ATS Resume Analyzer",     desc: "Keyword matching for your target role" },
];

const Login = () => {
    const [form, setForm] = useState({ email: "", password: "" });
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) =>
        setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await login(form.email, form.password);
            toast.success("Welcome back!");
            navigate("/dashboard");
        } catch (error) {
            toast.error(error.response?.data?.message || "Login failed. Please check your credentials.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex bg-[#030712] font-['Inter',sans-serif]">

            {/* ── Left Panel — Branding ─────────────────────────────── */}
            <div className="hidden lg:flex lg:w-[52%] relative flex-col justify-between p-12 overflow-hidden">

                {/* Ambient background */}
                <div className="absolute inset-0 bg-gradient-to-br from-[#0d0117] via-[#030712] to-[#030712]" />
                <div className="absolute top-[-5%] left-[-5%] w-[500px] h-[500px] rounded-full bg-brand-600/8 blur-[130px] pointer-events-none animate-blob" />
                <div className="absolute bottom-[-10%] right-[-5%] w-[400px] h-[400px] rounded-full bg-indigo-600/8 blur-[120px] pointer-events-none animate-blob delay-300" />
                {/* Grid mesh */}
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f29370a_1px,transparent_1px),linear-gradient(to_bottom,#1f29370a_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_70%_70%_at_50%_50%,#000_60%,transparent_100%)] pointer-events-none" />

                {/* Logo */}
                <div className="relative flex items-center gap-3 animate-fadeInLeft">
                    <div className="p-2 bg-gradient-to-br from-brand-500 to-indigo-600 rounded-xl shadow-lg shadow-brand-600/25">
                        <BrainCircuit className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-xl font-bold text-white tracking-tight">InterviewAI</span>
                </div>

                {/* Hero text */}
                <div className="relative space-y-8 animate-fadeInLeft delay-100">
                    <div>
                        <div className="inline-flex items-center gap-2 bg-brand-500/10 border border-brand-500/20 px-3 py-1.5 rounded-full mb-6">
                            <Sparkles className="w-3.5 h-3.5 text-brand-400" />
                            <span className="text-xs font-semibold text-brand-300">Welcome Back to InterviewAI</span>
                        </div>
                        <h1 className="text-4xl xl:text-5xl font-extrabold text-white leading-[1.12] tracking-tight">
                            Your Complete
                            <br />
                            <span className="shimmer-text">Interview Prep Platform.</span>
                        </h1>
                        <p className="mt-4 text-gray-400 text-sm leading-relaxed max-w-sm">
                            Access your personalized dashboard, review past session feedback, and continue mastering your system design and coding skills.
                        </p>
                    </div>

                    {/* Feature checklist */}
                    <div className="space-y-4">
                        {features.map(({ icon: Icon, label, desc }) => (
                            <div key={label} className="flex items-start gap-4 group">
                                <div className="mt-0.5 w-9 h-9 flex-shrink-0 rounded-lg bg-gray-900 border border-gray-800 flex items-center justify-center text-brand-400 group-hover:border-brand-500/30 group-hover:bg-brand-500/5 transition-all duration-200">
                                    <Icon className="w-4 h-4" />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-white">{label}</p>
                                    <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Bottom tagline */}
                <div className="relative flex items-center gap-2 text-[11px] text-gray-600 animate-fadeInLeft delay-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Free to start · No credit card required · Cancel anytime</span>
                </div>
            </div>

            {/* ── Right Panel — Login Form ──────────────────────────── */}
            <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 relative">

                {/* Mobile logo */}
                <div className="lg:hidden flex items-center gap-2 mb-10">
                    <div className="p-2 bg-gradient-to-br from-brand-500 to-indigo-600 rounded-xl">
                        <BrainCircuit className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-lg font-bold text-white">InterviewAI</span>
                </div>

                <div className="w-full max-w-sm animate-fadeInRight">

                    {/* Header */}
                    <div className="mb-8">
                        <h2 className="text-2xl font-bold text-white tracking-tight">Welcome back</h2>
                        <p className="text-gray-400 text-sm mt-1.5">Sign in to continue your interview prep</p>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-5">

                        {/* Email */}
                        <div className="space-y-1.5">
                            <label htmlFor="login-email" className="text-xs font-medium text-gray-400 block">
                                Email address
                            </label>
                            <div className="relative">
                                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                                <input
                                    id="login-email"
                                    type="email"
                                    name="email"
                                    value={form.email}
                                    onChange={handleChange}
                                    placeholder="you@example.com"
                                    required
                                    autoComplete="email"
                                    className="input-field w-full bg-[#0d111d] text-white rounded-xl pl-10 pr-4 py-3 text-sm border border-gray-800 placeholder-gray-600 focus:border-brand-500"
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div className="space-y-1.5">
                            <label htmlFor="login-password" className="text-xs font-medium text-gray-400 block">
                                Password
                            </label>
                            <div className="relative">
                                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                                <input
                                    id="login-password"
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    value={form.password}
                                    onChange={handleChange}
                                    placeholder="••••••••"
                                    required
                                    autoComplete="current-password"
                                    className="input-field w-full bg-[#0d111d] text-white rounded-xl pl-10 pr-11 py-3 text-sm border border-gray-800 placeholder-gray-600 focus:border-brand-500"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((s) => !s)}
                                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition"
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        {/* Submit */}
                        <button
                            id="login-submit"
                            type="submit"
                            disabled={loading}
                            className="w-full relative flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white py-3 rounded-xl text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 shadow-lg shadow-brand-600/20 disabled:opacity-60 disabled:cursor-not-allowed disabled:translate-y-0 mt-2"
                        >
                            {loading ? (
                                <>
                                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    Signing in…
                                </>
                            ) : (
                                <>
                                    Sign In
                                    <ArrowRight className="w-4 h-4" />
                                </>
                            )}
                        </button>
                    </form>

                    {/* Divider */}
                    <div className="flex items-center gap-3 my-6">
                        <div className="flex-1 h-px bg-gray-800" />
                        <span className="text-[11px] text-gray-600 font-medium">OR</span>
                        <div className="flex-1 h-px bg-gray-800" />
                    </div>

                    {/* Register link */}
                    <p className="text-center text-gray-400 text-sm">
                        Don't have an account?{" "}
                        <Link
                            to="/register"
                            className="text-brand-400 font-semibold hover:text-brand-300 transition"
                        >
                            Create one free
                        </Link>
                    </p>

                    {/* Back to home */}
                    <div className="text-center mt-6">
                        <Link
                            to="/"
                            className="text-[11px] text-gray-600 hover:text-gray-400 transition"
                        >
                            ← Back to InterviewAI home
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;