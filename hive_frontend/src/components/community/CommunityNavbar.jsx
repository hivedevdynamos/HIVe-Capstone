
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
import logo from "../../assets/hive_nav_web.png";

/* ================================================================ */
/* GAME FONTS                                                        */
/* ================================================================ */

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Lilita+One&display=swap');";

const BODY_FONT = "'Fredoka', system-ui, sans-serif";
const DISPLAY_FONT = "'Lilita One', 'Fredoka', cursive";

const FONT_CSS = `
.f-head {
  font-family: 'Lilita One', 'Fredoka', cursive;
  letter-spacing: .02em;
}

.f-body {
  font-family: 'Fredoka', system-ui, sans-serif;
}
`;

/* Shared font so other components can match the navbar */
export const NAV_FONT = {
  fontFamily: BODY_FONT,
};

/* Springy pop in / pop out on hover + press */
const POP =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-110 active:scale-95";

/* ================================================================ */
/* COLORS                                                            */
/* ================================================================ */

const COLORS = {
  darkBrown: "#2A0D04",
  brown: "#3A1205",
  deepBrown: "#481706",
  gold: "#EFAD32",
  orange: "#E28D26",
  red: "#8C0000",
  cream: "#FAF3CD",
  white: "#FFFFFF",
};

/* ================================================================ */
/* ICONS                                                             */
/* ================================================================ */

const ICON_PATHS = {
  community: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 19a5.5 5.5 0 0111 0" />
      <circle cx="17" cy="9" r="2.4" />
      <path d="M16 14.2a4.6 4.6 0 014.5 4.3" />
    </>
  ),

  home: (
    <>
      <path d="M4 11l8-6.5 8 6.5" />
      <path d="M6 10v9h12v-9" />
      <path d="M10 19v-5h4v5" />
    </>
  ),

  learn: (
    <>
      <path d="M12 6.5C10.5 5.3 8.4 4.7 5 4.7V17c3.4 0 5.5.6 7 1.8 1.5-1.2 3.6-1.8 7-1.8V4.7c-3.4 0-5.5.6-7 1.8z" />
      <path d="M12 6.5v12.3" />
    </>
  ),

  clinic: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0112 3.5 6.5 6.5 0 0118.5 10c0 5.4-6.5 11-6.5 11z" />
      <path d="M12 7.5v5M9.5 10h5" />
    </>
  ),

  profile: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20a7 7 0 0114 0" />
    </>
  ),

  account: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4L18 18M18 6l-1.6 1.6M7.6 16.4L6 18" />
    </>
  ),

  logout: (
    <>
      <path d="M9 4.5H6.5A1.5 1.5 0 005 6v12a1.5 1.5 0 001.5 1.5H9" />
      <path d="M14 8l4 4-4 4M18 12H9" />
    </>
  ),

  bell: (
    <>
      <path d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5" />
      <path d="M10 17a2 2 0 004 0" />
    </>
  ),

  menu: <path d="M4 7h16M4 12h16M4 17h16" />,

  close: <path d="M6 6l12 12M18 6L6 18" />,

  chevron: <path d="M6 9l6 6 6-6" />,
};

