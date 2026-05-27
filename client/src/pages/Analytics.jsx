import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import { getAnalytics } from "../services/interviewService";
import api from "../services/api";
import {
    LineChart,
    Line,
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    Area,
    AreaChart,
} from "recharts";
import {
    TrendingUp,
    Target,
    Flame,
    Award,
    BarChart2,
    Plus,
    Trophy,
    Zap,
} from "lucide-react";

// ─── Colour palettes ───────────────────────────────────────────────────────────
const DIFFICULTY_COLORS = {
    easy: "#22c55e",
    medium: "#f59e0b",
    hard: "#ef4444",
};

const TYPE_COLORS = {
    technical: "#E30B5C",
    behavioral: "#8b5cf6",
    mixed: "#06b6d4",
};

const BAR_GRADIENT_ID = "barGradient";

// ─── Custom tooltip shared by all charts ─────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 shadow-2xl text-xs">
            {label && <p className="text-gray-400 mb-1.5 font-medium">{label}</p>}
            {payload.map((p, i) => (
                <div key={i} className="flex items-center gap-2">
                    <span
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ background: p.color || p.fill }}
                    />
                    <span className="text-gray-300">{p.name}:</span>
                    <span className="text-white font-semibold">
                        {typeof p.value === "number"
                            ? Number.isInteger(p.value)
                                ? p.value
                                : p.value.toFixed(1)
                            : p.value}
                        {p.name === "Avg Score" || p.name === "Score" ? "%" : ""}
                    </span>
                </div>
            ))}
        </div>
    );
};

// ─── Stat card ────────────────────────────────────────────────────────────────
const StatCard = ({ icon: Icon, label, value, sub, accent }) => (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 flex flex-col gap-3 hover:border-gray-700 transition-colors">
        <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: `${accent}18`, border: `1px solid ${accent}30` }}
        >
            <Icon className="w-5 h-5" style={{ color: accent }} />
        </div>
        <div>
            <p className="text-2xl font-bold text-white">{value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{label}</p>
            {sub && <p className="text-xs text-gray-600 mt-0.5">{sub}</p>}
        </div>
    </div>
);

// ─── Section wrapper ──────────────────────────────────────────────────────────
const ChartCard = ({ title, subtitle, children, className = "" }) => (
    <div className={`bg-gray-900 border border-gray-800 rounded-2xl p-6 ${className}`}>
        <div className="mb-5">
            <h3 className="text-sm font-semibold text-white">{title}</h3>
            {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
        {children}
    </div>
);

// ─── Custom legend for pie charts ─────────────────────────────────────────────
const PieLegend = ({ items }) => (
    <div className="flex flex-wrap gap-x-4 gap-y-2 mt-4 justify-center">
        {items.map((item) => (
            <div key={item.name} className="flex items-center gap-1.5 text-xs">
                <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ background: item.color }}
                />
                <span className="text-gray-400 capitalize">{item.name}</span>
                <span className="text-gray-600">({item.value})</span>
            </div>
        ))}
    </div>
);

// ─── Empty state ──────────────────────────────────────────────────────────────
const EmptyState = ({ navigate }) => (
    <div className="flex flex-col items-center justify-center py-24 text-center px-4">
        <div className="w-16 h-16 rounded-2xl bg-brand-600/10 border border-brand-600/20 flex items-center justify-center mb-4">
            <BarChart2 className="w-8 h-8 text-brand-400" />
        </div>
        <h2 className="text-lg font-semibold text-white mb-2">No data yet</h2>
        <p className="text-sm text-gray-400 max-w-xs mb-6">
            Complete your first interview to unlock your analytics dashboard with
            performance charts and topic breakdowns.
        </p>
        <button
            onClick={() => navigate("/interviews/new")}
            className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm px-5 py-2.5 rounded-xl font-medium transition"
        >
            <Plus className="w-4 h-4" />
            Start an interview
        </button>
    </div>
);

