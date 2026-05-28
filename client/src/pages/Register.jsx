import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";
import {
    BrainCircuit,
    User,
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    Sparkles,
    CheckCircle2,
    ShieldCheck,
    Zap,
    TrendingUp,
} from "lucide-react";

const perks = [
    { icon: Zap,         label: "Instant AI Feedback",    desc: "Get scored on every answer in seconds" },
    { icon: TrendingUp,  label: "Track Your Progress",    desc: "Analytics dashboard across all sessions" },
    { icon: ShieldCheck, label: "Privacy First",          desc: "Your data is encrypted and never shared" },
];

const Register = () => {
    const [form, setForm] = useState({ name: "", email: "", password: "" });
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) =>
        setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (form.password.length < 6) {
            toast.error("Password must be at least 6 characters.");
            return;
        }
        setLoading(true);
        try {
            await register(form.name, form.email, form.password);
            toast.success("Account created! Welcome to InterviewAI ");
            navigate("/dashboard");
        } catch (error) {
            toast.error(error.response?.data?.message || "Registration failed. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const passwordStrength = () => {
        const p = form.password;
        if (!p) return null;
        if (p.length < 6) return { label: "Too short", color: "bg-red-500", width: "w-1/4" };
        if (p.length < 8)  return { label: "Weak",      color: "bg-orange-500", width: "w-2/4" };
        if (p.length < 12) return { label: "Good",      color: "bg-yellow-500", width: "w-3/4" };
        return { label: "Strong", color: "bg-emerald-500", width: "w-full" };
    };

    const strength = passwordStrength();

    return (
        <div className="min-h-screen flex bg-[#030712] font-['Inter',sans-serif]">

            {/* ── Left Panel — Branding ─────────────────────────────── */}
            <div className="hidden lg:flex lg:w-[52%] relative flex-col justify-between p-12 overflow-hidden">

                {/* Ambient background */}
                <div className="absolute inset-0 bg-gradient-to-br from-[#0a0018] via-[#030712] to-[#030712]" />
                <div className="absolute top-[5%] right-[-5%] w-[450px] h-[450px] rounded-full bg-brand-600/8 blur-[130px] pointer-events-none animate-blob" />
                <div className="absolute bottom-[-5%] left-[5%] w-[380px] h-[380px] rounded-full bg-purple-600/7 blur-[110px] pointer-events-none animate-blob delay-500" />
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
                        <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full mb-6">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-xs font-semibold text-emerald-300">Free account · No credit card</span>
                        </div>
                        <h1 className="text-4xl xl:text-5xl font-extrabold text-white leading-[1.12] tracking-tight">
                            Start practicing.
                            <br />
                            <span className="shimmer-text">Land your dream role.</span>
                        </h1>
                        <p className="mt-4 text-gray-400 text-sm leading-relaxed max-w-sm">
                            Create your free account to access AI-driven mock interviews, interactive coding environments, and comprehensive resume analysis tools.
                        </p>
                    </div>

                    {/* Perks */}
                    <div className="space-y-4">
                        {perks.map(({ icon: Icon, label, desc }) => (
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

                {/* Bottom */}
                <div className="relative flex items-center gap-2 text-[11px] text-gray-600 animate-fadeInLeft delay-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Free forever plan · Upgrade anytime · Cancel instantly</span>
                </div>
            </div>

            {/* ── Right Panel — Register Form ───────────────────────── */}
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
                        <h2 className="text-2xl font-bold text-white tracking-tight">Create your account</h2>
                        <p className="text-gray-400 text-sm mt-1.5">Start your AI-powered interview prep — free forever</p>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-4">

                        {/* Full Name */}
                        <div className="space-y-1.5">
                            <label htmlFor="register-name" className="text-xs font-medium text-gray-400 block">
                                Full name
                            </label>
                            <div className="relative">
                                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                                <input
                                    id="register-name"
                                    type="text"
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    placeholder="Elon musk"
                                    required
                                    autoComplete="name"
                                    className="input-field w-full bg-[#0d111d] text-white rounded-xl pl-10 pr-4 py-3 text-sm border border-gray-800 placeholder-gray-600 focus:border-brand-500"
                                />
                            </div>
                        </div>

                        {/* Email */}
                        <div className="space-y-1.5">
                            <label htmlFor="register-email" className="text-xs font-medium text-gray-400 block">
                                Email address
                            </label>
                            <div className="relative">
                                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                                <input
                                    id="register-email"
                                    type="email"
                                    name="email"
                                    value={form.email}
                                    onChange={handleChange}
                                    placeholder="musk@example.com"
                                    required
                                    autoComplete="email"
                                    className="input-field w-full bg-[#0d111d] text-white rounded-xl pl-10 pr-4 py-3 text-sm border border-gray-800 placeholder-gray-600 focus:border-brand-500"
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div className="space-y-1.5">
                            <label htmlFor="register-password" className="text-xs font-medium text-gray-400 block">
                                Password
                            </label>
                            <div className="relative">
                                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                                <input
                                    id="register-password"
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    value={form.password}
                                    onChange={handleChange}
                                    placeholder="Min 6 characters"
                                    required
                                    autoComplete="new-password"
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
                            {/* Password strength meter */}
                            {strength && (
                                <div className="space-y-1 pt-1">
                                    <div className="h-1 w-full bg-gray-800 rounded-full overflow-hidden">
                                        <div className={`h-full rounded-full transition-all duration-300 ${strength.color} ${strength.width}`} />
                                    </div>
                                    <p className="text-[10px] text-gray-500">
                                        Password strength: <span className="font-semibold text-gray-400">{strength.label}</span>
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Submit */}
                        <button
                            id="register-submit"
                            type="submit"
                            disabled={loading}
                            className="w-full flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white py-3 rounded-xl text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 shadow-lg shadow-brand-600/20 disabled:opacity-60 disabled:cursor-not-allowed disabled:translate-y-0 mt-1"
                        >
                            {loading ? (
                                <>
                                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    Creating account…
                                </>
                            ) : (
                                <>
                                    Create Free Account
                                    <ArrowRight className="w-4 h-4" />
                                </>
                            )}
                        </button>

                        <p className="text-[10px] text-gray-600 text-center leading-relaxed">
                            By creating an account you agree to our{" "}
                            <a href="#" className="text-gray-500 hover:text-gray-400 transition underline underline-offset-2">Terms of Service</a>
                            {" "}and{" "}
                            <a href="#" className="text-gray-500 hover:text-gray-400 transition underline underline-offset-2">Privacy Policy</a>.
                        </p>
                    </form>

                    {/* Divider */}
                    <div className="flex items-center gap-3 my-6">
                        <div className="flex-1 h-px bg-gray-800" />
                        <span className="text-[11px] text-gray-600 font-medium">Already have an account?</span>
                        <div className="flex-1 h-px bg-gray-800" />
                    </div>

                    {/* Login link */}
                    <Link
                        to="/login"
                        className="w-full flex items-center justify-center gap-2 bg-transparent border border-gray-800 hover:border-gray-700 text-gray-300 hover:text-white py-3 rounded-xl text-sm font-semibold transition-all duration-200"
                    >
                        Sign In Instead
                    </Link>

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

export default Register;
