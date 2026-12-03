import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";
import dohPublicService from "../../services/public/dohPublicService.js";
import submissionService from "../../services/admin/submissionService.js";
import communityHero from "../../assets/P16.jpg";
import logoBg from "../../assets/new_logo.png";
import { UserContext } from "../../UserContext";

import PostDetailModal from "../../components/community/PostDetailModal";
import PublicFooter from "../../components/public/PublicFooter";
import RequestDataModal from "../../components/community/RequestDataModal";
import {
  getHiddenPostIds,
  hidePostId,
  rememberMyPostId,
} from "../../services/public/communityPostUtils.js";
/*
  HIVe PALETTE
  #481706 dark maroon brown   #5F2609 deep reddish brown
  #B2200F crimson red         #CA571F burnt orange
  #E28D26 amber orange        #EFAD32 golden yellow
  #F7CA60 soft pastel yellow  #EFD8A5 light cream

  GAME FONTS (same as the navbar + PublicHome)
  Lilita One -> headings (class f-head)   Fredoka -> body (class f-body)

  PAGE LAYOUT
  1st section (hero):  [ Prevention Note | DOH Data ]  then a bar: [ logo | big search + Request Data | Join Community (public) / New Post (community) ]
                       Community with an account: the cards start right under the navbar.
                       Public community: extra top space is added (PUBLIC_TOP_SPACE) so
                       the cards are no longer hidden behind the navbar.
  2nd section:         Community posts (own scroll box) (+ New Post button under the feed)
  Last:                Footer

  PUBLIC vs MEMBER RULES
  - Public (no account): can READ posts and COMMENT / REPLY. Cannot post, like or hide.
  - Member (with account): can post (NOT anonymous: the post is shown under their
    account), like, comment, report and HIDE THEIR OWN posts ONLY.
    A member can NEVER hide another user's post.
    The Hide button is shown ONLY on posts owned by the logged-in account
    (example: logged in as Michelle -> Hide shows only on Michelle's posts).
    A hidden post disappears from the feed and is listed in the Community Profile
    ("Hidden Posts"), where it can be shown again.

  NOTIFICATION -> POST
  Every post card has  id="post-<id>"  and  data-post-id="<id>".
  When a member clicks a notification (example: "Someone liked your post"),
  the navbar opens /community?hl_post=<id>. This page then clears the search /
  category filter so the post is visible, and the navbar scrolls to that exact
  post and highlights it.
*/

/* ================================================================ */
/* FONTS + ANIMATIONS (same system as PublicHome)                   */
/* ================================================================ */

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Lilita+One&display=swap');";

const PAGE_CSS = `
.f-head{font-family:'Lilita One','Fredoka',cursive;letter-spacing:.02em}
.f-body{font-family:'Fredoka',system-ui,sans-serif}

/* scroll reveal: animates IN when visible and OUT when it leaves */
.reveal{opacity:0;transition:opacity .7s ease,transform .7s cubic-bezier(.22,1,.36,1)}
.reveal-up{transform:translateY(48px)}
.reveal-left{transform:translateX(-64px)}
.reveal-right{transform:translateX(64px)}
.reveal-zoom{transform:scale(.88)}
.reveal-drop{transform:translateY(-36px) scale(.94)}
.reveal.is-in{opacity:1;transform:none}

@keyframes hive-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}
.hive-float{animation:hive-float 4.5s ease-in-out infinite}
@keyframes hive-float-sm{0%,100%{transform:translateY(0) rotate(var(--tilt,0deg))}50%{transform:translateY(-9px) rotate(var(--tilt,0deg))}}
.hive-float-sm{animation:hive-float-sm 3.8s ease-in-out infinite}
@keyframes hive-rise{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:none}}
.hive-rise{animation:hive-rise .8s both cubic-bezier(.22,1,.36,1)}
@keyframes hive-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}
.hive-pulse{animation:hive-pulse 2.4s ease-in-out infinite}
@keyframes hive-screen{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}
.hive-screen{animation:hive-screen .45s both cubic-bezier(.22,1,.36,1)}
@keyframes hive-ping{0%{transform:scale(1);opacity:.7}80%,100%{transform:scale(2.4);opacity:0}}
.hive-ping{animation:hive-ping 2s cubic-bezier(0,0,.2,1) infinite}
@keyframes hive-shine{0%{transform:translateX(-120%) skewX(-20deg)}60%,100%{transform:translateX(320%) skewX(-20deg)}}
.hive-shine::after{content:"";position:absolute;inset:0;width:40%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.45),transparent);animation:hive-shine 3.6s ease-in-out infinite}

/* thin scrollbar for the prevention note */
.note-scroll{scrollbar-width:thin;scrollbar-color:#CA571F #FFF1D0}
.note-scroll::-webkit-scrollbar{width:8px}
.note-scroll::-webkit-scrollbar-track{background:#FFF1D0;border-radius:999px}
.note-scroll::-webkit-scrollbar-thumb{background:#CA571F;border-radius:999px}

/* horizontal scrollbar for post photos / videos */
.media-scroll{scrollbar-width:thin;scrollbar-color:#CA571F #FFF1D0;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch}
.media-scroll::-webkit-scrollbar{height:8px}
.media-scroll::-webkit-scrollbar-track{background:#FFF1D0;border-radius:999px}
.media-scroll::-webkit-scrollbar-thumb{background:#CA571F;border-radius:999px}
.media-scroll::-webkit-scrollbar-thumb:hover{background:#B2200F}

/* vertical scrollbar for the community feed */
.feed-scroll{scrollbar-width:thin;scrollbar-color:#CA571F #FFF1D0;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.feed-scroll::-webkit-scrollbar{width:10px}
.feed-scroll::-webkit-scrollbar-track{background:#FFF1D0;border-radius:999px}
.feed-scroll::-webkit-scrollbar-thumb{background:#CA571F;border-radius:999px;border:2px solid #FFF1D0}
.feed-scroll::-webkit-scrollbar-thumb:hover{background:#B2200F}

@media (prefers-reduced-motion:reduce){
  .reveal{opacity:1;transform:none;transition:none}
  .hive-float,.hive-float-sm,.hive-rise,.hive-pulse,.hive-screen,.hive-ping{animation:none}
  .hive-shine::after{animation:none}
}
`;

/* springy pop in / pop out on hover + press */
const POP =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95";
const POP_SOFT =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-[1.02] active:scale-[0.99]";
const LIFT =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-1 active:translate-y-0";

/*
  Top space of the first section.
  - Community with an account keeps the tight spacing (cards right under the navbar).
  - Public community moves everything DOWN so the navbar no longer covers the
    Prevention Note and DOH cards. If it is still too high or too low, change
    the numbers in PUBLIC_TOP_SPACE only (pt-28 = 7rem, pt-32 = 8rem, pt-36 = 9rem).
*/
const MEMBER_TOP_SPACE = "pt-10";
const PUBLIC_TOP_SPACE = "pt-28 sm:pt-32 lg:pt-36";

/*
  HIDDEN POSTS (moderation list)
  Posts listed here never show on this page (feed, search, comments).
  - Add a post's database id to HIDDEN_POST_IDS to hide that exact post.
  - Add a post's title (lowercase) to HIDDEN_POST_TITLES to hide it by title.
  NOTE: this only hides the post in the website. To remove it for good,
  delete the post in the database / admin moderation page too.

  (This is different from the "Hide my post" button below, which lets a
  member hide THEIR OWN post and move it to their Community Profile.)
*/
const HIDDEN_POST_IDS = [];

const HIDDEN_POST_TITLES = ["death to all hiv patient"];

const isHiddenPost = (post) => {
  if (!post) return false;

  if (HIDDEN_POST_IDS.includes(post.id)) return true;

  const title = String(post.title || "")
    .trim()
    .toLowerCase();

  return HIDDEN_POST_TITLES.includes(title);
};

/* Tells us when an element enters / leaves the screen. */
function useInView(threshold = 0.15) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;

    if (!el || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return undefined;
    }

    const io = new IntersectionObserver(
      ([entry]) => setShown(entry.isIntersecting),
      { threshold }
    );

    io.observe(el);

    return () => io.disconnect();
  }, [threshold]);

  return [ref, shown];
}

/* Reveal: fades/slides in when scrolled into view and back out when it leaves */
function Reveal({ children, className = "", variant = "up", delay = 0 }) {
  const [ref, shown] = useInView(0.12);

  return (
    <div
      ref={ref}
      className={`reveal reveal-${variant} ${shown ? "is-in" : ""} ${className}`}
      style={{ transitionDelay: shown ? `${delay}ms` : "0ms" }}
    >
      {children}
    </div>
  );
}

/* ================================================================ */
/* DATA + HELPERS                                                   */
/* ================================================================ */

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
const COMMUNITY_POSTS_URL = `${API_BASE}/public_hive/community-posts/`;
const PREVENTION_PUBLIC_URL = `${API_BASE}/official_posts/prevention/public/`;

const communityCommentsUrl = (postId) =>
  `${COMMUNITY_POSTS_URL}${postId}/comments/`;

const communityReactionsUrl = (postId) =>
  `${COMMUNITY_POSTS_URL}${postId}/reactions/`;

const communityReportsUrl = (postId) =>
  `${COMMUNITY_POSTS_URL}${postId}/reports/`;

const postCategories = [
  "Awareness",
  "Prevention",
  "Support",
  "Testing",
  "General",
  "Others",
];

const categoryStyles = {
  Awareness: {
    card: "bg-gradient-to-br from-[#FFF8E6] to-[#EFD8A5]",
    badge: "bg-[#B2200F] text-white",
    avatar: "bg-[#B2200F]",
  },
  Prevention: {
    card: "bg-gradient-to-br from-[#FFF4D6] to-[#F7CA60]/60",
    badge: "bg-[#CA571F] text-white",
    avatar: "bg-[#CA571F]",
  },
  Support: {
    card: "bg-gradient-to-br from-white to-[#EFD8A5]",
    badge: "bg-[#5F2609] text-[#F7CA60]",
    avatar: "bg-[#5F2609]",
  },
  Testing: {
    card: "bg-gradient-to-br from-[#FFF1DC] to-[#EFAD32]/40",
    badge: "bg-[#E28D26] text-white",
    avatar: "bg-[#E28D26]",
  },
  General: {
    card: "bg-gradient-to-br from-[#FFFBEA] to-[#F7CA60]/50",
    badge: "bg-[#EFAD32] text-[#481706]",
    avatar: "bg-[#EFAD32]",
  },
  Others: {
    card: "bg-gradient-to-br from-white to-[#EFD8A5]/70",
    badge: "bg-[#481706] text-[#F7CA60]",
    avatar: "bg-[#481706]",
  },
};

const filterOptions = ["All", ...postCategories];

/* News cards: each one links to the real GMA News Online article.
   The image is the article's own thumbnail (emoji + gradient is the fallback
   if the image cannot be loaded). */
const newsItems = [
  {
    id: 1,
    emoji: "🧪",
    gradient: "from-[#F7CA60] to-[#E28D26]",
    image:
      "https://images.gmanews.tv/webpics/2025/12/somethai-thumb_(4)_2025_12_09_14_05_26.jpg",
    title: "DOH - HIV is an 'evolving' PH epidemic",
    date: "Dec 9, 2025",
    snippet:
      "DOH: HIV is an 'evolving' PH epidemic ... Make this your preferred source to get more updates from this publisher on Google. ... The Department of ...",
    url: "https://www.gmanetwork.com/news/lifestyle/healthandwellness/968923/doh-hiv-is-an-evolving-ph-epidemic/story/",
  },
  {
    id: 2,
    emoji: "📰",
    gradient: "from-[#CA571F] to-[#B2200F]",
    image:
      "https://images.gmanews.tv/webpics/2018/05/Stop_HIV_ribbon_2018_05_25_02_35_43.JPG",
    title: "4 important things you need to know about HIV",
    date: "Nov 6, 2019",
    snippet:
      "1. You can't get HIV just anywhere, especially from a dentist. Contrary to popular belief, you can't get HIV from visiting a dentist, who treats patients ...",
    url: "https://www.gmanetwork.com/news/lifestyle/healthandwellness/714397/4-important-things-you-need-to-know-about-hiv/story/",
  },
];

