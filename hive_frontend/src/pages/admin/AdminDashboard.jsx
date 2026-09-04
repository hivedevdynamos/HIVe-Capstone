import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import ActivityFeed from "../../components/admin/activity/ActivityFeed.jsx";
import AllNotifications from "../../components/admin/notifications/AllNotifications.jsx";
import AllActivities from "../../components/admin/activity/AllActivities.jsx";

function AdminDashboard() {
    const location = useLocation();
    const [subView, setSubView] = useState(null);

    useEffect(() => {
        document.title = "Dashboard | HIVe";
        if (location.state?.view === "notifications") {
            setSubView("notifications");
        } else if (location.state?.view === "activities") {
            setSubView("activities");
        }
        window.history.replaceState({}, "");
    }, [location.state]);

    // ── Sub-views ──────────────────────────────────────────────────────────────
    if (subView === "notifications") {
        return (
            <div className="h-full bg-[#FFF9F9]">
                <div className="px-4 md:px-6 pt-4 pb-2 flex items-center gap-3">
                    <button
                        onClick={() => setSubView(null)}
                        className="text-sm text-[#8A1B1B] hover:underline font-semibold transition"
                    >
                        ← Back to Dashboard
                    </button>
                    <span className="text-[#ccc]">/</span>
                    <span className="text-sm text-[#666]">All Notifications</span>
                </div>
                <AllNotifications />
            </div>
        );
    }

    if (subView === "activities") {
        return (
            <div className="h-full bg-[#FFF9F9]">
                <div className="px-4 md:px-6 pt-4 pb-2 flex items-center gap-3">
                    <button
                        onClick={() => setSubView(null)}
                        className="text-sm text-[#8A1B1B] hover:underline font-semibold transition"
                    >
                        ← Back to Dashboard
                    </button>
                    <span className="text-[#ccc]">/</span>
                    <span className="text-sm text-[#666]">All Activities</span>
                </div>
                <AllActivities />
            </div>
        );
    }

    // ── Dashboard Home ─────────────────────────────────────────────────────────
    return (
        <div className="h-full bg-[#FFF9F9] p-4 md:p-6">
            <div className="max-w-7xl mx-auto space-y-6">

                {/* Stats Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                        { label: "Total Game Downloads", icon: "⬇" },
                        { label: "Total Active Clinics", icon: "◎" },
                        { label: "Total Case Data Uploaded", icon: "≡" },
                        { label: "Total New Community Users", icon: "👥" },
                    ].map((stat) => (
                        <div
                            key={stat.label}
                            className="bg-white rounded-xl border border-[#ead8d8] shadow-sm px-5 py-6 flex flex-col gap-2"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-xs text-[#999] font-medium uppercase tracking-wide leading-tight">
                                    {stat.label}
                                </span>
                                <span className="text-lg">{stat.icon}</span>
                            </div>
                            <span className="text-3xl font-extrabold text-[#8A1B1B]">
                                —
                            </span>
                            <span className="text-xs text-[#bbb]">Data pending</span>
                        </div>
                    ))}
                </div>

                {/* Middle Row — Appointments + Engagement (placeholder) */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white rounded-xl border border-[#ead8d8] shadow-sm px-5 py-6">
                        <h3 className="font-semibold text-[#333] mb-4">
                            Appointments Overview
                        </h3>
                        <p className="text-sm text-[#bbb]">Data pending integration.</p>
                    </div>
                    <div className="bg-white rounded-xl border border-[#ead8d8] shadow-sm px-5 py-6">
                        <h3 className="font-semibold text-[#333] mb-4">
                            Engagement Overview
                        </h3>
                        <p className="text-sm text-[#bbb]">Data pending integration.</p>
                    </div>
                </div>

                {/* Recent Activity */}
                <ActivityFeed onViewAll={() => setSubView("activities")} />

            </div>
        </div>
    );
}

export default AdminDashboard;