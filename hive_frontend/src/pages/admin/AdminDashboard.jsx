import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
    Download, MapPin, Database, Users,
    Gamepad2, MessageSquare, Star, FileText,
    TrendingUp, TrendingDown, Minus, CalendarDays,
} from "lucide-react";
import ActivityFeed from "../../components/admin/activity/ActivityFeed.jsx";
import AllNotifications from "../../components/admin/notifications/AllNotifications.jsx";
import AllActivities from "../../components/admin/activity/AllActivities.jsx";
import Breadcrumb from "../../components/admin/shared/Breadcrumb.jsx";
import dashboardService from "../../services/admin/dashboardService.js";

// ── Trend Indicator ────────────────────────────────────────────────────────

// Wording when there is no percent change to show. The backend returns
// percent_change = null whenever last month's matching period had 0 items,
// so say that instead of implying the app has no history at all.
// basis "start": running totals compared with the start of the month.
// basis "last":  this month compared with the same period last month.
function noTrendText(current, previous, basis = "last") {
    if (previous === 0 && current > 0) {
        return basis === "start"
            ? { short: "None at start of month", long: "None at start of month" }
            : { short: "None last month", long: "None in same period last month" };
    }
    if (previous === 0 && current === 0) {
        return basis === "start"
            ? { short: "No data yet", long: "No data yet" }
            : { short: "No activity yet", long: "No activity yet" };
    }
    return { short: "No previous data", long: "No previous data" };
}


// Percentages are misleading on tiny bases (1 → 9 = "800%"), so below this
// threshold we show the absolute change instead (e.g. "+8").
const SMALL_BASE_THRESHOLD = 10;

function isSmallBase(current, previous) {
    return (
        typeof current === "number" &&
        typeof previous === "number" &&
        previous > 0 &&
        previous < SMALL_BASE_THRESHOLD
    );
}

function formatAbsoluteChange(current, previous) {
    const diff = current - previous;
    return { diff, text: `${diff > 0 ? "+" : "−"}${Math.abs(diff)}` };
}

function TrendBadge({
    percentChange,
    current,    // optional: this month's count (engagement tiles)
    previous,   // optional: same period last month's count
    basis = "last",
    label = "vs same period last month",
    shortLabel = "vs last month",   // shown on phones
    size = "text-xs",
}) {
    const text = (
        <>
            <span className="sm:hidden">{shortLabel}</span>
            <span className="hidden sm:inline">{label}</span>
        </>
    );

    if (percentChange === null || percentChange === undefined) {
        const t = noTrendText(current, previous, basis);
        return (
            <span className={`${size} text-[#bbb]`}>
                <span className="sm:hidden">{t.short}</span>
                <span className="hidden sm:inline">{t.long}</span>
            </span>
        );
    }

    if (isSmallBase(current, previous)) {
        const { diff, text: changeText } = formatAbsoluteChange(current, previous);

        if (diff === 0) {
            return (
                <span className={`${size} text-[#888]`}>
                    No change {text}
                </span>
            );
        }

        const isUp = diff > 0;
        return (
            <span className={`flex items-center gap-1 ${size} font-semibold
                ${isUp ? "text-[#317C40]" : "text-[#8A1B1B]"}`}>
                {isUp
                    ? <TrendingUp className="w-3 h-3 flex-shrink-0" />
                    : <TrendingDown className="w-3 h-3 flex-shrink-0" />
                }
                {changeText} {text}
            </span>
        );
    }

    if (percentChange === 0) {
        return (
            <span className={`${size} text-[#888]`}>
                No change {text}
            </span>
        );
    }
    const isUp = percentChange > 0;
    return (
        <span className={`flex items-center gap-1 ${size} font-semibold
            ${isUp ? "text-[#317C40]" : "text-[#8A1B1B]"}`}>
            {isUp
                ? <TrendingUp className="w-3 h-3 flex-shrink-0" />
                : <TrendingDown className="w-3 h-3 flex-shrink-0" />
            }
            {Math.abs(percentChange)}% {text}
        </span>
    );
}

// ── Stat Card ──────────────────────────────────────────────────────────────
// footnote:    replaces the trend badge (for all-time totals with no history).
// unavailable: the data source failed (e.g. itch.io could not be reached);
//              shows "—" instead of a misleading 0.