/* same links as the PublicHome footer */
const platformLinks = [
  { to: "/", label: "Home" },
  { to: "/public-community", label: "Community" },
  { to: "/play", label: "Play Game" },
  { to: "/learn", label: "Learn HIV" },
  { to: "/clinics", label: "Clinic Directory" },
];

// Keep the graph scale identical to the Admin graph.
const GRAPH_MAX_VALUE = 2600;
const GRAPH_TICKS = [2600, 1950, 1300, 650, 0];

// Graph colors (matched to the HIVe palette).
const FEMALE_COLOR = "#EFAD32";
const MALE_COLOR = "#d13321";
const FEMALE_TEXT_COLOR = "#A9560C"; // darker amber, readable as text

// Shared form styles.
const inputCls =
  "h-11 w-full rounded-[14px] border-2 border-[#EFAD32] bg-white px-4 text-sm font-medium text-[#481706] outline-none shadow-sm transition focus:border-[#B2200F] focus:ring-2 focus:ring-[#F7CA60]";
const labelCls = "f-head mb-2 block text-base tracking-wide text-[#B2200F]";
const chatInputCls =
  "h-11 min-w-0 flex-1 rounded-full border border-[#EFAD32] bg-white px-4 text-sm text-[#481706] outline-none transition placeholder:text-[#5F2609]/50 focus:border-[#B2200F] focus:ring-2 focus:ring-[#F7CA60]";
const sendBtnCls =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#CA571F] to-[#B2200F] text-white shadow-md transition hover:scale-110 active:scale-90 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function formatPublicDate(value) {
  if (!value) return "";

  const dateString = String(value);
  const date = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(dateString)
      ? `${dateString}T00:00:00`
      : dateString
  );

  if (Number.isNaN(date.getTime())) return dateString;

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function normalizeAgeGroupResponse(response) {
  let payload = response?.dataset ?? response?.data?.dataset ?? response;

  if (payload?.data?.dataset) {
    payload = payload.data.dataset;
  } else if (
    payload?.data &&
    !Array.isArray(payload.data) &&
    !payload.rows
  ) {
    payload = payload.data;
  }

  const rows = Array.isArray(payload?.rows)
    ? payload.rows
    : Array.isArray(payload?.data?.rows)
      ? payload.data.rows
      : Array.isArray(payload)
        ? payload
        : [];

  return {
    ...(Array.isArray(payload) ? {} : payload),
    rows,
  };
}

function timeAgo(dateString) {
  if (!dateString) return "";

  const timestamp = new Date(dateString).getTime();

  if (Number.isNaN(timestamp)) return "";

  const diff = Date.now() - timestamp;
  const minutes = Math.floor(diff / 60000);

  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 30) return days === 1 ? "a day ago" : `${days} days ago`;

  return new Date(dateString).toLocaleDateString();
}

/* Name of the logged-in member (posts are NOT anonymous). */
function getAccountName(user) {
  if (!user) return "";

  const fullFromParts = [user.first_name, user.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();

  return String(
    user.display_name ||
      user.full_name ||
      user.name ||
      fullFromParts ||
      user.username ||
      ""
  ).trim();
}

/* ================================================================ */
/* SMALL ICONS                                                      */
/* ================================================================ */

const HeartIcon = ({ filled }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="15"
    height="15"
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
  </svg>
);

const CommentIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="15"
    height="15"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
  </svg>
);

const EyeOffIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="15"
    height="15"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
    <path d="m1 1 22 22" />
  </svg>
);

const SendIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="14"
    height="14"
    fill="currentColor"
  >
    <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" />
  </svg>
);

const CheckIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="12"
    height="12"
    fill="none"
    stroke="currentColor"
    strokeWidth="3.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

const ShieldIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="26"
    height="26"
    fill="currentColor"
  >
    <path d="M12 2 4 5v6c0 5.25 3.4 9.74 8 11 4.6-1.26 8-5.75 8-11V5l-8-3Zm-1.2 14.2-3.5-3.5 1.4-1.4 2.1 2.1 4.6-4.6 1.4 1.4-6 6Z" />
  </svg>
);

const UserAvatar = ({ size = "h-10 w-10", icon = "h-6 w-6" }) => (
  <div
    className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#F7CA60] to-[#EFAD32] text-[#5F2609] ${size}`}
  >
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      className={icon}
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
    </svg>
  </div>
);

/* thick gradient divider between sections */
const Divider = () => (
  <div className="h-2.5 w-full bg-gradient-to-r from-[#481706] via-[#B2200F] to-[#EFAD32]" />
);

/* ================================================================ */
/* NEWS THUMBNAIL                                                   */
/*   Shows the article image and opens the article in a new tab.    */
/*   Falls back to the emoji + gradient if the image fails to load. */
/* ================================================================ */

