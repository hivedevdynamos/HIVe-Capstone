import { useState, useRef, useEffect, useContext } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { CheckCheck } from "lucide-react";
import { formatDate } from "../../../styles/adminDesignSystem.js";
import NotificationTypeTag from "./NotificationTypeTag.jsx";
import notifActivityService from "../../../services/admin/notifActivityService.js";
import UserContext from "../../../UserContext.jsx";
import { goToNotif, getActor } from "../../../utils/notifNavigation.js";

function NotificationBell() {
    const [open, setOpen]   = useState(false);
    const dropdownRef       = useRef(null);
    const navigate          = useNavigate();
    const queryClient       = useQueryClient();
    const { user }          = useContext(UserContext);

    // Superuser with no profile cannot mark notifications
    const isSuperuser = Boolean(user?.is_superuser) &&
    (!user?.roles || user.roles.length === 0);

    const { data, isLoading } = useQuery({
        queryKey: ["bellNotifications"],
        queryFn:  notifActivityService.getBellNotifications,
        refetchInterval: 30000,
    });

    const notifications = data?.data?.notifications || [];
    const unreadCount   = data?.data?.unread_count  || 0;

    const { mutate: markRead } = useMutation({
        mutationFn: notifActivityService.markNotificationRead,

        // Flip the item to read in the cache right away
        onMutate: (notifId) => {
            queryClient.setQueryData(["bellNotifications"], (old) => {
                if (!old?.data) return old;
                const target = old.data.notifications.find((n) => n.notif_id === notifId);
                const wasUnread = target && !target.notif_is_read;
                return {
                    ...old,
                    data: {
                        ...old.data,
                        unread_count: Math.max(0, old.data.unread_count - (wasUnread ? 1 : 0)),
                        notifications: old.data.notifications.map((n) =>
                            n.notif_id === notifId ? { ...n, notif_is_read: true } : n
                        ),
                    },
                };
            });
        },

        // Order is stable, so it's safe to refetch and confirm
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["bellNotifications"] });
            queryClient.invalidateQueries({ queryKey: ["allNotifications"] });
        },

        onError: () => {
            queryClient.invalidateQueries({ queryKey: ["bellNotifications"] });
        },
    });

    const { mutate: markAllRead } = useMutation({
        mutationFn: notifActivityService.markAllNotificationsRead,
        onSuccess:  () => {
            queryClient.invalidateQueries(["bellNotifications"]);
            queryClient.invalidateQueries(["allNotifications"]);
        },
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

    const handleNotifClick = (notif) => {
        goToNotif(navigate, notif, isSuperuser ? null : markRead);
        if (notif.notif_link) setOpen(false); // close only when we actually navigate
    };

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
                    <span className="absolute -top-2 -right-2 bg-[#8A1B1B] text-white text-xs rounded-full min-w-[22px] h-[22px] px-1.5 flex items-center justify-center font-semibold leading-none">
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
                        {/* Hide mark all for superuser */}
                        {unreadCount > 0 && !isSuperuser && (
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
                            notifications.map((notif) => {
                                const actor = getActor(notif);
                                return (
                                    <div
                                        key={notif.notif_id}
                                        onClick={() => handleNotifClick(notif)}
                                        className={`flex items-start gap-3 px-4 py-3 border-l-4 transition
                                            ${notif.notif_is_read
                                                ? "bg-white border-transparent opacity-60 hover:bg-[#FFF9F9]"
                                                : "bg-[#F7DCDC]/60 border-[#8A1B1B] hover:bg-[#F7DCDC]"}
                                            ${notif.notif_link ? "cursor-pointer" : ""}`}
                                    >
                                        {/* Unread dot */}
                                        <div className="mt-1.5 flex-shrink-0 w-2">
                                            {!notif.notif_is_read && (
                                                <span className="h-2 w-2 rounded-full block bg-[#8A1B1B]" />
                                            )}
                                        </div>

                                        {/* Content */}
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
                                                {actor ? (
                                                    <>
                                                        by {actor.role && `${actor.role} `}
                                                        <span className="font-semibold text-[#666]">
                                                            {actor.name}
                                                        </span>
                                                    </>
                                                ) : (
                                                    <span className="italic">System</span>
                                                )}
                                                {" • "}
                                                {formatDate(notif.notif_created_at, true)}
                                            </p>
                                        </div>

                                        {/* Hide mark read for superuser */}
                                        {!isSuperuser && !notif.notif_is_read && (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation(); // don't trigger navigation
                                                    markRead(notif.notif_id);
                                                }}
                                                className="flex-shrink-0 rounded-md p-1.5 text-[#8A1B1B] hover:bg-[#F7DCDC] transition"
                                                title="Mark as read"
                                            >
                                                <CheckCheck className="h-4 w-4" />
                                            </button>
                                        )}
                                    </div>
                                );
                            })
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