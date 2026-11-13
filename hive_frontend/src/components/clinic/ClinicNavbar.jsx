import {
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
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
  // CLICK NOTIFICATION:
  // MARK AS READ AND NAVIGATE
  // ==========================================

  const handleNotificationClick = async (notification) => {
    if (markingNotificationId !== null) {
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

      setNotificationError(
        "This notification does not have a valid clinic destination."
      );

      return;
    }

    // Already-read notifications should still navigate.
    if (notification.notif_is_read) {
      setIsNotificationOpen(false);
      setNotificationError("");
      navigate(destination);
      return;
    }

    try {
      setMarkingNotificationId(notification.notif_id);
      setNotificationError("");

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
      setNotifications((previousNotifications) =>
        previousNotifications.map((item) =>
          item.notif_id === notification.notif_id
            ? {
                ...item,
                notif_is_read: true,
              }
            : item
        )
      );

      setUnreadCount((previousCount) =>
        Math.max(0, previousCount - 1)
      );

      // Close the dropdown and navigate to the destination.
      setIsNotificationOpen(false);
      navigate(destination);
    } catch (error) {
      console.error(
        "Failed to mark notification as read:",
        error
      );

      setNotificationError(
        "Unable to mark notification as read. Please try again."
      );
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

      await fetchNotifications();
    } catch (error) {
      console.error(
        "Failed to mark all notifications as read:",
        error
      );

      setNotificationError(
        "Unable to mark all notifications as read. Please try again."
      );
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
              <div className="fixed inset-x-3 top-[4.75rem] z-50 flex max-h-[min(420px,calc(100vh-6rem))] flex-col overflow-hidden rounded-2xl border border-[#E0E0E0] bg-white shadow-[0_16px_40px_rgba(26,26,26,0.18)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-3 sm:w-[360px]">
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
    </header>
  );
}

export default ClinicNavbar;