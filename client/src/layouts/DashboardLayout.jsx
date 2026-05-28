import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";
import {
    LayoutDashboard,
    Mic,
    Code2,
    FileText,
    BarChart2,
    Settings,
    LogOut,
    Menu,
    BrainCircuit,
} from "lucide-react";

const navItems = [
    { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { to: "/interviews", icon: Mic, label: "Interviews" },
    { to: "/room", icon: Code2, label: "Practice Room" },
    { to: "/resume", icon: FileText, label: "Resume" },
    { to: "/analytics", icon: BarChart2, label: "Analytics" },
    { to: "/settings", icon: Settings, label: "Settings" },
];

/**
 * Sidebar — Pure Presentational Component
 * Declared OUTSIDE of DashboardLayout to prevent React from re-creating the
 * component definition on every render cycle.
 */
const Sidebar = ({ user, initials, handleLogout, setSidebarOpen }) => (
    <aside className="flex flex-col h-full w-56 bg-gray-900 border-r border-gray-800">
        {/* Logo */}
        <div className="flex items-center gap-2 px-4 py-5 border-b border-gray-800">
            <BrainCircuit className="w-5 h-5 text-brand-400" />
            <span className="text-white font-semibold text-sm">
                InterviewAI
            </span>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-4 space-y-1">
            {navItems.map(({ to, icon: Icon, label }) => (
                <NavLink
                    key={to}
                    to={to}
                    end={to === "/dashboard"}
                    className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition
            ${
                isActive
                    ? "bg-brand-600 text-white font-medium"
                    : "text-gray-400 hover:text-white hover:bg-gray-800"
            }`
                    }
                    onClick={() => setSidebarOpen(false)}
                >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    {label}
                </NavLink>
            ))}
        </nav>

        {/* User + Logout */}
        <div className="px-3 py-4 border-t border-gray-800">
            <div className="flex items-center gap-3 mb-3 px-1">
                {user?.avatar ? (
                    <img
                        src={user.avatar}
                        alt={user.name}
                        className="w-8 h-8 rounded-full object-cover flex-shrink-0 border border-gray-800"
                    />
                ) : (
                    <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                        {initials}
                    </div>
                )}
                <div className="overflow-hidden">
                    <p className="text-sm text-white font-medium truncate">
                        {user?.name}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                        {user?.email}
                    </p>
                </div>
            </div>
            <button
                onClick={handleLogout}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-400 hover:text-red-400 hover:bg-gray-800 rounded-lg transition"
            >
                <LogOut className="w-4 h-4" />
                Log out
            </button>
        </div>
    </aside>
);

const DashboardLayout = ({ children }) => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const handleLogout = async () => {
        await logout();
        toast.success("Logged out");
        navigate("/login");
    };

    const initials = user?.name
        ?.split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);

    return (
        <div className="flex h-screen bg-gray-950 overflow-hidden">
            {/* Desktop sidebar */}
            <div className="hidden md:flex flex-col">
                <Sidebar
                    user={user}
                    initials={initials}
                    handleLogout={handleLogout}
                    setSidebarOpen={setSidebarOpen}
                />
            </div>

            {/* Mobile sidebar overlay */}
            {sidebarOpen && (
                <div className="fixed inset-0 z-50 flex md:hidden">
                    <div className="flex flex-col">
                        <Sidebar
                            user={user}
                            initials={initials}
                            handleLogout={handleLogout}
                            setSidebarOpen={setSidebarOpen}
                        />
                    </div>
                    <div
                        className="flex-1 bg-black/50"
                        onClick={() => setSidebarOpen(false)}
                    />
                </div>
            )}

            {/* Main content */}
            <div className="flex-1 flex flex-col overflow-hidden">
                {/* Mobile topbar */}
                <div className="md:hidden flex items-center justify-between px-4 py-3 border-b border-gray-800 bg-gray-900">
                    <button
                        onClick={() => setSidebarOpen(true)}
                        className="text-gray-400"
                    >
                        <Menu className="w-5 h-5" />
                    </button>
                    <span className="text-white font-semibold text-sm">
                        InterviewAI
                    </span>
                    {user?.avatar ? (
                        <img
                            src={user.avatar}
                            alt={user.name}
                            className="w-8 h-8 rounded-full object-cover border border-gray-800"
                        />
                    ) : (
                        <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center text-white text-xs font-semibold">
                            {initials}
                        </div>
                    )}
                </div>

                {/* Page content */}
                <main className="flex-1 overflow-y-auto p-6">{children}</main>
            </div>
        </div>
    );
};

export default DashboardLayout;
