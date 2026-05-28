import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import DashboardLayout from "../layouts/DashboardLayout";
import { updateProfile } from "../services/userService";
import toast from "react-hot-toast";
import { User, ShieldAlert, Mail, Calendar } from "lucide-react";

const Settings = () => {
    const { user, setUser } = useAuth();
    const [name, setName] = useState(user?.name || "");
    const [avatar, setAvatar] = useState(user?.avatar || "");
    const [saving, setSaving] = useState(false);

    const handleSave = async (e) => {
        e.preventDefault();
        if (!name.trim()) {
            toast.error("Name cannot be empty");
            return;
        }
        setSaving(true);
        try {
            const updatedUser = await updateProfile(name, avatar);
            setUser(updatedUser);
            toast.success("Profile updated successfully!");
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to update profile");
        } finally {
            setSaving(false);
        }
    };

    const formattedDate = user?.createdAt
        ? new Date(user.createdAt).toLocaleDateString(undefined, {
              year: "numeric",
              month: "long",
              day: "numeric",
          })
        : "N/A";

    return (
        <DashboardLayout>
            <div key={user?._id || 'loading'} className="max-w-4xl mx-auto space-y-8">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold text-white">Settings</h1>
                    <p className="text-sm text-gray-400 mt-1">
                        Manage your profile details and account settings.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {/* Left Column: Profile Card Preview */}
                    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 flex flex-col items-center justify-center text-center space-y-4">
                        <div className="relative group">
                            {avatar ? (
                                <img
                                    src={avatar}
                                    alt={name}
                                    className="w-24 h-24 rounded-full object-cover border-2 border-brand-500 shadow-lg group-hover:scale-105 transition duration-300"
                                    onError={(e) => {
                                        // If invalid image URL, fallback to initials
                                        e.target.style.display = "none";
                                        e.target.nextSibling.style.display = "flex";
                                    }}
                                />
                            ) : null}
                            <div
                                style={{ display: avatar ? "none" : "flex" }}
                                className="w-24 h-24 rounded-full bg-brand-600 flex items-center justify-center text-white text-3xl font-bold shadow-lg"
                            >
                                {name
                                    ?.split(" ")
                                    .map((n) => n[0])
                                    .join("")
                                    .toUpperCase()
                                    .slice(0, 2)}
                            </div>
                        </div>

                        <div>
                            <h2 className="text-lg font-semibold text-white truncate max-w-[200px]">
                                {name || "Your Name"}
                            </h2>
                            <p className="text-xs text-gray-500 mt-1 capitalize font-medium text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded-full inline-block">
                                {user?.role || "user"}
                            </p>
                        </div>

                        <div className="w-full pt-4 border-t border-gray-800 space-y-2 text-left text-sm text-gray-400">
                            <div className="flex items-center gap-2">
                                <Mail className="w-4 h-4 text-gray-500 flex-shrink-0" />
                                <span className="truncate">{user?.email}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-gray-500 flex-shrink-0" />
                                <span>Joined {formattedDate}</span>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Profile Edit & Info */}
                    <div className="md:col-span-2 space-y-6">
                        {/* Profile form */}
                        <form
                            onSubmit={handleSave}
                            className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-6"
                        >
                            <div className="flex items-center gap-2 pb-4 border-b border-gray-800">
                                <User className="w-5 h-5 text-brand-400" />
                                <h3 className="text-base font-semibold text-white">
                                    Profile Details
                                </h3>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className="text-xs font-semibold text-gray-400 block mb-2 uppercase tracking-wider">
                                        Display Name
                                    </label>
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="Enter your name"
                                        required
                                        className="w-full bg-gray-800 text-white rounded-lg px-4 py-3 text-sm border border-gray-700 focus:outline-none focus:border-brand-500 transition"
                                    />
                                </div>

                                <div>
                                    <label className="text-xs font-semibold text-gray-400 block mb-2 uppercase tracking-wider">
                                        Avatar Image URL
                                    </label>
                                    <input
                                        type="url"
                                        value={avatar}
                                        onChange={(e) => setAvatar(e.target.value)}
                                        placeholder="https://images.unsplash.com/photo-..."
                                        className="w-full bg-gray-800 text-white rounded-lg px-4 py-3 text-sm border border-gray-700 focus:outline-none focus:border-brand-500 transition"
                                    />
                                    <p className="text-[11px] text-gray-500 mt-2">
                                        Provide a public URL to set your avatar. You can find free avatars online (e.g. Unsplash or robohash).
                                    </p>
                                </div>
                            </div>

                            <div className="flex justify-end">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="bg-brand-600 hover:bg-brand-700 text-white px-6 py-2.5 rounded-lg text-sm font-semibold transition disabled:opacity-50 flex items-center gap-2"
                                >
                                    {saving && (
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    )}
                                    Save Changes
                                </button>
                            </div>
                        </form>

                        {/* Danger zone */}
                        <div className="bg-gray-900 border border-red-950/40 rounded-2xl p-6 space-y-6">
                            <div className="flex items-center gap-2 pb-4 border-b border-gray-800">
                                <ShieldAlert className="w-5 h-5 text-red-500" />
                                <h3 className="text-base font-semibold text-white">
                                    Danger Zone
                                </h3>
                            </div>

                            <div className="flex items-center justify-between gap-4 flex-wrap sm:flex-nowrap">
                                <div>
                                    <h4 className="text-sm font-medium text-white">
                                        Delete Account
                                    </h4>
                                    <p className="text-xs text-gray-500 mt-1">
                                        Permanently delete your profile, interviews history, and settings. This cannot be undone.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() =>
                                        toast("Account deletion is disabled for demo portfolios. Please contact the administrator if needed.", {
                                            icon: "",
                                            style: {
                                                borderRadius: "10px",
                                                background: "#1e1b4b",
                                                color: "#fff",
                                                border: "1px solid #312e81"
                                            }
                                        })
                                    }
                                    className="bg-red-950/30 hover:bg-red-950/60 text-red-400 border border-red-900/50 px-4 py-2.5 rounded-lg text-sm font-semibold transition whitespace-nowrap"
                                >
                                    Delete Account
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default Settings;
