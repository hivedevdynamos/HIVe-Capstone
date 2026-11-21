import {
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import { createPortal } from "react-dom";
import { NavLink, useNavigate } from "react-router-dom";
import axios from "axios";

import UserContext, {
  API_BASE,
  getCookie,
} from "../../UserContext.jsx";

import userIcon from "../../assets/user.png";
import logo from "../../assets/new_logo.png";

/*
  CLINIC PALETTE
  #FF3D3D bright red   #1A1A1A near black   #FFE4E1 soft pink
  #B22222 dark red     #E0E0E0 light grey   (#FFF5F3 = pink tint)
*/

const FOCUS =
  "focus:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3D3D]/30";

// Endpoint that returns the FULL notification history.
// If your backend uses a different URL, change it here. When this endpoint
// is missing or fails, "View all" falls back to the notifications that the
// bell already loaded, so the panel still works.
const ALL_NOTIFICATIONS_URL = `${API_BASE}/notif_activity/admin/notifications/`;

// How many notifications show at first in "View all", and how many more
// each "Show more" adds.
const ALL_PAGE_SIZE = 20;

// The welcome notification does not point to a page. Instead, clicking it
// opens a modal with the full message. It is detected by its text
// (or by a notif_type that contains "welcome", if your backend sends one).
// If your welcome message starts differently, change it here.
const WELCOME_PREFIX = "welcome to hive";

const isWelcomeNotification = (notification) => {
  if (!notification) return false;

  const type = String(
    notification.notif_type ?? notification.type ?? ""
  ).toLowerCase();

  if (type.includes("welcome")) return true;

  return String(notification.notif_message ?? "")
    .trim()
    .toLowerCase()
    .startsWith(WELCOME_PREFIX);
};

function ClinicNavbar() {
  const { user, logout } = useContext(UserContext);
  const navigate = useNavigate();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  // Notification states
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [markingNotificationId, setMarkingNotificationId] = useState(null);
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  // "View all notifications" panel states
  const [isAllOpen, setIsAllOpen] = useState(false);
  const [allNotifications, setAllNotifications] = useState([]);
  const [isLoadingAll, setIsLoadingAll] = useState(false);
  const [allError, setAllError] = useState("");
  const [allTab, setAllTab] = useState("all");
  const [allSearch, setAllSearch] = useState("");
  const [allVisible, setAllVisible] = useState(ALL_PAGE_SIZE);

  // Welcome message modal (shows the full text of the welcome notification)
  const [welcomeNotification, setWelcomeNotification] = useState(null);

  const profileMenuRef = useRef(null);
  const notificationRef = useRef(null);

  // ==========================================
  // PROFESSIONAL TYPEFACE (Inter)
  // ==========================================

  useEffect(() => {
    const id = "inter-font";
    if (document.getElementById(id)) return;

    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap";
    document.head.appendChild(link);
  }, []);

  // ==========================================
  // FETCH REAL NOTIFICATIONS FROM DJANGO
  // ==========================================

  const fetchNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    try {
      setIsLoadingNotifications(true);
      setNotificationError("");

      const response = await axios.get(
        `${API_BASE}/notif_activity/admin/notifications/bell/`,
        {
          withCredentials: true,
        }
      );

      const result = response.data?.data;

      setNotifications(result?.notifications || []);
      setUnreadCount(result?.unread_count || 0);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);

      setNotificationError(
        "Unable to load notifications. Please try again."
      );
    } finally {
      setIsLoadingNotifications(false);
    }
  }, [user]);

  // ==========================================
  // AUTOMATIC NOTIFICATION REFRESH
  // ==========================================

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    fetchNotifications();

    const interval = setInterval(() => {
      fetchNotifications();
    }, 30000);

    return () => clearInterval(interval);
  }, [user, fetchNotifications]);

  // ==========================================
  // FETCH ALL NOTIFICATIONS (VIEW ALL PANEL)
  // ==========================================

  const fetchAllNotifications = useCallback(async () => {
    setIsLoadingAll(true);
    setAllError("");

    try {
      const response = await axios.get(ALL_NOTIFICATIONS_URL, {
        withCredentials: true,
      });

      const body = response.data;
      const list =
        body?.data?.notifications ??
        body?.notifications ??
        body?.data?.results ??
        body?.results ??
        (Array.isArray(body?.data) ? body.data : null) ??
        (Array.isArray(body) ? body : null);

      if (!Array.isArray(list)) {
        throw new Error("Unexpected notification list format.");
      }

      setAllNotifications(list);
    } catch (error) {
      console.error(
        "Failed to fetch the full notification list, using the bell list instead:",
        error
      );

      // Fall back to what the bell already has.
      setAllNotifications(notifications);
    } finally {
      setIsLoadingAll(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openAllNotifications = () => {
    setIsNotificationOpen(false);
    setIsMenuOpen(false);
    setAllTab("all");
    setAllSearch("");
    setAllVisible(ALL_PAGE_SIZE);
    setAllError("");
    setAllNotifications(notifications);
    setIsAllOpen(true);
    fetchAllNotifications();
  };

  const closeAllNotifications = () => {
    setIsAllOpen(false);
    setAllError("");
  };

  const closeWelcomeModal = () => {
    setWelcomeNotification(null);
  };

  // Escape closes the welcome modal first, otherwise the "View all" panel.
  useEffect(() => {
    if (!isAllOpen && !welcomeNotification) return undefined;

    const handleEscape = (event) => {
      if (event.key !== "Escape") return;

      if (welcomeNotification) {
        closeWelcomeModal();
      } else {
        closeAllNotifications();
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isAllOpen, welcomeNotification]);

  // Page does not scroll behind an open panel or modal.
  useEffect(() => {
    if (!isAllOpen && !welcomeNotification) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isAllOpen, welcomeNotification]);

  // ==========================================
  // CLICK OUTSIDE TO CLOSE DROPDOWNS
  // ==========================================

  useEffect(() => {
    const handleDocumentClick = (event) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setIsProfileMenuOpen(false);
      }

      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setIsNotificationOpen(false);
      }
    };

    document.addEventListener("mousedown", handleDocumentClick);

    return () => {
      document.removeEventListener("mousedown", handleDocumentClick);
    };
  }, []);

  // ==========================================
  // LOCAL "MARK AS READ" UPDATE
  // ==========================================

  const markReadLocally = (notificationId) => {
    const markRead = (list) =>
      list.map((item) =>
        item.notif_id === notificationId
          ? {
              ...item,
              notif_is_read: true,
            }
          : item
      );

    setNotifications(markRead);
    setAllNotifications(markRead);

    setUnreadCount((previousCount) => Math.max(0, previousCount - 1));
  };

  // ==========================================
  // WELCOME NOTIFICATION:
  // OPEN A MODAL WITH THE FULL MESSAGE
  // (no page navigation, it is marked as read)
  // ==========================================

  const openWelcomeNotification = async (notification) => {
    // Show the full message right away.
    setNotificationError("");
    setAllError("");
    setIsNotificationOpen(false);
    setIsAllOpen(false);
    setWelcomeNotification(notification);

    if (notification.notif_is_read) return;

    // Mark it as read in the background. The modal stays open either way.
    try {
      setMarkingNotificationId(notification.notif_id);

      await axios.patch(
        `${API_BASE}/notif_activity/admin/notifications/${notification.notif_id}/read/`,
        {},
        {
          headers: {
            "X-CSRFToken": getCookie("csrftoken"),
          },
          withCredentials: true,
        }
      );

      markReadLocally(notification.notif_id);
    } catch (error) {
      console.error("Failed to mark welcome notification as read:", error);
    } finally {
      setMarkingNotificationId(null);
    }
  };

  // ==========================================
  // CLICK NOTIFICATION:
  // MARK AS READ AND NAVIGATE
  // (used by both the dropdown and the View all panel)
  // ==========================================

  const handleNotificationClick = async (notification) => {
    if (markingNotificationId !== null) {
      return;
    }

    // The welcome notification opens a message modal instead of a page.
    if (isWelcomeNotification(notification)) {
      openWelcomeNotification(notification);
      return;
    }

    // Get the clinic-specific destination from the serializer.
    const destination = notification.clinic_notif_link;

    // Only allow valid internal clinic routes.
    if (
      typeof destination !== "string" ||
      !destination.startsWith("/clinic/") ||
      destination.startsWith("//")
    ) {
      console.error(
        "Invalid or missing clinic notification destination:",
        notification
      );

      const message =
        "This notification does not have a valid clinic destination.";

      setNotificationError(message);
      setAllError(message);

      return;
    }

    // Already-read notifications should still navigate.
    if (notification.notif_is_read) {
      setIsNotificationOpen(false);
      setIsAllOpen(false);
      setNotificationError("");
      setAllError("");
      navigate(destination);
      return;
    }

    try {
      setMarkingNotificationId(notification.notif_id);
      setNotificationError("");
      setAllError("");

      await axios.patch(
        `${API_BASE}/notif_activity/admin/notifications/${notification.notif_id}/read/`,
        {},
        {
          headers: {
            "X-CSRFToken": getCookie("csrftoken"),
          },
          withCredentials: true,
        }
      );

      // Update the notification locally after successful marking.
      markReadLocally(notification.notif_id);

      // Close the dropdown / panel and navigate to the destination.
      setIsNotificationOpen(false);
      setIsAllOpen(false);
      navigate(destination);
    } catch (error) {
      console.error(
        "Failed to mark notification as read:",
        error
      );

      const message =
        "Unable to mark notification as read. Please try again.";

      setNotificationError(message);
      setAllError(message);
    } finally {
      setMarkingNotificationId(null);
    }
  };

  // ==========================================
  // MARK ALL NOTIFICATIONS AS READ
  // ==========================================

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0 || isMarkingAll) {
      return;
    }

    try {
      setIsMarkingAll(true);
      setNotificationError("");
      setAllError("");

      await axios.patch(
        `${API_BASE}/notif_activity/admin/notifications/read-all/`,
        {},
        {
          headers: {
            "X-CSRFToken": getCookie("csrftoken"),
          },
          withCredentials: true,
        }
      );

      setAllNotifications((list) =>
        list.map((item) => ({ ...item, notif_is_read: true }))
      );

      await fetchNotifications();
    } catch (error) {
      console.error(
        "Failed to mark all notifications as read:",
        error
      );

      const message =
        "Unable to mark all notifications as read. Please try again.";

      setNotificationError(message);
      setAllError(message);
    } finally {
      setIsMarkingAll(false);
    }
  };

  // ==========================================
  // FORMAT NOTIFICATION DATE (short)
  // ==========================================

  const formatNotificationDate = (dateValue) => {
    if (!dateValue) return "";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return date.toLocaleString("en-PH", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  // ==========================================
  // FORMAT NOTIFICATION DATE (long, for modal)
  // ==========================================

  const formatLongDate = (dateValue) => {
    if (!dateValue) return "";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return date.toLocaleString("en-PH", {
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  // ==========================================
  // VIEW ALL: SEARCH, TAB FILTER AND PAGING
  // ==========================================

  const allUnreadCount = useMemo(
    () => allNotifications.filter((item) => !item.notif_is_read).length,
    [allNotifications]
  );

  const filteredAll = useMemo(() => {
    const query = allSearch.trim().toLowerCase();

    return allNotifications.filter((item) => {
      if (allTab === "unread" && item.notif_is_read) return false;
      if (allTab === "read" && !item.notif_is_read) return false;

      if (!query) return true;

      const haystack = [item.notif_message, item.notif_actor_name]
        .map((value) => String(value ?? ""))
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [allNotifications, allTab, allSearch]);

  const visibleAll = filteredAll.slice(0, allVisible);

  // ==========================================
  // LOGOUT
  // ==========================================

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setIsProfileMenuOpen(false);
      setIsMenuOpen(false);

      navigate("/", {
        replace: true,
        state: { loggedOut: true },
      });
    }
  };

  // ==========================================
  // NAVIGATION STYLES
  // ==========================================

  const navItemClasses = ({ isActive }) =>
    [
      "rounded-full px-6 py-2.5 text-base font-semibold tracking-tight transition-all duration-200",
      FOCUS,
      isActive
        ? "bg-gradient-to-b from-[#FF3D3D] to-[#B22222] text-white shadow-sm"
        : "text-[#1A1A1A] hover:bg-[#FFE4E1] hover:text-[#B22222]",
    ].join(" ");

  const mobileNavClasses = ({ isActive }) =>
    [
      "rounded-2xl px-4 py-3.5 text-lg font-semibold transition-all duration-200",
      FOCUS,
      isActive
        ? "bg-gradient-to-b from-[#FF3D3D] to-[#B22222] text-white"
        : "text-[#1A1A1A] hover:bg-[#FFE4E1] hover:text-[#B22222]",
    ].join(" ");

  const iconButton =
    "relative flex h-11 w-11 items-center justify-center rounded-full border border-[#E0E0E0] bg-white text-[#1A1A1A] transition hover:border-[#FF3D3D] hover:bg-[#FFE4E1] hover:text-[#B22222] " +
    FOCUS;

  const displayName = user?.clinic_name || user?.email || "Clinic Name";

  const tabs = [
    { value: "all", label: "All", count: allNotifications.length },
    { value: "unread", label: "Unread", count: allUnreadCount },
    {
      value: "read",
      label: "Read",
      count: allNotifications.length - allUnreadCount,
    },
  ];

  return (
    <header
      className="sticky top-0 z-40 w-full border-b border-[#E0E0E0] bg-white/95 antialiased backdrop-blur"
      style={{
        fontFamily:
          '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
      }}
    >
      {/* Brand accent line */}
      <div
        className="h-1 w-full bg-gradient-to-r from-[#1A1A1A] via-[#B22222] to-[#FF3D3D]"
        aria-hidden="true"
      />

      {/* MAIN NAVBAR */}
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-3 py-3 sm:px-6 lg:px-8">
        {/* LOGO AND BRAND */}
        <NavLink
          to="/clinic/dashboard"
          className={`flex shrink-0 items-center gap-2.5 rounded-full pr-2 ${FOCUS}`}
          aria-label="HIVe clinic dashboard"
        >
          <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border border-[#FFE4E1] bg-white p-[2px] shadow-sm sm:h-14 sm:w-14">
            <img
              src={logo}
              alt="HIVe logo"
              className="h-full w-full scale-[1.45] object-contain"
            />
          </span>
          <span className="text-3xl font-extrabold leading-none tracking-tight text-[#B22222]">
            HIVe
          </span>
        </NavLink>

        {/* DESKTOP NAVIGATION */}
        <nav
          className="hidden flex-1 items-center justify-center gap-2 lg:flex"
          aria-label="Main"
        >
          <NavLink to="/clinic/dashboard" className={navItemClasses}>
            Dashboard
          </NavLink>
          <NavLink to="/clinic/appointments" className={navItemClasses}>
            Appointments
          </NavLink>
          <NavLink to="/clinic/services" className={navItemClasses}>
            Clinics
          </NavLink>
          <NavLink to="/clinic/profile" className={navItemClasses}>
            Profile
          </NavLink>
        </nav>

        {/* RIGHT SIDE ACTIONS */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {/* NOTIFICATIONS */}
          <div className="relative" ref={notificationRef}>
            <button
              type="button"
              aria-label={`Notifications, ${unreadCount} unread`}
              aria-expanded={isNotificationOpen}
              onClick={() => {
                setIsNotificationOpen((previous) => !previous);
                setIsProfileMenuOpen(false);

                if (!isNotificationOpen) {
                  fetchNotifications();
                }
              }}
              className={iconButton}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5" />
                <path d="M10 17a2 2 0 004 0" />
              </svg>

              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF3D3D] px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {/* NOTIFICATION DROPDOWN (compact)
                Mobile: fixed panel that always fits the screen.
                sm and up: dropdown anchored under the bell. */}
            {isNotificationOpen && (
              <div className="fixed inset-x-3 top-[4.75rem] z-50 flex max-h-[min(460px,calc(100vh-6rem))] flex-col overflow-hidden rounded-2xl border border-[#E0E0E0] bg-white shadow-[0_16px_40px_rgba(26,26,26,0.18)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-3 sm:w-[360px]">
                {/* HEADER: title, unread count, mark all, close */}
                <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#1A1A1A] to-[#B22222] px-4 py-2.5 text-white">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold">Notifications</h3>
                    <p className="text-[11px] text-white/75">
                      {unreadCount} unread
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllAsRead}
                        disabled={isMarkingAll}
                        className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-white/90 underline-offset-2 transition hover:bg-white/15 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isMarkingAll ? "Marking..." : "Mark all read"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setIsNotificationOpen(false)}
                      aria-label="Close notifications"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-xl leading-none transition hover:bg-white/15 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
                    >
                      &times;
                    </button>
                  </div>
                </div>

                {/* NOTIFICATION CONTENT (scrolls inside a fixed max height) */}
                <div className="max-h-[300px] min-h-0 flex-1 overflow-y-auto overscroll-contain">
                  {/* LOADING */}
                  {isLoadingNotifications && notifications.length === 0 && (
                    <div className="p-6 text-center">
                      <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-[#E0E0E0] border-t-[#B22222]" />
                      <p className="mt-2 text-xs text-[#1A1A1A]/70">
                        Loading notifications...
                      </p>
                    </div>
                  )}

                  {/* ERROR */}
                  {notificationError && (
                    <div className="m-3 rounded-xl border border-[#B22222]/30 bg-[#FFE4E1] p-3 text-center">
                      <p className="text-xs font-semibold text-[#B22222]">
                        {notificationError}
                      </p>

                      <button
                        type="button"
                        onClick={fetchNotifications}
                        className="mt-1 text-xs font-semibold text-[#B22222] underline"
                      >
                        Try again
                      </button>
                    </div>
                  )}

                  {/* EMPTY STATE */}
                  {!isLoadingNotifications &&
                    !notificationError &&
                    notifications.length === 0 && (
                      <div className="px-5 py-7 text-center">
                        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#FFE4E1] text-[#B22222]">
                          <svg
                            viewBox="0 0 24 24"
                            className="h-5 w-5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M18 8a6 6 0 00-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                            <path d="M10 21h4" />
                          </svg>
                        </div>

                        <p className="mt-2 text-sm font-semibold text-[#1A1A1A]">
                          No notifications yet
                        </p>
                        <p className="mt-0.5 text-xs text-[#1A1A1A]/60">
                          Your clinic notifications will appear here.
                        </p>
                      </div>
                    )}

                  {/* NOTIFICATION LIST (compact rows) */}
                  {notifications.map((notification) => (
                    <button
                      key={notification.notif_id}
                      type="button"
                      onClick={() => handleNotificationClick(notification)}
                      disabled={
                        markingNotificationId === notification.notif_id
                      }
                      title={notification.notif_message}
                      className={[
                        "relative flex w-full items-start gap-2.5 border-b border-[#E0E0E0] px-4 py-2.5 text-left transition last:border-b-0 hover:bg-[#FFE4E1]/60 focus:outline-none focus-visible:bg-[#FFE4E1] disabled:opacity-60",
                        notification.notif_is_read
                          ? "bg-white"
                          : "bg-[#FFF5F3]",
                      ].join(" ")}
                    >
                      {/* UNREAD DOT */}
                      <span
                        className={[
                          "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                          notification.notif_is_read
                            ? "bg-transparent"
                            : "bg-[#FF3D3D]",
                        ].join(" ")}
                        aria-hidden="true"
                      />

                      {/* DETAILS */}
                      <div className="min-w-0 flex-1">
                        <p
                          className={[
                            "line-clamp-2 break-words text-[13px] leading-snug text-[#1A1A1A]",
                            notification.notif_is_read
                              ? "font-normal"
                              : "font-semibold",
                          ].join(" ")}
                        >
                          {notification.notif_message}
                        </p>

                        <p className="mt-0.5 truncate text-[11px] text-[#1A1A1A]/55">
                          {notification.notif_actor_name || "System"}
                          {formatNotificationDate(
                            notification.notif_created_at
                          )
                            ? ` · ${formatNotificationDate(
                                notification.notif_created_at
                              )}`
                            : ""}
                          {markingNotificationId === notification.notif_id
                            ? " · Updating..."
                            : ""}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>

                {/* FOOTER: VIEW ALL NOTIFICATIONS */}
                <div className="border-t border-[#E0E0E0] bg-[#FFF5F3] px-3 py-2">
                  <button
                    type="button"
                    onClick={openAllNotifications}
                    className={`w-full rounded-full px-4 py-2 text-center text-sm font-semibold text-[#B22222] transition hover:bg-[#FFE4E1] ${FOCUS}`}
                  >
                    View all notifications
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* DESKTOP PROFILE MENU */}
          <div
            className="relative hidden items-center gap-3 md:flex"
            ref={profileMenuRef}
          >
            <span className="max-w-[180px] truncate text-base font-semibold text-[#1A1A1A]">
              {displayName}
            </span>

            <button
              type="button"
              onClick={() => {
                setIsProfileMenuOpen((state) => !state);
                setIsNotificationOpen(false);
              }}
              aria-haspopup="menu"
              aria-expanded={isProfileMenuOpen}
              aria-label="Open profile menu"
              className={`flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-[#B22222] bg-[#FFE4E1] transition hover:scale-105 ${FOCUS}`}
            >
              <img
                src={user?.profile_img || userIcon}
                alt="User profile"
                className="h-full w-full object-cover"
              />
            </button>

            {isProfileMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-3 w-60 overflow-hidden rounded-2xl border border-[#E0E0E0] bg-white shadow-[0_16px_40px_rgba(26,26,26,0.18)]"
              >
                <div className="bg-gradient-to-r from-[#1A1A1A] to-[#B22222] px-4 py-3 text-white">
                  <p className="truncate text-xs font-medium text-white/80">
                    Signed in as
                  </p>
                  <p className="mt-0.5 truncate text-sm font-semibold">
                    {displayName}
                  </p>
                </div>

                <NavLink
                  to="/clinic/account"
                  role="menuitem"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="block px-4 py-3 text-base font-medium text-[#1A1A1A] transition-colors hover:bg-[#FFE4E1] hover:text-[#B22222]"
                >
                  Account
                </NavLink>

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="block w-full border-t border-[#E0E0E0] px-4 py-3 text-left text-base font-semibold text-[#B22222] transition-colors hover:bg-[#FFE4E1]"
                >
                  Logout
                </button>
              </div>
            )}
          </div>

          {/* MOBILE MENU BUTTON */}
          <button
            type="button"
            onClick={() => setIsMenuOpen((state) => !state)}
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
            className={`${iconButton} lg:hidden`}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              {isMenuOpen ? (
                <path d="M6 6l12 12M18 6L6 18" />
              ) : (
                <>
                  <path d="M4 7h16" />
                  <path d="M4 12h16" />
                  <path d="M4 17h16" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* MOBILE NAVIGATION */}
      {isMenuOpen && (
        <div className="max-h-[calc(100vh-5rem)] overflow-y-auto border-t border-[#E0E0E0] bg-white px-3 py-4 shadow-[0_16px_30px_rgba(26,26,26,0.12)] sm:px-6 lg:hidden">
          <nav className="flex flex-col gap-1.5" aria-label="Mobile">
            <NavLink
              to="/clinic/dashboard"
              onClick={() => setIsMenuOpen(false)}
              className={mobileNavClasses}
            >
              Dashboard
            </NavLink>
            <NavLink
              to="/clinic/appointments"
              onClick={() => setIsMenuOpen(false)}
              className={mobileNavClasses}
            >
              Appointments
            </NavLink>
            <NavLink
              to="/clinic/services"
              onClick={() => setIsMenuOpen(false)}
              className={mobileNavClasses}
            >
              Clinics
            </NavLink>
            <NavLink
              to="/clinic/profile"
              onClick={() => setIsMenuOpen(false)}
              className={mobileNavClasses}
            >
              Profile
            </NavLink>
            <NavLink
              to="/clinic/account"
              onClick={() => setIsMenuOpen(false)}
              className={mobileNavClasses}
            >
              Account
            </NavLink>

            <div className="my-2 border-t border-[#E0E0E0]" />

            <div className="flex items-center gap-3 rounded-2xl bg-[#FFF5F3] px-4 py-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#B22222] bg-[#FFE4E1]">
                <img
                  src={user?.profile_img || userIcon}
                  alt="User profile"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-[#1A1A1A]">
                  {user?.clinic_name || "Clinic Name"}
                </p>
                <p className="truncate text-sm text-[#1A1A1A]/60">
                  {user?.email || ""}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className={`mt-2 rounded-2xl border-2 border-[#B22222] bg-white px-4 py-3.5 text-left text-lg font-semibold text-[#B22222] transition hover:bg-[#B22222] hover:text-white ${FOCUS}`}
            >
              Logout
            </button>
          </nav>
        </div>
      )}

      {/* ================= VIEW ALL NOTIFICATIONS ================= */}
      {isAllOpen && createPortal(
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1A1A1A]/60 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeAllNotifications();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="all-notifications-title"
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            {/* HEADER */}
            <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-[#1A1A1A] to-[#B22222] px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <h2
                  id="all-notifications-title"
                  className="text-lg font-bold tracking-tight text-white sm:text-xl"
                >
                  All notifications
                </h2>
                <p className="mt-0.5 text-sm text-white/80">
                  {allUnreadCount} unread · {allNotifications.length} total
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllAsRead}
                    disabled={isMarkingAll}
                    className="rounded-full px-3 py-1.5 text-xs font-semibold text-white/90 underline-offset-2 transition hover:bg-white/15 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isMarkingAll ? "Marking..." : "Mark all read"}
                  </button>
                )}

                <button
                  type="button"
                  onClick={closeAllNotifications}
                  aria-label="Close all notifications"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-2xl leading-none text-white transition hover:bg-white/15 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
                >
                  &times;
                </button>
              </div>
            </div>

            {/* SEARCH AND TABS */}
            <div className="border-b border-[#E0E0E0] bg-[#FFF5F3] px-5 py-4 sm:px-6">
              <div className="relative">
                <label htmlFor="all-notif-search" className="sr-only">
                  Search notifications
                </label>
                <svg
                  viewBox="0 0 24 24"
                  className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#1A1A1A]/50"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <input
                  id="all-notif-search"
                  type="search"
                  value={allSearch}
                  onChange={(event) => {
                    setAllSearch(event.target.value);
                    setAllVisible(ALL_PAGE_SIZE);
                  }}
                  placeholder="Search notifications"
                  autoComplete="off"
                  className={`w-full rounded-full border border-[#E0E0E0] bg-white py-2.5 pl-11 pr-10 text-sm text-[#1A1A1A] placeholder:text-[#1A1A1A]/45 transition hover:border-[#FF3D3D] ${FOCUS}`}
                />
                {allSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setAllSearch("");
                      setAllVisible(ALL_PAGE_SIZE);
                    }}
                    aria-label="Clear search"
                    className={`absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-lg leading-none text-[#1A1A1A]/60 transition hover:bg-[#FFE4E1] hover:text-[#B22222] ${FOCUS}`}
                  >
                    &times;
                  </button>
                )}
              </div>

              <div
                className="mt-3 flex flex-wrap gap-2"
                role="group"
                aria-label="Filter notifications"
              >
                {tabs.map((tab) => {
                  const active = allTab === tab.value;

                  return (
                    <button
                      key={tab.value}
                      type="button"
                      onClick={() => {
                        setAllTab(tab.value);
                        setAllVisible(ALL_PAGE_SIZE);
                      }}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold transition ${FOCUS} ${
                        active
                          ? "border-[#B22222] bg-[#B22222] text-white shadow-sm"
                          : "border-[#E0E0E0] bg-white text-[#1A1A1A] hover:border-[#FF3D3D] hover:bg-[#FFE4E1]"
                      }`}
                    >
                      {tab.label}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-[#FFE4E1] text-[#B22222]"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* LIST */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {allError && (
                <div
                  role="alert"
                  className="m-4 rounded-xl border border-[#B22222]/30 bg-[#FFE4E1] p-3 text-center text-sm font-semibold text-[#B22222]"
                >
                  {allError}
                </div>
              )}

              {isLoadingAll && allNotifications.length === 0 && (
                <div className="p-10 text-center">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[#E0E0E0] border-t-[#B22222]" />
                  <p className="mt-3 text-sm text-[#1A1A1A]/70">
                    Loading notifications...
                  </p>
                </div>
              )}

              {!isLoadingAll && filteredAll.length === 0 && (
                <div className="px-6 py-12 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFE4E1] text-[#B22222]">
                    <svg
                      viewBox="0 0 24 24"
                      className="h-6 w-6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M18 8a6 6 0 00-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                      <path d="M10 21h4" />
                    </svg>
                  </div>
                  <p className="mt-3 text-sm font-semibold text-[#1A1A1A]">
                    {allNotifications.length === 0
                      ? "No notifications yet"
                      : "No notifications match"}
                  </p>
                  <p className="mt-1 text-xs text-[#1A1A1A]/60">
                    {allNotifications.length === 0
                      ? "Your clinic notifications will appear here."
                      : "Try a different search word or tab."}
                  </p>
                </div>
              )}

              {visibleAll.map((notification) => (
                <button
                  key={notification.notif_id}
                  type="button"
                  onClick={() => handleNotificationClick(notification)}
                  disabled={markingNotificationId === notification.notif_id}
                  title={notification.notif_message}
                  className={[
                    "flex w-full items-start gap-3 border-b border-[#E0E0E0] px-5 py-3.5 text-left transition hover:bg-[#FFE4E1]/60 focus:outline-none focus-visible:bg-[#FFE4E1] disabled:opacity-60 sm:px-6",
                    notification.notif_is_read ? "bg-white" : "bg-[#FFF5F3]",
                  ].join(" ")}
                >
                  <span
                    className={[
                      "mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full",
                      notification.notif_is_read
                        ? "bg-transparent"
                        : "bg-[#FF3D3D]",
                    ].join(" ")}
                    aria-hidden="true"
                  />

                  <div className="min-w-0 flex-1">
                    <p
                      className={[
                        "break-words text-sm leading-snug text-[#1A1A1A]",
                        notification.notif_is_read
                          ? "font-normal"
                          : "font-semibold",
                      ].join(" ")}
                    >
                      {notification.notif_message}
                    </p>

                    <p className="mt-1 truncate text-xs text-[#1A1A1A]/55">
                      {notification.notif_actor_name || "System"}
                      {formatNotificationDate(notification.notif_created_at)
                        ? ` · ${formatNotificationDate(
                            notification.notif_created_at
                          )}`
                        : ""}
                      {markingNotificationId === notification.notif_id
                        ? " · Updating..."
                        : ""}
                    </p>
                  </div>
                </button>
              ))}

              {filteredAll.length > allVisible && (
                <div className="flex flex-col items-center gap-2 px-5 py-5">
                  <p className="text-xs text-[#1A1A1A]/60">
                    Showing {visibleAll.length} of {filteredAll.length}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setAllVisible((count) => count + ALL_PAGE_SIZE)
                    }
                    className={`rounded-full border-2 border-[#B22222] bg-white px-6 py-2 text-sm font-semibold text-[#B22222] transition hover:bg-[#B22222] hover:text-white ${FOCUS}`}
                  >
                    Show more
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>,
        document.body
      )}

      {/* ================= WELCOME MESSAGE MODAL ================= */}
      {welcomeNotification && createPortal(
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#1A1A1A]/60 p-3 backdrop-blur-sm sm:p-6"
          style={{
            fontFamily:
              '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
          }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeWelcomeModal();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="welcome-notification-title"
            className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            {/* HEADER */}
            <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-[#1A1A1A] to-[#B22222] px-5 py-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-white p-[2px]">
                  <img
                    src={logo}
                    alt=""
                    aria-hidden="true"
                    className="h-full w-full scale-[1.45] object-contain"
                  />
                </span>

                <div className="min-w-0">
                  <h2
                    id="welcome-notification-title"
                    className="truncate text-lg font-bold tracking-tight text-white sm:text-xl"
                  >
                    Welcome to HIVe
                  </h2>
                  <p className="mt-0.5 truncate text-xs text-white/80">
                    {welcomeNotification.notif_actor_name || "System"}
                    {formatLongDate(welcomeNotification.notif_created_at)
                      ? ` · ${formatLongDate(
                          welcomeNotification.notif_created_at
                        )}`
                      : ""}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeWelcomeModal}
                aria-label="Close welcome message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl leading-none text-white transition hover:bg-white/15 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
              >
                &times;
              </button>
            </div>

            {/* FULL MESSAGE (scrolls if it is long) */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#FFF5F3] px-5 py-5 sm:px-6">
              <p className="whitespace-pre-line break-words text-sm leading-relaxed text-[#1A1A1A] sm:text-base">
                {welcomeNotification.notif_message}
              </p>
            </div>

            {/* FOOTER */}
            <div className="flex justify-end border-t border-[#E0E0E0] bg-white px-5 py-3 sm:px-6">
              <button
                type="button"
                onClick={closeWelcomeModal}
                className={`rounded-full border-2 border-white bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-8 py-2 text-sm font-bold text-white shadow-[0_4px_0_rgba(26,26,26,0.45)] transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_rgba(26,26,26,0.45)] ${FOCUS}`}
              >
                Got it
              </button>
            </div>
          </section>
        </div>,
        document.body
      )}
    </header>
  );
}

export default ClinicNavbar;
