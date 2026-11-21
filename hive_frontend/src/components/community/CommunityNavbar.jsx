import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { NavLink, useLocation, useNavigate } from "react-router-dom";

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

/* ================================================================ */
/* HIGHLIGHT SETTINGS                                                */
/* When a notification is clicked we open the page with              */
/*   ?hl_post=<id>   and/or   ?hl_comment=<id>                       */
/* then scroll to that element and flash it.                         */
/*                                                                   */
/* The target element on the page must have ONE of these:            */
/*   data-post-id="<id>"      or  id="post-<id>"                     */
/*   data-comment-id="<id>"   or  id="comment-<id>"                  */
/*   data-highlight-id="<id>"                                        */
/* ================================================================ */

const HL_POST_PARAM = "hl_post";
const HL_COMMENT_PARAM = "hl_comment";
const HL_CLASS = "hive-notif-highlight";

/* How long the glow stays on the element. */
const HL_DURATION_MS = 5000;

/* How long we wait for the post to appear (posts load async). */
const HL_POLL_MS = 250;
const HL_MAX_ATTEMPTS = 40; // 40 x 250ms = 10 seconds

/* Where post / comment / like notifications should open.
   This is the Community page, where the Community Feed lives. */
const POST_FEED_PATH = "/community";

/* Field names the backend might use for the related post / comment id.
   Add your real field name here if it is not listed. */
const POST_ID_KEYS = [
  "notif_post_id",
  "post_id",
  "postId",
  "notif_target_id",
  "target_id",
  "notif_object_id",
  "object_id",
  "related_post_id",
];

const COMMENT_ID_KEYS = [
  "notif_comment_id",
  "comment_id",
  "commentId",
  "related_comment_id",
];

const FONT_CSS = `
.f-head {
  font-family: 'Lilita One', 'Fredoka', cursive;
  letter-spacing: .02em;
}

.f-body {
  font-family: 'Fredoka', system-ui, sans-serif;
}

/* ---- Notification -> post highlight ---- */
@keyframes hiveHighlightPulse {
  0%   { box-shadow: 0 0 0 0 rgba(226, 141, 38, 0.95); }
  70%  { box-shadow: 0 0 0 10px rgba(226, 141, 38, 0); }
  100% { box-shadow: 0 0 0 0 rgba(226, 141, 38, 0); }
}

.${HL_CLASS} {
  outline: 4px solid #E28D26 !important;
  outline-offset: -4px;
  border-radius: 20px;
  background-color: #FFF4DC !important;
  scroll-margin-top: 110px;
  animation: hiveHighlightPulse 1.2s ease-out 3;
  transition: outline-color .4s ease, background-color .4s ease;
}

@media (prefers-reduced-motion: reduce) {
  .${HL_CLASS} { animation: none; }
}

@keyframes hiveToastIn {
  from { opacity: 0; transform: translate(-50%, 12px); }
  to   { opacity: 1; transform: translate(-50%, 0); }
}
`;

/* Shared font so other components can match the navbar */
export const NAV_FONT = {
  fontFamily: BODY_FONT,
};

/* Springy pop in / pop out on hover + press */
const POP =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-110 active:scale-95";

/* Gentler pop for wide buttons */
const POP_SOFT =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-[1.03] active:scale-95";

/* ================================================================ */
/* SETTINGS                                                          */
/* ================================================================ */

/* How many notifications the bell dropdown previews. */
const DROPDOWN_PREVIEW_COUNT = 5;

/* How many are added each time "Show more" is pressed in View all. */
const MODAL_PAGE_SIZE = 10;

/* Welcome notification (remembered per account on this device). */
const WELCOME_ID = "local-welcome";
const WELCOME_STORAGE_PREFIX = "hive_welcome_notification_";
const WELCOME_MAX_ACCOUNT_AGE_DAYS = 7;

/* ================================================================ */
/* SCROLL TO FIRST SECTION                                           */
/* Every navbar click lands on the first section (top) of the page.  */
/* ================================================================ */

const scrollToFirstSection = (behavior = "smooth") => {
  if (typeof window === "undefined") return;

  window.scrollTo({ top: 0, left: 0, behavior });

  // Fallbacks for layouts where the document element scrolls.
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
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
  { to: "/community/home", label: "Home", icon: "home" },
  { to: "/community", label: "Community", icon: "community", end: true },
  { to: "/community/learn-hiv", label: "Learn HIV", icon: "learn" },
  { to: "/community/clinics", label: "Clinic Directory", icon: "clinic" },
  { to: "/community/profile", label: "Profile", icon: "profile" },
];

/* ================================================================ */
/* SMALL HELPERS                                                     */
/* ================================================================ */

/* "official_post_updated" -> "Official post updated" */
const prettyType = (value) => {
  const text = String(value ?? "")
    .replace(/[_-]+/g, " ")
    .trim();

  if (!text) return "Notification";

  return text.charAt(0).toUpperCase() + text.slice(1);
};

