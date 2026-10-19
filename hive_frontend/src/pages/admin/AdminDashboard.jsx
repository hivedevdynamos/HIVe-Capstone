import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
    Download, MapPin, Database, Users,
    Gamepad2, MessageSquare, Star, FileText,
    TrendingUp, TrendingDown, Minus,
} from "lucide-react";
import ActivityFeed from "../../components/admin/activity/ActivityFeed.jsx";
import AllNotifications from "../../components/admin/notifications/AllNotifications.jsx";
import AllActivities from "../../components/admin/activity/AllActivities.jsx";
import dashboardService from "../../services/admin/dashboardService.js";

// ── Trend Indicator ────────────────────────────────────────────────────────

function TrendBadge({ percentChange }) {
    if (percentChange === null || percentChange === undefined) {
        return <span className="text-xs text-[#bbb]">No previous data</span>;
    }
    if (percentChange === 0) {
        return (
            <span className="flex items-center gap-1 text-xs text-[#888]">
                <Minus className="w-3 h-3" />
                0% vs last month
            </span>
        );
    }
    const isUp = percentChange > 0;
    return (
        <span className={`flex items-center gap-1 text-xs font-semibold
            ${isUp ? "text-[#317C40]" : "text-[#8A1B1B]"}`}>
            {isUp
                ? <TrendingUp className="w-3 h-3" />
                : <TrendingDown className="w-3 h-3" />
            }
            {Math.abs(percentChange)}% vs last month
        </span>
    );
}

// ── Stat Card ──────────────────────────────────────────────────────────────

function StatCard({ label, value, percentChange, icon: Icon, iconBg, iconColor, pending = false }) {
    return (
        <div className="bg-white rounded-2xl border border-[#ead8d8] shadow-sm px-5 py-5 flex flex-col gap-3">
            <div className="flex items-start justify-between">
                <p className="text-xs text-[#999] font-medium uppercase tracking-wide leading-tight max-w-[70%]">
                    {label}
                </p>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${iconBg}`}>
                    <Icon className={`w-5 h-5 ${iconColor}`} />
                </div>
            </div>
            <p className={`text-3xl font-extrabold ${pending ? "text-[#ccc]" : "text-[#8A1B1B]"}`}>
                {pending ? "—" : (value?.toLocaleString() ?? "0")}
            </p>
            {pending
                ? <span className="text-xs text-[#bbb]">Data pending integration</span>
                : <TrendBadge percentChange={percentChange} />
            }
        </div>
    );
}

// ── Engagement Item ────────────────────────────────────────────────────────

function EngagementItem({ label, value, percentChange, icon: Icon, iconBg, iconColor, pending = false }) {
    return (
        <div className="flex flex-col items-center gap-2 text-center">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBg}`}>
                <Icon className={`w-6 h-6 ${iconColor}`} />
            </div>
            <p className="text-xs text-[#666] font-medium leading-tight">{label}</p>
            <p className={`text-lg font-extrabold ${pending ? "text-[#ccc]" : "text-[#333]"}`}>
                {pending ? "—" : (value?.toLocaleString() ?? "0")}
            </p>
            {pending
                ? <span className="text-xs text-[#bbb]">—</span>
                : <TrendBadge percentChange={percentChange} />
            }
        </div>
    );
}

