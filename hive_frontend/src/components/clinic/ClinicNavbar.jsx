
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
  // FORMAT NOTIFICATION DATE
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
      year: "numeric",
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
  // DESKTOP NAVIGATION STYLES
  // ==========================================

  const navItemClasses = ({ isActive }) =>
    [
      "relative rounded-full px-6 py-3 text-sm font-extrabold uppercase tracking-wide transition-all duration-200",
      isActive
        ? "bg-[#B2200F] text-white shadow-[0_4px_12px_rgba(178,32,15,0.22)]"
        : "text-[#B2200F] hover:bg-[#FCE8E8] hover:text-[#8F190C]",
    ].join(" ");

  // ==========================================
  // MOBILE NAVIGATION STYLES
  // ==========================================

  const mobileNavClasses = ({ isActive }) =>
    [
      "rounded-xl px-4 py-3.5 text-base font-bold uppercase tracking-wide transition-all duration-200",
      isActive
        ? "bg-[#B2200F] text-white shadow-sm"
        : "text-[#B2200F] hover:bg-[#FCE8E8]",
    ].join(" ");

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#F3CACA] bg-white shadow-[0_5px_20px_rgba(178,32,15,0.08)] font-[Poppins,sans-serif]">

      {/* MAIN NAVBAR */}
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-4 md:px-8 lg:py-5">

        {/* LOGO AND BRAND */}
        <div className="flex shrink-0 items-center gap-3">

          {/* LOGO */}
          <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-[#F3CACA] bg-white p-[2px] shadow-sm md:h-[65px] md:w-[65px]">
            <img
              src={logo}
              alt="HIVe logo"
              className="h-full w-full scale-[1.45] object-contain"
            />
          </div>

          {/* BRAND NAME */}
          <div className="flex flex-col">
            <span className="text-[1.6rem] font-black leading-tight tracking-tight text-[#B2200F] md:text-[1.8rem]">
              HIVe
            </span>
          </div>
        </div>

        {/* DESKTOP NAVIGATION */}
        <nav className="hidden flex-1 items-center justify-center gap-2 lg:flex">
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
        <div className="flex shrink-0 items-center gap-3">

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
              className="relative flex h-12 w-12 items-center justify-center rounded-full border border-[#F3CACA] bg-white text-[#B2200F] shadow-sm transition hover:border-[#B2200F] hover:bg-[#FCE8E8]"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5" />
                <path d="M10 17a2 2 0 004 0" />
              </svg>

              {/* REAL UNREAD COUNT */}
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#B2200F] px-1 text-[10px] font-extrabold text-white ring-2 ring-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {/* NOTIFICATION DROPDOWN */}
            {isNotificationOpen && (
              <div className="absolute right-0 top-full z-50 mt-3 w-[350px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[#F3CACA] bg-white shadow-[0_18px_40px_rgba(178,32,15,0.14)]">

                {/* HEADER */}
                <div className="flex items-center justify-between border-b border-[#F8DEDE] bg-[#FFF5F5] px-4 py-3">
                  <div>
                    <h3 className="font-extrabold text-[#B2200F]">
                      Notifications
                    </h3>

                    <p className="text-xs text-[#79513A]">
                      {unreadCount} unread notification
                      {unreadCount !== 1 ? "s" : ""}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsNotificationOpen(false)}
                    aria-label="Close notifications"
                    className="rounded-full px-2 py-1 text-lg text-[#B2200F] transition hover:bg-[#FCE8E8]"
                  >
                    &times;
                  </button>
                </div>

                {/* MARK ALL AS READ */}
                {unreadCount > 0 && (
                  <div className="flex justify-end border-b border-[#F8DEDE] px-4 py-2">
                    <button
                      type="button"
                      onClick={handleMarkAllAsRead}
                      disabled={isMarkingAll}
                      className="text-xs font-bold text-[#B2200F] transition hover:text-[#8F190C] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isMarkingAll
                        ? "Marking as read..."
                        : "Mark all as read"}
                    </button>
                  </div>
                )}

                {/* NOTIFICATION CONTENT */}
                <div className="max-h-[380px] overflow-y-auto">

                  {/* LOADING */}
                  {isLoadingNotifications && notifications.length === 0 && (
                    <div className="p-6 text-center">
                      <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-[#F3CACA] border-t-[#B2200F]" />

                      <p className="mt-3 text-sm text-[#79513A]">
                        Loading notifications...
                      </p>
                    </div>
                  )}

                  {/* ERROR */}
                  {notificationError && (
                    <div className="p-4 text-center">
                      <p className="text-sm text-[#B2200F]">
                        {notificationError}
                      </p>

                      <button
                        type="button"
                        onClick={fetchNotifications}
                        className="mt-2 text-xs font-bold text-[#B2200F] underline"
                      >
                        Try again
                      </button>
                    </div>
                  )}

                  {/* EMPTY STATE */}
                  {!isLoadingNotifications &&
                    !notificationError &&
                    notifications.length === 0 && (
                      <div className="px-5 py-10 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FCE8E8] text-[#B2200F]">
                          <svg
                            viewBox="0 0 24 24"
                            className="h-7 w-7"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M18 8a6 6 0 00-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                            <path d="M10 21h4" />
                          </svg>
                        </div>

                        <p className="mt-3 font-bold text-[#481706]">
                          No notifications yet
                        </p>

                        <p className="mt-1 text-xs text-[#79513A]">
                          Your clinic notifications will appear here.
                        </p>
                      </div>
                    )}

                  {/* REAL NOTIFICATION LIST */}
                  {notifications.map((notification) => (
                    <button
                      key={notification.notif_id}
                      type="button"
                      onClick={() => handleNotificationClick(notification)}
                      disabled={
                        markingNotificationId === notification.notif_id
                      }
                      className={[
                        "flex w-full gap-3 border-b border-[#F8DEDE] px-4 py-4 text-left transition hover:bg-[#FFF5F5]",
                        notification.notif_is_read
                          ? "bg-white"
                          : "bg-[#FFF5F5]",
                      ].join(" ")}
                    >
                      {/* NOTIFICATION ICON */}
                      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FCE8E8] text-[#B2200F]">
                        <svg
                          viewBox="0 0 24 24"
                          className="h-5 w-5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <rect x="3" y="5" width="18" height="14" rx="2" />
                          <path d="m3 7 9 6 9-6" />
                        </svg>

                        {!notification.notif_is_read && (
                          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#B2200F] ring-2 ring-white" />
                        )}
                      </div>

                      {/* NOTIFICATION DETAILS */}
                      <div className="min-w-0 flex-1">
                        <p
                          className={[
                            "text-sm text-[#481706]",
                            notification.notif_is_read
                              ? "font-medium"
                              : "font-extrabold",
                          ].join(" ")}
                        >
                          {notification.notif_message}
                        </p>

                        <p className="mt-1 text-xs text-[#79513A]">
                          From: {notification.notif_actor_name || "System"}
                        </p>

                        <p className="mt-1 text-[11px] text-[#A58C78]">
                          {formatNotificationDate(
                            notification.notif_created_at
                          )}
                        </p>

                        {markingNotificationId === notification.notif_id && (
                          <p className="mt-1 text-[11px] font-semibold text-[#B2200F]">
                            Updating...
                          </p>
                        )}

                        {notification.notif_is_read &&
                          markingNotificationId !== notification.notif_id && (
                            <p className="mt-1 text-[11px] text-[#A58C78]">
                              Click to open
                            </p>
                          )}

                        {!notification.notif_is_read &&
                          markingNotificationId !== notification.notif_id && (
                            <p className="mt-1 text-[11px] font-bold text-[#B2200F]">
                              Click to mark as read and open
                            </p>
                          )}
                      </div>
                    </button>
                  ))}
                </div>

                {/* FOOTER */}
                <div className="border-t border-[#F8DEDE] bg-[#FFF5F5] p-3">
                  <button
                    type="button"
                    onClick={fetchNotifications}
                    disabled={isLoadingNotifications}
                    className="w-full rounded-xl border border-[#F3CACA] bg-white px-4 py-2.5 text-sm font-bold text-[#B2200F] transition hover:bg-[#FCE8E8] disabled:opacity-50"
                  >
                    {isLoadingNotifications
                      ? "Refreshing..."
                      : "Refresh notifications"}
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
            <span className="max-w-[160px] truncate text-sm font-bold text-[#B2200F]">
              {user?.clinic_name || user?.email || "Clinic Name"}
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
              className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 border-[#B2200F] bg-[#FCE8E8] shadow-sm transition hover:scale-105"
            >
              <img
                src={user?.profile_img || userIcon}
                alt="User profile"
                className="h-full w-full object-cover"
              />
            </button>

            {/* PROFILE DROPDOWN */}
            {isProfileMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-3 w-48 overflow-hidden rounded-2xl border border-[#F3CACA] bg-white shadow-[0_18px_40px_rgba(178,32,15,0.14)]"
              >
                <div className="border-b border-[#F8DEDE] bg-[#FFF5F5] px-4 py-3">
                  <p className="truncate text-xs font-bold text-[#79513A]">
                    Signed in as
                  </p>

                  <p className="mt-1 truncate text-sm font-extrabold text-[#B2200F]">
                    {user?.clinic_name || user?.email || "Clinic Name"}
                  </p>
                </div>

                <NavLink
                  to="/clinic/account"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="block px-4 py-3 text-sm font-semibold text-[#B2200F] transition-colors hover:bg-[#FCE8E8]"
                >
                  Account
                </NavLink>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="block w-full border-t border-[#F8DEDE] px-4 py-3 text-left text-sm font-bold text-[#B2200F] transition-colors hover:bg-[#FFF0F0]"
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
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#F3CACA] bg-white text-[#B2200F] shadow-sm transition hover:bg-[#FCE8E8] lg:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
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
        <div className="border-t border-[#F3CACA] bg-white px-4 py-4 shadow-[0_12px_24px_rgba(178,32,15,0.06)] lg:hidden">
          <nav className="flex flex-col gap-2">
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

            <div className="my-2 border-t border-[#F3CACA]" />

            <div className="flex items-center gap-3 px-4 py-2">
              <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-[#F3CACA] bg-[#FFF5F5]">
                <img
                  src={user?.profile_img || userIcon}
                  alt="User profile"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#B2200F]">
                  {user?.clinic_name || "Clinic Name"}
                </p>

                <p className="truncate text-xs text-[#79513A]">
                  {user?.email || ""}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="mt-2 rounded-xl border border-[#F3CACA] bg-[#FFF0F0] px-4 py-3.5 text-left text-sm font-extrabold uppercase tracking-wide text-[#B2200F] transition hover:bg-[#B2200F] hover:text-white"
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
