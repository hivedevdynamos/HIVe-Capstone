import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { CheckCheck } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem.js";
import NotificationTypeTag from "./NotificationTypeTag.jsx";
import notifActivityService from "../../../services/admin/notifActivityService.js";

function NotificationBell() {
    const [open, setOpen]       = useState(false);
    const dropdownRef           = useRef(null);
    const navigate              = useNavigate();
    const queryClient           = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ["bellNotifications"],
        queryFn:  notifActivityService.getBellNotifications,
        refetchInterval: 30000,
    });

    const notifications = data?.data?.notifications || [];
    const unreadCount   = data?.data?.unread_count  || 0;

    const { mutate: markRead } = useMutation({
        mutationFn: notifActivityService.markNotificationRead,
        onSuccess:  () => queryClient.invalidateQueries(["bellNotifications"]),
    });

    const { mutate: markAllRead } = useMutation({
        mutationFn: notifActivityService.markAllNotificationsRead,
        onSuccess:  () => queryClient.invalidateQueries(["bellNotifications"]),
    });

    useEffect(() => {
        function handleClickOutside(e) {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={dropdownRef}>

            {/* Bell button */}
            <button
                aria-label="Notifications"
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className="relative bg-[#F7DCDC] p-2 rounded-lg flex items-center justify-center hover:bg-[#f3d3d3] transition"
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 text-[#8A1B1B]"
                    fill="none" viewBox="0 0 24 24" stroke="currentColor"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                    />
                </svg>
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-[#8A1B1B] text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-semibold">
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>

            {/* Dropdown */}
            {open && (
                <div className="absolute right-0 translate-x-50 top-12 z-50 w-108 rounded-xl border border-[#ead8d8] bg-white shadow-xl">

                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-[#ead8d8] px-4 py-3">
                        <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold text-[#8A1B1B]">Notifications</h3>
                            {unreadCount > 0 && (
                                <span className="bg-[#8A1B1B] text-white text-xs rounded-full px-2 py-0.5 font-semibold">
                                    {unreadCount}
                                </span>
                            )}
                        </div>
                        {unreadCount > 0 && (
                            <button
                                onClick={() => markAllRead()}
                                className="text-xs text-[#8A1B1B] underline hover:text-[#6d1515] transition"
                            >
                                Mark all as read
                            </button>
                        )}
                    </div>

                    {/* List */}
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#ead8d8]">
                        {isLoading ? (
                            <p className="px-4 py-6 text-center text-sm text-[#999]">
                                Loading...
                            </p>
                        ) : notifications.length === 0 ? (
                            <p className="px-4 py-6 text-center text-sm text-[#999]">
                                No notifications yet.
                            </p>
                        ) : (
                            notifications.map((notif) => (
                                <div
                                    key={notif.notif_id}
                                    className={`flex items-start gap-3 px-4 py-3 hover:bg-[#FFF9F9] transition
                                        ${notif.notif_is_read ? "opacity-60" : ""}`}
                                >
                                    {/* Unread dot */}
                                    <div className="mt-1.5 flex-shrink-0">
                                        <span className={`h-2 w-2 rounded-full block
                                            ${notif.notif_is_read ? "bg-transparent" : "bg-[#8A1B1B]"}`}
                                        />
                                    </div>

                                    {/* Content */}
                                    {/* <div className="flex-1 min-w-0">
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
                                            {formatDate(notif.notif_created_at, true)}
                                        </p>
                                    </div> */}

                                    <div className="flex-1 min-w-0 space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs text-[#999] uppercase tracking-wide">
                                                Category
                                            </span>
                                            <NotificationTypeTag notifType={notif.notif_type} />
                                        </div>

                                        <p className="text-sm text-[#333] leading-snug">
                                            {notif.notif_message}
                                        </p>

                                        <p className="text-xs text-[#999]">
                                            {notif.notif_actor_name && (
                                                <>
                                                    by{" Admin "}
                                                    <span className="font-semibold text-[#666]">
                                                        {notif.notif_actor_name}
                                                    </span>
                                                    {" • "}
                                                </>
                                            )}
                                            {formatDate(notif.notif_created_at, true)}
                                        </p>
                                    </div>

                                    {/* Mark read */}
                                    {!notif.notif_is_read && (
                                        <button
                                            onClick={() => markRead(notif.notif_id)}
                                            // className="flex-shrink-0 text-xs text-[#8A1B1B] hover:text-[#6d1515] transition"
                                            className="flex-shrink-0 rounded-md p-1.5 text-[#8A1B1B] hover:bg-[#F7DCDC] transition"
                                            title="Mark as read"
                                        >
                                            {/* ✓ */}
                                            <CheckCheck className="h-4 w-4" />
                                        </button>
                                    )}
                                </div>
                            ))
                        )}
                    </div>

                    {/* Footer */}
                    <div className="border-t border-[#ead8d8] px-4 py-3 text-center">
                        <button
                            onClick={() => {
                                setOpen(false);
                                navigate("/admin/dashboard", {
                                    state: { view: "notifications" },
                                });
                            }}
                            className="text-sm font-semibold text-[#8A1B1B] hover:underline transition"
                        >
                            See all notifications →
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default NotificationBell;