// ── Main Component ─────────────────────────────────────────────────────────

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

    const { data: statsRes, isLoading: statsLoading } = useQuery({
        queryKey: ["dashboardStats"],
        queryFn: dashboardService.getStats,
        retry: 1,
    });

    const stats    = statsRes?.data || null;
    const cards    = stats?.stat_cards || {};
    const engagement = stats?.engagement || {};

    // ── Sub-views ──────────────────────────────────────────────────────────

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

    // ── Dashboard Home ─────────────────────────────────────────────────────

    return (
        <div className="h-full bg-[#FFF9F9] p-4 md:p-6">
            <div className="max-w-7xl mx-auto space-y-6">

                {/* Stat Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        label="Total Game Downloads"
                        icon={Download}
                        iconBg="bg-[#fce7f3]"
                        iconColor="text-[#db2777]"
                        pending
                    />
                    <StatCard
                        label="Total Active Clinics"
                        icon={MapPin}
                        iconBg="bg-[#e0f2fe]"
                        iconColor="text-[#0284c7]"
                        value={cards.total_active_clinics?.current}
                        percentChange={cards.total_active_clinics?.percent_change}
                        pending={statsLoading || !stats}
                    />
                    <StatCard
                        label="Total Case Data Uploaded"
                        icon={Database}
                        iconBg="bg-[#fef3c7]"
                        iconColor="text-[#d97706]"
                        value={cards.total_doh_datasets?.current}
                        percentChange={cards.total_doh_datasets?.percent_change}
                        pending={statsLoading || !stats}
                    />
                    <StatCard
                        label="Total New Community Users"
                        icon={Users}
                        iconBg="bg-[#dcfce7]"
                        iconColor="text-[#16a34a]"
                        value={cards.total_community_users?.current}
                        percentChange={cards.total_community_users?.percent_change}
                        pending={statsLoading || !stats}
                    />
                </div>

                {/* Middle Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                    {/* Appointments Overview — placeholder */}
                    <div className="bg-white rounded-2xl border border-[#ead8d8] shadow-sm px-5 py-6">
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="font-bold text-[#333]">Appointments Overview</h3>
                            <span className="text-xs bg-[#fef3c7] text-[#d97706] px-2 py-1 rounded-full font-semibold">
                                Coming Soon
                            </span>
                        </div>
                        <div className="flex flex-col items-center justify-center py-8 gap-2">
                            <div className="w-12 h-12 rounded-full bg-[#f3f4f6] flex items-center justify-center">
                                <FileText className="w-6 h-6 text-[#9ca3af]" />
                            </div>
                            <p className="text-sm text-[#9ca3af] text-center">
                                Appointment data will be available once the clinic module is integrated.
                            </p>
                        </div>
                    </div>

                    {/* Engagement Overview */}
                    <div className="bg-white rounded-2xl border border-[#ead8d8] shadow-sm px-5 py-6">
                        <h3 className="font-bold text-[#333] mb-5">Engagement Overview</h3>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                            <EngagementItem
                                label="Game Sessions"
                                icon={Gamepad2}
                                iconBg="bg-[#ede9fe]"
                                iconColor="text-[#7c3aed]"
                                value={engagement.game_sessions?.current}
                                percentChange={engagement.game_sessions?.percent_change}
                                pending={statsLoading || !stats}
                            />
                            <EngagementItem
                                label="Community Posts"
                                icon={FileText}
                                iconBg="bg-[#ede9fe]"
                                iconColor="text-[#7c3aed]"
                                pending
                            />
                            <EngagementItem
                                label="Comments"
                                icon={MessageSquare}
                                iconBg="bg-[#ede9fe]"
                                iconColor="text-[#7c3aed]"
                                pending
                            />
                            <EngagementItem
                                label="Feedback"
                                icon={Star}
                                iconBg="bg-[#ede9fe]"
                                iconColor="text-[#7c3aed]"
                                value={engagement.feedback_count?.current}
                                percentChange={engagement.feedback_count?.percent_change}
                                pending={statsLoading || !stats}
                            />
                            <EngagementItem
                                label="Data Request"
                                icon={Database}
                                iconBg="bg-[#ede9fe]"
                                iconColor="text-[#7c3aed]"
                                value={engagement.data_request_count?.current}
                                percentChange={engagement.data_request_count?.percent_change}
                                pending={statsLoading || !stats}
                            />
                        </div>
                    </div>

                </div>

                {/* Recent Activity */}
                <ActivityFeed onViewAll={() => setSubView("activities")} />

            </div>
        </div>
    );
}

export default AdminDashboard;