function StatCard({
    label, value, percentChange, previousValue, trendLabel,
    icon: Icon, iconBg, iconColor,
    pending = false, unavailable = false, footnote = null,
}) {
    const showDash = pending || unavailable;

    return (
        <div className="bg-white rounded-2xl border border-[#ead8d8] shadow-sm px-3.5 py-3.5 sm:px-5 sm:py-5 flex flex-col gap-1.5 sm:gap-3">
            <div className="flex items-start justify-between gap-2">
                <p className="text-xs text-[#666] sm:text-[#777] font-medium sm:font-bold normal-case sm:uppercase tracking-normal sm:tracking-wide leading-tight max-w-[70%]">
                    {label}
                </p>
                <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center flex-shrink-0 ${iconBg}`}>
                    <Icon className={`w-4 h-4 sm:w-5 sm:h-5 ${iconColor}`} />
                </div>
            </div>
            <p className={`text-xl sm:text-3xl font-extrabold leading-tight ${showDash ? "text-[#ccc]" : "text-[#8A1B1B]"}`}>
                {showDash ? "—" : (value?.toLocaleString() ?? "0")}
            </p>
            {pending ? (
                <span className="text-xs text-[#bbb]">Data pending integration</span>
            ) : unavailable ? (
                <span className="text-xs text-[#bbb]">Couldn't load from itch.io</span>
            ) : footnote ? (
                <span className="text-xs text-[#888]">{footnote}</span>
            ) : (
                <TrendBadge
                    percentChange={percentChange}
                    current={value}
                    previous={previousValue}
                    basis={trendLabel ? "start" : "last"}
                    label={trendLabel}
                    shortLabel={trendLabel || "vs same period last month"}
                />
            )}
        </div>
    );
}

// ── Engagement Item ────────────────────────────────────────────────────────
// Phones: compact horizontal tile.  sm+: stacked tile with a trend pill.

function TrendPill({ percentChange, current, previous }) {
    if (percentChange === null || percentChange === undefined) return null;

    if (isSmallBase(current, previous)) {
        const { diff, text } = formatAbsoluteChange(current, previous);

        if (diff === 0) {
            return (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f1f1] px-2.5 py-1 text-xs font-semibold text-[#777]">
                    <Minus className="w-3 h-3" /> 0
                </span>
            );
        }

        const isUp = diff > 0;
        return (
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold
                ${isUp ? "bg-[#e8f5e9] text-[#317C40]" : "bg-[#fdecec] text-[#8A1B1B]"}`}>
                {isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {text}
            </span>
        );
    }

    if (percentChange === 0) {
        return (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f1f1] px-2.5 py-1 text-xs font-semibold text-[#777]">
                <Minus className="w-3 h-3" /> 0%
            </span>
        );
    }
    const isUp = percentChange > 0;
    return (
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold
            ${isUp ? "bg-[#e8f5e9] text-[#317C40]" : "bg-[#fdecec] text-[#8A1B1B]"}`}>
            {isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {Math.abs(percentChange)}%
        </span>
    );
}

function EngagementItem({
    label, value, percentChange, previousValue, icon: Icon, iconBg, iconColor,
    pending = false, wide = false, footer = null,
}) {
    const hasTrend = percentChange !== null && percentChange !== undefined;
    const noTrend = noTrendText(value, previousValue);

    return (
        <>
            {/* Phones */}
            <div className="sm:hidden flex items-center gap-3 rounded-xl border border-[#ede9fe] bg-[#faf8ff] p-3">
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
                        : <TrendBadge
                            percentChange={percentChange}
                            current={value}
                            previous={previousValue}
                            shortLabel="vs same period last month"
                        />
                    }
                    {!pending && footer && (
                        <div className="mt-1 text-[11px] text-[#777] leading-snug">{footer}</div>
                    )}
                </div>
            </div>

            {/* sm and up */}
            <div
                className={`hidden sm:flex flex-col justify-between gap-3 rounded-xl border border-[#ede9fe] bg-[#faf8ff] p-4
                    transition-colors hover:border-[#d8ccf7] ${wide ? "sm:col-span-2" : ""}`}
            >
                <div className="flex items-center gap-2.5">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${iconBg}`}>
                        <Icon className={`w-[18px] h-[18px] ${iconColor}`} />
                    </div>
                    <p className="text-sm font-medium text-[#555]">{label}</p>
                </div>

                <p className={`text-3xl font-extrabold leading-none ${pending ? "text-[#ccc]" : "text-[#333]"}`}>
                    {pending ? "—" : (value?.toLocaleString() ?? "0")}
                </p>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-h-[26px]">
                    {!pending && hasTrend && (
                        <TrendPill
                            percentChange={percentChange}
                            current={value}
                            previous={previousValue}
                        />
                    )}
                    <span className="text-xs text-[#aaa]">
                        {pending ? "—" : hasTrend ? "vs same period last month" : noTrend.long}
                    </span>
                </div>

                {!pending && footer && (
                    <div className="border-t border-[#ede9fe] pt-2.5 text-xs text-[#666]">{footer}</div>
                )}
            </div>
        </>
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

    // itch.io returns null when the API call failed (see get_itch_downloads).
    const gameDownloads = cards.total_game_downloads?.current;
    const downloadsUnavailable =
        !statsLoading && !!stats && (gameDownloads === null || gameDownloads === undefined);

    // ── Sub-views ──────────────────────────────────────────────────────────

    if (subView === "notifications") {
        return (
            <div className="h-full bg-[#FFF9F9]">
                <div className="px-4 md:px-8 pt-4 pb-2">
                    <div className="max-w-7xl mx-auto">
                        <Breadcrumb
                            crumbs={[
                                { label: "Dashboard", onClick: () => setSubView(null) },
                                { label: "All Notifications" },
                            ]}
                        />
                    </div>
                </div>
                <AllNotifications />
            </div>
        );
    }
    if (subView === "activities") {
        return (
            <div className="h-full bg-[#FFF9F9]">
                <div className="px-4 md:px-8 pt-4 pb-2">
                    <div className="max-w-7xl mx-auto">
                        <Breadcrumb
                            crumbs={[
                                { label: "Dashboard", onClick: () => setSubView(null) },
                                { label: "All Activities" },
                            ]}
                        />
                    </div>
                </div>
                <AllActivities />
            </div>
        );
    }
    // ── Dashboard Home ─────────────────────────────────────────────────────

    return (
        <div className="h-full bg-[#FFF9F9] p-4 md:p-6">
            <div className="max-w-7xl mx-auto space-y-6 pb-8 md:pb-10">

                {/* Stat Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <StatCard
                        label="Total Game Downloads"
                        icon={Download}
                        iconBg="bg-[#fce7f3]"
                        iconColor="text-[#db2777]"
                        value={gameDownloads}
                        footnote="All time, from itch.io"
                        unavailable={downloadsUnavailable}
                        pending={statsLoading || !stats}
                    />
                    <StatCard
                        label="Total Active Clinics"
                        icon={MapPin}
                        iconBg="bg-[#e0f2fe]"
                        iconColor="text-[#0284c7]"
                        value={cards.total_active_clinics?.current}
                        percentChange={cards.total_active_clinics?.percent_change}
                        previousValue={cards.total_active_clinics?.last_month}
                        pending={statsLoading || !stats}
                    />
                    <StatCard
                        label="Total Case Data Uploaded"
                        icon={Database}
                        iconBg="bg-[#fef3c7]"
                        iconColor="text-[#d97706]"
                        value={cards.total_doh_datasets?.current}
                        percentChange={cards.total_doh_datasets?.percent_change}
                        previousValue={cards.total_doh_datasets?.last_month}
                        pending={statsLoading || !stats}
                    />
                    <StatCard
                        label="Total New Community Users"
                        icon={Users}
                        iconBg="bg-[#dcfce7]"
                        iconColor="text-[#16a34a]"
                        value={cards.total_community_users?.current}
                        percentChange={cards.total_community_users?.percent_change}
                        previousValue={cards.total_community_users?.last_month}
                        pending={statsLoading || !stats}
                    />
                </div>

                {/* Middle Row */}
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

                            {/* Scrollable body */}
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
                                                <p className="text-xs text-blue-600 font-medium">Scheduled</p>
                                                <p className="text-2xl font-bold text-blue-700 mt-1">
                                                    {appointments.scheduled ?? 0}
                                                </p>
                                            </div>

                                            <div className="rounded-xl bg-green-50 p-3">
                                                <p className="text-xs text-green-600 font-medium">Completed</p>
                                                <p className="text-2xl font-bold text-green-700 mt-1">
                                                    {appointments.completed ?? 0}
                                                </p>
                                            </div>

                                            <div className="rounded-xl bg-red-50 p-3">
                                                <p className="text-xs text-red-600 font-medium">Cancelled</p>
                                                <p className="text-2xl font-bold text-red-700 mt-1">
                                                    {appointments.cancelled ?? 0}
                                                </p>
                                            </div>

                                            <div className="rounded-xl bg-amber-50 p-3">
                                                <p className="text-xs text-amber-600 font-medium">No Show</p>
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
                                                <div className="space-y-3">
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
                        <div className="flex flex-wrap items-center gap-2 mb-5">
                            <h3 className="font-bold text-[#333]">Engagement Overview</h3>
                            <span className="rounded-full bg-[#ede9fe] px-2.5 py-0.5 text-[11px] font-semibold text-[#6d28d9]">
                                This month
                            </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <EngagementItem
                                label="Game Sessions"
                                icon={Gamepad2}
                                iconBg="bg-[#ede9fe]"
                                iconColor="text-[#7c3aed]"
                                value={engagement.game_sessions?.current}
                                percentChange={engagement.game_sessions?.percent_change}
                                previousValue={engagement.game_sessions?.last_month}
                                pending={statsLoading || !stats}
                            />
                            <EngagementItem
                                label="Community Posts"
                                icon={FileText}
                                iconBg="bg-[#ede9fe]"
                                iconColor="text-[#7c3aed]"
                                value={engagement.community_posts?.current}
                                percentChange={engagement.community_posts?.percent_change}
                                previousValue={engagement.community_posts?.last_month}
                                pending={statsLoading || !stats}
                            />
                            <EngagementItem
                                label="Comments"
                                icon={MessageSquare}
                                iconBg="bg-[#ede9fe]"
                                iconColor="text-[#7c3aed]"
                                value={engagement.comments?.current}
                                percentChange={engagement.comments?.percent_change}
                                previousValue={engagement.comments?.last_month}
                                pending={statsLoading || !stats}
                            />
                            <EngagementItem
                                label="Feedback"
                                icon={Star}
                                iconBg="bg-[#ede9fe]"
                                iconColor="text-[#7c3aed]"
                                value={engagement.feedback_count?.current}
                                percentChange={engagement.feedback_count?.percent_change}
                                previousValue={engagement.feedback_count?.last_month}
                                pending={statsLoading || !stats}
                                footer={
                                    <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                                        <span>
                                            All time:{" "}
                                            <b className="text-[#333]">{engagement.feedback_count?.all_time_total ?? 0}</b> total ·{" "}
                                            <b className="text-[#333]">{engagement.feedback_count?.all_time_pending ?? 0}</b> pending
                                        </span>
                                        {engagement.feedback_count?.avg_rating != null && (
                                            <span className="inline-flex items-center gap-1">
                                                <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                                                <b className="text-[#333]">{engagement.feedback_count.avg_rating}</b> avg
                                            </span>
                                        )}
                                    </span>
                                }
                            />
                            <EngagementItem
                                label="Data Request"
                                icon={Database}
                                iconBg="bg-[#ede9fe]"
                                iconColor="text-[#7c3aed]"
                                value={engagement.data_request_count?.current}
                                percentChange={engagement.data_request_count?.percent_change}
                                previousValue={engagement.data_request_count?.last_month}
                                pending={statsLoading || !stats}
                                wide
                                footer={
                                    <span>
                                        All time:{" "}
                                        <b className="text-[#333]">{engagement.data_request_count?.all_time_total ?? 0}</b> total ·{" "}
                                        <b className="text-[#333]">{engagement.data_request_count?.all_time_pending ?? 0}</b> pending
                                    </span>
                                }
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