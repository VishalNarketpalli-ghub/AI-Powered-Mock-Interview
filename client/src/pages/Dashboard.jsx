import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import DashboardLayout from "../layouts/DashboardLayout";
import StatsCard from "../components/StatsCard";
import api from "../services/api";
import { Plus, Clock, ChevronRight } from "lucide-react";

const ScoreBadge = ({ score }) => {
    const color =
        score >= 75
            ? "bg-green-900 text-green-300"
            : score >= 50
              ? "bg-yellow-900 text-yellow-300"
              : "bg-red-900 text-red-300";

    return (
        <span className={`text-xs font-medium px-2 py-1 rounded-full ${color}`}>
            {score}%
        </span>
    );
};

const Dashboard = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [recentInterviews, setRecentInterviews] = useState([]);
    const [loading, setLoading] = useState(true);

    const greeting = () => {
        const h = new Date().getHours();
        if (h < 12) return "Good morning";
        if (h < 17) return "Good afternoon";
        return "Good evening";
    };

    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                const { data } = await api.get("/api/user/dashboard");
                setStats(data.stats);
                setRecentInterviews(data.recentInterviews);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };
        fetchDashboard();
    }, []);

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center h-full">
                    <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-xl font-semibold text-white">
                        {greeting()}, {user?.name?.split(" ")[0]}
                    </h1>
                    <p className="text-sm text-gray-400 mt-1">
                        Ready to practice? Let's sharpen those skills.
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

            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <StatsCard
                    label="Interviews done"
                    value={stats?.totalInterviews ?? 0}
                    sub="Keep going!"
                />
                <StatsCard
                    label="Average score"
                    value={stats?.totalInterviews ? `${stats.avgScore}%` : "—"}
                    sub={stats?.totalInterviews ? "+improving" : "No data yet"}
                />
                <StatsCard
                    label="Current streak"
                    value={`${stats?.streak ?? 0} days`}
                    sub="Practice daily"
                />
                <StatsCard
                    label="Level"
                    value={stats?.rank ?? "Beginner"}
                    sub="Keep practising"
                />
            </div>

            {/* Recent interviews */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-semibold text-white">
                        Recent interviews
                    </h2>
                    <button
                        onClick={() => navigate("/interviews")}
                        className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1"
                    >
                        View all <ChevronRight className="w-3 h-3" />
                    </button>
                </div>

                {recentInterviews.length === 0 ? (
                    <div className="text-center py-10">
                        <p className="text-gray-500 text-sm mb-3">
                            No interviews yet
                        </p>
                        <button
                            onClick={() => navigate("/interviews/new")}
                            className="text-brand-400 text-sm hover:underline"
                        >
                            Start your first interview →
                        </button>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {recentInterviews.map((interview) => (
                            <div
                                key={interview._id}
                                className="flex items-center justify-between py-3 border-b border-gray-800 last:border-0"
                            >
                                <div>
                                    <p className="text-sm text-white font-medium">
                                        {interview.role}
                                    </p>
                                    <div className="flex items-center gap-2 mt-1">
                                        <Clock className="w-3 h-3 text-gray-500" />
                                        <span className="text-xs text-gray-500">
                                            {new Date(
                                                interview.createdAt,
                                            ).toLocaleDateString()}
                                        </span>
                                        <span className="text-xs text-gray-600">
                                            •
                                        </span>
                                        <span className="text-xs text-gray-500 capitalize">
                                            {interview.difficulty}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <ScoreBadge score={interview.score} />
                                    <ChevronRight className="w-4 h-4 text-gray-600" />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default Dashboard;
