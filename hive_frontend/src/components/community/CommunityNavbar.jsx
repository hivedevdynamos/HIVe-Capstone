
import {
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { NavLink, useNavigate } from "react-router-dom";
import UserContext, { API_BASE, getCookie } from "../../UserContext.jsx";
import userIcon from "../../assets/user.png";
import logo from "../../assets/logo.png";

function CommunityNavbar() {
  const { user, logout } = useContext(UserContext);
  const navigate = useNavigate();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [updatingNotificationId, setUpdatingNotificationId] = useState(null);
  const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);

  const profileMenuRef = useRef(null);
  const notificationRef = useRef(null);

  // Fetch notifications without recreating the function on every render.
  const fetchNotifications = useCallback(async (showLoading = false) => {
    try {
      if (showLoading) {
        setNotificationLoading(true);
      }

      const response = await fetch(
        `${API_BASE}/notif_activity/admin/notifications/bell/`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Failed to load notifications (${response.status}): ${errorText}`
        );
      }

      const result = await response.json();
      const items = result?.data?.notifications ?? [];

      setNotifications(
        items.map((notification) => ({
          id: notification.notif_id,
          title: notification.notif_type,
          message: notification.notif_message,
          time: notification.notif_created_at,
          read: notification.notif_is_read,
          actor: notification.notif_actor_name || "System",
        }))
      );

      setUnreadCount(result?.data?.unread_count ?? 0);
      setNotificationError("");
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
      setNotificationError(error.message);
    } finally {
      if (showLoading) {
        setNotificationLoading(false);
      }
    }
  }, []);

  // Initial fetch and background refresh every 30 seconds.
  useEffect(() => {
    fetchNotifications(true);

    const intervalId = window.setInterval(() => {
      fetchNotifications(false);
    }, 30000);

    return () => window.clearInterval(intervalId);
  }, [fetchNotifications]);

  // Close dropdowns when clicking outside.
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

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setIsProfileMenuOpen(false);
      setIsNotificationOpen(false);
      navigate("/", { replace: true, state: { loggedOut: true } });
    }
  };

  const handleNotificationClick = () => {
    setIsNotificationOpen((previous) => !previous);
    setIsProfileMenuOpen(false);
  };

  // Mark one notification as read.
  const markNotificationAsRead = async (notificationId) => {
    const notification = notifications.find(
      (item) => item.id === notificationId
    );

    if (!notification || notification.read) {
      return;
    }

    setUpdatingNotificationId(notificationId);
    setNotificationError("");

    try {
      const response = await fetch(
        `${API_BASE}/notif_activity/admin/notifications/${notificationId}/read/`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "X-CSRFToken": getCookie("csrftoken"),
          },
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Failed to mark notification as read (${response.status}): ${errorText}`
        );
      }

      await fetchNotifications(false);
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
      setNotificationError(
        "Could not mark this notification as read. Please try again."
      );
    } finally {
      setUpdatingNotificationId(null);
    }
  };

  // Mark all notifications as read.
  const markAllAsRead = async () => {
    if (unreadCount === 0 || isMarkingAllRead) {
      return;
    }

    setIsMarkingAllRead(true);
    setNotificationError("");

    try {
      const response = await fetch(
        `${API_BASE}/notif_activity/admin/notifications/read-all/`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "X-CSRFToken": getCookie("csrftoken"),
          },
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Failed to mark all notifications as read (${response.status}): ${errorText}`
        );
      }

      await fetchNotifications(false);
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);
      setNotificationError(
        "Could not mark all notifications as read. Please try again."
      );
    } finally {
      setIsMarkingAllRead(false);
    }
  };

  const formatNotificationTime = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleString();
  };

  return (
    <header
      className="sticky top-0 z-40 w-full border-b border-white/30 bg-[#F9E5E4] backdrop-blur-xl shadow-[0_10px_30px_rgba(0,0,0,0.08)]"
      style={{ fontFamily: "Poppins, sans-serif" }}
    >
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3 md:px-8">
        {/* Logo */}
        <div className="flex shrink-0 items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-white shadow-[0_8px_24px_rgba(0,0,0,0.12)] ring-1 ring-white/80 backdrop-blur-sm">
            <img
              src={logo}
              alt="HIVe logo"
              className="h-8 w-8 scale-350 object-contain"
            />
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden flex-1 items-center justify-center gap-6 lg:flex">
          {[
            { to: "/community", label: "Community", end: true },
            { to: "/community/home", label: "Home" },
            { to: "/community/learn-hiv", label: "Learn HIV" },
            { to: "/community/clinics", label: "Clinic Directory" },
            { to: "/community/profile", label: "Profile" },
          ].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                [
                  "relative rounded-full px-4 py-2 text-sm font-extrabold uppercase tracking-wide transition-all duration-200",
                  isActive
                    ? "text-[#ED4348] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)]"
                    : "text-[#1f1f1f]/90 hover:text-[#ED4348]",
                ].join(" ")
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`absolute inset-x-3 bottom-1 h-1 rounded-full transition-opacity ${
                      isActive ? "bg-[#F52C2C] opacity-100" : "opacity-0"
                    }`}
                  />
                  <span className="relative z-10">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Notifications, Profile, and Mobile Menu */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {/* Notification Bell */}
          <div className="relative" ref={notificationRef}>
            <button
              type="button"
              onClick={handleNotificationClick}
              aria-label={`Notifications${
                unreadCount > 0 ? `, ${unreadCount} unread` : ""
              }`}
              aria-expanded={isNotificationOpen}
              aria-haspopup="true"
              className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#f0d8d8] bg-white/80 text-[#AE2A3B] shadow-[0_8px_20px_rgba(0,0,0,0.08)] transition hover:bg-white"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path
                  d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M10 17a2 2 0 004 0" strokeLinecap="round" />
              </svg>

              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#c21f2f] px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {isNotificationOpen && (
              <div
                role="dialog"
                aria-label="Notifications"
                className="absolute right-0 top-full z-50 mt-3 w-[min(340px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#f0d8d8] bg-white shadow-[0_18px_40px_rgba(0,0,0,0.16)]"
              >
                <div className="flex items-center justify-between border-b border-[#f6e4e4] bg-[#fff7f7] px-4 py-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#6f1f26]">
                      Notifications
                    </h3>
                    <p className="mt-1 text-xs text-gray-500">
                      {unreadCount > 0
                        ? `${unreadCount} unread notification${
                            unreadCount !== 1 ? "s" : ""
                          }`
                        : "You're all caught up!"}
                    </p>
                  </div>

                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllAsRead}
                      disabled={isMarkingAllRead}
                      className="text-xs font-bold text-[#ED4348] transition hover:text-[#AE2A3B] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isMarkingAllRead ? "Updating..." : "Mark all read"}
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto">
                  {notificationError && (
                    <div className="border-b border-red-100 bg-red-50 px-4 py-3">
                      <p className="text-xs leading-5 text-red-600">
                        {notificationError}
                      </p>
                      <button
                        type="button"
                        onClick={() => fetchNotifications(true)}
                        className="mt-2 text-xs font-bold text-red-700 underline"
                      >
                        Try again
                      </button>
                    </div>
                  )}

                  {notificationLoading ? (
                    <div className="px-5 py-10 text-center">
                      <p className="text-sm text-gray-500">
                        Loading notifications...
                      </p>
                    </div>
                  ) : notifications.length > 0 ? (
                    notifications.map((notification) => (
                      <button
                        key={notification.id}
                        type="button"
                        onClick={() => markNotificationAsRead(notification.id)}
                        disabled={
                          notification.read ||
                          updatingNotificationId === notification.id
                        }
                        className={`flex w-full items-start gap-3 border-b border-[#f8eeee] px-4 py-4 text-left transition hover:bg-[#fff7f7] disabled:cursor-default ${
                          notification.read ? "bg-white" : "bg-[#fffafa]"
                        }`}
                      >
                        <span
                          className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                            notification.read
                              ? "bg-gray-300"
                              : "bg-[#ED4348]"
                          }`}
                        />

                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#5f2a2f]">
                              {notification.title}
                            </span>

                            {!notification.read && (
                              <span className="shrink-0 text-[10px] font-bold uppercase text-[#ED4348]">
                                New
                              </span>
                            )}
                          </span>

                          <span className="mt-1 block text-xs leading-5 text-gray-600">
                            {notification.message}
                          </span>

                          <span className="mt-2 block text-[10px] font-medium text-gray-400">
                            {notification.actor} ·{" "}
                            {formatNotificationTime(notification.time)}
                          </span>

                          {!notification.read && (
                            <span className="mt-2 block text-[11px] font-semibold text-[#ED4348]">
                              {updatingNotificationId === notification.id
                                ? "Updating..."
                                : "Click to mark as read"}
                            </span>
                          )}
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="px-5 py-10 text-center">
                      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#fff0f0] text-[#ED4348]">
                        <svg
                          viewBox="0 0 24 24"
                          className="h-6 w-6"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                        >
                          <path
                            d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M10 17a2 2 0 004 0"
                            strokeLinecap="round"
                          />
                        </svg>
                      </div>

                      <p className="text-sm font-bold text-[#5f2a2f]">
                        {notificationError
                          ? "Notifications unavailable"
                          : "No notifications yet"}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        New updates will appear here.
                      </p>
                    </div>
                  )}
                </div>

                <div className="border-t border-[#f6e4e4] bg-[#fffafa] px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setIsNotificationOpen(false)}
                    className="w-full rounded-xl bg-[#F9E5E4] px-4 py-2 text-xs font-extrabold text-[#AE2A3B] transition hover:bg-[#f4d4d3]"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Desktop Profile Menu */}
          <div
            className="relative hidden items-center gap-2 md:flex"
            ref={profileMenuRef}
          >
            <span className="text-sm font-extrabold uppercase tracking-wide text-[#6f1f26]">
              {user?.email}
            </span>

            <button
              type="button"
              onClick={() => {
                setIsProfileMenuOpen((previous) => !previous);
                setIsNotificationOpen(false);
              }}
              aria-haspopup="menu"
              aria-expanded={isProfileMenuOpen}
              aria-label="Open profile menu"
              className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-[#f0b1dc] bg-[#f9a9dd] shadow-[0_8px_20px_rgba(0,0,0,0.08)] transition hover:scale-[1.03]"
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
                className="absolute right-0 top-full z-50 mt-3 w-44 overflow-hidden rounded-2xl border border-[#f0d8d8] bg-white shadow-[0_18px_40px_rgba(0,0,0,0.14)]"
              >
                <NavLink
                  to="/community/account"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="block px-4 py-3 text-sm font-semibold text-[#5f2a2f] transition-colors hover:bg-[#fff2f3] hover:text-[#ED4348]"
                >
                  Account
                </NavLink>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="block w-full px-4 py-3 text-left text-sm font-semibold text-[#5f2a2f] transition-colors hover:bg-[#fff2f3] hover:text-[#ED4348]"
                >
                  Logout
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => {
              setIsMenuOpen((previous) => !previous);
              setIsNotificationOpen(false);
            }}
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/70 text-[#AE2A3B] shadow-sm transition hover:bg-white lg:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              {isMenuOpen ? (
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              ) : (
                <>
                  <path d="M4 7h16" strokeLinecap="round" />
                  <path d="M4 12h16" strokeLinecap="round" />
                  <path d="M4 17h16" strokeLinecap="round" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isMenuOpen && (
        <div className="border-t border-white/50 bg-[#F9E5E4] px-4 py-4 shadow-[0_14px_24px_rgba(0,0,0,0.08)] lg:hidden">
          <nav className="flex flex-col gap-2 text-sm font-extrabold uppercase tracking-wide text-[#1f1f1f]/90">
            {[
              { to: "/community", label: "Community", end: true },
              { to: "/community/home", label: "Home" },
              { to: "/community/learn-hiv", label: "Learn HIV" },
              { to: "/community/clinics", label: "Clinic Directory" },
              { to: "/community/profile", label: "Profile" },
              { to: "/community/account", label: "Account" },
            ].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setIsMenuOpen(false)}
                className={({ isActive }) =>
                  [
                    "rounded-2xl px-4 py-3 transition-colors",
                    isActive
                      ? "bg-white text-[#ED4348]"
                      : "hover:bg-white/70 hover:text-[#ED4348]",
                  ].join(" ")
                }
              >
                {item.label}
              </NavLink>
            ))}

            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                handleLogout();
              }}
              className="rounded-full border border-[#f0d8d8] bg-white px-3 py-2 text-xs font-extrabold uppercase tracking-wide text-[#c23b3f] shadow-[0_8px_18px_rgba(0,0,0,0.06)]"
            >
              Logout
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}

export default CommunityNavbar;
