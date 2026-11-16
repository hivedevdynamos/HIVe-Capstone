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
import { CalendarDays } from "lucide-react";

// ── Trend Indicator ────────────────────────────────────────────────────────

function TrendBadge({ percentChange, label = "vs same period last month" }) {
    if (percentChange === null || percentChange === undefined) {
        return <span className="text-xs text-[#bbb]">No previous data</span>;
    }
    if (percentChange === 0) {
        return (
            <span className="flex items-center gap-1 text-xs text-[#888]">
                <Minus className="w-3 h-3 flex-shrink-0" />
                0% {label}
            </span>
        );
    }
    const isUp = percentChange > 0;
    return (
        <span className={`flex items-center gap-1 text-xs font-semibold
            ${isUp ? "text-[#317C40]" : "text-[#8A1B1B]"}`}>
            {isUp
                ? <TrendingUp className="w-3 h-3 flex-shrink-0" />
                : <TrendingDown className="w-3 h-3 flex-shrink-0" />
            }
            {Math.abs(percentChange)}% {label}
        </span>
    );
}

// ── Stat Card ──────────────────────────────────────────────────────────────

function StatCard({ label, value, percentChange, trendLabel, icon: Icon, iconBg, iconColor, pending = false }) {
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
                : <TrendBadge percentChange={percentChange} label={trendLabel} />
            }
        </div>
    );
}

// ── Engagement Item (compact tile) ─────────────────────────────────────────