const timeValue = (value) => {
  const t = new Date(value).getTime();
  return Number.isNaN(t) ? 0 : t;
};

const formatNotificationTime = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString();
};

/* ================================================================ */
/* NOTIFICATION TARGET (which post / comment to highlight)           */
/* ================================================================ */

const isUsable = (value) =>
  (typeof value === "string" || typeof value === "number") && value !== "";

/* First non-empty value from a list of possible field names. */
const firstValue = (raw, keys) => {
  if (!raw) return null;

  for (const key of keys) {
    if (isUsable(raw[key])) return String(raw[key]);
  }

  return null;
};

/* Last resort: look for any field whose name looks like "<thing>_id". */
const scanValue = (raw, pattern) => {
  if (!raw) return null;

  for (const [key, value] of Object.entries(raw)) {
    if (pattern.test(key) && isUsable(value)) return String(value);
  }

  return null;
};

/* Pull ids out of a link such as /community/home?post=12 or /posts/12 */
const idsFromLink = (link) => {
  const result = { postId: null, commentId: null };

  if (!link || /^https?:\/\//i.test(link)) return result;

  try {
    const url = new URL(link, window.location.origin);
    const params = url.searchParams;

    result.postId =
      params.get(HL_POST_PARAM) ||
      params.get("post") ||
      params.get("post_id") ||
      params.get("postId") ||
      params.get("highlight") ||
      null;

    result.commentId =
      params.get(HL_COMMENT_PARAM) ||
      params.get("comment") ||
      params.get("comment_id") ||
      null;

    const postMatch = url.pathname.match(/\/posts?\/([\w-]+)/i);
    const commentMatch = url.pathname.match(/\/comments?\/([\w-]+)/i);

    if (!result.postId && postMatch) result.postId = postMatch[1];
    if (!result.commentId && commentMatch) result.commentId = commentMatch[1];
  } catch {
    /* ignore bad links */
  }

  return result;
};

const getNotificationTargets = (notification, link) => {
  const raw = notification.raw || {};
  const fromLink = idsFromLink(link);

  const postId =
    firstValue(raw, POST_ID_KEYS) ||
    (isUsable(raw.post?.id) ? String(raw.post.id) : null) ||
    fromLink.postId ||
    scanValue(raw, /(post|target|object|related).*id$/i);

  const commentId =
    firstValue(raw, COMMENT_ID_KEYS) ||
    (isUsable(raw.comment?.id) ? String(raw.comment.id) : null) ||
    fromLink.commentId ||
    scanValue(raw, /comment.*id$/i);

  return { postId, commentId };
};

/*
  Where a notification should take the user when clicked.
  Returns { to, highlight } where `highlight` is true when the URL
  carries a post / comment to scroll to and flash.
*/
const getNotificationDestination = (notification) => {
  const backendLink = notification.link || notification.clinicLink;
  const message = notification.message?.toLowerCase() || "";
  const type = String(notification.type || "").toLowerCase();

  // Likes, comments and replies on community posts always open the feed,
  // so the person lands on the exact post that was liked / commented.
  const isCommunityActivity =
    type !== "official_post_updated" &&
    /community|like|comment|reply|mention|reaction/.test(type);

  let base;

  if (isCommunityActivity) {
    base = POST_FEED_PATH;
  } else if (backendLink) {
    // Prefer a destination supplied by the backend.
    base = backendLink;
  } else if (type === "official_post_updated" && message.includes("prevention")) {
    // Prevention information notifications.
    base = "/community";
  } else if (type === "official_post_updated") {
    // Other official HIV educational post notifications.
    base = "/community/learn-hiv";
  } else if (type.includes("clinic")) {
    base = "/community/clinics";
  } else if (/post|comment|like|reply|mention|share/.test(type)) {
    // Community post likes, comments, replies...
    base = POST_FEED_PATH;
  } else {
    // Default destination.
    base = "/community";
  }

  // External links: just go there.
  if (/^https?:\/\//i.test(base)) {
    return { to: base, highlight: false };
  }

  const { postId, commentId } = getNotificationTargets(notification, backendLink);

  if (!postId && !commentId) {
    if (isCommunityActivity) {
      // Open your browser console (F12) to see which fields the backend sent.
      console.warn(
        "This notification has no post id, so no post can be highlighted. Raw notification:",
        notification.raw
      );
    }

    return { to: base, highlight: false };
  }

  const url = new URL(base, window.location.origin);

  if (postId) url.searchParams.set(HL_POST_PARAM, postId);
  if (commentId) url.searchParams.set(HL_COMMENT_PARAM, commentId);

  return {
    to: `${url.pathname}${url.search}${url.hash}`,
    highlight: true,
  };
};

/* ================================================================ */
/* FIND THE ELEMENT TO HIGHLIGHT                                     */
/* ================================================================ */

const attr = (name, id) => `[${name}="${String(id).replace(/"/g, '\\"')}"]`;

const findHighlightTarget = (postId, commentId) => {
  // A comment is more specific than its post, so try it first.
  if (commentId) {
    const comment =
      document.querySelector(attr("data-comment-id", commentId)) ||
      document.getElementById(`comment-${commentId}`) ||
      document.querySelector(attr("data-highlight-id", `comment-${commentId}`));

    if (comment) return comment;
  }

  if (postId) {
    return (
      document.querySelector(attr("data-post-id", postId)) ||
      document.getElementById(`post-${postId}`) ||
      document.querySelector(attr("data-highlight-id", postId)) ||
      document.querySelector(attr("data-highlight-id", `post-${postId}`))
    );
  }

  return null;
};

/* ---------- welcome notification storage (per account) ---------- */

function readWelcome(key) {
  try {
    const raw = window.localStorage.getItem(WELCOME_STORAGE_PREFIX + key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveWelcome(key, value) {
  try {
    window.localStorage.setItem(
      WELCOME_STORAGE_PREFIX + key,
      JSON.stringify(value),
    );
  } catch {
    /* storage unavailable: ignore */
  }
}

/*
  Only brand-new accounts get the welcome. If the user object has a
  "joined" date and it is older than a week, we skip it so old accounts
  opening the site on a new device are not welcomed again.
  If no date is available we treat the account as new.
*/
function isNewAccount(user) {
  const joined =
    user?.date_joined ?? user?.created_at ?? user?.joined_at ?? user?.created;

  if (!joined) return true;

  const t = new Date(joined).getTime();

  if (Number.isNaN(t)) return true;

  return Date.now() - t <= WELCOME_MAX_ACCOUNT_AGE_DAYS * 24 * 60 * 60 * 1000;
}

/* ================================================================ */
/* ONE NOTIFICATION ROW (used by the dropdown and View all)          */
/* ================================================================ */

function NotificationItem({ notification, updating, onClick }) {
  return (
    <button
      type="button"
      onClick={() => onClick(notification)}
      disabled={updating}
      className={`flex w-full items-start gap-3 border-b border-[#E28D26]/20 px-4 py-4 text-left transition hover:bg-[#FFF4DC] disabled:cursor-wait disabled:opacity-70 sm:px-5 ${
        notification.read ? "bg-white" : "bg-[#EFAD32]/10"
      }`}
    >
      <span
        className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${
          notification.read ? "bg-[#050505]/20" : "bg-[#8C0000]"
        }`}
      />

      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className="min-w-0 break-words text-base font-semibold text-[#050505]">
            {notification.title}
          </span>

          {!notification.read && (
            <span className="shrink-0 rounded-full bg-[#8C0000] px-2 py-0.5 text-xs font-medium text-white">
              New
            </span>
          )}
        </span>

        <span className="mt-1 block break-words text-sm leading-5 text-[#050505]/75">
          {notification.message}
        </span>

        <span className="mt-2 block break-words text-xs text-[#CD8417]">
          {notification.actor} · {formatNotificationTime(notification.time)}
        </span>

        <span className="mt-2 block text-sm font-semibold text-[#8C0000]">
          {updating ? "Updating..." : "Click to view"}
        </span>
      </span>
    </button>
  );
}

/* ================================================================ */
/* VIEW ALL NOTIFICATIONS (full list)                                */
/* ================================================================ */

function AllNotificationsModal({
  notifications,
  unreadCount,
  loading,
  error,
  updatingId,
  isMarkingAllRead,
  onClose,
  onItemClick,
  onMarkAll,
  onRetry,
}) {
  const [filter, setFilter] = useState("all"); // "all" | "unread"
  const [visibleCount, setVisibleCount] = useState(MODAL_PAGE_SIZE);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", onKey);

    const previousOverflowY = document.body.style.overflowY;
    document.body.style.overflowY = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflowY = previousOverflowY;
    };
  }, [onClose]);

  const filtered =
    filter === "unread"
      ? notifications.filter((item) => !item.read)
      : notifications;

  const shown = filtered.slice(0, visibleCount);
  const remaining = filtered.length - shown.length;

  const changeFilter = (next) => {
    setFilter(next);
    setVisibleCount(MODAL_PAGE_SIZE);
  };

  const tabClass = (active) =>
    `f-head rounded-full border-2 px-4 py-1.5 text-sm tracking-wide transition ${
      active
        ? "border-[#B2200F] bg-[#B2200F] text-white"
        : "border-[#E28D26] bg-white text-[#5F2609] hover:bg-[#FFF0D2]"
    }`;

  return createPortal(
    <div
      className="f-body fixed inset-0 z-[90] flex items-center justify-center overscroll-contain bg-[#2a0d04]/80 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="All notifications"
      style={{ fontFamily: BODY_FONT }}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[26px] border-4 border-white bg-white shadow-[0_12px_0_rgba(0,0,0,0.3)]"
      >
        {/* HEADER */}
        <div className="flex shrink-0 items-start justify-between gap-3 bg-gradient-to-r from-[#3A1205] to-[#481706] px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <h3
              className="text-2xl leading-tight text-[#EFAD32] sm:text-3xl"
              style={{ fontFamily: DISPLAY_FONT }}
            >
              All Notifications
            </h3>

            <p className="mt-1 text-sm text-white/80">
              {notifications.length} total ·{" "}
              {unreadCount > 0 ? `${unreadCount} unread` : "all caught up"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close all notifications"
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-white bg-[#B2200F] text-white shadow-lg ${POP}`}
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>

        {/* TABS + MARK ALL */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-2 border-[#E28D26]/30 bg-[#FFF8E6] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => changeFilter("all")}
              className={tabClass(filter === "all")}
            >
              All ({notifications.length})
            </button>

            <button
              type="button"
              onClick={() => changeFilter("unread")}
              className={tabClass(filter === "unread")}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAll}
              disabled={isMarkingAllRead}
              className="rounded-lg px-2 py-1.5 text-sm font-semibold text-[#B2200F] transition hover:bg-[#B2200F]/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isMarkingAllRead ? "Updating..." : "Mark all read"}
            </button>
          )}
        </div>

        {/* LIST */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {error && (
            <div className="border-b border-[#8C0000]/20 bg-[#8C0000]/10 px-5 py-3">
              <p className="text-sm leading-6 text-[#8C0000]">{error}</p>

              <button
                type="button"
                onClick={onRetry}
                className="mt-2 text-sm font-semibold text-[#8C0000] underline"
              >
                Try again
              </button>
            </div>
          )}

          {loading ? (
            <div className="px-5 py-12 text-center">
              <p className="text-base text-[#050505]/70">
                Loading notifications...
              </p>
            </div>
          ) : shown.length > 0 ? (
            shown.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                updating={updatingId === notification.id}
                onClick={onItemClick}
              />
            ))
          ) : (
            <div className="px-5 py-12 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF0D2] text-[#8C0000]">
                <Icon name="bell" className="h-6 w-6" />
              </div>

              <p className="text-base font-semibold text-[#050505]">
                {filter === "unread"
                  ? "No unread notifications"
                  : error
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
        <div className="flex shrink-0 flex-wrap items-center justify-center gap-2 border-t-2 border-dashed border-[#CA571F]/40 bg-[#F7CA60]/50 px-4 py-3 sm:px-6">
          {remaining > 0 && (
            <button
              type="button"
              onClick={() =>
                setVisibleCount((count) => count + MODAL_PAGE_SIZE)
              }
              className={`f-head rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-5 py-2 text-sm text-white shadow-[0_3px_0_rgba(72,23,6,0.35)] ${POP_SOFT}`}
            >
              Show more ({remaining} left)
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className={`f-head rounded-full border-2 border-white bg-gradient-to-b from-[#481706] to-[#2a0d04] px-5 py-2 text-sm text-[#F7CA60] shadow-[0_3px_0_rgba(72,23,6,0.35)] ${POP_SOFT}`}
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/* ================================================================ */
/* COMMUNITY NAVBAR                                                  */
/* ================================================================ */

function CommunityNavbar() {
  const { user, logout } = useContext(UserContext);
  const navigate = useNavigate();
  const location = useLocation();

  /* UI STATES */

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isAllNotificationsOpen, setIsAllNotificationsOpen] = useState(false);

  /* NOTIFICATION STATES */

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [updatingNotificationId, setUpdatingNotificationId] = useState(null);
  const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);

  /* Shown when the post from a notification can't be found. */
  const [highlightMessage, setHighlightMessage] = useState("");

  /* WELCOME NOTIFICATION STATE: { time, read } or null */
  const [welcome, setWelcome] = useState(null);

  /* REFS */

  const profileMenuRef = useRef(null);
  const notificationRef = useRef(null);
  const searchRef = useRef(location.search);

  searchRef.current = location.search;

  /* USER DETAILS */

  const displayName =
    user?.email?.split("@")[0]?.replace(/[0-9]+$/, "") || "User";

  const userKey = user?.id ?? user?.pk ?? user?.user_id ?? user?.email ?? null;
  const accountIsNew = isNewAccount(user);

  /* ================================================================ */
  /* WELCOME NOTIFICATION                                              */
  /* The first time a community user with an account opens the         */
  /* navbar, a welcome notification is created (once per account).     */
  /* ================================================================ */

  useEffect(() => {
    if (userKey === null || userKey === undefined || userKey === "") {
      setWelcome(null);
      return;
    }

    const key = String(userKey);
    const stored = readWelcome(key);

    if (stored) {
      setWelcome(stored);
      return;
    }

    if (!accountIsNew) {
      setWelcome(null);
      return;
    }

    const fresh = { time: new Date().toISOString(), read: false };
    saveWelcome(key, fresh);
    setWelcome(fresh);
  }, [userKey, accountIsNew]);

  const markWelcomeRead = () => {
    if (!welcome || welcome.read || userKey === null) return;

    const next = { ...welcome, read: true };
    saveWelcome(String(userKey), next);
    setWelcome(next);
  };

  const welcomeNotification = useMemo(() => {
    if (!welcome) return null;

    return {
      id: WELCOME_ID,
      title: "Welcome to HIVe Community!",
      message: `Hi ${displayName}! We're glad you're here. Explore the community feed, learn about HIV, and find clinics near you.`,
      time: welcome.time,
      read: Boolean(welcome.read),
      actor: "HIVe Team",
      type: "welcome",
      link: "/community/home",
      clinicLink: "",
      raw: null,
    };
  }, [welcome, displayName]);

  /* If the backend already sends its own welcome, don't add ours. */
  const serverHasWelcome = useMemo(
    () => notifications.some((item) => /welcome/i.test(item.type || "")),
    [notifications],
  );

  const showLocalWelcome = Boolean(welcomeNotification) && !serverHasWelcome;

  const allNotifications = useMemo(() => {
    const list = showLocalWelcome
      ? [welcomeNotification, ...notifications]
      : notifications;

    return [...list].sort((a, b) => timeValue(b.time) - timeValue(a.time));
  }, [notifications, welcomeNotification, showLocalWelcome]);

  const totalUnread =
    unreadCount + (showLocalWelcome && !welcomeNotification.read ? 1 : 0);

  /* ================================================================ */
  /* NOTIFICATIONS (from the server)                                   */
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
        },
      );

      if (!response.ok) {
        const errorText = await response.text();

        throw new Error(
          `Failed to load notifications (${response.status}): ${errorText}`,
        );
      }

      const result = await response.json();
      const items = result?.data?.notifications ?? [];

      // FIXED: removed the duplicate "}))" line left over from the merge.
      setNotifications(
        items.map((notification) => ({
          id: notification.notif_id,
          title: prettyType(notification.notif_type),
          message: notification.notif_message,
          time: notification.notif_created_at,
          read: notification.notif_is_read,
          actor: notification.notif_actor_name || "System",
          type: notification.notif_type,
          link: notification.notif_link,
          clinicLink: notification.clinic_notif_link,
          // Keep the original so we can find the related post / comment id.
          raw: notification,
        })),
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

  /* Desktop menu and hamburger switch at the SAME breakpoint (lg). */
  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1024px)");

    const handleChange = (event) => {
      if (event.matches) {
        setIsMenuOpen(false);
      }
    };

    mediaQuery.addEventListener("change", handleChange);

    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  /* ================================================================ */
  /* ALWAYS START AT THE FIRST SECTION WHEN THE PAGE CHANGES           */
  /* (except when a notification asked us to jump to a post)           */
  /* ================================================================ */

  useEffect(() => {
    const params = new URLSearchParams(searchRef.current);

    if (params.has(HL_POST_PARAM) || params.has(HL_COMMENT_PARAM)) return;

    scrollToFirstSection("auto");
  }, [location.pathname]);

  /* ================================================================ */
  /* HIGHLIGHT THE POST / INFORMATION FROM A CLICKED NOTIFICATION      */
  /* Runs on every navigation (location.key changes each time, so      */
  /* clicking the same notification twice highlights it again).        */
  /* ================================================================ */

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const postId = params.get(HL_POST_PARAM);
    const commentId = params.get(HL_COMMENT_PARAM);

    if (!postId && !commentId) return undefined;

    let attempts = 0;
    let found = null;
    let pollId = null;
    const timers = [];

    const applyHighlight = (element) => {
      found = element;

      // Restart the animation if it is already running.
      element.classList.remove(HL_CLASS);
      void element.offsetWidth;
      element.classList.add(HL_CLASS);

      const scroll = (behavior) =>
        element.scrollIntoView({ behavior, block: "center" });

      // Scroll once now, and again after late layout shifts (images, etc.).
      timers.push(window.setTimeout(() => scroll("smooth"), 150));
      timers.push(window.setTimeout(() => scroll("smooth"), 900));

      timers.push(
        window.setTimeout(() => element.classList.remove(HL_CLASS), HL_DURATION_MS)
      );
    };

    const tick = () => {
      attempts += 1;

      const element = findHighlightTarget(postId, commentId);

      if (element) {
        window.clearInterval(pollId);
        applyHighlight(element);
        return;
      }

      if (attempts >= HL_MAX_ATTEMPTS) {
        window.clearInterval(pollId);
        setHighlightMessage(
          "We couldn't find that post. It may have been removed."
        );
      }
    };

    // Try immediately, then keep trying while the page loads its posts.
    const immediate = findHighlightTarget(postId, commentId);

    if (immediate) {
      applyHighlight(immediate);
    } else {
      pollId = window.setInterval(tick, HL_POLL_MS);
    }

    return () => {
      if (pollId) window.clearInterval(pollId);
      timers.forEach((id) => window.clearTimeout(id));
      if (found) found.classList.remove(HL_CLASS);
    };
  }, [location.key, location.search]);

  /* Auto-hide the "couldn't find that post" message. */
  useEffect(() => {
    if (!highlightMessage) return undefined;

    const id = window.setTimeout(() => setHighlightMessage(""), 5000);

    return () => window.clearTimeout(id);
  }, [highlightMessage]);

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
      setIsAllNotificationsOpen(false);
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

  const openAllNotifications = () => {
    setIsAllNotificationsOpen(true);
    setIsNotificationOpen(false);
    setIsProfileMenuOpen(false);
    setIsMenuOpen(false);
  };

  const closeAllNotifications = useCallback(
    () => setIsAllNotificationsOpen(false),
    [],
  );

  const markNotificationAsRead = async (notificationId) => {
    const notification = allNotifications.find(
      (item) => item.id === notificationId,
    );

    if (!notification || notification.read) {
      return;
    }

    /* The welcome notification only lives on this device. */
    if (notificationId === WELCOME_ID) {
      markWelcomeRead();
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
        },
      );

      if (!response.ok) {
        const errorText = await response.text();

        throw new Error(
          `Failed to mark notification as read (${response.status}): ${errorText}`,
        );
      }

      await fetchNotifications(false);
    } catch (error) {
      console.error("Failed to mark notification as read:", error);

      setNotificationError(
        "Could not mark this notification as read. Please try again.",
      );
    } finally {
      setUpdatingNotificationId(null);
    }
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

    // Close everything.
    setIsNotificationOpen(false);
    setIsAllNotificationsOpen(false);
    setIsProfileMenuOpen(false);
    setIsMenuOpen(false);
    setHighlightMessage("");

    // Work out where to go, and which post / comment to highlight.
    const { to, highlight } = getNotificationDestination(notification);

    // External link.
    if (/^https?:\/\//i.test(to)) {
      window.location.assign(to);
      return;
    }

    // Normal pages start at the top. Highlighted posts scroll to the post.
    if (!highlight) {
      scrollToFirstSection();
    }

    navigate(to);
  };

  const markAllAsRead = async () => {
    if (totalUnread === 0 || isMarkingAllRead) {
      return;
    }

    // The welcome notification is marked locally.
    markWelcomeRead();

    // Nothing unread on the server: done.
    if (unreadCount === 0) {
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
        },
      );

      if (!response.ok) {
        const errorText = await response.text();

        throw new Error(
          `Failed to mark all notifications as read (${response.status}): ${errorText}`,
        );
      }

      await fetchNotifications(false);
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);

      setNotificationError(
        "Could not mark all notifications as read. Please try again.",
      );
    } finally {
      setIsMarkingAllRead(false);
    }
  };

  /* ================================================================ */
  /* SHARED STYLES                                                     */
  /* ================================================================ */

  const focusRing =
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E28D26] focus-visible:ring-offset-2 focus-visible:ring-offset-[#481706]";

  const navLinkClass = (isActive, size) =>
    [
      "f-head relative flex items-center justify-center whitespace-nowrap px-2 py-2 tracking-wide",
      "after:absolute after:inset-x-2 after:-bottom-0.5 after:h-1 after:rounded-full after:bg-[#E28D26] after:transition-opacity",
      POP,
      size,
      isActive
        ? "text-[#E28D26] after:opacity-100"
        : "text-white after:opacity-0 hover:text-[#E28D26] hover:after:opacity-70",
    ].join(" ");

  const previewNotifications = allNotifications.slice(
    0,
    DROPDOWN_PREVIEW_COUNT,
  );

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

        <div className="relative flex h-16 w-full items-center gap-2 bg-gradient-to-r from-[#2A0D04] via-[#3A1205] to-[#481706] shadow-[0_6px_20px_rgba(0,0,0,0.45)] sm:h-20 sm:gap-4 xl:h-24">
          {/*
            GOLD SLANTED LOGO BLOCK
            The block now sizes itself to the logo (no fixed width), with
            extra right padding so the slanted edge never cuts the logo.
          */}
          <div
            className="relative z-10 flex h-full shrink-0 items-center bg-gradient-to-r from-[#EFAD32] to-[#E28D26] pl-3 pr-9 sm:pl-5 sm:pr-11 xl:pl-8 xl:pr-14"
            style={{
              clipPath: "polygon(0 0, 100% 0, calc(100% - 24px) 100%, 0 100%)",
            }}
          >
            <NavLink
              to="/community/home"
              aria-label="HIVe Community Home"
              onClick={() => scrollToFirstSection()}
              className="flex items-center transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95"
            >
              <img
                src={logo}
                alt="HIVe logo"
                className="h-8 w-auto max-w-none object-contain min-[400px]:h-9 sm:h-11 xl:h-14"
              />
            </NavLink>
          </div>

          {/* DESKTOP NAVIGATION */}

          <nav
            aria-label="Main navigation"
            className="hidden min-w-0 flex-1 items-center justify-center gap-3 px-2 lg:flex xl:gap-7 2xl:gap-8"
          >
            {navigationItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => scrollToFirstSection()}
                className={({ isActive }) =>
                  navLinkClass(isActive, "text-[15px] xl:text-lg 2xl:text-xl")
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
                  totalUnread > 0 ? `, ${totalUnread} unread` : ""
                }`}
                aria-expanded={isNotificationOpen}
                aria-haspopup="dialog"
                className={`relative flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#E28D26] bg-[#5F2609]/80 text-white shadow-sm transition hover:bg-[#8F1717] sm:h-11 sm:w-11 ${POP} ${focusRing}`}
              >
                <Icon name="bell" className="h-5 w-5 sm:h-6 sm:w-6" />

                {totalUnread > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#E60002] px-1 text-[11px] font-semibold text-white ring-2 ring-[#481706]">
                    {totalUnread > 9 ? "9+" : totalUnread}
                  </span>
                )}
              </button>

              {/*
                NOTIFICATION DROPDOWN
                Phones: a full-width panel under the navbar (so it can never
                run off the screen). sm and up: a normal dropdown under the bell.
              */}

              {isNotificationOpen && (
                <div
                  role="dialog"
                  aria-label="Notifications"
                  className="fixed inset-x-3 top-[4.5rem] z-50 flex max-h-[calc(100dvh-5.5rem)] flex-col overflow-hidden rounded-3xl border-2 border-[#E28D26] bg-white shadow-[0_20px_50px_rgba(0,0,0,0.35)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-3 sm:max-h-none sm:w-[420px] sm:max-w-[calc(100vw-24px)]"
                >
                  {/* HEADER */}

                  <div className="flex shrink-0 items-center justify-between gap-3 border-b-2 border-[#E28D26]/40 bg-gradient-to-r from-[#3A1205] to-[#481706] px-4 py-4 sm:px-5">
                    <div className="min-w-0">
                      <h3
                        className="text-[22px] leading-tight text-[#EFAD32]"
                        style={{ fontFamily: DISPLAY_FONT }}
                      >
                        Notifications
                      </h3>

                      <p className="mt-1 text-[14px] text-white/80">
                        {totalUnread > 0
                          ? `${totalUnread} unread notification${
                              totalUnread !== 1 ? "s" : ""
                            }`
                          : "You're all caught up!"}
                      </p>
                    </div>

                    {totalUnread > 0 && (
                      <button
                        type="button"
                        onClick={markAllAsRead}
                        disabled={isMarkingAllRead}
                        className={`shrink-0 rounded-lg px-2 py-2 text-[14px] font-semibold text-[#EFAD32] transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50 ${POP}`}
                      >
                        {isMarkingAllRead ? "Updating..." : "Mark all read"}
                      </button>
                    )}
                  </div>

                  {/* LIST (latest few) */}

                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain sm:max-h-[420px]">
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

                    {notificationLoading && allNotifications.length === 0 ? (
                      <div className="px-5 py-12 text-center">
                        <p className="text-base text-[#050505]/70">
                          Loading notifications...
                        </p>
                      </div>
                    ) : previewNotifications.length > 0 ? (
                      previewNotifications.map((notification) => (
                        <NotificationItem
                          key={notification.id}
                          notification={notification}
                          updating={updatingNotificationId === notification.id}
                          onClick={handleNotificationItemClick}
                        />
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

                  {/* FOOTER: view all + close */}

                  <div className="flex shrink-0 items-center gap-2 border-t-2 border-[#E28D26]/40 bg-gradient-to-r from-[#3A1205] to-[#481706] px-4 py-3 sm:px-5">
                    <button
                      type="button"
                      onClick={openAllNotifications}
                      className={`f-head min-w-0 flex-1 truncate rounded-full border-2 border-[#EFAD32] bg-gradient-to-b from-[#EFAD32] to-[#E28D26] px-3 py-2.5 text-sm uppercase tracking-wide text-[#481706] ${POP_SOFT}`}
                    >
                      View all
                      {allNotifications.length > 0
                        ? ` (${allNotifications.length})`
                        : ""}
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsNotificationOpen(false)}
                      className={`f-head shrink-0 rounded-full border-2 border-[#E28D26] bg-[#7A0A0A]/50 px-4 py-2.5 text-sm uppercase tracking-wide text-white transition hover:bg-[#E60002] ${POP_SOFT}`}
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
                  className="absolute right-0 top-full z-50 mt-3 w-64 max-w-[calc(100vw-24px)] overflow-hidden rounded-3xl border-2 border-[#E28D26] bg-white shadow-[0_20px_50px_rgba(0,0,0,0.35)]"
                >
                  <div className="border-b-2 border-[#E28D26]/40 bg-gradient-to-r from-[#3A1205] to-[#481706] px-5 py-4">
                    <p className="text-sm text-white/75">Signed in as</p>

                    <p className="mt-1 truncate text-base font-semibold text-[#EFAD32]">
                      {user?.email || "Community User"}
                    </p>
                  </div>

                  <NavLink
                    to="/community/account"
                    role="menuitem"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      scrollToFirstSection();
                    }}
                    className={`f-head flex items-center gap-3 px-5 py-3 text-base text-[#481706] transition-colors hover:bg-[#FFF0D2] hover:text-[#8C0000] ${POP_SOFT}`}
                  >
                    <Icon name="account" className="h-5 w-5" />
                    Account
                  </NavLink>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className={`f-head flex w-full items-center gap-3 border-t border-[#E28D26]/30 px-5 py-3 text-left text-base text-[#8C0000] transition-colors hover:bg-[#8C0000] hover:text-white ${POP_SOFT}`}
                  >
                    <Icon name="logout" className="h-5 w-5" />
                    Logout
                  </button>
                </div>
              )}
            </div>

            {/* MOBILE / TABLET MENU BUTTON (hidden from lg up) */}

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
              className={`flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-[#5F2609]/80 text-white shadow-sm transition hover:bg-[#8F1717] sm:h-11 sm:w-11 lg:hidden ${POP} ${focusRing}`}
            >
              <Icon name={isMenuOpen ? "close" : "menu"} className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* ========================================================== */}
        {/* MOBILE / TABLET NAVIGATION PANEL                            */}
        {/* ========================================================== */}

        {isMenuOpen && (
          <div
            id="mobile-navigation"
            className="absolute left-0 right-0 top-full border-t border-[#E28D26]/40 bg-gradient-to-br from-[#3A1205]/98 to-[#481706]/98 px-4 py-4 text-white shadow-[0_14px_24px_rgba(0,0,0,0.35)] backdrop-blur-xl lg:hidden"
          >
            <div className="mx-auto max-h-[calc(100dvh-6rem)] max-w-2xl overflow-y-auto overscroll-contain">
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
                    onClick={() => {
                      setIsMenuOpen(false);
                      scrollToFirstSection();
                    }}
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

                {/* ALL NOTIFICATIONS */}

                <button
                  type="button"
                  onClick={openAllNotifications}
                  className="flex items-center gap-3 rounded-xl px-4 py-3 text-left text-white transition-all duration-300 hover:translate-x-2 hover:bg-white/10 hover:text-[#E28D26]"
                >
                  <Icon name="bell" className="h-5 w-5" />
                  All notifications
                  {totalUnread > 0 && (
                    <span className="ml-auto rounded-full bg-[#E60002] px-2 py-0.5 text-xs font-semibold text-white">
                      {totalUnread > 9 ? "9+" : totalUnread}
                    </span>
                  )}
                </button>

                {/* ACCOUNT */}

                <NavLink
                  to="/community/account"
                  onClick={() => {
                    setIsMenuOpen(false);
                    scrollToFirstSection();
                  }}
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
                  className="flex items-center gap-3 rounded-xl px-4 py-3 text-left text-white transition-all duration-300 hover:translate-x-2 hover:bg-[#8C0000] hover:text-white"
                >
                  <Icon name="logout" className="h-5 w-5" />
                  Logout
                </button>
              </nav>
            </div>
          </div>
        )}
      </header>

      {/* VIEW ALL NOTIFICATIONS */}

      {isAllNotificationsOpen && (
        <AllNotificationsModal
          notifications={allNotifications}
          unreadCount={totalUnread}
          loading={notificationLoading && allNotifications.length === 0}
          error={notificationError}
          updatingId={updatingNotificationId}
          isMarkingAllRead={isMarkingAllRead}
          onClose={closeAllNotifications}
          onItemClick={handleNotificationItemClick}
          onMarkAll={markAllAsRead}
          onRetry={() => fetchNotifications(true)}
        />
      )}

      {/* "POST NOT FOUND" MESSAGE */}

      {highlightMessage &&
        createPortal(
          <div
            role="status"
            className="f-body fixed bottom-6 left-1/2 z-[95] w-[calc(100vw-24px)] max-w-md -translate-x-1/2 rounded-2xl border-2 border-[#E28D26] bg-[#3A1205] px-5 py-3 text-center text-sm text-white shadow-[0_12px_30px_rgba(0,0,0,0.4)]"
            style={{
              fontFamily: BODY_FONT,
              animation: "hiveToastIn .3s ease-out both",
            }}
          >
            {highlightMessage}
          </div>,
          document.body
        )}
    </>
  );
}

export default CommunityNavbar;