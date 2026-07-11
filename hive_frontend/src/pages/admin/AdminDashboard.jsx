import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import NotificationTypeTag from "../../components/admin/notifications/NotificationTypeTag.jsx";
import ActivityFeed from "../../components/admin/activity/ActivityFeed.jsx";
import AllNotifications from "../../components/admin/notifications/AllNotifications.jsx";
import AllActivities from "../../components/admin/activity/AllActivities.jsx";
import notifActivityService from "../../services/admin/notifActivityService.js";

function AdminDashboard() {
    const location = useLocation();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    // "notifications" | "activities" | null (null = dashboard home)
    const [subView, setSubView] = useState(null);

    // Handle navigation from NotificationBell "See all" and ActivityFeed "View All"
    useEffect(() => {
        document.title = "Dashboard | HIVe";
        if (location.state?.view === "notifications") {
            setSubView("notifications");
        } else if (location.state?.view === "activities") {
            setSubView("activities");
        }
        // Clear location state so back navigation works cleanly
        window.history.replaceState({}, "");
    }, [location.state]);

    // Bell notifications for dashboard panel
    const { data, isLoading, isError } = useQuery({
        queryKey: ["bellNotifications"],
        queryFn: notifActivityService.getBellNotifications,
        refetchInterval: 30000,
    });

    const notifications = data?.data?.notifications || [];
    const unreadCount = data?.data?.unread_count || 0;

    const { mutate: markRead } = useMutation({
        mutationFn: notifActivityService.markNotificationRead,
        onSuccess: () => queryClient.invalidateQueries(["bellNotifications"]),
    });

    const formattedDate = (dateString) =>
        new Date(dateString).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });

    // ── Sub-views ──────────────────────────────────────────────────────────────
    if (subView === "notifications") {
        return (
            <div className="h-full bg-[#FFF9F9]">
                {/* Sub-view header */}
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
                {/* Sub-view header */}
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

                {/* Top row — Notification panel + placeholder stats */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                    {/* Left: placeholder stats (2/3 width) */}
                    <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {[
                            { label: "Total Game Downloads", value: "—" },
                            { label: "Total Active Clinics", value: "—" },
                            { label: "Total Case Data Uploaded", value: "—" },
                        ].map((stat) => (
                            <div
                                key={stat.label}
                                className="bg-white rounded-xl border border-[#ead8d8] shadow-sm px-5 py-6 flex flex-col gap-2"
                            >
                                <span className="text-xs text-[#999] font-medium uppercase tracking-wide">
                                    {stat.label}
                                </span>
                                <span className="text-3xl font-extrabold text-[#8A1B1B]">
                                    {stat.value}
                                </span>
                                <span className="text-xs text-[#bbb]">Data pending</span>
                            </div>
                        ))}
                    </div>

                    {/* Right: Notification panel (1/3 width) */}
                    <div className="bg-white rounded-xl border border-[#ead8d8] shadow-sm flex flex-col">
                        {/* Panel header */}
                        <div className="flex items-center justify-between px-4 py-3 border-b border-[#ead8d8]">
                            <div className="flex items-center gap-2">
                                <h3 className="font-bold text-[#8A1B1B] text-sm">
                                    Notifications
                                </h3>
                                {unreadCount > 0 && (
                                    <span className="bg-[#8A1B1B] text-white text-xs rounded-full px-2 py-0.5 font-semibold">
                                        {unreadCount}
                                    </span>
                                )}
                            </div>
                            <button
                                onClick={() => setSubView("notifications")}
                                className="text-xs text-[#8A1B1B] font-semibold hover:underline transition"
                            >
                                See all →
                            </button>
                        </div>

                        {/* Notification list */}
                        <div className="flex-1 divide-y divide-[#ead8d8] overflow-y-auto max-h-64">
                            {isLoading ? (
                                <p className="px-4 py-6 text-center text-sm text-[#999]">
                                    Loading...
                                </p>
                            ) : isError ? (
                                <p className="px-4 py-6 text-center text-sm text-red-400">
                                    Failed to load notifications.
                                </p>
                            ) : notifications.length === 0 ? (
                                <p className="px-4 py-6 text-center text-sm text-[#999]">
                                    No notifications yet.
                                </p>
                            ) : (
                                notifications.map((notif) => (
                                    <div
                                        key={notif.notif_id}
                                        className={`flex items-start gap-3 px-4 py-3 transition hover:bg-[#FFF9F9]
                                            ${notif.notif_is_read ? "opacity-60" : ""}`}
                                    >
                                        {/* Unread dot */}
                                        <div className="mt-1.5 flex-shrink-0">
                                            {!notif.notif_is_read ? (
                                                <span className="h-2 w-2 rounded-full bg-[#8A1B1B] block" />
                                            ) : (
                                                <span className="h-2 w-2 block" />
                                            )}
                                        </div>

                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-0.5">
                                                <NotificationTypeTag notifType={notif.notif_type} />
                                                {notif.notif_actor_name && (
                                                    <span className="text-xs font-semibold text-[#8A1B1B] truncate">
                                                        {notif.notif_actor_name}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-[#333] leading-snug">
                                                {notif.notif_message}
                                            </p>
                                            <p className="mt-0.5 text-xs text-[#999]">
                                                {formattedDate(notif.notif_created_at)}
                                            </p>
                                        </div>

                                        {/* Mark read */}
                                        {!notif.notif_is_read && (
                                            <button
                                                onClick={() => markRead(notif.notif_id)}
                                                className="flex-shrink-0 text-xs text-[#8A1B1B] hover:text-[#6d1515] transition"
                                                title="Mark as read"
                                            >
                                                ✓
                                            </button>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                {/* Bottom row — Recent Activity */}
                <ActivityFeed onViewAll={() => setSubView("activities")} />

            </div>
        </div>
    );
}

export default AdminDashboard;