function EngagementItem({
    label, value, percentChange, icon: Icon, iconBg, iconColor,
    pending = false, wide = false,
}) {
    return (
        <div
            className={`flex items-center gap-3 rounded-xl border border-[#ede9fe] bg-[#faf8ff] p-3
                ${wide ? "sm:col-span-2" : ""}`}
        >
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${iconBg}`}>
                <Icon className={`w-5 h-5 ${iconColor}`} />
            </div>

            <div className="min-w-0">
                <p className="text-xs text-[#666] font-medium leading-tight">{label}</p>
                <p className={`text-xl font-extrabold leading-tight ${pending ? "text-[#ccc]" : "text-[#333]"}`}>
                    {pending ? "—" : (value?.toLocaleString() ?? "0")}
                </p>
                {pending
                    ? <span className="text-xs text-[#bbb]">—</span>
                    : <TrendBadge percentChange={percentChange} />
                }
            </div>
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

    const stats        = statsRes?.data || null;
    const cards        = stats?.stat_cards || {};
    const engagement   = stats?.engagement || {};
    const appointments = stats?.appointments || {};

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
                        trendLabel="vs start of month"
                        pending={statsLoading || !stats}
                    />
                    <StatCard
                        label="Total Case Data Uploaded"
                        icon={Database}
                        iconBg="bg-[#fef3c7]"
                        iconColor="text-[#d97706]"
                        value={cards.total_doh_datasets?.current}
                        percentChange={cards.total_doh_datasets?.percent_change}
                        trendLabel="vs start of month"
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

                {/* Middle Row — items-start stops the shorter card from stretching */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                    {/* Appointments Overview */}
                    <div className="relative">
                        <div className="bg-white rounded-2xl border border-[#ead8d8] shadow-sm flex flex-col max-h-[600px] lg:max-h-none lg:absolute lg:inset-0">

                            {/* Pinned header */}
                            <div className="flex items-center justify-between px-5 pt-6 pb-4 flex-shrink-0">
                                <h3 className="font-bold text-[#333]">Appointments Overview</h3>
                                <span className="text-xs bg-[#e8f5e9] text-[#2e7d32] px-3 py-1 rounded-full font-semibold">
                                        Live Data
                                </span>
                            </div>
                            <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-6">
                                {statsLoading ? (
                                    <div className="flex items-center justify-center py-10">
                                        <p className="text-sm text-gray-400">
                                            Loading appointment statistics...
                                        </p>
                                    </div>
                                ) : !stats ? (
                                    <div className="text-center py-10">
                                        <p className="text-sm text-red-500">
                                            Unable to load appointment statistics.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-5">

                                        {/* Total Appointments */}
                                        <div className="rounded-xl bg-[#fff7ed] border border-[#fed7aa] p-4">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="text-sm text-[#9a3412] font-medium">
                                                        Total Appointments
                                                    </p>
                                                    <p className="text-3xl font-bold text-[#9a3412] mt-1">
                                                        {appointments.total ?? 0}
                                                    </p>
                                                </div>

                                                <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center">
                                                    <CalendarDays className="w-6 h-6 text-[#ea580c]" />
                                                </div>
                                            </div>

                                            <p className="text-xs text-[#9a3412] mt-2">
                                                {appointments.this_month ?? 0} created this month
                                            </p>
                                        </div>

                                        {/* Appointment Status */}
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                            <div className="rounded-xl bg-blue-50 p-3">
                                                <p className="text-xs text-blue-600 font-medium">
                                                    Scheduled
                                                </p>
                                                <p className="text-2xl font-bold text-blue-700 mt-1">
                                                    {appointments.scheduled ?? 0}
                                                </p>
                                            </div>

                                            <div className="rounded-xl bg-green-50 p-3">
                                                <p className="text-xs text-green-600 font-medium">
                                                    Completed
                                                </p>
                                                <p className="text-2xl font-bold text-green-700 mt-1">
                                                    {appointments.completed ?? 0}
                                                </p>
                                            </div>

                                            <div className="rounded-xl bg-red-50 p-3">
                                                <p className="text-xs text-red-600 font-medium">
                                                    Cancelled
                                                </p>
                                                <p className="text-2xl font-bold text-red-700 mt-1">
                                                    {appointments.cancelled ?? 0}
                                                </p>
                                            </div>

                                            <div className="rounded-xl bg-amber-50 p-3">
                                                <p className="text-xs text-amber-600 font-medium">
                                                    No Show
                                                </p>
                                                <p className="text-2xl font-bold text-amber-700 mt-1">
                                                    {appointments.no_show ?? 0}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Clinic Breakdown */}
                                        <div>
                                            <div className="flex items-center justify-between mb-3">
                                                <h4 className="text-sm font-bold text-[#444]">
                                                    Appointments by Clinic
                                                </h4>

                                                <span className="text-xs text-gray-400">
                                                    {appointments.clinic_breakdown?.length ?? 0} groups
                                                </span>
                                            </div>

                                            {appointments.clinic_breakdown?.length > 0 ? (
                                                <div className="space-y-3 max-h-52 overflow-y-auto pr-1">
                                                    {appointments.clinic_breakdown.map((clinic, index) => (
                                                        <div
                                                            key={clinic.clinic_id ?? `unassigned-${index}`}
                                                            className="border border-gray-100 rounded-xl p-3"
                                                        >
                                                            <div className="flex items-center justify-between gap-3 mb-2">
                                                                <p className="text-sm font-semibold text-[#444]">
                                                                    {clinic.clinic_name}
                                                                </p>

                                                                <span className="text-sm font-bold text-[#9a3412]">
                                                                    {clinic.total}
                                                                </span>
                                                            </div>

                                                            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500">
                                                                <span>Scheduled: {clinic.scheduled}</span>
                                                                <span>Completed: {clinic.completed}</span>
                                                                <span>Cancelled: {clinic.cancelled}</span>
                                                                <span>No Show: {clinic.no_show}</span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <p className="text-sm text-gray-400 text-center py-5">
                                                    No appointment records available yet.
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Engagement Overview */}
                    <div className="bg-white rounded-2xl border border-[#ead8d8] shadow-sm px-5 py-6">
                        <h3 className="font-bold text-[#333] mb-5">Engagement Overview</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                                value={engagement.community_posts?.current}
                                percentChange={engagement.community_posts?.percent_change}
                                pending={statsLoading || !stats}
                            />
                            <EngagementItem
                                label="Comments"
                                icon={MessageSquare}
                                iconBg="bg-[#ede9fe]"
                                iconColor="text-[#7c3aed]"
                                value={engagement.comments?.current}
                                percentChange={engagement.comments?.percent_change}
                                pending={statsLoading || !stats}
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
                                wide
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