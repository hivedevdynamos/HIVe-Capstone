import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import { formatDate } from "../../../styles/adminDesignSystem.js";
import NotificationTypeTag from "./NotificationTypeTag.jsx";
import notifActivityService from "../../../services/admin/notifActivityService.js";
import UserContext from "../../../UserContext.jsx";
import { goToNotif, getActor } from "../../../utils/notifNavigation.js";
import useDismiss from "../useDismiss.js";

const FOCUS =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40";

function NotificationBell() {
    const [open, setOpen] = useState(false);
    const wrapperRef = useRef(null);
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const queryClient = useQueryClient();
    const { user } = useContext(UserContext);

    // Superuser with no profile cannot mark notifications
    const isSuperuser =
        Boolean(user?.is_superuser) && (!user?.roles || user.roles.length === 0);

    const close = useCallback(() => setOpen(false), []);
    useDismiss(open, close, wrapperRef);
    useEffect(() => close(), [pathname, close]);

    const { data, isLoading } = useQuery({
        queryKey: ["bellNotifications"],
        queryFn: notifActivityService.getBellNotifications,
        refetchInterval: 30000,
    });

    const notifications = data?.data?.notifications || [];
    const unreadCount = data?.data?.unread_count || 0;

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
                            n.notif_id === notifId ? { ...n, notif_is_read: true } : n,
                        ),
                    },
                };
            });
        },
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
        // React Query v5: invalidateQueries takes an object, not an array
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["bellNotifications"] });
            queryClient.invalidateQueries({ queryKey: ["allNotifications"] });
        },
    });

    const handleNotifClick = (notif) => {
        goToNotif(navigate, notif, isSuperuser ? null : markRead);
        if (notif.notif_link) close(); // close only when we actually navigate
    };

    return (
        // `sm:relative`: on phones the panel anchors to the header and spans the
        // viewport; from sm up it anchors to the bell.
        <div className="sm:relative" ref={wrapperRef}>
            <button
                type="button"
                aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
                aria-haspopup="true"
                aria-expanded={open}
                onClick={() => setOpen((prev) => !prev)}
                className={`relative flex h-9 w-9 items-center justify-center rounded-full bg-white/80 shadow-sm ring-1 ring-brand/10 transition hover:bg-white active:scale-95 ${FOCUS}`}
            >
                <Bell className="h-5 w-5 text-brand" aria-hidden="true" />
                {unreadCount > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold leading-none text-white">
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <div className="absolute inset-x-3 top-full z-50 mt-2 rounded-xl border border-line bg-white shadow-xl sm:inset-x-auto sm:right-0 sm:w-[26rem]">
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-line px-4 py-3">
                        <div className="flex items-center gap-2">
                            <h2 className="text-sm font-bold text-brand">Notifications</h2>
                            {unreadCount > 0 && (
                                <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-white">
                                    {unreadCount}
                                </span>
                            )}
                        </div>
                        {unreadCount > 0 && !isSuperuser && (
                            <button
                                type="button"
                                onClick={() => markAllRead()}
                                className={`text-xs text-brand underline transition hover:text-brand-dark ${FOCUS}`}
                            >
                                Mark all as read
                            </button>
                        )}
                    </div>

                    {/* List */}
                    <div className="max-h-[60dvh] divide-y divide-line overflow-y-auto sm:max-h-80">
                        {isLoading ? (
                            <p className="px-4 py-6 text-center text-sm text-ink-faint">Loading...</p>
                        ) : notifications.length === 0 ? (
                            <p className="px-4 py-6 text-center text-sm text-ink-faint">No notifications yet.</p>
                        ) : (
                            notifications.map((notif) => {
                                const actor = getActor(notif);
                                return (
                                    <div
                                        key={notif.notif_id}
                                        className={`flex items-start border-l-4 transition ${notif.notif_is_read
                                                ? "border-transparent bg-white opacity-60 hover:bg-surface"
                                                : "border-brand bg-tint/60 hover:bg-tint"
                                            }`}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => handleNotifClick(notif)}
                                            className={`flex min-w-0 flex-1 items-start gap-3 px-4 py-3 text-left ${FOCUS} ${notif.notif_link ? "cursor-pointer" : "cursor-default"
                                                }`}
                                        >
                                            <span className="mt-1.5 w-2 shrink-0">
                                                {!notif.notif_is_read && (
                                                    <span className="block h-2 w-2 rounded-full bg-brand" aria-label="Unread" />
                                                )}
                                            </span>

                                            <span className="block min-w-0 flex-1 space-y-1">
                                                <span className="flex items-center gap-2">
                                                    <NotificationTypeTag notifType={notif.notif_type} />
                                                </span>
                                                <span className="block text-sm leading-snug text-ink">
                                                    {notif.notif_message}
                                                </span>
                                                <span className="block text-xs text-ink-faint">
                                                    {actor ? (
                                                        <>
                                                            by {actor.role && `${actor.role} `}
                                                            <span className="font-semibold text-ink-muted">{actor.name}</span>
                                                        </>
                                                    ) : (
                                                        <span className="italic">System</span>
                                                    )}
                                                    {" • "}
                                                    {formatDate(notif.notif_created_at, true)}
                                                </span>
                                            </span>
                                        </button>

                                        {!isSuperuser && !notif.notif_is_read && (
                                            <button
                                                type="button"
                                                onClick={() => markRead(notif.notif_id)}
                                                title="Mark as read"
                                                aria-label="Mark as read"
                                                className={`m-2 shrink-0 rounded-md p-1.5 text-brand transition hover:bg-tint ${FOCUS}`}
                                            >
                                                <CheckCheck className="h-4 w-4" aria-hidden="true" />
                                            </button>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {/* Footer */}
                    <div className="border-t border-line px-4 py-3 text-center">
                        <button
                            type="button"
                            onClick={() => {
                                close();
                                navigate("/admin/dashboard", { state: { view: "notifications" } });
                            }}
                            className={`text-sm font-semibold text-brand transition hover:underline ${FOCUS}`}
                        >
                            See all notifications
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default NotificationBell;