function Icon({ name, className = "h-5 w-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

/* ================================================================ */
/* NAVIGATION ITEMS                                                  */
/* ================================================================ */

const navigationItems = [
  { to: "/community", label: "Community", icon: "community", end: true },
  { to: "/community/home", label: "Home", icon: "home" },
  { to: "/community/learn-hiv", label: "Learn HIV", icon: "learn" },
  { to: "/community/clinics", label: "Clinic Directory", icon: "clinic" },
  { to: "/community/profile", label: "Profile", icon: "profile" },
];

/* ================================================================ */
/* COMMUNITY NAVBAR                                                  */
/* ================================================================ */

function CommunityNavbar() {
  const { user, logout } = useContext(UserContext);
  const navigate = useNavigate();

  /* UI STATES */

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  /* NOTIFICATION STATES */

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [updatingNotificationId, setUpdatingNotificationId] = useState(null);
  const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);

  /* REFS */

  const profileMenuRef = useRef(null);
  const notificationRef = useRef(null);

  /* USER DETAILS */

  const displayName =
    user?.email?.split("@")[0]?.replace(/[0-9]+$/, "") || "User";

  /* ================================================================ */
  /* NOTIFICATIONS                                                     */
  /* ================================================================ */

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
          type: notification.notif_type,
          link: notification.notif_link,
          clinicLink: notification.clinic_notif_link,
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

  useEffect(() => {
    fetchNotifications(true);

    const intervalId = window.setInterval(() => {
      fetchNotifications(false);
    }, 30000);

    return () => window.clearInterval(intervalId);
  }, [fetchNotifications]);

  /* ================================================================ */
  /* DROPDOWN BEHAVIOR                                                 */
  /* ================================================================ */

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

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsProfileMenuOpen(false);
        setIsNotificationOpen(false);
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleDocumentClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleDocumentClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1280px)");

    const handleChange = (event) => {
      if (event.matches) {
        setIsMenuOpen(false);
      }
    };

    mediaQuery.addEventListener("change", handleChange);

    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  /* ================================================================ */
  /* LOGOUT                                                            */
  /* ================================================================ */

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setIsProfileMenuOpen(false);
      setIsNotificationOpen(false);
      setIsMenuOpen(false);

      navigate("/", {
        replace: true,
        state: { loggedOut: true },
      });
    }
  };

  /* ================================================================ */
  /* NOTIFICATION ACTIONS                                              */
  /* ================================================================ */

  const handleNotificationClick = () => {
    setIsNotificationOpen((previous) => !previous);
    setIsProfileMenuOpen(false);
    setIsMenuOpen(false);
  };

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

  /* ================================================================ */
  /* NOTIFICATION DESTINATION                                          */
  /* ================================================================ */

  const getNotificationDestination = (notification) => {
    // Prefer a destination supplied by the backend.
    const backendLink =
      notification.link || notification.clinicLink;

    if (backendLink) {
      return backendLink;
    }

    const message = notification.message?.toLowerCase() || "";

    // Prevention information notifications.
    if (
      notification.type === "official_post_updated" &&
      message.includes("prevention")
    ) {
      return "/community";
    }

    // Other official HIV educational post notifications.
    if (notification.type === "official_post_updated") {
      return "/community/learn-hiv";
    }

    // Default destination.
    return "/community";
  };

  /* ================================================================ */
  /* HANDLE NOTIFICATION ITEM CLICK                                    */
  /* ================================================================ */

  const handleNotificationItemClick = async (notification) => {
    if (updatingNotificationId === notification.id) {
      return;
    }

    // Mark unread notifications as read.
    await markNotificationAsRead(notification.id);

    // Close all dropdowns.
    setIsNotificationOpen(false);
    setIsProfileMenuOpen(false);
    setIsMenuOpen(false);

    // Determine the destination.
    const destination = getNotificationDestination(notification);

    // Navigate to the destination.
    if (/^https?:\/\//i.test(destination)) {
      window.location.assign(destination);
    } else {
      navigate(destination);
    }
  };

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

  /* ================================================================ */
  /* DATE FORMATTING                                                   */
  /* ================================================================ */

  const formatNotificationTime = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleString();
  };

  /* ================================================================ */
  /* SHARED STYLES                                                     */
  /* ================================================================ */

  const focusRing =
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E28D26] focus-visible:ring-offset-2 focus-visible:ring-offset-[#481706]";

  const navLinkClass = (isActive, size) =>
    [
      "f-head relative flex items-center justify-center whitespace-nowrap px-2 py-2 text-lg tracking-wide",
      "after:absolute after:inset-x-2 after:-bottom-0.5 after:h-1 after:rounded-full after:bg-[#E28D26] after:transition-opacity",
      POP,
      size,
      isActive
        ? "text-[#E28D26] after:opacity-100"
        : "text-white after:opacity-0 hover:text-[#E28D26] hover:after:opacity-70",
    ].join(" ");

  /* ================================================================ */
  /* RENDER                                                            */
  /* ================================================================ */

  return (
    <>
      <style>{FONT_IMPORT}</style>
      <style>{FONT_CSS}</style>

      <header
        className="f-body relative z-40 w-full"
        style={{ fontFamily: BODY_FONT }}
      >
        {/* ========================================================== */}
        {/* MAIN DARK BROWN NAVBAR                                      */}
        {/* ========================================================== */}

        <div className="relative flex h-16 w-full items-center gap-2 bg-gradient-to-r from-[#2A0D04] via-[#3A1205] to-[#481706] shadow-[0_6px_20px_rgba(0,0,0,0.45)] sm:h-20 sm:gap-4 lg:h-24">

          {/* GOLD SLANTED LOGO BLOCK */}
          <div
            className="relative z-10 flex h-full w-[110px] shrink-0 items-center justify-start bg-gradient-to-r from-[#EFAD32] to-[#E28D26] pl-3 sm:w-[170px] sm:pl-6 lg:w-[210px] lg:pl-8 xl:w-[250px] xl:pl-10"
            style={{ clipPath: "polygon(0 0, 100% 0, 86% 100%, 0 100%)" }}
          >
            <NavLink
              to="/community/home"
              aria-label="HIVe Community Home"
              className={`${POP} hover:scale-105`}
            >
              <img
                src={logo}
                alt="HIVe logo"
                className="h-9 max-h-[70%] w-auto max-w-full object-contain sm:h-12 lg:h-14 xl:h-16"
              />
            </NavLink>
          </div>

          {/* DESKTOP NAVIGATION */}

          <nav
            aria-label="Main navigation"
            className="hidden min-w-0 flex-1 items-center justify-center gap-6 px-2 lg:flex xl:gap-7 2xl:gap-8"
          >
            {navigationItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  navLinkClass(
                    isActive,
                    "text-base xl:text-lg 2xl:text-xl"
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* RIGHT SIDE ACTIONS */}

          <div className="ml-auto flex shrink-0 items-center gap-2 px-3 sm:gap-3 sm:px-5 lg:ml-0 lg:gap-2 lg:px-3 xl:gap-3 xl:px-5">

            {/* NOTIFICATION BELL */}

            <div className="relative" ref={notificationRef}>
              <button
                type="button"
                onClick={handleNotificationClick}
                aria-label={`Notifications${
                  unreadCount > 0 ? `, ${unreadCount} unread` : ""
                }`}
                aria-expanded={isNotificationOpen}
                aria-haspopup="dialog"
                className={`relative flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#E28D26] bg-[#5F2609]/80 text-white shadow-sm transition hover:bg-[#8F1717] sm:h-11 sm:w-11 ${POP} ${focusRing}`}
              >
                <Icon name="bell" className="h-5 w-5 sm:h-6 sm:w-6" />

                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#E60002] px-1 text-[11px] font-semibold text-white ring-2 ring-[#481706]">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {/* NOTIFICATION DROPDOWN */}

              {isNotificationOpen && (
                <div
                  role="dialog"
                  aria-label="Notifications"
                  className="absolute right-0 top-full z-50 mt-3 w-[min(420px,calc(100vw-24px))] overflow-hidden rounded-3xl border-2 border-[#E28D26] bg-white shadow-[0_20px_50px_rgba(0,0,0,0.35)]"
                >
                  {/* HEADER */}

                  <div className="flex items-center justify-between gap-3 border-b-2 border-[#E28D26]/40 bg-gradient-to-r from-[#3A1205] to-[#481706] px-5 py-4">
                    <div>
                      <h3
                        className="text-[22px] leading-tight text-[#EFAD32]"
                        style={{ fontFamily: DISPLAY_FONT }}
                      >
                        Notifications
                      </h3>

                      <p className="mt-1 text-[14px] text-white/80">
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
                        className={`rounded-lg px-2 py-2 text-[14px] font-semibold text-[#EFAD32] transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50 ${POP}`}
                      >
                        {isMarkingAllRead ? "Updating..." : "Mark all read"}
                      </button>
                    )}
                  </div>

                  {/* LIST */}

                  <div className="max-h-[60vh] overflow-y-auto sm:max-h-[460px]">
                    {notificationError && (
                      <div className="border-b border-[#8C0000]/20 bg-[#8C0000]/10 px-5 py-3">
                        <p className="text-sm leading-6 text-[#8C0000]">
                          {notificationError}
                        </p>

                        <button
                          type="button"
                          onClick={() => fetchNotifications(true)}
                          className="mt-2 text-sm font-semibold text-[#8C0000] underline"
                        >
                          Try again
                        </button>
                      </div>
                    )}

                    {notificationLoading ? (
                      <div className="px-5 py-12 text-center">
                        <p className="text-base text-[#050505]/70">
                          Loading notifications...
                        </p>
                      </div>
                    ) : notifications.length > 0 ? (
                      notifications.map((notification) => (
                        <button
                          key={notification.id}
                          type="button"
                          onClick={() =>
                            handleNotificationItemClick(notification)
                          }
                          disabled={
                            updatingNotificationId === notification.id
                          }
                          className={`flex w-full items-start gap-3 border-b border-[#E28D26]/20 px-5 py-4 text-left transition hover:bg-[#FFF4DC] disabled:cursor-wait disabled:opacity-70 ${
                            notification.read
                              ? "bg-white"
                              : "bg-[#EFAD32]/10"
                          }`}
                        >
                          <span
                            className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${
                              notification.read
                                ? "bg-[#050505]/20"
                                : "bg-[#8C0000]"
                            }`}
                          />

                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-base font-semibold text-[#050505]">
                                {notification.title}
                              </span>

                              {!notification.read && (
                                <span className="shrink-0 rounded-full bg-[#8C0000] px-2 py-0.5 text-xs font-medium text-white">
                                  New
                                </span>
                              )}
                            </span>

                            <span className="mt-1 block text-sm leading-5 text-[#050505]/75">
                              {notification.message}
                            </span>

                            <span className="mt-2 block text-xs text-[#CD8417]">
                              {notification.actor} ·{" "}
                              {formatNotificationTime(notification.time)}
                            </span>

                            <span className="mt-2 block text-sm font-semibold text-[#8C0000]">
                              {updatingNotificationId === notification.id
                                ? "Updating..."
                                : "Click to view"}
                            </span>
                          </span>
                        </button>
                      ))
                    ) : (
                      <div className="px-5 py-12 text-center">
                        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF0D2] text-[#8C0000]">
                          <Icon name="bell" className="h-6 w-6" />
                        </div>

                        <p className="text-base font-semibold text-[#050505]">
                          {notificationError
                            ? "Notifications unavailable"
                            : "No notifications yet"}
                        </p>

                        <p className="mt-1 text-sm text-[#050505]/70">
                          New updates will appear here.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* FOOTER */}

                  <div className="border-t-2 border-[#E28D26]/40 bg-gradient-to-r from-[#3A1205] to-[#481706] px-5 py-3">
                    <button
                      type="button"
                      onClick={() => setIsNotificationOpen(false)}
                      className={`f-head w-full rounded-full border-2 border-[#E28D26] bg-[#7A0A0A]/50 px-4 py-2.5 text-sm uppercase tracking-wide text-white transition hover:bg-[#E60002] ${POP}`}
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* DESKTOP / TABLET PROFILE */}

            <div className="relative hidden md:block" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setIsProfileMenuOpen((previous) => !previous);
                  setIsNotificationOpen(false);
                }}
                aria-haspopup="menu"
                aria-expanded={isProfileMenuOpen}
                aria-label="Open profile menu"
                className={`flex items-center gap-2 rounded-full border-2 border-[#E28D26] bg-[#5F2609]/80 py-1 pl-1 pr-2 text-white shadow-sm transition hover:bg-[#8F1717] sm:pr-3 ${POP} ${focusRing}`}
              >
                <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border-2 border-[#EFAD32] bg-[#E28D26]">
                  <img
                    src={user?.profile_img || userIcon}
                    alt="User profile"
                    className="h-full w-full object-cover"
                  />
                </span>

                <span className="f-head hidden max-w-[130px] truncate text-sm text-white 2xl:block">
                  {displayName}
                </span>

                <Icon
                  name="chevron"
                  className={`hidden h-4 w-4 text-white transition-transform 2xl:block ${
                    isProfileMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* PROFILE DROPDOWN */}

              {isProfileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-50 mt-3 w-64 overflow-hidden rounded-3xl border-2 border-[#E28D26] bg-white shadow-[0_20px_50px_rgba(0,0,0,0.35)]"
                >
                  <div className="border-b-2 border-[#E28D26]/40 bg-gradient-to-r from-[#3A1205] to-[#481706] px-5 py-4">
                    <p className="text-sm text-white/75">
                      Signed in as
                    </p>

                    <p className="mt-1 truncate text-base font-semibold text-[#EFAD32]">
                      {user?.email || "Community User"}
                    </p>
                  </div>

                  <NavLink
                    to="/community/account"
                    role="menuitem"
                    onClick={() => setIsProfileMenuOpen(false)}
                    className={`f-head flex items-center gap-3 px-5 py-3 text-base text-[#481706] transition-colors hover:bg-[#FFF0D2] hover:text-[#8C0000] ${POP}`}
                  >
                    <Icon name="account" className="h-5 w-5" />
                    Account
                  </NavLink>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className={`f-head flex w-full items-center gap-3 border-t border-[#E28D26]/30 px-5 py-3 text-left text-base text-[#8C0000] transition-colors hover:bg-[#8C0000] hover:text-white ${POP}`}
                  >
                    <Icon name="logout" className="h-5 w-5" />
                    Logout
                  </button>
                </div>
              )}
            </div>

            {/* MOBILE / TABLET MENU BUTTON */}

            <button
              type="button"
              onClick={() => {
                setIsMenuOpen((previous) => !previous);
                setIsNotificationOpen(false);
                setIsProfileMenuOpen(false);
              }}
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-navigation"
              className={`flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-[#5F2609]/80 text-white shadow-sm transition hover:bg-[#8F1717] sm:h-12 sm:w-12 xl:hidden ${POP} ${focusRing}`}
            >
              <Icon
                name={isMenuOpen ? "close" : "menu"}
                className="h-5 w-5"
              />
            </button>
          </div>
        </div>

        {/* ========================================================== */}
        {/* MOBILE / TABLET NAVIGATION PANEL                            */}
        {/* ========================================================== */}

        {isMenuOpen && (
          <div className="absolute left-0 right-0 top-full border-t border-[#E28D26]/40 bg-gradient-to-br from-[#3A1205]/98 to-[#481706]/98 px-4 py-4 text-white shadow-[0_14px_24px_rgba(0,0,0,0.35)] backdrop-blur-xl xl:hidden">
            <div className="mx-auto max-h-[calc(100dvh-130px)] max-w-2xl overflow-y-auto">
              {/* USER CARD */}

              <div className="mb-4 flex items-center gap-3 rounded-2xl border-2 border-[#E28D26]/70 bg-white/10 p-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#EFAD32] bg-[#E28D26]">
                  <img
                    src={user?.profile_img || userIcon}
                    alt="User profile"
                    className="h-full w-full object-cover"
                  />
                </span>

                <div className="min-w-0">
                  <p className="f-head truncate text-lg text-[#EFAD32]">
                    {displayName}
                  </p>

                  <p className="truncate text-sm text-white/75">
                    {user?.email || "Community User"}
                  </p>
                </div>
              </div>

              {/* MOBILE NAVIGATION LINKS */}

              <nav
                aria-label="Mobile navigation"
                className="f-head flex flex-col gap-1 text-xl tracking-wide"
              >
                {navigationItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setIsMenuOpen(false)}
                    className={({ isActive }) =>
                      [
                        "flex items-center gap-3 rounded-xl px-4 py-3 transition-all duration-300 hover:translate-x-2",
                        isActive
                          ? "bg-white/10 text-[#E28D26]"
                          : "text-white hover:bg-white/10 hover:text-[#E28D26]",
                      ].join(" ")
                    }
                  >
                    <Icon name={item.icon} className="h-5 w-5" />
                    {item.label}
                  </NavLink>
                ))}

                <div className="my-2 h-px bg-[#E28D26]/40" />

                {/* ACCOUNT */}

                <NavLink
                  to="/community/account"
                  onClick={() => setIsMenuOpen(false)}
                  className={({ isActive }) =>
                    [
                      "flex items-center gap-3 rounded-xl px-4 py-3 transition-all duration-300 hover:translate-x-2",
                      isActive
                        ? "bg-white/10 text-[#E28D26]"
                        : "text-white hover:bg-white/10 hover:text-[#E28D26]",
                    ].join(" ")
                  }
                >
                  <Icon name="account" className="h-5 w-5" />
                  Account
                </NavLink>

                {/* LOGOUT */}

                <button
                  type="button"
                  onClick={handleLogout}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left text-white transition-all duration-300 hover:translate-x-2 hover:bg-[#8C0000] hover:text-white ${POP}`}
                >
                  <Icon name="logout" className="h-5 w-5" />
                  Logout
                </button>
              </nav>
            </div>
          </div>
        )}
      </header>
    </>
  );
}

export default CommunityNavbar;