function NewsThumb({ item }) {
  const [failed, setFailed] = useState(false);

  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Read article: ${item.title}`}
      className={`relative mx-auto flex h-[130px] w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br text-5xl shadow-md ${item.gradient}`}
    >
      {failed || !item.image ? (
        <span className="transition-transform duration-300 group-hover:scale-125 group-hover:rotate-12">
          {item.emoji}
        </span>
      ) : (
        <img
          src={item.image}
          alt={item.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
      )}
    </a>
  );
}

/* ================================================================ */
/* POST MEDIA                                                       */
/*   Web (sm and up): wide banner, full width of the card           */
/*   Mobile:          square tiles                                  */
/*   Several files:   horizontal scroll strip                       */
/*   Clicking a single image/video still opens the post pop-up      */
/* ================================================================ */

function MediaItem({ media }) {
  if (media.media_type === "video") {
    return (
      <video
        src={media.media_link}
        controls
        preload="metadata"
        playsInline
        onClick={(event) => event.stopPropagation()}
        className="h-full w-full bg-black object-cover"
      />
    );
  }

  return (
    <img
      src={media.media_link}
      alt="Post attachment"
      loading="lazy"
      draggable={false}
      className="h-full w-full object-cover"
    />
  );
}

function PostMedia({ items }) {
  if (!Array.isArray(items) || items.length === 0) return null;

  const isSingle = items.length === 1;

  /* ONE attachment: square on mobile, wide banner on web */
  if (isSingle) {
    const media = items[0];

    return (
      <div className="mt-4">
        <div className="relative aspect-square w-full overflow-hidden rounded-xl border-2 border-white bg-[#481706]/10 shadow-md sm:aspect-auto sm:h-72 md:h-80">
          <MediaItem media={media} />
        </div>
      </div>
    );
  }

  /* SEVERAL attachments: scroll strip */
  return (
    <div className="mt-4">
      <div
        className="media-scroll flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3"
        onClick={(event) => {
          // Let the visitor scroll the strip without the post opening.
          event.stopPropagation();
        }}
      >
        {items.map((media, index) => (
          <div
            key={media.id ?? index}
            className="relative aspect-square w-[80%] shrink-0 snap-start overflow-hidden rounded-xl border-2 border-white bg-[#481706]/10 shadow-md sm:aspect-auto sm:h-72 sm:w-[70%] md:h-80"
          >
            <MediaItem media={media} />
          </div>
        ))}
      </div>

      <p className="text-[11px] font-semibold text-[#5F2609]/70">
        {items.length} attachments · scroll sideways to see all
      </p>
    </div>
  );
}

/* ================================================================ */
/* PAGE                                                             */
/* ================================================================ */

function Community({ isPublic = false }) {
  // Logged-in user (null for public visitors). Safe even if there is no provider.
  const userContext = useContext(UserContext);
  const user = userContext?.user ?? null;

  // Used to read ?hl_post=<id> when a notification is clicked in the navbar.
  const location = useLocation();

  // Members post under their account name (no anonymous posting).
  const postingName = getAccountName(user);

  /*
    HIDE RULE (single source of truth):
    The backend sends `is_mine: true` ONLY for posts written by the account
    that is logged in right now. The Hide button shows ONLY when that flag
    is true. Example: logged in as Michelle -> Hide appears only on
    Michelle's posts, never on anyone else's. Public visitors never see it.
  */
  const canHidePost = (post) => {
    if (isPublic || !user || !post) return false;
    return post.is_mine === true;
  };

  const [isNewPostOpen, setIsNewPostOpen] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("Category");

  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [selectedMedia, setSelectedMedia] = useState([]);
  const [mediaPreviews, setMediaPreviews] = useState([]);

  const [replyToCommentId, setReplyToCommentId] = useState(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  const [posts, setPosts] = useState([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Posts the member hid from the feed (they are listed in the Community Profile).
  const [hiddenIds, setHiddenIds] = useState(() => getHiddenPostIds());

  const [isDataRequestOpen, setIsDataRequestOpen] = useState(false);

  // Live DOH age-group statistics.
  const [dohDataset, setDohDataset] = useState(null);
  const [isLoadingDohData, setIsLoadingDohData] = useState(true);
  const [dohDataError, setDohDataError] = useState("");

  // Database-backed HIV prevention posts.
  const [preventionPosts, setPreventionPosts] = useState([]);
  const [isLoadingPrevention, setIsLoadingPrevention] = useState(true);
  const [preventionError, setPreventionError] = useState("");

  // Search + category filter.
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");

  // Database-backed likes, comments, and reports.
  const [openCommentId, setOpenCommentId] = useState(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [commentsByPost, setCommentsByPost] = useState({});
  const [loadingComments, setLoadingComments] = useState({});
  const [sendingComment, setSendingComment] = useState(false);
  const commentsRequestedRef = useRef(new Set());

  // Remembers which notification jump we already handled (so filters
  // are only cleared once per click, not every time posts re-render).
  const handledNotificationRef = useRef("");

  const [reportingPost, setReportingPost] = useState(null);
  const [viewingPostId, setViewingPostId] = useState(null);
  const [reportReason, setReportReason] = useState("inappropriate");
  const [reportDetails, setReportDetails] = useState("");
  const [sendingReport, setSendingReport] = useState(false);
  const [reportMessage, setReportMessage] = useState("");

  // Game feedback panel
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackItems, setFeedbackItems] = useState([]);
  const [feedbackLoading, setFeedbackLoading] = useState(true);
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");
  const [selectedRating, setSelectedRating] = useState(0);

  // Floating back-to-top button + chart bars animate in/out with scroll.
  const [chartRef, chartInView] = useInView(0.25);

  const visiblePreventionPosts = preventionPosts.slice(0, 4);

  const loadFeedback = async () => {
    try {
      setFeedbackLoading(true);
      setFeedbackError("");

      const response = await submissionService.getPublicFeedback();

      const items = (response.results || []).map((item) => ({
        id: item.id,
        author: "Anonymous",
        text: item.message || "",
        stars: item.rating,
      }));

      setFeedbackItems(items);
    } catch (error) {
      console.error("Unable to load game feedback:", error);
      setFeedbackError("Unable to load feedback. Please try again.");
    } finally {
      setFeedbackLoading(false);
    }
  };

  useEffect(() => {
    loadFeedback();
  }, []);

  const submitFeedback = async () => {
    const message = feedbackText.trim();

    if (!message || selectedRating < 1 || feedbackSubmitting) {
      setFeedbackError("Please enter feedback and select a star rating.");
      return;
    }

    try {
      setFeedbackSubmitting(true);
      setFeedbackError("");

      await submissionService.submitFeedback({
        message,
        rating: selectedRating,
      });

      setFeedbackText("");
      setSelectedRating(0);
      await loadFeedback();
    } catch (error) {
      console.error("Unable to submit game feedback:", error);

      setFeedbackError(
        error.response?.data?.error ||
          "Unable to submit feedback. Please try again."
      );
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  // Load community posts.
  useEffect(() => {
    document.title = isPublic
      ? "Public Community | HIVe"
      : "Community | HIVe";

    const fetchPosts = async () => {
      if (!API_BASE) {
        setErrorMessage(
          "The backend URL is not configured. Please check VITE_API_BASE_URL."
        );
        setIsLoadingPosts(false);
        return;
      }

      try {
        setIsLoadingPosts(true);

        const response = await axios.get(COMMUNITY_POSTS_URL, {
          withCredentials: true,
        });

        // hidden posts are removed here, so they never reach the feed
        setPosts((response.data.posts || []).filter((post) => !isHiddenPost(post)));
        setErrorMessage("");
      } catch (error) {
        console.error("Failed to load community posts:", error);

        if (
          error.response?.status === 401 ||
          error.response?.status === 403
        ) {
          setErrorMessage(
            isPublic
              ? "Community posts are not publicly accessible yet."
              : "Please log in with an authorized account to view community posts."
          );
        } else {
          setErrorMessage(
            "Unable to load community posts. Please check your connection and try again."
          );
        }
      } finally {
        setIsLoadingPosts(false);
      }
    };

    fetchPosts();
  }, [isPublic]);

  // Automatically load comments for all posts when the feed loads.
  useEffect(() => {
    if (isLoadingPosts || posts.length === 0) return;

    posts.forEach((post) => {
      if (!commentsRequestedRef.current.has(post.id)) {
        commentsRequestedRef.current.add(post.id);
        fetchComments(post.id);
      }
    });
  }, [isLoadingPosts, posts]);

  // Keep the hidden list in sync if it is changed in another tab / the profile page.
  useEffect(() => {
    const syncHidden = () => setHiddenIds(getHiddenPostIds());

    window.addEventListener("storage", syncHidden);
    window.addEventListener("focus", syncHidden);

    return () => {
      window.removeEventListener("storage", syncHidden);
      window.removeEventListener("focus", syncHidden);
    };
  }, []);

  // Fetch the latest published DOH age-group dataset.
  // Refresh every 30 seconds and when the visitor returns to this tab.
  useEffect(() => {
    let isMounted = true;
    let isFetching = false;

    const fetchDohData = async (showInitialLoading = false) => {
      if (isFetching) return;

      isFetching = true;

      if (showInitialLoading && isMounted) {
        setIsLoadingDohData(true);
      }

      try {
        const response = await dohPublicService.getLatestAgeGroupData();
        const dataset = normalizeAgeGroupResponse(response);

        if (!isMounted) return;

        setDohDataset(dataset);
        setDohDataError("");
      } catch (error) {
        console.error("Failed to load public DOH age-group data:", error);

        if (!isMounted) return;

        setDohDataError(
          "Unable to load the latest DOH statistics. Please try again later."
        );
      } finally {
        isFetching = false;

        if (isMounted) {
          setIsLoadingDohData(false);
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchDohData(false);
      }
    };

    fetchDohData(true);

    const intervalId = window.setInterval(() => {
      fetchDohData(false);
    }, 30000);

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, []);

  // ==========================================
  // FETCH DATABASE-BACKED PREVENTION POSTS
  // ==========================================
  useEffect(() => {
    let isMounted = true;
    let isFetching = false;

    const fetchPreventionPosts = async (showInitialLoading = false) => {
      if (isFetching) return;

      isFetching = true;

      if (showInitialLoading && isMounted) {
        setIsLoadingPrevention(true);
      }

      try {
        const response = await axios.get(PREVENTION_PUBLIC_URL, {
          withCredentials: true,
        });

        if (!isMounted) return;

        const loadedPosts = Array.isArray(response.data?.data)
          ? response.data.data
          : [];

        setPreventionPosts(loadedPosts);
        setPreventionError("");
      } catch (error) {
        console.error("Failed to load public Prevention Posts:", error);

        if (!isMounted) return;

        setPreventionError(
          "Unable to load HIV prevention information right now."
        );
      } finally {
        isFetching = false;

        if (isMounted) {
          setIsLoadingPrevention(false);
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchPreventionPosts(false);
      }
    };

    fetchPreventionPosts(true);

    const intervalId = window.setInterval(() => {
      fetchPreventionPosts(false);
    }, 30000);

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, []);

  // Build the graph from the same fields used by the Admin DOH dataset.
  const graphBars = useMemo(() => {
    const rows = Array.isArray(dohDataset?.rows) ? dohDataset.rows : [];

    return rows.map((row, index) => ({
      label: String(
        row.per_ag_age_group ??
          row.age_group ??
          row.ageGroup ??
          `Age group ${index + 1}`
      ),
      female: toNumber(row.per_ag_female ?? row.Female ?? row.female),
      male: toNumber(row.per_ag_male ?? row.Male ?? row.male),
      total: toNumber(row.per_ag_total ?? row.Total ?? row.total),
    }));
  }, [dohDataset]);

  const dohTotal = useMemo(() => {
    const publishedTotal = Number(
      dohDataset?.case_ag_total ?? dohDataset?.total
    );

    if (
      (dohDataset?.case_ag_total != null || dohDataset?.total != null) &&
      Number.isFinite(publishedTotal) &&
      publishedTotal >= 0
    ) {
      return publishedTotal;
    }

    return graphBars.reduce(
      (sum, bar) => sum + (bar.total || bar.female + bar.male),
      0
    );
  }, [dohDataset, graphBars]);

  const dohTitle =
    dohDataset?.case_ag_title ||
    dohDataset?.title ||
    "Age Group and Sex Distribution of HIV/AIDS cases";

  const dohStartDate =
    dohDataset?.case_ag_start_date || dohDataset?.start_date;

  const dohEndDate = dohDataset?.case_ag_end_date || dohDataset?.end_date;

  const dohDateRange =
    dohStartDate || dohEndDate
      ? `${dohStartDate ? formatPublicDate(dohStartDate) : "Start date unavailable"} - ${
          dohEndDate ? formatPublicDate(dohEndDate) : "End date unavailable"
        }`
      : "Reporting period unavailable";

  // Posts the member chose to hide never show in the feed.
  const visiblePosts = useMemo(
    () => posts.filter((post) => !hiddenIds.includes(String(post.id))),
    [posts, hiddenIds]
  );

  const filteredPosts = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return visiblePosts.filter((post) => {
      const matchesSearch =
        !search ||
        [
          post.title,
          post.content,
          post.category,
          post.author_display,
          post.author_name,
        ].some((value) =>
          String(value || "").toLowerCase().includes(search)
        );

      const matchesCategory =
        filterCategory === "All" || post.category === filterCategory;

      return matchesSearch && matchesCategory;
    });
  }, [visiblePosts, searchTerm, filterCategory]);

  const toggleLike = async (postId) => {
    try {
      const response = await axios.post(
        communityReactionsUrl(postId),
        { reaction_type: "like" },
        { withCredentials: true }
      );

      const data = response.data;

      setPosts((currentPosts) =>
        currentPosts.map((post) =>
          post.id === postId
            ? {
                ...post,
                likes_count: data.reaction_count ?? post.likes_count ?? 0,
                user_reacted: data.user_reacted ?? false,
              }
            : post
        )
      );
    } catch (error) {
      console.error("Failed to update reaction:", error);

      if (
        error.response?.status === 401 ||
        error.response?.status === 403
      ) {
        setErrorMessage("Please log in to like or unlike a community post.");
      } else {
        setErrorMessage("Unable to update your reaction. Please try again.");
      }
    }
  };

  // Members can hide ONLY their own post. It leaves the feed and moves to the Community Profile.
  // Other users' posts can never be hidden.
  const hideMyPost = (post) => {
    if (!post) return;

    if (!canHidePost(post)) {
      setSuccessMessage("");
      setErrorMessage("You can only hide your own posts.");
      return;
    }

    setHiddenIds(hidePostId(post.id));

    if (viewingPostId === post.id) {
      setViewingPostId(null);
    }

    if (openCommentId === post.id) {
      setOpenCommentId(null);
    }

    setErrorMessage("");
    setSuccessMessage(
      "Your post is now hidden. You can find it in your Community Profile."
    );
  };

  const viewingPost = visiblePosts.find((p) => p.id === viewingPostId) || null;

  // Public visitors cannot like: send them to join instead of calling the API.
  const handleModalLike = (postId) => {
    if (isPublic) {
      window.dispatchEvent(new Event("hive:open-public-login"));
      return;
    }

    toggleLike(postId);
  };

  const openPost = (postId) => {
    setViewingPostId(postId);
    setCommentDraft("");
    setReplyToCommentId(null);
    setReplyDraft("");

    if (!commentsRequestedRef.current.has(postId)) {
      commentsRequestedRef.current.add(postId);
      fetchComments(postId);
    }
  };

  const closePost = () => {
    setViewingPostId(null);
    setReplyToCommentId(null);
    setReplyDraft("");
  };

  /* ================================================================ */
  /* NOTIFICATION -> POST                                              */
  /* The navbar opens  /community?hl_post=<id>  (and hl_comment=<id>   */
  /* for comment notifications). Here we make sure that post is not    */
  /* hidden by the search box / category filter. The navbar then       */
  /* scrolls to the post card and highlights it.                       */
  /* ================================================================ */
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const hlPost = params.get("hl_post");
    const hlComment = params.get("hl_comment");

    if (!hlPost || isLoadingPosts) return;

    const handledKey = `${location.key}-${hlPost}-${hlComment || ""}`;

    if (handledNotificationRef.current === handledKey) return;

    const targetPost = posts.find(
      (post) => String(post.id) === String(hlPost)
    );

    // Posts are still loading or the post no longer exists.
    if (!targetPost) return;

    handledNotificationRef.current = handledKey;

    // The member hid this post themselves.
    if (hiddenIds.includes(String(hlPost))) {
      setSuccessMessage("");
      setErrorMessage(
        "That post is hidden. You can show it again in your Community Profile."
      );
      return;
    }

    // Clear the search + category so the post card is on the screen.
    setSearchTerm("");
    setFilterCategory("All");
    setErrorMessage("");

    // Comment notifications also open the post so its comments are visible.
    if (hlComment) {
      openPost(targetPost.id);
    }
  }, [location.key, location.search, isLoadingPosts, posts, hiddenIds]);

  const toggleComments = (postId) => {
    const willOpen = openCommentId !== postId;

    setCommentDraft("");
    setOpenCommentId(willOpen ? postId : null);

    if (willOpen && !commentsRequestedRef.current.has(postId)) {
      commentsRequestedRef.current.add(postId);
      fetchComments(postId);
    }
  };

  const fetchComments = async (postId) => {
    try {
      setLoadingComments((current) => ({
        ...current,
        [postId]: true,
      }));

      const response = await axios.get(communityCommentsUrl(postId), {
        withCredentials: true,
      });

      const data = Array.isArray(response.data?.comments)
        ? response.data.comments
        : Array.isArray(response.data)
          ? response.data
          : [];

      setCommentsByPost((current) => ({
        ...current,
        [postId]: data,
      }));
    } catch (error) {
      commentsRequestedRef.current.delete(postId);

      console.error(
        `Failed to load comments for post ${postId}:`,
        error.response?.status,
        error.response?.data || error.message
      );

      setErrorMessage(
        error.response?.data?.detail ||
          "Unable to load comments. Please try again."
      );
    } finally {
      // IMPORTANT: Always stop displaying "Loading comments..."
      setLoadingComments((current) => ({
        ...current,
        [postId]: false,
      }));
    }
  };

  // Public visitors AND members can comment (comments are always anonymous).
  const submitComment = async (postId) => {
    const text = commentDraft.trim();

    if (!text || sendingComment) {
      return;
    }

    try {
      setSendingComment(true);
      setErrorMessage("");

      const url = communityCommentsUrl(postId);

      const response = await axios.post(
        url,
        {
          text,
          is_anonymous: true,
        },
        {
          withCredentials: true,
        }
      );

      const savedComment = response.data.comment || response.data;

      if (!savedComment?.id) {
        throw new Error(
          "The server response did not contain a saved comment ID."
        );
      }

      setCommentsByPost((current) => ({
        ...current,
        [postId]: [...(current[postId] || []), savedComment],
      }));

      setCommentDraft("");
    } catch (error) {
      console.error(
        "Comment submission failed:",
        error.response?.status,
        error.response?.data || error.message
      );

      const status = error.response?.status;

      if (status === 401 || status === 403) {
        setErrorMessage(
          error.response?.data?.detail ||
            (isPublic
              ? "The server does not allow public visitors to comment yet (backend returned " +
                status +
                ")."
              : "Commenting is not available right now. Please try again later.")
        );
      } else {
        setErrorMessage(
          error.response?.data?.detail ||
            error.response?.data?.message ||
            "Unable to save your comment. Please try again."
        );
      }
    } finally {
      setSendingComment(false);
    }
  };

  const submitReply = async (postId, parentCommentId) => {
    const text = replyDraft.trim();

    if (!text || sendingReply) return;

    try {
      setSendingReply(true);
      setErrorMessage("");

      const response = await axios.post(
        communityCommentsUrl(postId),
        {
          text,
          is_anonymous: true,
          parent_comment: parentCommentId,
        },
        {
          withCredentials: true,
        }
      );

      const savedReply = response.data.comment || response.data;

      setCommentsByPost((current) => ({
        ...current,
        [postId]: (current[postId] || []).map((comment) =>
          comment.id === parentCommentId
            ? {
                ...comment,
                replies: [...(comment.replies || []), savedReply],
              }
            : comment
        ),
      }));

      setReplyDraft("");
      setReplyToCommentId(null);
    } catch (error) {
      console.error(
        "Failed to submit reply:",
        error.response?.data || error.message
      );

      const status = error.response?.status;

      if (status === 401 || status === 403) {
        setErrorMessage(
          "Replying is not available right now. Please try again later."
        );
      } else {
        setErrorMessage(
          error.response?.data?.detail ||
            error.response?.data?.message ||
            "Unable to submit your reply. Please try again."
        );
      }
    } finally {
      setSendingReply(false);
    }
  };

  const submitPostReport = async () => {
    if (!reportingPost || sendingReport) return;

    try {
      setSendingReport(true);
      setReportMessage("");

      const response = await axios.post(
        communityReportsUrl(reportingPost.id),
        {
          reason: reportReason,
          details: reportDetails.trim(),
        },
        { withCredentials: true }
      );

      setPosts((currentPosts) =>
        currentPosts.map((post) =>
          post.id === reportingPost.id
            ? {
                ...post,
                is_flagged: response.data.is_flagged ?? true,
              }
            : post
        )
      );

      setReportMessage("Thank you. Your report has been submitted.");
      setReportingPost(null);
      setReportDetails("");
      setReportReason("inappropriate");
    } catch (error) {
      console.error("Failed to report post:", error);

      if (error.response?.status === 409) {
        setReportMessage("You have already reported this post.");
      } else if (
        error.response?.status === 401 ||
        error.response?.status === 403
      ) {
        setReportMessage("Please log in to report a post.");
      } else {
        setReportMessage(
          error.response?.data?.detail ||
            "Unable to submit your report. Please try again."
        );
      }
    } finally {
      setSendingReport(false);
    }
  };

  // Public visitors cannot post: they are sent to join the community.
  const openNewPost = () => {
    if (isPublic) {
      window.dispatchEvent(new Event("hive:open-public-login"));
      return;
    }

    setErrorMessage("");
    setSuccessMessage("");
    setIsNewPostOpen(true);
  };

  const handleMediaChange = (event) => {
    const files = Array.from(event.target.files || []);

    if (files.length === 0) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "video/mp4",
      "video/webm",
      "video/quicktime",
    ];

    const validFiles = [];
    let error = "";

    for (const file of files) {
      if (!allowedTypes.includes(file.type)) {
        error = "Please select JPG, PNG, WebP, MP4, WebM, or MOV files.";
        break;
      }

      const isVideo = file.type.startsWith("video/");
      const maxSize = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;

      if (file.size > maxSize) {
        error = isVideo
          ? "Each video must be 50 MB or smaller."
          : "Each image must be 10 MB or smaller.";
        break;
      }

      validFiles.push(file);
    }

    if (error) {
      setErrorMessage(error);
      event.target.value = "";
      return;
    }

    const combinedFiles = [...selectedMedia, ...validFiles];

    if (combinedFiles.length > 4) {
      setErrorMessage("You can attach up to 4 photos or videos per post.");
      event.target.value = "";
      return;
    }

    setErrorMessage("");

    setSelectedMedia(combinedFiles);

    setMediaPreviews(
      combinedFiles.map((file) => ({
        name: file.name,
        type: file.type,
        url: URL.createObjectURL(file),
      }))
    );

    event.target.value = "";
  };

  const handlePublishPost = async () => {
    setErrorMessage("");
    setSuccessMessage("");

    // Public visitors must join the community before posting.
    if (isPublic) {
      window.dispatchEvent(new Event("hive:open-public-login"));
      return;
    }

    if (!postTitle.trim()) {
      setErrorMessage("Please enter a post title.");
      return;
    }

    if (!postContent.trim()) {
      setErrorMessage("Please enter your post content.");
      return;
    }

    if (!postCategories.includes(selectedCategory)) {
      setErrorMessage("Please select a category.");
      return;
    }

    if (!API_BASE) {
      setErrorMessage(
        "The backend URL is not configured. Please check VITE_API_BASE_URL."
      );
      return;
    }

    try {
      setIsSubmitting(true);

      const formData = new FormData();
      formData.append("title", postTitle.trim());
      formData.append("content", postContent.trim());
      formData.append("category", selectedCategory);
      // Members always post under their account (never anonymous).
      formData.append("is_anonymous", "false");
      formData.append("author_name", postingName);
      selectedMedia.forEach((file) => formData.append("media", file));

      // Do not set Content-Type: the browser adds the multipart boundary.
      const response = await axios.post(COMMUNITY_POSTS_URL, formData, {
        withCredentials: true,
      });

      const newPost = response.data.post;

      if (!newPost) {
        throw new Error("The server did not return the created post.");
      }

      // Remember it on this device for the Community Profile history.
      rememberMyPostId(newPost.id);

      mediaPreviews.forEach((media) => URL.revokeObjectURL(media.url));
      setSelectedMedia([]);
      setMediaPreviews([]);

      setPosts((currentPosts) => [newPost, ...currentPosts]);
      setPostTitle("");
      setPostContent("");
      setSelectedCategory("Category");
      setIsNewPostOpen(false);
      setIsCategoryOpen(false);
      setSuccessMessage("Your post was published successfully!");
    } catch (error) {
      console.error("Failed to publish community post:", error);

      const data = error.response?.data;
      const status = error.response?.status;

      if (status === 401) {
        setErrorMessage("Please join the community to publish a post.");
      } else if (status === 403) {
        setErrorMessage(
          data?.message ||
            "Only active Community members can post. Please join the community."
        );
      } else if (data) {
        const detail =
          data.message ||
          data.detail ||
          data.title?.[0] ||
          data.content?.[0] ||
          data.category?.[0] ||
          data.author_name?.[0] ||
          data.non_field_errors?.[0];

        setErrorMessage(
          typeof detail === "string"
            ? detail
            : "Unable to publish your post. Please check your entries."
        );
      } else {
        setErrorMessage(
          "Unable to connect to the server. Please check your connection and try again."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const retryDohData = async () => {
    setIsLoadingDohData(true);
    setDohDataError("");

    try {
      const response = await dohPublicService.getLatestAgeGroupData();
      setDohDataset(normalizeAgeGroupResponse(response));
    } catch (error) {
      console.error("Failed to reload DOH statistics:", error);
      setDohDataError(
        "Unable to load the latest DOH statistics. Please try again later."
      );
    } finally {
      setIsLoadingDohData(false);
    }
  };

  /* ================================================================ */
  /* RENDER                                                           */
  /* ================================================================ */

  return (
    <div
      className={`f-body w-full max-w-full overflow-x-clip bg-[#EFD8A5] text-[#481706] ${
        isPublic ? "" : "-mt-5"
      }`}
    >
      <style>{FONT_IMPORT}</style>
      <style>{PAGE_CSS}</style>

      {/* ================================================================ */}
      {/* 1ST SECTION: PREVENTION NOTE | DOH DATA | SEARCH BAR             */}
      {/* ================================================================ */}
      <section
        className="relative overflow-hidden"
        style={{
          backgroundImage: `url(${communityHero})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-[#481706]/55 via-[#481706]/25 to-[#481706]/70" />

        {/*
          TOP SPACE:
          - Community with an account: tight (MEMBER_TOP_SPACE), cards right under the navbar.
          - Public community: PUBLIC_TOP_SPACE moves the cards down so the navbar
            does not cover them.
        */}
        <div
          className={`relative z-10 mx-auto flex min-h-screen w-full max-w-[1760px] flex-col px-4 pb-6 sm:px-6 lg:px-8 lg:pb-8 ${
            isPublic ? PUBLIC_TOP_SPACE : MEMBER_TOP_SPACE
          }`}
        >
          {/* HERO HEADING: hidden on screen (kept for accessibility/SEO). */}
          <h1 className="sr-only">Connect. Learn. Support.</h1>

          {/* 2 COLUMNS */}
          <div className="grid flex-1 grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-6">
            {/* ---------- COLUMN 1: HIV PREVENTION NOTE ---------- */}
            <aside
              className="hive-rise min-w-0"
              style={{ animationDelay: "240ms" }}
            >
              <div
                className={`flex h-full flex-col overflow-hidden rounded-[26px] border-[3px] border-[#F7CA60] bg-[#FFF8E6] shadow-[0_10px_0_rgba(72,23,6,0.45),0_24px_40px_rgba(0,0,0,0.35)] lg:max-h-[680px] ${POP_SOFT}`}
              >
                {/* header ribbon */}
                <div className="relative flex items-center gap-4 bg-gradient-to-r from-[#481706] via-[#5F2609] to-[#B2200F] px-5 py-4">
                  <div className="hive-float-sm flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-[#F7CA60] bg-gradient-to-br from-[#EFAD32] to-[#CA571F] text-[#481706] shadow-md">
                    <ShieldIcon />
                  </div>

                  <div className="min-w-0">
                    <span className="f-head inline-block rounded-full bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-3 py-0.5 text-xs uppercase tracking-wide text-[#481706] shadow">
                      Prevention Note
                    </span>

                    <h2 className="f-head mt-1 break-words text-xl leading-tight text-white sm:text-2xl">
                      HIV Prevention
                    </h2>

                    <p className="mt-1 text-xs font-semibold text-[#F7CA60]">
                      {visiblePreventionPosts.length} of 4 available posts
                    </p>
                  </div>
                </div>

                {/* scrollable body */}
                <div className="note-scroll max-h-[560px] flex-1 space-y-4 overflow-y-auto px-5 py-5 lg:max-h-none">
                  {isLoadingPrevention ? (
                    <div className="flex flex-col items-center gap-3 py-10 text-center">
                      <span className="h-9 w-9 animate-spin rounded-full border-4 border-[#EFD8A5] border-t-[#B2200F]" />
                      <p className="text-sm font-semibold text-[#5F2609]">
                        Loading prevention information...
                      </p>
                    </div>
                  ) : preventionError ? (
                    <p className="rounded-xl border border-[#B2200F]/30 bg-[#B2200F]/10 p-4 text-sm font-semibold text-[#B2200F]">
                      {preventionError}
                    </p>
                  ) : visiblePreventionPosts.length === 0 ? (
                    <p className="rounded-xl border-2 border-dashed border-[#EFAD32] bg-white/70 p-4 text-center text-sm font-semibold text-[#5F2609]">
                      No prevention information is available yet.
                    </p>
                  ) : (
                    visiblePreventionPosts.map((preventionPost, postIndex) => (
                      <article
                        key={preventionPost.prevpost_id || postIndex}
                        className="overflow-hidden rounded-2xl border-2 border-[#EFAD32]/70 bg-white shadow-sm"
                      >
                        {/* Post number and title */}
                        <div className="border-b border-[#EFAD32]/50 bg-gradient-to-r from-[#FFF4D6] to-[#F7CA60]/40 px-4 py-3">
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <span className="rounded-full bg-gradient-to-r from-[#CA571F] to-[#B2200F] px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                              Prevention {postIndex + 1}
                            </span>

                            <span className="text-[10px] font-semibold text-[#5F2609]/70">
                              {postIndex + 1}/4
                            </span>
                          </div>

                          <h3 className="f-head break-words text-lg leading-tight text-[#B2200F]">
                            {preventionPost.prevpost_title || "HIV Prevention"}
                          </h3>
                        </div>

                        <div className="space-y-3 p-4">
                          {/* Image only. The duplicate top text box was removed:
                              the same sentence already shows in the lines below. */}
                          {preventionPost.prevpost_image && (
                            <img
                              src={preventionPost.prevpost_image}
                              alt={
                                preventionPost.prevpost_title ||
                                "HIV prevention information"
                              }
                              className="aspect-square h-28 w-28 shrink-0 rounded-xl border-2 border-[#EFAD32] object-cover shadow-sm sm:h-32 sm:w-32"
                            />
                          )}

                          {/* Post information lines */}
                          {Array.isArray(preventionPost.lines) &&
                            preventionPost.lines.length > 0 && (
                              <ul className="space-y-2">
                                {preventionPost.lines.map((line, index) => (
                                  <li
                                    key={line.prevline_id || index}
                                    className="flex items-start gap-3 rounded-xl border-l-4 border-[#CA571F] bg-[#FFF8E6] px-3 py-3 text-sm font-medium leading-relaxed text-[#481706]"
                                  >
                                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#CA571F] to-[#B2200F] text-white shadow">
                                      <CheckIcon />
                                    </span>

                                    <span className="min-w-0 break-words">
                                      {line.prevline_content}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                        </div>
                      </article>
                    ))
                  )}
                </div>

                {/* footer */}
                <div className="border-t-2 border-dashed border-[#CA571F]/40 bg-[#F7CA60]/50 px-5 py-3 text-xs font-semibold text-[#5F2609]">
                  Learn more from qualified healthcare professionals.
                </div>
              </div>
            </aside>

            {/* ---------- COLUMN 2: DOH DATA ---------- */}
            <div
              className="hive-rise flex min-w-0 flex-col gap-4"
              style={{ animationDelay: "380ms" }}
            >
              <div className="flex flex-1 flex-col overflow-hidden rounded-[26px] border-[3px] border-[#F7CA60] bg-white shadow-[0_10px_0_rgba(72,23,6,0.45),0_24px_40px_rgba(0,0,0,0.35)]">
                {/* header ribbon */}
                <div className="flex flex-col gap-1 bg-gradient-to-r from-[#B2200F] via-[#CA571F] to-[#E28D26] px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2 sm:px-5">
                  <p className="f-head text-base text-white sm:text-xl">
                    DOH HIV/AIDS statistics
                  </p>

                  <p className="text-[11px] font-medium italic leading-snug text-white/90 sm:text-xs">
                    From DOH Regional Epidemiology &amp; Surveillance Unit
                  </p>
                </div>

                <div
                  ref={chartRef}
                  className="flex flex-1 flex-col px-3 py-4 sm:px-5"
                >
                  <div className="text-center">
                    <h3 className="f-head text-base leading-snug text-[#B2200F] sm:text-xl">
                      {dohTitle}
                    </h3>

                    <p className="mt-1 text-[11px] font-medium text-[#5F2609] sm:text-sm">
                      {dohDateRange}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-1 flex-col">
                    {isLoadingDohData ? (
                      <div className="flex h-[240px] flex-1 items-center justify-center text-sm font-medium text-[#5F2609] sm:h-[300px]">
                        <span className="mr-3 h-6 w-6 animate-spin rounded-full border-4 border-[#EFD8A5] border-t-[#B2200F]" />
                        Loading latest DOH statistics...
                      </div>
                    ) : dohDataError && graphBars.length === 0 ? (
                      <div className="flex h-[240px] flex-1 flex-col items-center justify-center gap-3 px-4 text-center sm:h-[300px]">
                        <p className="text-sm font-semibold text-[#B2200F]">
                          {dohDataError}
                        </p>
                        <button
                          type="button"
                          onClick={retryDohData}
                          className={`f-head rounded-full bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-5 py-2 text-sm text-white shadow-[0_3px_0_rgba(72,23,6,0.35)] ${POP}`}
                        >
                          Try Again
                        </button>
                      </div>
                    ) : graphBars.length === 0 ? (
                      <div className="flex h-[240px] flex-1 items-center justify-center px-4 text-center text-sm text-[#5F2609] sm:h-[300px]">
                        No published age-group statistics are available.
                      </div>
                    ) : (
                      <div className="flex w-full flex-1 flex-col">
                        {/* TOTAL ABOVE THE GRAPH */}
                        <div className="mb-3 flex justify-end px-1">
                          <div className="rounded-full bg-[#481706] px-3 py-1 text-[10px] font-semibold text-[#F7CA60] shadow sm:text-xs">
                            N={dohTotal.toLocaleString()}
                          </div>
                        </div>

                        {/* GRAPH: fixed Admin Y-axis scale (responsive) */}
                        <div className="flex h-[260px] w-full flex-none sm:h-[340px] sm:flex-1">
                          {/* Y-axis numbers (placed by % so they match the grid lines) */}
                          <div className="relative w-9 shrink-0 sm:w-12">
                            <div className="absolute inset-x-0 bottom-9 top-2">
                              {GRAPH_TICKS.map((tick) => (
                                <span
                                  key={tick}
                                  className="absolute right-1.5 translate-y-1/2 text-[10px] font-medium leading-none tabular-nums text-[#5F2609] sm:right-2 sm:text-xs"
                                  style={{
                                    bottom: `${(tick / GRAPH_MAX_VALUE) * 100}%`,
                                  }}
                                >
                                  {tick.toLocaleString()}
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* PLOT AREA */}
                          <div className="relative min-w-0 flex-1">
                            {/* grid lines: the 0 line is the exact bottom of every bar */}
                            <div className="absolute inset-x-0 bottom-9 top-2">
                              {GRAPH_TICKS.map((tick) => (
                                <div
                                  key={tick}
                                  className={`absolute inset-x-0 h-px translate-y-1/2 ${
                                    tick === 0 ? "bg-[#CBB27A]" : "bg-[#EFD8A5]"
                                  }`}
                                  style={{
                                    bottom: `${(tick / GRAPH_MAX_VALUE) * 100}%`,
                                  }}
                                />
                              ))}
                            </div>

                            {/* bars + age labels (labels are 36px tall = grid's bottom-9) */}
                            <div className="absolute inset-x-0 bottom-0 top-2 flex items-stretch justify-between gap-1 px-1 sm:gap-3 sm:px-2">
                              {graphBars.map((bar, index) => {
                                const isFirstBar = index === 0;
                                const isLastBar =
                                  index === graphBars.length - 1;

                                /* keep the tooltip inside the card on the first / last column */
                                const tooltipPosition = isFirstBar
                                  ? "left-0"
                                  : isLastBar
                                    ? "right-0"
                                    : "left-1/2 -translate-x-1/2";

                                const barTotal =
                                  bar.total || bar.female + bar.male;

                                return (
                                  <div
                                    key={`${bar.label}-${index}`}
                                    tabIndex={0}
                                    aria-label={`${bar.label}: Female ${bar.female.toLocaleString()}, Male ${bar.male.toLocaleString()}`}
                                    className="group relative flex h-full min-w-0 flex-1 cursor-pointer flex-col items-center rounded-lg outline-none transition-colors duration-200 hover:bg-[#F7CA60]/30 focus-visible:bg-[#F7CA60]/30"
                                  >
                                    {/* HOVER HIGHLIGHT: shows the Female + Male numbers */}
                                    <div
                                      role="tooltip"
                                      className={`pointer-events-none absolute top-1 z-30 w-max min-w-[128px] rounded-xl border-2 border-[#F7CA60] bg-[#481706] px-3 py-2 text-left opacity-0 shadow-[0_8px_20px_rgba(0,0,0,0.35)] transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 ${tooltipPosition}`}
                                    >
                                      <p className="f-head text-xs tracking-wide text-[#F7CA60] sm:text-sm">
                                        {bar.label}
                                      </p>

                                      <div className="mt-1.5 space-y-1 text-[11px] font-semibold text-white sm:text-xs">
                                        <div className="flex items-center justify-between gap-4">
                                          <span className="inline-flex items-center gap-1.5">
                                            <span
                                              className="h-2.5 w-2.5 shrink-0 rounded-sm"
                                              style={{
                                                backgroundColor: FEMALE_COLOR,
                                              }}
                                            />
                                            Female
                                          </span>
                                          <span className="tabular-nums">
                                            {bar.female.toLocaleString()}
                                          </span>
                                        </div>

                                        <div className="flex items-center justify-between gap-4">
                                          <span className="inline-flex items-center gap-1.5">
                                            <span
                                              className="h-2.5 w-2.5 shrink-0 rounded-sm"
                                              style={{
                                                backgroundColor: MALE_COLOR,
                                              }}
                                            />
                                            Male
                                          </span>
                                          <span className="tabular-nums">
                                            {bar.male.toLocaleString()}
                                          </span>
                                        </div>

                                        <div className="flex items-center justify-between gap-4 border-t border-white/25 pt-1 text-[#F7CA60]">
                                          <span>Total</span>
                                          <span className="tabular-nums">
                                            {barTotal.toLocaleString()}
                                          </span>
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex min-h-0 w-full flex-1 items-end justify-center gap-0.5 sm:gap-1.5">
                                      {/* bars grow in when the chart is on screen and shrink out when it leaves */}
                                      <div
                                        className="w-full max-w-[14px] origin-bottom rounded-t-[4px] transition-all duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:brightness-110 group-hover:shadow-[0_0_0_2px_rgba(72,23,6,0.35)] group-focus-visible:brightness-110 min-[400px]:max-w-[18px] sm:max-w-[34px] lg:max-w-[46px]"
                                        style={{
                                          height:
                                            chartInView && bar.female > 0
                                              ? `${Math.min(
                                                  100,
                                                  (bar.female /
                                                    GRAPH_MAX_VALUE) *
                                                    100
                                                )}%`
                                              : "0%",
                                          minHeight:
                                            chartInView && bar.female > 0
                                              ? "3px"
                                              : "0px",
                                          transitionDelay: chartInView
                                            ? `${index * 70}ms`
                                            : "0ms",
                                          backgroundColor: FEMALE_COLOR,
                                        }}
                                        title={`Female ${bar.label}: ${bar.female.toLocaleString()}`}
                                        aria-label={`Female ${bar.label}: ${bar.female.toLocaleString()}`}
                                      />

                                      <div
                                        className="w-full max-w-[14px] origin-bottom rounded-t-[4px] transition-all duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:brightness-110 group-hover:shadow-[0_0_0_2px_rgba(72,23,6,0.35)] group-focus-visible:brightness-110 min-[400px]:max-w-[18px] sm:max-w-[34px] lg:max-w-[46px]"
                                        style={{
                                          height:
                                            chartInView && bar.male > 0
                                              ? `${Math.min(
                                                  100,
                                                  (bar.male /
                                                    GRAPH_MAX_VALUE) *
                                                    100
                                                )}%`
                                              : "0%",
                                          minHeight:
                                            chartInView && bar.male > 0
                                              ? "3px"
                                              : "0px",
                                          transitionDelay: chartInView
                                            ? `${index * 70 + 60}ms`
                                            : "0ms",
                                          backgroundColor: MALE_COLOR,
                                        }}
                                        title={`Male ${bar.label}: ${bar.male.toLocaleString()}`}
                                        aria-label={`Male ${bar.label}: ${bar.male.toLocaleString()}`}
                                      />
                                    </div>

                                    <span
                                      className="flex h-9 w-full shrink-0 items-center justify-center break-words text-center text-[9px] font-semibold leading-tight text-[#5F2609] transition-colors duration-200 group-hover:text-[#B2200F] sm:text-[11px] lg:text-xs"
                                      title={bar.label}
                                    >
                                      {bar.label}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        {/* LEGEND */}
                        <div className="mt-3 flex w-full items-center justify-center gap-6 border-t border-[#EFD8A5] pt-3 text-xs font-semibold text-[#481706] sm:mt-4 sm:gap-10 sm:text-sm">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="h-3 w-3 shrink-0 rounded-sm"
                              style={{ backgroundColor: FEMALE_COLOR }}
                            />
                            Female
                          </span>

                          <span className="inline-flex items-center gap-2">
                            <span
                              className="h-3 w-3 shrink-0 rounded-sm"
                              style={{ backgroundColor: MALE_COLOR }}
                            />
                            Male
                          </span>
                        </div>

                        {/* MOBILE-ONLY NUMBERS (hover tooltips do not work on touch screens) */}
                        <div className="mt-3 overflow-hidden rounded-xl border border-[#EFD8A5] sm:hidden">
                          <div className="grid grid-cols-[1.2fr_1fr_1fr] bg-[#FFF8E6] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-[#5F2609]">
                            <span>Age group</span>
                            <span className="text-right">Female</span>
                            <span className="text-right">Male</span>
                          </div>

                          {graphBars.map((bar, index) => (
                            <div
                              key={`row-${bar.label}-${index}`}
                              className="grid grid-cols-[1.2fr_1fr_1fr] border-t border-[#EFD8A5] px-3 py-1.5 text-xs text-[#481706]"
                            >
                              <span className="min-w-0 break-words font-semibold">
                                {bar.label}
                              </span>
                              <span
                                className="text-right font-medium tabular-nums"
                                style={{ color: FEMALE_TEXT_COLOR }}
                              >
                                {bar.female.toLocaleString()}
                              </span>
                              <span
                                className="text-right font-medium tabular-nums"
                                style={{ color: MALE_COLOR }}
                              >
                                {bar.male.toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {dohDataError && graphBars.length > 0 && (
                    <p className="mt-3 text-left text-xs text-[#CA571F]">
                      {dohDataError} Displaying the last successfully loaded
                      dataset.
                    </p>
                  )}

                  {dohDataset?.case_ag_updated_at && (
                    <p className="mt-3 text-right text-[10px] text-[#5F2609]/70">
                      Last updated:{" "}
                      {formatPublicDate(dohDataset.case_ag_updated_at)}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* BOTTOM BANNER (logo + big search + actions) */}
          <div
            className="hive-rise mt-8"
            style={{ animationDelay: "560ms" }}
          >
            <div className="rounded-[28px] border-2 border-[#F7CA60] bg-gradient-to-r from-[#481706] via-[#5F2609] to-[#B2200F] px-4 py-4 shadow-[0_12px_30px_rgba(0,0,0,0.45)] sm:px-6 sm:py-5 lg:px-8">
              <div className="flex flex-col items-center gap-4 lg:flex-row lg:gap-8">
                {/* LOGO */}
                <div className="flex h-16 w-28 shrink-0 items-center justify-center sm:h-[84px] sm:w-36 lg:h-[96px] lg:w-40">
                  <img
                    src={logoBg}
                    alt="HIVe logo"
                    className="h-full w-full scale-[1.4] object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.55)] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-rotate-3 hover:scale-[1.55]"
                  />
                </div>

                {/* SEARCH (big) + ACTION BUTTONS underneath */}
                <div className="flex w-full min-w-0 flex-1 flex-col gap-3 xl:flex-row xl:items-center xl:gap-4">
                  <div className="relative w-full xl:min-w-0 xl:flex-1">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#CA571F] sm:left-5"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-5 w-5 sm:h-6 sm:w-6"
                      >
                        <circle cx="11" cy="11" r="7" />
                        <path d="m20 20-3.5-3.5" />
                      </svg>
                    </span>

                    <input
                      type="search"
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                      placeholder="What's on your mind? Search community posts..."
                      aria-label="Search community posts"
                      className="h-12 w-full min-w-0 rounded-full border-2 border-[#EFAD32] bg-[#FFF8E6] pl-12 pr-5 text-sm font-medium text-[#481706] shadow-inner outline-none transition placeholder:text-[#5F2609]/60 focus:border-[#F7CA60] focus:ring-4 focus:ring-[#F7CA60]/60 sm:h-14 sm:pl-14 sm:text-base lg:h-16 lg:text-lg"
                    />
                  </div>

                  <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-end xl:w-auto xl:shrink-0">
                    {/* Request data */}
                    <button
                      type="button"
                      onClick={() => setIsDataRequestOpen(true)}
                      className={`f-head relative inline-flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-6 text-base xl:h-16 xl:px-8 xl:text-lg text-white shadow-[0_5px_0_#2a0d04] hive-shine sm:w-auto ${POP}`}
                    >
                      <span aria-hidden="true">📩</span>
                      <span className="whitespace-nowrap">
                        Request Data from DOH
                      </span>
                    </button>

                    {isPublic ? (
                      <button
                        type="button"
                        onClick={() =>
                          window.dispatchEvent(
                            new Event("hive:open-public-login")
                          )
                        }
                        className={`f-head relative h-12 w-full shrink-0 overflow-hidden rounded-full border-2 border-white bg-gradient-to-b from-[#EFAD32] to-[#CA571F] px-8 text-base xl:h-16 xl:text-lg uppercase tracking-wide text-white shadow-[0_5px_0_#481706] hive-shine sm:w-auto ${POP}`}
                      >
                        Join The Community 
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={openNewPost}
                        className={`f-head relative h-12 w-full shrink-0 overflow-hidden rounded-full border-2 border-white bg-gradient-to-b from-[#EFAD32] to-[#CA571F] px-8 text-base xl:h-16 xl:text-lg uppercase tracking-wide text-white shadow-[0_5px_0_#481706] hive-shine sm:w-auto ${POP}`}
                      >
                        + New Post
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Divider />

      {/* ================================================================ */}
      {/* 2ND SECTION: COMMUNITY POSTS                                     */}
      {/* ================================================================ */}
      <section className="bg-gradient-to-b from-[#EFD8A5] to-[#F7CA60]/50 px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <div className="mx-auto grid w-full max-w-[1600px] gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* LEFT: POSTS FEED */}
          <Reveal variant="left" className="min-w-0">
            <div className="rounded-[26px] border-4 border-white bg-gradient-to-b from-[#FFF8E8] to-[#FFF1D0] p-4 shadow-[0_10px_0_rgba(72,23,6,0.3)] sm:p-5">
              {/* Feed header (centered) */}
              <div className="mb-4 border-b-2 border-dashed border-[#EFAD32]/60 pb-4 text-center">
                <h2 className="f-head text-3xl text-[#B2200F] sm:text-4xl">
                  Community Feed
                </h2>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                {filterOptions.map((option) => {
                  const isActive = filterCategory === option;

                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setFilterCategory(option)}
                      className={`rounded-full border-2 px-6 py-2 text-sm font-semibold shadow-sm ${POP} ${
                        isActive
                          ? "border-[#481706] bg-gradient-to-b from-[#5F2609] to-[#481706] text-[#F7CA60]"
                          : "border-[#EFAD32] bg-gradient-to-b from-[#F7CA60] to-[#EFAD32] text-[#481706]"
                      }`}
                    >
                      {option === "All" ? "ALL" : option}
                    </button>
                  );
                })}
              </div>

              {successMessage && (
                <p
                  role="status"
                  className="hive-screen mt-3 text-center text-sm font-semibold text-green-700"
                >
                  {successMessage}
                </p>
              )}

              {errorMessage && !isNewPostOpen && (
                <p
                  role="alert"
                  className="hive-screen mt-3 text-center text-sm font-semibold text-[#B2200F]"
                >
                  {errorMessage}
                </p>
              )}

              {/* Posts: the feed scrolls on its own */}
              <div className="feed-scroll mt-5 max-h-[75vh] space-y-5 overflow-y-auto overflow-x-hidden px-1 pb-3 pr-2 sm:max-h-[78vh] lg:max-h-[calc(100vh-9rem)]">
                {isLoadingPosts ? (
                  <div className="py-10 text-center">
                    <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-[#EFD8A5] border-t-[#B2200F]" />
                    <p className="text-sm font-medium text-[#5F2609]">
                      Loading community posts...
                    </p>
                  </div>
                ) : filteredPosts.length === 0 ? (
                  <div className="hive-screen rounded-2xl border-2 border-dashed border-[#EFAD32] bg-white px-5 py-10 text-center">
                    <div className="hive-float-sm text-4xl">🔍</div>

                    <h4 className="f-head mt-3 text-2xl text-[#B2200F]">
                      {visiblePosts.length === 0
                        ? "No community posts yet"
                        : "No matching posts found"}
                    </h4>

                    <p className="mt-2 text-sm text-[#5F2609]">
                      {visiblePosts.length === 0
                        ? isPublic
                          ? "Join the community to share something with everyone."
                          : posts.length > 0
                            ? "All of your visible posts are hidden. You can show them again in your Community Profile."
                            : "Be the first to share something with the community."
                        : "Try another keyword or select a different category."}
                    </p>

                    {(searchTerm || filterCategory !== "All") && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchTerm("");
                          setFilterCategory("All");
                        }}
                        className={`f-head mt-4 rounded-full bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-5 py-2 text-base text-white shadow-[0_3px_0_rgba(72,23,6,0.35)] ${POP}`}
                      >
                        Show all posts
                      </button>
                    )}
                  </div>
                ) : (
                  filteredPosts.map((post, postIndex) => {
                    const style =
                      categoryStyles[post.category] || categoryStyles.Others;
                    const isLiked = Boolean(post.user_reacted);
                    const likeCount = post.likes_count || 0;
                    const comments = commentsByPost[post.id] || [];
                    const isCommentOpen = openCommentId === post.id;
                    const authorName =
                      post.author_display || "Community Member";
                    // Hide button: ONLY when the backend says this post is mine (is_mine).
                    const canHide = canHidePost(post);

                    return (
                      <Reveal
                        key={post.id}
                        variant={postIndex % 2 === 0 ? "up" : "zoom"}
                        delay={(postIndex % 4) * 70}
                      >
                        {/*
                          id + data-post-id: this is how the navbar finds the
                          post when a notification ("Someone liked your post")
                          is clicked, so it can scroll here and highlight it.
                        */}
                        <article
                          id={`post-${post.id}`}
                          data-post-id={post.id}
                          className={`group overflow-hidden rounded-[22px] border-2 border-[#CA571F]/30 shadow-[0_6px_0_rgba(72,23,6,0.15)] hover:border-[#CA571F]/70 hover:shadow-[0_10px_0_rgba(72,23,6,0.2)] ${LIFT} ${style.card}`}
                        >
                          {/* Clicking the card opens the post pop-up */}
                          <div
                            className="cursor-pointer px-5 pb-3 pt-4"
                            onClick={() => openPost(post.id)}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-3">
                                <span
                                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-bold text-white shadow-md transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${style.avatar}`}
                                  aria-hidden="true"
                                >
                                  {authorName.charAt(0).toUpperCase()}
                                </span>

                                <div className="flex min-w-0 flex-col leading-tight">
                                  <span className="truncate text-sm font-bold text-[#481706]">
                                    {authorName}
                                  </span>

                                  <span className="text-xs text-[#5F2609]/70">
                                    {timeAgo(post.created_at)}
                                  </span>
                                </div>
                              </div>

                              <span
                                className={`shrink-0 rounded-full px-4 py-1 text-xs font-bold shadow-sm ${style.badge}`}
                              >
                                {post.category}
                              </span>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <h4 className="f-head break-words text-2xl text-[#481706]">
                                {post.title}
                              </h4>

                              {post.is_flagged && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-[#B2200F]/25 bg-[#B2200F]/10 px-2.5 py-1 text-[10px] font-bold tracking-wide text-[#B2200F]">
                                  ⚠️ FLAGGED
                                </span>
                              )}
                            </div>

                            <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#5F2609] sm:text-base">
                              {post.content}
                            </p>

                            {/* PHOTOS / VIDEOS: wide on web, square on mobile */}
                            <PostMedia items={post.media_items} />
                          </div>

                          {/* ACTION BAR */}
                          <div className="flex flex-wrap items-center gap-2 border-t border-[#CA571F]/25 bg-white/40 px-4 py-2 text-xs font-semibold text-[#5F2609]">
                            <button
                              type="button"
                              onClick={() => {
                                if (!isPublic) {
                                  toggleLike(post.id);
                                }
                              }}
                              disabled={isPublic}
                              aria-pressed={isLiked}
                              aria-label="Like post"
                              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                                isLiked
                                  ? "bg-[#B2200F] text-white"
                                  : "bg-white/70 hover:bg-white hover:text-[#B2200F]"
                              } ${
                                isPublic
                                  ? "cursor-default"
                                  : "cursor-pointer hover:scale-110 active:scale-90"
                              }`}
                            >
                              <span className={isLiked ? "hive-pulse" : ""}>
                                <HeartIcon filled={isLiked} />
                              </span>
                              <span>{likeCount}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openPost(post.id)}
                              aria-expanded={isCommentOpen}
                              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-110 active:scale-90 ${
                                isCommentOpen
                                  ? "bg-[#481706] text-[#F7CA60]"
                                  : "bg-white/70 hover:bg-white hover:text-[#CA571F]"
                              }`}
                            >
                              <CommentIcon />
                              <span>
                                {comments.length > 0
                                  ? `${comments.length} comment${
                                      comments.length > 1 ? "s" : ""
                                    }`
                                  : "comment"}
                              </span>
                            </button>

                            {/* HIDE MY POST (shown ONLY to the owner of this post) */}
                            {canHide && (
                              <button
                                type="button"
                                onClick={() => hideMyPost(post)}
                                aria-label="Hide my post and move it to my profile"
                                title="Hide this post. It will be saved in your Community Profile."
                                className="flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-110 hover:bg-[#481706] hover:text-[#F7CA60] active:scale-90"
                              >
                                <EyeOffIcon />
                                <span>Hide</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setReportingPost(post);
                                setReportReason("inappropriate");
                                setReportDetails("");
                                setReportMessage("");
                              }}
                              className="ml-auto rounded-full px-3 py-1.5 text-xs font-bold text-[#5F2609] transition hover:bg-[#B2200F]/10 hover:text-[#B2200F]"
                            >
                              Report
                            </button>
                          </div>

                          {isCommentOpen && (
                            <div className="hive-screen border-t border-[#CA571F]/25 bg-white/90 px-4 py-4 sm:px-6">
                              {loadingComments[post.id] ? (
                                <p className="py-3 text-sm text-[#5F2609]">
                                  Loading comments...
                                </p>
                              ) : comments.length === 0 ? (
                                <p className="py-3 text-sm text-[#5F2609]">
                                  No comments yet. Be the first to comment!
                                </p>
                              ) : (
                                <div className="space-y-5">
                                  {comments.map((comment) => {
                                    const replies = Array.isArray(
                                      comment.replies
                                    )
                                      ? comment.replies
                                      : [];

                                    return (
                                      <div
                                        key={comment.id}
                                        id={`comment-${comment.id}`}
                                        data-comment-id={comment.id}
                                        className="hive-screen flex gap-4"
                                      >
                                        <UserAvatar
                                          size="h-12 w-12"
                                          icon="h-7 w-7"
                                        />

                                        <div className="min-w-0 flex-1">
                                          <div className="flex flex-wrap items-center gap-3">
                                            <span className="text-base font-bold text-[#481706]">
                                              {comment.author_display ||
                                                comment.author_name ||
                                                "Anonymous"}
                                            </span>

                                            <span className="text-sm text-[#5F2609]/60">
                                              {timeAgo(comment.created_at)}
                                            </span>
                                          </div>

                                          <p className="mt-2 whitespace-pre-wrap break-words text-base leading-relaxed text-[#481706]">
                                            {comment.text ||
                                              comment.content ||
                                              comment.comment ||
                                              ""}
                                          </p>

                                          {/* REPLY BUTTON (public visitors can reply too) */}
                                          <div className="mt-3 flex items-center gap-6">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setReplyToCommentId(
                                                  replyToCommentId ===
                                                    comment.id
                                                    ? null
                                                    : comment.id
                                                );
                                                setReplyDraft("");
                                              }}
                                              className="flex items-center gap-1.5 text-sm font-bold text-[#CA571F] transition hover:translate-x-1 hover:text-[#B2200F]"
                                            >
                                              <CommentIcon />
                                              Reply
                                            </button>
                                          </div>

                                          {/* REPLY INPUT */}
                                          {replyToCommentId === comment.id && (
                                            <div className="hive-screen mt-3 border-l-2 border-[#EFAD32] pl-4">
                                              <p className="mb-2 text-sm font-semibold text-[#CA571F]">
                                                Reply to{" "}
                                                {comment.author_display ||
                                                  comment.author_name ||
                                                  "Anonymous"}
                                              </p>

                                              <div className="flex items-center gap-2">
                                                <input
                                                  type="text"
                                                  value={replyDraft}
                                                  onChange={(event) =>
                                                    setReplyDraft(
                                                      event.target.value
                                                    )
                                                  }
                                                  onKeyDown={(event) => {
                                                    if (
                                                      event.key === "Enter" &&
                                                      !sendingReply
                                                    ) {
                                                      submitReply(
                                                        post.id,
                                                        comment.id
                                                      );
                                                    }
                                                  }}
                                                  placeholder="Write a reply..."
                                                  aria-label="Write a reply"
                                                  className={chatInputCls}
                                                />

                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    submitReply(
                                                      post.id,
                                                      comment.id
                                                    )
                                                  }
                                                  disabled={
                                                    sendingReply ||
                                                    !replyDraft.trim()
                                                  }
                                                  aria-label="Send reply"
                                                  className={sendBtnCls}
                                                >
                                                  <SendIcon />
                                                </button>
                                              </div>

                                              <p className="mt-3 text-sm text-[#5F2609]/70">
                                                Replies will appear underneath
                                                the original comment.
                                              </p>
                                            </div>
                                          )}

                                          {/* EXISTING REPLIES */}
                                          {replies.length > 0 && (
                                            <div className="mt-4 space-y-4 border-l-2 border-[#EFAD32] pl-4">
                                              {replies.map((reply) => (
                                                <div
                                                  key={reply.id}
                                                  id={`comment-${reply.id}`}
                                                  data-comment-id={reply.id}
                                                  className="hive-screen flex gap-3"
                                                >
                                                  <UserAvatar
                                                    size="h-9 w-9"
                                                    icon="h-5 w-5"
                                                  />

                                                  <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                      <span className="text-sm font-bold text-[#481706]">
                                                        {reply.author_display ||
                                                          reply.author_name ||
                                                          "Anonymous"}
                                                      </span>

                                                      <span className="text-xs text-[#5F2609]/60">
                                                        {timeAgo(
                                                          reply.created_at
                                                        )}
                                                      </span>
                                                    </div>

                                                    <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#5F2609]">
                                                      {reply.text ||
                                                        reply.content ||
                                                        reply.comment ||
                                                        ""}
                                                    </p>
                                                  </div>
                                                </div>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              {/* NEW COMMENT INPUT (public visitors can comment too) */}
                              <div className="mt-5 flex items-center gap-3 border-t border-[#EFD8A5] pt-4">
                                <UserAvatar size="h-9 w-9" icon="h-5 w-5" />

                                <input
                                  type="text"
                                  value={commentDraft}
                                  onChange={(event) =>
                                    setCommentDraft(event.target.value)
                                  }
                                  onKeyDown={(event) => {
                                    if (
                                      event.key === "Enter" &&
                                      !sendingComment
                                    ) {
                                      submitComment(post.id);
                                    }
                                  }}
                                  placeholder="Write a comment..."
                                  aria-label="Write a comment"
                                  className={chatInputCls}
                                />

                                <button
                                  type="button"
                                  onClick={() => submitComment(post.id)}
                                  disabled={
                                    sendingComment || !commentDraft.trim()
                                  }
                                  aria-label="Send comment"
                                  className={sendBtnCls}
                                >
                                  <SendIcon />
                                </button>
                              </div>
                            </div>
                          )}
                        </article>
                      </Reveal>
                    );
                  })
                )}
              </div>

              {/* NEW POST BUTTON (under the feed) */}
              <div className="mt-6 flex justify-center border-t-2 border-dashed border-[#EFAD32]/60 pt-5">
                {isPublic ? (
                  <button
                    type="button"
                    onClick={() =>
                      window.dispatchEvent(new Event("hive:open-public-login"))
                    }
                    className={`f-head relative h-12 overflow-hidden rounded-full border-2 border-white bg-gradient-to-b from-[#EFAD32] to-[#CA571F] px-10 text-base uppercase tracking-wide text-white shadow-[0_5px_0_#481706] hive-shine ${POP}`}
                  >
                    Join The Community 
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={openNewPost}
                    className={`f-head relative h-12 overflow-hidden rounded-full border-2 border-white bg-gradient-to-b from-[#EFAD32] to-[#CA571F] px-10 text-base uppercase tracking-wide text-white shadow-[0_5px_0_#481706] hive-shine ${POP}`}
                  >
                    + New Post
                  </button>
                )}
              </div>
            </div>
          </Reveal>

          {/* RIGHT: FEEDBACK + NEWS */}
          <aside className="min-w-0 space-y-5">
            {/* Game feedback */}
            <Reveal variant="right" delay={80}>
              <div
                className={`rounded-2xl border-4 border-white bg-gradient-to-b from-[#FFF8E6] to-[#EFD8A5] p-4 shadow-[0_8px_0_rgba(72,23,6,0.25)] ${POP_SOFT}`}
              >
                <div className="flex justify-center">
                  <span className="f-head rounded-full border-2 border-[#F7CA60] bg-gradient-to-r from-[#B2200F] to-[#CA571F] px-10 py-1.5 text-lg text-white shadow">
                    Game Feedback
                  </span>
                </div>

                {/* EXISTING FEEDBACK LIST */}
                <div className="mt-3 max-h-[200px] space-y-2 overflow-y-auto pr-1">
                  {feedbackLoading && (
                    <p className="py-2 text-center text-xs text-[#5F2609]">
                      Loading feedback...
                    </p>
                  )}

                  {!feedbackLoading && feedbackItems.length === 0 && (
                    <p className="py-2 text-center text-xs text-[#5F2609]">
                      No feedback yet. Be the first to share!
                    </p>
                  )}

                  {feedbackItems.map((item) => (
                    <div
                      key={item.id}
                      className="hive-screen flex items-start justify-between gap-2 rounded-xl bg-white/70 px-3 py-2 transition-all duration-300 hover:translate-x-1 hover:bg-white"
                    >
                      <p className="min-w-0 flex-1 break-words text-xs leading-relaxed text-[#481706]">
                        {item.text}
                      </p>

                      <div
                        className="flex shrink-0 items-center gap-0.5 whitespace-nowrap"
                        aria-label={`${item.stars || 0} out of 5 stars`}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <span
                            key={star}
                            className={`text-xs ${
                              item.stars != null && star <= item.stars
                                ? "text-[#E28D26]"
                                : "text-[#EFD8A5]"
                            }`}
                          >
                            ★
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}

                  {feedbackError && (
                    <p className="py-2 text-center text-xs text-[#B2200F]">
                      {feedbackError}
                    </p>
                  )}
                </div>

                {/* GIVE FEEDBACK + CLICKABLE RATING */}
                <div className="mt-3 rounded-2xl bg-white px-3 py-3 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="f-head shrink-0 text-sm text-[#B2200F]">
                      Give Feedback
                    </span>

                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setSelectedRating(star)}
                          aria-label={`Rate ${star} out of 5 stars`}
                          aria-pressed={selectedRating === star}
                          className="text-xl leading-none transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-125 active:scale-90"
                        >
                          <span
                            className={
                              star <= selectedRating
                                ? "text-[#E28D26]"
                                : "text-[#EFD8A5]"
                            }
                          >
                            ★
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    <input
                      type="text"
                      value={feedbackText}
                      onChange={(event) =>
                        setFeedbackText(event.target.value)
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Enter") submitFeedback();
                      }}
                      placeholder="Send feedback..."
                      aria-label="Send game feedback"
                      className="h-9 min-w-0 flex-1 rounded-full border border-[#EFAD32] bg-[#FFF8E6] px-3 text-xs text-[#481706] outline-none placeholder:text-[#5F2609]/50 focus:border-[#B2200F]"
                    />

                    <button
                      type="button"
                      onClick={submitFeedback}
                      disabled={
                        feedbackSubmitting ||
                        !feedbackText.trim() ||
                        selectedRating === 0
                      }
                      aria-label="Send feedback"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#CA571F] to-[#B2200F] text-white transition hover:scale-110 active:scale-90 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
                    >
                      <SendIcon />
                    </button>
                  </div>

                  {feedbackError && (
                    <p className="mt-2 text-xs text-[#B2200F]">
                      {feedbackError}
                    </p>
                  )}
                </div>
              </div>
            </Reveal>

            {/* News cards: image + Learn More open the GMA article in a new tab */}
            {newsItems.map((item, i) => (
              <Reveal key={item.id} variant="right" delay={160 + i * 100}>
                <div
                  className={`group overflow-hidden rounded-2xl border-4 border-white bg-white p-4 text-center shadow-[0_8px_0_rgba(72,23,6,0.2)] hover:-rotate-1 ${POP_SOFT}`}
                >
                  <NewsThumb item={item} />

                  <h4 className="f-head mt-4 text-lg leading-tight text-[#481706]">
                    {item.title}
                  </h4>

                  <p className="mt-3 text-xs leading-snug text-[#5F2609]">
                    <span className="font-bold">{item.date}</span> ...{" "}
                    {item.snippet}
                  </p>

                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`f-head mx-auto mt-4 inline-flex items-center gap-2 rounded-xl border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-8 py-2 text-base uppercase tracking-wide text-white shadow-[0_4px_0_rgba(72,23,6,0.4)] ${POP}`}
                  >
                    Learn More
                    <span
                      aria-hidden="true"
                      className="transition-transform duration-300 group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </a>
                </div>
              </Reveal>
            ))}
          </aside>
        </div>

        {/* ================= NEW POST MODAL (community members only) ================= */}
        {isNewPostOpen && !isPublic && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-[#481706]/70 px-4 py-6 backdrop-blur-sm">
            <div className="hive-screen relative my-auto max-h-[90vh] w-full max-w-[560px] overflow-y-auto rounded-[28px] border-4 border-white bg-gradient-to-b from-[#FFF8E6] to-[#EFD8A5] px-5 py-6 shadow-[0_24px_60px_rgba(0,0,0,0.4)] sm:px-7 sm:py-7">
              <button
                type="button"
                onClick={() => {
                  setIsNewPostOpen(false);
                  setIsCategoryOpen(false);
                  setErrorMessage("");
                }}
                aria-label="Close new post modal"
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#CA571F] to-[#B2200F] text-2xl leading-none text-white shadow-md transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:rotate-90 hover:scale-110"
              >
                ×
              </button>

              <div className="text-center">
                <h3 className="f-head text-4xl uppercase tracking-wide text-[#B2200F] sm:text-[2.6rem]">
                  New Post
                </h3>
                <div className="mx-auto mt-2 h-1.5 w-20 rounded-full bg-[#EFAD32]" />
              </div>

              <div className="mt-7 space-y-5">
                <div>
                  <label className={labelCls}>Caption</label>

                  <input
                    type="text"
                    value={postTitle}
                    onChange={(event) => setPostTitle(event.target.value)}
                    maxLength={200}
                    placeholder="Enter your post title"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Content</label>

                  <textarea
                    rows={4}
                    value={postContent}
                    onChange={(event) => setPostContent(event.target.value)}
                    placeholder="Share your thoughts..."
                    className="w-full rounded-[14px] border-2 border-[#EFAD32] bg-white px-4 py-3 text-sm font-medium text-[#481706] outline-none shadow-sm transition focus:border-[#B2200F] focus:ring-2 focus:ring-[#F7CA60]"
                  />
                </div>

                <div>
                  <label className={labelCls}>Photo / Video</label>

                  <input
                    id="community-post-media"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
                    multiple
                    onChange={handleMediaChange}
                    className="hidden"
                  />

                  <label
                    htmlFor="community-post-media"
                    className="flex h-12 w-full cursor-pointer items-center gap-3 rounded-[14px] border-2 border-dashed border-[#CA571F] bg-[#FFF8E6] px-4 text-sm font-semibold text-[#5F2609] transition-all duration-300 hover:scale-[1.02] hover:bg-[#F7CA60]/50"
                  >
                    <span className="text-lg">🖼️</span>
                    <span>Add a Photo / Video</span>
                  </label>

                  {mediaPreviews.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      {mediaPreviews.map((media, index) => (
                        <div
                          key={`${media.name}-${index}`}
                          className="hive-screen overflow-hidden rounded-xl border-2 border-[#EFAD32] bg-white"
                        >
                          {media.type.startsWith("video/") ? (
                            <video
                              src={media.url}
                              controls
                              className="h-32 w-full object-cover"
                            />
                          ) : (
                            <img
                              src={media.url}
                              alt={media.name}
                              className="h-32 w-full object-cover"
                            />
                          )}

                          <p className="truncate px-2 py-1 text-xs text-[#5F2609]">
                            {media.name}
                          </p>

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedMedia((current) =>
                                current.filter((_, i) => i !== index)
                              );

                              setMediaPreviews((current) => {
                                URL.revokeObjectURL(current[index].url);
                                return current.filter((_, i) => i !== index);
                              });
                            }}
                            className="w-full border-t border-[#EFAD32] py-1 text-xs font-bold text-[#B2200F] hover:bg-[#B2200F]/10"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <p className="mt-2 text-xs text-[#5F2609]/80">
                    Up to 4 files. Images: 10 MB max each. Videos: 50 MB max
                    each.
                  </p>
                </div>

                <div className="relative">
                  <label className={labelCls}>Category</label>

                  <button
                    type="button"
                    onClick={() => setIsCategoryOpen((value) => !value)}
                    className="flex h-12 w-full items-center justify-between rounded-[14px] border-2 border-[#CA571F] bg-gradient-to-b from-[#F7CA60] to-[#EFAD32] px-4 text-sm font-bold text-[#481706] shadow-[0_6px_12px_rgba(72,23,6,0.2)] transition-transform duration-300 hover:scale-[1.02]"
                  >
                    <span>
                      {selectedCategory === "Category"
                        ? "Select category"
                        : selectedCategory}
                    </span>
                    <span
                      className={`text-sm leading-none transition-transform duration-300 ${
                        isCategoryOpen ? "rotate-180" : ""
                      }`}
                    >
                      ▼
                    </span>
                  </button>

                  {isCategoryOpen && (
                    <div className="hive-screen absolute left-0 right-0 top-[78px] z-10 overflow-hidden rounded-[14px] border-2 border-[#EFAD32] bg-white shadow-[0_16px_28px_rgba(72,23,6,0.25)]">
                      <div className="grid grid-cols-2 divide-x divide-[#EFD8A5]">
                        <div className="p-3">
                          {["Awareness", "Prevention", "Support"].map(
                            (category) => (
                              <button
                                key={category}
                                type="button"
                                onClick={() => {
                                  setSelectedCategory(category);
                                  setIsCategoryOpen(false);
                                }}
                                className="block w-full rounded-lg px-3 py-2 text-left text-sm font-bold text-[#481706] transition-all duration-200 hover:translate-x-1 hover:bg-[#F7CA60]/50"
                              >
                                {category}
                              </button>
                            )
                          )}
                        </div>

                        <div className="p-3">
                          {["Testing", "General", "Others"].map(
                            (category) => (
                              <button
                                key={category}
                                type="button"
                                onClick={() => {
                                  setSelectedCategory(category);
                                  setIsCategoryOpen(false);
                                }}
                                className="block w-full rounded-lg px-3 py-2 text-left text-sm font-bold text-[#481706] transition-all duration-200 hover:translate-x-1 hover:bg-[#F7CA60]/50"
                              >
                                {category}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* POSTING AS: members always post under their account (no anonymous toggle) */}
                <div>
                  <label className={labelCls}>Posting as</label>

                  <input
                    type="text"
                    readOnly
                    value={postingName || "Community Member"}
                    aria-label="You are posting under your account name"
                    className={`${inputCls} cursor-not-allowed opacity-80`}
                  />
                </div>

                {errorMessage && (
                  <p
                    role="alert"
                    className="hive-screen rounded-lg border border-[#B2200F]/30 bg-[#B2200F]/10 p-3 text-sm font-semibold text-[#B2200F]"
                  >
                    {errorMessage}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handlePublishPost}
                  disabled={isSubmitting}
                  className={`f-head mx-auto flex h-12 min-w-[200px] items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-6 text-lg uppercase tracking-wide text-white shadow-[0_5px_0_#481706] disabled:cursor-not-allowed disabled:opacity-60 ${POP}`}
                >
                  {isSubmitting ? "Publishing..." : "Public Post"}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ================= REPORT POST MODAL ================= */}
      {reportingPost && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#481706]/70 px-4 py-6 backdrop-blur-sm">
          <div className="hive-screen w-full max-w-[480px] rounded-2xl border-4 border-white bg-gradient-to-b from-white to-[#FFF8E6] p-6 shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <h3 className="f-head text-3xl text-[#B2200F]">Report Post</h3>

              {!isPublic && (
                <button
                  type="button"
                  onClick={() => setReportingPost(null)}
                  aria-label="Close report modal"
                  className="text-2xl text-[#5F2609] transition-transform duration-300 hover:rotate-90 hover:text-[#B2200F]"
                >
                  ×
                </button>
              )}
            </div>

            <p className="mt-3 text-sm text-[#5F2609]">
              Report "{reportingPost.title}" if it violates the community
              guidelines.
            </p>

            <label className="mt-5 block text-sm font-bold text-[#B2200F]">
              Reason for reporting
            </label>

            <select
              value={reportReason}
              onChange={(event) => setReportReason(event.target.value)}
              className="mt-2 w-full rounded-lg border-2 border-[#EFAD32] bg-white p-3 text-sm text-[#481706] outline-none focus:border-[#B2200F]"
            >
              <option value="inappropriate">Inappropriate content</option>
              <option value="spam">Spam</option>
              <option value="harassment">Harassment or bullying</option>
              <option value="misinformation">Misinformation</option>
              <option value="privacy">Privacy concern</option>
              <option value="other">Others:</option>
            </select>

            <label className="mt-4 block text-sm font-bold text-[#B2200F]">
              Additional details (optional)
            </label>

            <textarea
              value={reportDetails}
              onChange={(event) => setReportDetails(event.target.value)}
              maxLength={2000}
              rows={4}
              placeholder="Tell us more about your concern..."
              className="mt-2 w-full rounded-lg border-2 border-[#EFAD32] p-3 text-sm text-[#481706] outline-none focus:border-[#B2200F]"
            />

            {reportMessage && (
              <p
                role="status"
                className="mt-3 text-sm font-semibold text-[#B2200F]"
              >
                {reportMessage}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReportingPost(null)}
                className={`rounded-full border-2 border-[#EFAD32] px-5 py-2 text-sm font-bold text-[#5F2609] hover:bg-[#F7CA60]/40 ${POP}`}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={submitPostReport}
                disabled={sendingReport}
                className={`f-head rounded-full bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-5 py-2 text-base text-white shadow-[0_3px_0_rgba(72,23,6,0.35)] disabled:cursor-not-allowed disabled:opacity-60 ${POP}`}
              >
                {sendingReport ? "Submitting..." : "Submit Report"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= REQUEST DATA FROM DOH MODAL ================= */}
      <RequestDataModal
        isOpen={isDataRequestOpen}
        onClose={() => setIsDataRequestOpen(false)}
      />

      {/* ================= POST DETAIL MODAL =================
          canComment: public visitors may comment / reply, even though
          isPublic is true (isPublic still blocks liking and hiding).
          canHide: true ONLY when the logged-in member owns this post.
          NOTE: PostDetailModal must use `canComment` (not `isPublic`) to
          decide whether to show the comment + reply inputs. */}
      {viewingPost && (
        <PostDetailModal
          post={viewingPost}
          style={categoryStyles[viewingPost.category] || categoryStyles.Others}
          authorName={viewingPost.author_display || "Community Member"}
          timeAgo={timeAgo}
          isPublic={false}
          canComment
          canHide={canHidePost(viewingPost)}
          onHide={() => hideMyPost(viewingPost)}
          isLiked={Boolean(viewingPost.user_reacted)}
          likeCount={viewingPost.likes_count || 0}
          onLike={handleModalLike}
          onReport={() => {
            setReportingPost(viewingPost);
            setReportReason("inappropriate");
            setReportDetails("");
            setReportMessage("");
          }}
          onClose={closePost}
          comments={commentsByPost[viewingPost.id] || []}
          loadingComments={Boolean(loadingComments[viewingPost.id])}
          commentDraft={commentDraft}
          setCommentDraft={setCommentDraft}
          sendingComment={sendingComment}
          onSubmitComment={submitComment}
          replyToCommentId={replyToCommentId}
          setReplyToCommentId={setReplyToCommentId}
          replyDraft={replyDraft}
          setReplyDraft={setReplyDraft}
          sendingReply={sendingReply}
          onSubmitReply={submitReply}
        />
      )}

      {/* Error toast while the post pop-up is open (the feed error is hidden behind it) */}
      {viewingPost && errorMessage && (
        <div
          role="alert"
          className="hive-screen fixed bottom-6 left-1/2 z-[90] w-[92%] max-w-[480px] -translate-x-1/2 rounded-xl border-2 border-white bg-[#B2200F] px-4 py-3 text-center text-sm font-semibold text-white shadow-xl"
        >
          {errorMessage}
        </div>
      )}

      <PublicFooter />
    </div>
  );
}

export default Community;