// ─── Main component ───────────────────────────────────────────────────────────
const Analytics = () => {
    const navigate = useNavigate();
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    // Fallback individual scores for when weekly trend has < 2 buckets
    const [individualScores, setIndividualScores] = useState([]);
    // Fallback role-based chart for when topic data is empty
    const [rolePerf, setRolePerf] = useState([]);

    useEffect(() => {
        const load = async () => {
            try {
                const data = await getAnalytics();
                setAnalytics(data);

                // Fallback 1: fetch last 10 individual completed interview scores
                // for the score trend chart when there’s not enough weekly spread
                const { data: listData } = await api.get("/api/interviews", {
                    params: { status: "completed" },
                });
                const completed = (listData.interviews || [])
                    .filter((i) => i.score > 0)
                    .slice(0, 10)
                    .reverse(); // oldest first for left-to-right trend
                setIndividualScores(
                    completed.map((i, idx) => ({
                        label: `#${idx + 1} ${new Date(i.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                        })}`,
                        score: i.score,
                        role: i.role,
                    }))
                );

                // Fallback 2: role-based performance when no topic data
                const roleMap = {};
                (listData.interviews || []).forEach((i) => {
                    if (i.status === "completed" && i.score > 0) {
                        if (!roleMap[i.role]) roleMap[i.role] = { total: 0, count: 0 };
                        roleMap[i.role].total += i.score;
                        roleMap[i.role].count += 1;
                    }
                });
                setRolePerf(
                    Object.entries(roleMap)
                        .map(([role, { total, count }]) => ({
                            topic: role,
                            score: Math.round(total / count),
                            count,
                        }))
                        .sort((a, b) => b.score - a.score)
                        .slice(0, 8)
                );
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    // ── Loading ──────────────────────────────────────────────────────────────
    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center h-full min-h-[60vh]">
                    <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
                </div>
            </DashboardLayout>
        );
    }

    const hasData = analytics?.summary?.completed > 0;

    // ── Score trend: prefer weekly buckets, fall back to individual scores ────
    const scoreTrendData = (analytics?.scoreTrend ?? []).map((d) => ({
        ...d,
        label: new Date(d.weekStart).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
        }),
    }));
    const useIndividualTrend = scoreTrendData.length < 2 && individualScores.length > 0;
    const trendData = useIndividualTrend ? individualScores : scoreTrendData;
    const trendKey = useIndividualTrend ? "score" : "avgScore";
    const trendName = useIndividualTrend ? "Score" : "Avg Score";
    const trendLabel = useIndividualTrend
        ? "Score per completed interview (most recent 10)"
        : "Weekly average score across completed interviews (last 12 weeks)";

    // ── Topic performance: prefer Gemini topics, fall back to role avg ────────
    const topicPerfData = (analytics?.topicPerf ?? []).length > 0
        ? analytics.topicPerf
        : rolePerf;

    // Colour each difficulty/type slice
    const difficultyData = (analytics?.difficultyDist ?? []).map((d) => ({
        ...d,
        color: DIFFICULTY_COLORS[d.name] ?? "#6b7280",
    }));
    const typeData = (analytics?.typeDist ?? []).map((d) => ({
        ...d,
        color: TYPE_COLORS[d.name] ?? "#6b7280",
    }));

    const { summary } = analytics ?? {};

    return (
        <DashboardLayout>
            {/* ── Page header ───────────────────────────────────────────────── */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-xl font-semibold text-white">Analytics</h1>
                    <p className="text-sm text-gray-400 mt-1">
                        Your performance insights at a glance
                    </p>
                </div>
                <button
                    onClick={() => navigate("/interviews/new")}
                    className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm px-4 py-2.5 rounded-lg transition"
                >
                    <Plus className="w-4 h-4" />
                    New interview
                </button>
            </div>

            {!hasData ? (
                <EmptyState navigate={navigate} />
            ) : (
                <>
                    {/* ── Summary stat cards ───────────────────────────────── */}
                    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
                        <StatCard
                            icon={BarChart2}
                            label="Total sessions"
                            value={summary.total}
                            sub={`${summary.completed} completed`}
                            accent="#E30B5C"
                        />
                        <StatCard
                            icon={Target}
                            label="Avg score"
                            value={`${summary.avgScore}%`}
                            sub="Across all attempts"
                            accent="#8b5cf6"
                        />
                        <StatCard
                            icon={Trophy}
                            label="Best score"
                            value={`${summary.bestScore}%`}
                            sub="Personal record"
                            accent="#f59e0b"
                        />
                        <StatCard
                            icon={Flame}
                            label="Current streak"
                            value={`${summary.currentStreak}d`}
                            sub="Practice daily"
                            accent="#ef4444"
                        />
                        <StatCard
                            icon={Zap}
                            label="Longest streak"
                            value={`${summary.longestStreak}d`}
                            sub="Keep it up!"
                            accent="#06b6d4"
                        />
                        <StatCard
                            icon={Award}
                            label="Completion rate"
                            value={
                                summary.total > 0
                                    ? `${Math.round((summary.completed / summary.total) * 100)}%`
                                    : "—"
                            }
                            sub="Sessions finished"
                            accent="#22c55e"
                        />
                    </div>

                    {/* ── Chart grid ──────────────────────────────────────── */}
                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

                        <ChartCard
                            className="xl:col-span-3"
                            title="Score Trend"
                            subtitle={trendLabel}
                        >
                            {trendData.length === 0 ? (
                                <p className="text-sm text-gray-500 py-6 text-center">
                                    Complete more interviews to see your trend line.
                                </p>
                            ) : (
                                <ResponsiveContainer width="100%" height={240}>
                                    <AreaChart
                                        data={trendData}
                                        margin={{ top: 8, right: 16, left: -10, bottom: 0 }}
                                    >
                                        <defs>
                                            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#E30B5C" stopOpacity={0.25} />
                                                <stop offset="95%" stopColor="#E30B5C" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid stroke="#1f2937" strokeDasharray="3 3" vertical={false} />
                                        <XAxis
                                            dataKey="label"
                                            tick={{ fill: "#6b7280", fontSize: 11 }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <YAxis
                                            domain={[0, 100]}
                                            tick={{ fill: "#6b7280", fontSize: 11 }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <Tooltip content={<CustomTooltip />} />
                                        <Area
                                            type="monotone"
                                            dataKey={trendKey}
                                            name={trendName}
                                            stroke="#E30B5C"
                                            strokeWidth={2.5}
                                            fill="url(#areaGrad)"
                                            dot={{ fill: "#E30B5C", r: 4, strokeWidth: 0 }}
                                            activeDot={{ r: 6, fill: "#E30B5C", strokeWidth: 0 }}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>

                        {/* Chart 2 — Topic performance (bar) */}
                        <ChartCard
                            className="xl:col-span-2"
                            title="Performance by Topic"
                            subtitle={
                                (analytics?.topicPerf ?? []).length > 0
                                    ? "Average score per topic across all completed interviews"
                                    : "Avg score by role (topic data available after next interview)"
                            }
                        >
                            {topicPerfData.length === 0 ? (
                                <p className="text-sm text-gray-500 py-6 text-center">
                                    No topic data available yet.
                                </p>
                            ) : (
                                <ResponsiveContainer width="100%" height={260}>
                                    <BarChart
                                        data={topicPerfData}
                                        layout="vertical"
                                        margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
                                    >
                                        <defs>
                                            <linearGradient id={BAR_GRADIENT_ID} x1="0" y1="0" x2="1" y2="0">
                                                <stop offset="0%" stopColor="#E30B5C" stopOpacity={0.9} />
                                                <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.9} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid stroke="#1f2937" strokeDasharray="3 3" horizontal={false} />
                                        <XAxis
                                            type="number"
                                            domain={[0, 100]}
                                            tick={{ fill: "#6b7280", fontSize: 10 }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <YAxis
                                            dataKey="topic"
                                            type="category"
                                            width={90}
                                            tick={{ fill: "#9ca3af", fontSize: 10 }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <Tooltip
                                            content={<CustomTooltip />}
                                            cursor={{ fill: "rgba(255,255,255,0.05)", radius: 6 }}
                                        />
                                        <Bar
                                            dataKey="score"
                                            name="Score"
                                            fill={`url(#${BAR_GRADIENT_ID})`}
                                            radius={[0, 6, 6, 0]}
                                            maxBarSize={18}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>

                        {/* Chart 3 — Difficulty + Type donut (stacked in 1 column) */}
                        <div className="flex flex-col gap-6">
                            <ChartCard
                                title="By Difficulty"
                                subtitle="Completed interview breakdown"
                            >
                                {difficultyData.length === 0 ? (
                                    <p className="text-sm text-gray-500 py-4 text-center">No data yet.</p>
                                ) : (
                                    <>
                                        <ResponsiveContainer width="100%" height={160}>
                                            <PieChart>
                                                <Pie
                                                    data={difficultyData}
                                                    cx="50%"
                                                    cy="50%"
                                                    innerRadius={45}
                                                    outerRadius={68}
                                                    paddingAngle={3}
                                                    dataKey="value"
                                                >
                                                    {difficultyData.map((entry, i) => (
                                                        <Cell key={i} fill={entry.color} />
                                                    ))}
                                                </Pie>
                                                <Tooltip content={<CustomTooltip />} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                        <PieLegend items={difficultyData} />
                                    </>
                                )}
                            </ChartCard>

                            <ChartCard
                                title="By Type"
                                subtitle="Completed interview breakdown"
                            >
                                {typeData.length === 0 ? (
                                    <p className="text-sm text-gray-500 py-4 text-center">No data yet.</p>
                                ) : (
                                    <>
                                        <ResponsiveContainer width="100%" height={160}>
                                            <PieChart>
                                                <Pie
                                                    data={typeData}
                                                    cx="50%"
                                                    cy="50%"
                                                    innerRadius={45}
                                                    outerRadius={68}
                                                    paddingAngle={3}
                                                    dataKey="value"
                                                >
                                                    {typeData.map((entry, i) => (
                                                        <Cell key={i} fill={entry.color} />
                                                    ))}
                                                </Pie>
                                                <Tooltip content={<CustomTooltip />} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                        <PieLegend items={typeData} />
                                    </>
                                )}
                            </ChartCard>
                        </div>
                    </div>
                </>
            )}
        </DashboardLayout>
    );
};

export default Analytics;
