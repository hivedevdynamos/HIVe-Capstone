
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
import new_logo from "../../assets/new_logo.png";

const COLORS = {
  dark: "#481706",
  deep: "#5F2609",
  red: "#B2200F",
  orange: "#CA571F",
  amber: "#E28D26",
  gold: "#EFAD32",
  yellow: "#F7CA60",
  cream: "#EFD8A5",
};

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

  // Initial notification fetch and automatic refresh every 30 seconds.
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
      setIsMenuOpen(false);
      navigate("/", { replace: true, state: { loggedOut: true } });
    }
  };

  const handleNotificationClick = () => {
    setIsNotificationOpen((previous) => !previous);
    setIsProfileMenuOpen(false);
    setIsMenuOpen(false);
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

  const navigationItems = [
    { to: "/community", label: "Community", end: true },
    { to: "/community/home", label: "Home" },
    { to: "/community/learn-hiv", label: "Learn HIV" },
    { to: "/community/clinics", label: "Clinic Directory" },
    { to: "/community/profile", label: "Profile" },
  ];

  return (
    <header
      className="sticky top-0 z-40 w-full border-b border-[#EFD8A5]/70 bg-[#EFD8A5]/95 shadow-[0_5px_20px_rgba(72,23,6,0.10)] backdrop-blur-xl"
      style={{ fontFamily: "Poppins, sans-serif" }}
    >
      <div className="mx-auto flex min-h-[82px] max-w-[1400px] items-center justify-between gap-3 px-4 py-2 md:px-8">

        {/* Logo */}
        <div className="flex shrink-0 items-center">
          <NavLink
            to="/community/home"
            aria-label="HIVe Community Home"
            className="flex h-[65px] w-[135px] items-center justify-center sm:h-[72px] sm:w-[155px]"
          >
            <img
              src={new_logo}
              alt="HIVe logo"
              className="h-full w-full object-contain"
            />
          </NavLink>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden flex-1 items-center justify-center gap-1 lg:flex">
          {navigationItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                [
                  "relative rounded-full px-3 py-3 text-[12px] font-extrabold uppercase tracking-wide transition-all duration-200 xl:px-4 xl:text-[13px]",
                  isActive
                    ? "text-[#B2200F]"
                    : "text-[#5F2609] hover:bg-white/50 hover:text-[#B2200F]",
                ].join(" ")
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`absolute inset-x-4 bottom-1 h-[3px] rounded-full transition-all duration-200 ${
                      isActive
                        ? "bg-[#B2200F] opacity-100"
                        : "bg-[#E28D26] opacity-0"
                    }`}
                  />
                  <span className="relative z-10">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Right Side Actions */}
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
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#E28D26]/40 bg-white text-[#5F2609] shadow-sm transition hover:border-[#CA571F] hover:bg-[#FFF8E9] sm:h-11 sm:w-11"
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
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#B2200F] px-1 text-[10px] font-bold text-white ring-2 ring-[#EFD8A5]">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {isNotificationOpen && (
              <div
                role="dialog"
                aria-label="Notifications"
                className="absolute right-0 top-full z-50 mt-3 w-[min(350px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#EFD8A5] bg-white shadow-[0_18px_45px_rgba(72,23,6,0.18)]"
              >
                <div className="flex items-center justify-between border-b border-[#EFD8A5] bg-[#FFF8E9] px-4 py-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#481706]">
                      Notifications
                    </h3>
                    <p className="mt-1 text-xs text-[#8A6A54]">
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
                      className="text-xs font-bold text-[#B2200F] transition hover:text-[#CA571F] disabled:cursor-not-allowed disabled:opacity-50"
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
                      <p className="text-sm text-[#8A6A54]">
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
                        className={`flex w-full items-start gap-3 border-b border-[#F5EBDD] px-4 py-4 text-left transition hover:bg-[#FFF8E9] disabled:cursor-default ${
                          notification.read ? "bg-white" : "bg-[#FFFCF5]"
                        }`}
                      >
                        <span
                          className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                            notification.read
                              ? "bg-gray-300"
                              : "bg-[#CA571F]"
                          }`}
                        />

                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#481706]">
                              {notification.title}
                            </span>

                            {!notification.read && (
                              <span className="shrink-0 text-[10px] font-bold uppercase text-[#B2200F]">
                                New
                              </span>
                            )}
                          </span>

                          <span className="mt-1 block text-xs leading-5 text-[#725B4C]">
                            {notification.message}
                          </span>

                          <span className="mt-2 block text-[10px] font-medium text-[#A18C7A]">
                            {notification.actor} ·{" "}
                            {formatNotificationTime(notification.time)}
                          </span>

                          {!notification.read && (
                            <span className="mt-2 block text-[11px] font-semibold text-[#CA571F]">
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
                      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF2D5] text-[#CA571F]">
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

                      <p className="text-sm font-bold text-[#481706]">
                        {notificationError
                          ? "Notifications unavailable"
                          : "No notifications yet"}
                      </p>

                      <p className="mt-1 text-xs text-[#8A6A54]">
                        New updates will appear here.
                      </p>
                    </div>
                  )}
                </div>

                <div className="border-t border-[#EFD8A5] bg-[#FFF8E9] px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setIsNotificationOpen(false)}
                    className="w-full rounded-xl bg-[#5F2609] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#B2200F]"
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
            <span className="max-w-[125px] truncate text-xs font-extrabold uppercase tracking-wide text-[#5F2609]">
              {user?.email?.split("@")[0]?.replace(/[0-9]+$/, "") || "User"}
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
              className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-[#E28D26] bg-[#F7CA60] shadow-sm transition hover:scale-105 sm:h-11 sm:w-11"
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
                className="absolute right-0 top-full z-50 mt-3 w-48 overflow-hidden rounded-2xl border border-[#EFD8A5] bg-white shadow-[0_18px_40px_rgba(72,23,6,0.16)]"
              >
                <div className="border-b border-[#F5EBDD] bg-[#FFF8E9] px-4 py-3">
                  <p className="truncate text-xs font-bold text-[#481706]">
                    {user?.email || "Community User"}
                  </p>
                </div>

                <NavLink
                  to="/community/account"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="block px-4 py-3 text-sm font-semibold text-[#5F2609] transition-colors hover:bg-[#FFF8E9] hover:text-[#B2200F]"
                >
                  Account
                </NavLink>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="block w-full border-t border-[#F5EBDD] px-4 py-3 text-left text-sm font-semibold text-[#B2200F] transition-colors hover:bg-[#FFF2E8]"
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
              setIsProfileMenuOpen(false);
            }}
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E28D26]/50 bg-white text-[#5F2609] shadow-sm transition hover:bg-[#FFF8E9] lg:hidden"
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
        <div className="border-t border-[#E28D26]/30 bg-[#FFF8E9] px-4 py-4 shadow-[0_14px_24px_rgba(72,23,6,0.10)] lg:hidden">
          <nav className="flex flex-col gap-2 text-sm font-extrabold uppercase tracking-wide">
            {navigationItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setIsMenuOpen(false)}
                className={({ isActive }) =>
                  [
                    "rounded-xl px-4 py-3 transition-colors",
                    isActive
                      ? "bg-[#5F2609] text-white shadow-sm"
                      : "text-[#5F2609] hover:bg-[#EFD8A5]/60 hover:text-[#B2200F]",
                  ].join(" ")
                }
              >
                {item.label}
              </NavLink>
            ))}

            <NavLink
              to="/community/account"
              onClick={() => setIsMenuOpen(false)}
              className="rounded-xl px-4 py-3 text-[#5F2609] transition-colors hover:bg-[#EFD8A5]/60 hover:text-[#B2200F]"
            >
              Account
            </NavLink>

            <button
              type="button"
              onClick={handleLogout}
              className="mt-1 rounded-xl border border-[#E28D26]/50 bg-white px-4 py-3 text-left text-sm font-extrabold uppercase tracking-wide text-[#B2200F] transition hover:bg-[#FFF2E8]"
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
