import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import submissionService from "../../services/admin/submissionService.js";
import logoBg from "../../assets/new_logo.png";
import newChar from "../../assets/new_char.png";
import upperImage from "../../assets/upper_image.jpg";
import clinicImage from "../../assets/S3.jpg"; // 3rd section collage
import schoolImage from "../../assets/overview1.jpg"; // 3rd section collage
import fourthSectionBg from "../../assets/N2.jpg"; // 4th section background
import sixthSectionBg from "../../assets/overview2.jpg"; // 6th section background
import gameplayIcon from "../../assets/3d game.png";
import assessmentIcon from "../../assets/AI assessment.png";
import scenarioIcon from "../../assets/scenario.png";
import playerIcon from "../../assets/player.png";

/* NEW assets */
import houseOverview from "../../assets/house_overview1.png"; // 1st section video poster (shown while the video loads)
import heroVideo from "../../assets/web_landingvid.mp4"; // 1st section background video (30s, loops, has music)
import hivLogo from "../../assets/real_HIV_logo.png"; // floating HIV logo
import virusImg from "../../assets/learn-virus.png"; // floating virus
import house2 from "../../assets/H1.jpg"; // 3rd section background
import hiNew from "../../assets/group_image.png"; // 4th section character
import groupPhone from "../../assets/hi_new.png"; // 4th section character
import PublicFooter from "../../components/public/PublicFooter";
/*
  HIVe PALETTE
  #481706 dark maroon brown   #5F2609 deep reddish brown
  #B2200F crimson red         #CA571F burnt orange
  #E28D26 amber orange        #EFAD32 golden yellow
  #F7CA60 soft pastel yellow  #EFD8A5 light cream

  GAME FONTS (same as the navbar)
  Lilita One -> headings (class f-head)   Fredoka -> body (class f-body)

  LESS YELLOW: the hero, 2nd, 3rd and 5th sections now use white / soft cream
  overlays instead of yellow ones. The golden card in the 6th section is kept
  on purpose (it is the brand card).

  LANDING PAGE MUSIC: the on / off button lives in the NAVBAR (PublicNavbar.jsx).
  DEFAULT = MUSIC ON. This page owns all of the music logic. The navbar button
  only talks to this page with these window events:
    hive:hero-music-toggle   navbar -> page   (turn music on / off)
    hive:hero-music-request  navbar -> page   (tell me the current state)
    hive:hero-music-state    page -> navbar   ({ detail: { on: true | false } })
*/

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Lilita+One&display=swap');";

const PAGE_CSS = `
.f-head{font-family:'Lilita One','Fredoka',cursive;letter-spacing:.02em}
.f-body{font-family:'Fredoka',system-ui,sans-serif}

/* clamp long community post text */
.clamp-2{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}

/* scroll reveal: animates IN when visible and OUT when it leaves */
.reveal{opacity:0;transition:opacity .7s ease,transform .7s cubic-bezier(.22,1,.36,1)}
.reveal-up{transform:translateY(48px)}
.reveal-left{transform:translateX(-64px)}
.reveal-right{transform:translateX(64px)}
.reveal-zoom{transform:scale(.88)}
.reveal-tilt{transform:translateX(90px) translateY(30px) rotate(10deg) scale(.88)}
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
@keyframes hive-screen{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}
.hive-screen{animation:hive-screen .45s both cubic-bezier(.22,1,.36,1)}
@keyframes hive-ping{0%{transform:scale(1);opacity:.7}80%,100%{transform:scale(2.4);opacity:0}}
.hive-ping{animation:hive-ping 2s cubic-bezier(0,0,.2,1) infinite}
@keyframes hive-glow{0%,100%{opacity:.55;transform:scale(1)}50%{opacity:.9;transform:scale(1.08)}}
.hive-glow{animation:hive-glow 5s ease-in-out infinite}

/* characters sway but stay glued to the bottom edge of the section */
@keyframes hive-sway{0%,100%{transform:rotate(-1.4deg) scaleY(1)}50%{transform:rotate(1.4deg) scaleY(1.015)}}
.hive-sway{transform-origin:50% 100%;animation:hive-sway 6s ease-in-out infinite}

/* floating viruses / HIV logo */
@keyframes hive-drift{
  0%,100%{transform:translate3d(0,0,0) rotate(var(--r,0deg))}
  25%{transform:translate3d(14px,-18px,0) rotate(calc(var(--r,0deg) + 9deg))}
  50%{transform:translate3d(-8px,-30px,0) rotate(calc(var(--r,0deg) - 7deg))}
  75%{transform:translate3d(-16px,-10px,0) rotate(calc(var(--r,0deg) + 5deg))}
}
.hive-drift{animation:hive-drift 9s ease-in-out infinite}
@keyframes hive-bob{0%,100%{transform:translateY(0) scale(1) rotate(var(--r,0deg))}50%{transform:translateY(-22px) scale(1.07) rotate(var(--r,0deg))}}
.hive-bob{animation:hive-bob 6s ease-in-out infinite}
@keyframes hive-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
.hive-spin{animation:hive-spin 28s linear infinite}

/* shiny sweep across buttons */
@keyframes hive-shine{0%,55%{left:-80%}100%{left:140%}}
.btn-shine{position:relative;overflow:hidden}
.btn-shine::after{content:"";position:absolute;top:0;left:-80%;width:45%;height:100%;pointer-events:none;
  background:linear-gradient(120deg,transparent,rgba(255,255,255,.65),transparent);
  transform:skewX(-20deg);animation:hive-shine 3.6s ease-in-out infinite}

/* pulsing glow ring for the main call to action */
@keyframes hive-ring{
  0%,100%{box-shadow:0 8px 0 rgba(72,23,6,.45),0 0 0 0 rgba(239,173,50,.65)}
  60%{box-shadow:0 8px 0 rgba(72,23,6,.45),0 0 0 16px rgba(239,173,50,0)}
}
.hive-ring{animation:hive-ring 2.4s ease-out infinite}

/* frosted glass */
.glass{
  background:linear-gradient(135deg,rgba(255,255,255,.62),rgba(255,255,255,.2));
  -webkit-backdrop-filter:blur(18px) saturate(170%);
  backdrop-filter:blur(18px) saturate(170%);
  border:1.5px solid rgba(255,255,255,.75);
  box-shadow:0 12px 40px rgba(72,23,6,.18),inset 0 1px 0 rgba(255,255,255,.95);
}

/* thin scrollbar for the feedback list */
.feed-scroll{scrollbar-width:thin;scrollbar-color:#CA571F #FFF1D0;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.feed-scroll::-webkit-scrollbar{width:8px}
.feed-scroll::-webkit-scrollbar-track{background:#FFF1D0;border-radius:999px}
.feed-scroll::-webkit-scrollbar-thumb{background:#CA571F;border-radius:999px}
.feed-scroll::-webkit-scrollbar-thumb:hover{background:#B2200F}

@media (prefers-reduced-motion:reduce){
  .reveal{opacity:1;transform:none;transition:none}
  .hive-float,.hive-float-sm,.hive-rise,.hive-pulse,.hive-screen,.hive-ping,.hive-glow,
  .hive-sway,.hive-drift,.hive-bob,.hive-spin,.hive-ring{animation:none}
  .btn-shine::after{animation:none;display:none}
}
`;

/* springy pop in / pop out on hover + press (works with skew/rotate too) */
const POP =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95";
const POP_SOFT =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-[1.03] active:scale-[0.98]";

/* honeycomb pattern for the 6th section card */
const HEX_BG = `url("data:image/svg+xml,%3Csvg width='28' height='49' viewBox='0 0 28 49' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.35' fill-rule='nonzero'%3E%3Cpath d='M13.99 9.25l13 7.5v15l-13 7.5L1 31.75v-15l12.99-7.5zM3 17.9v12.7l10.99 6.34 11-6.35V17.9l-11-6.34L3 17.9zM0 15l12.98-7.5V0h-2v6.35L0 12.69v2.3zm0 18.5L12.98 41v8h-2v-6.85L0 35.81v-2.3zM15 0v7.5L27.99 15H28v-2.31h-.01L17 6.35V0h-2zm0 49v-8l12.99-7.5H28v2.31h-.01L17 42.15V49h-2z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`;

/* ================================================================ */
/* COMMUNITY POSTS (4th section) - real data from the database      */
/* ================================================================ */
const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
const COMMUNITY_POSTS_URL = `${API_BASE}/public_hive/community-posts/`;

/* same category colors as the Community page */
const postTones = {
  Awareness: {
    tone: "from-[#FFF8E6] to-[#EFD8A5]",
    accent: "bg-[#B2200F]",
    badge: "from-[#B2200F] to-[#CA571F]",
  },
  Prevention: {
    tone: "from-[#FFF4D6] to-[#F7CA60]/60",
    accent: "bg-[#CA571F]",
    badge: "from-[#CA571F] to-[#B2200F]",
  },
  Support: {
    tone: "from-white to-[#EFD8A5]",
    accent: "bg-[#5F2609]",
    badge: "from-[#5F2609] to-[#481706]",
  },
  Testing: {
    tone: "from-[#FFF1DC] to-[#EFAD32]/40",
    accent: "bg-[#E28D26]",
    badge: "from-[#E28D26] to-[#CA571F]",
  },
  General: {
    tone: "from-[#FFFBEA] to-[#F7CA60]/50",
    accent: "bg-[#EFAD32]",
    badge: "from-[#EFAD32] to-[#E28D26]",
  },
  Others: {
    tone: "from-white to-[#EFD8A5]/70",
    accent: "bg-[#481706]",
    badge: "from-[#481706] to-[#5F2609]",
  },
};

const MAX_HOME_POSTS = 4;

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

/* Reveal: fades/slides in when scrolled into view and back out when it leaves */
function Reveal({ children, className = "", variant = "up", delay = 0 }) {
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
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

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

/*
  FloatField: a layer of floating virus / HIV-logo images.
  - purely decorative (pointer-events-none, aria-hidden)
  - sizes use Tailwind breakpoints so it scales on phones, tablets and desktops
  - `cls` lets each item hide on small screens or get blur / opacity for depth
*/
function FloatField({ items }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5] overflow-hidden"
    >
      {items.map((it, i) => (
        <img
          key={i}
          src={it.src}
          alt=""
          loading="lazy"
          draggable="false"
          className={`absolute select-none object-contain ${it.pos} ${it.size} ${it.anim} ${it.cls || ""}`}
          style={{
            animationDuration: it.dur,
            animationDelay: it.delay || "0s",
            "--r": it.rot || "0deg",
          }}
        />
      ))}
    </div>
  );
}

const SHADOW = "drop-shadow-[0_10px_14px_rgba(72,23,6,0.35)]";
const SHADOW_SM = "drop-shadow-[0_5px_7px_rgba(72,23,6,0.3)]";

/* ---- floating decorations per section ---- */
const heroFloat = [
  /* big ones */
  { src: hivLogo, pos: "right-[5%] top-[12%]", size: "w-16 sm:w-24 lg:w-32 xl:w-40", anim: "hive-bob", dur: "6s", cls: SHADOW },
  { src: virusImg, pos: "left-[3%] top-[11%]", size: "w-10 sm:w-14 lg:w-20", anim: "hive-drift", dur: "10s", delay: "0.5s", rot: "-12deg", cls: SHADOW },
  { src: virusImg, pos: "left-[46%] top-[7%]", size: "w-8 sm:w-12 lg:w-16", anim: "hive-spin", dur: "26s", cls: "opacity-80" },
  { src: hivLogo, pos: "left-[6%] bottom-[9%]", size: "w-12 sm:w-16 lg:w-24", anim: "hive-bob", dur: "7.5s", delay: "1.2s", cls: `hidden sm:block ${SHADOW}` },
  { src: virusImg, pos: "right-[3%] bottom-[34%]", size: "w-10 sm:w-14 lg:w-24", anim: "hive-drift", dur: "12s", delay: "2s", rot: "15deg", cls: SHADOW },
  { src: virusImg, pos: "right-[34%] bottom-[12%]", size: "w-14 lg:w-20", anim: "hive-drift", dur: "11s", delay: "1s", cls: "hidden lg:block blur-[1.5px]" },
  { src: virusImg, pos: "left-[30%] bottom-[6%]", size: "w-10 lg:w-14", anim: "hive-bob", dur: "8s", delay: "0.8s", cls: "hidden md:block blur-[2px] opacity-70" },

  /* lots of little HIV logos + viruses scattered around */
  { src: virusImg, pos: "left-[17%] top-[6%]", size: "w-5 sm:w-7 lg:w-9", anim: "hive-drift", dur: "8s", delay: "0.3s", rot: "10deg", cls: `opacity-90 ${SHADOW_SM}` },
  { src: hivLogo, pos: "left-[26%] top-[4%]", size: "w-6 sm:w-8 lg:w-11", anim: "hive-bob", dur: "5.5s", delay: "0.9s", cls: SHADOW_SM },
  { src: virusImg, pos: "right-[24%] top-[5%]", size: "w-5 sm:w-7 lg:w-9", anim: "hive-spin", dur: "22s", cls: "opacity-80" },
  { src: hivLogo, pos: "right-[17%] top-[30%]", size: "w-6 sm:w-8 lg:w-10", anim: "hive-drift", dur: "9s", delay: "1.4s", rot: "-8deg", cls: `hidden sm:block ${SHADOW_SM}` },
  { src: virusImg, pos: "left-[2%] top-[42%]", size: "w-5 sm:w-7 lg:w-10", anim: "hive-bob", dur: "7s", delay: "0.6s", cls: `opacity-90 ${SHADOW_SM}` },
  { src: hivLogo, pos: "left-[14%] top-[56%]", size: "w-6 lg:w-9", anim: "hive-drift", dur: "10s", delay: "2.2s", rot: "12deg", cls: "hidden md:block opacity-80" },
  { src: virusImg, pos: "left-[40%] bottom-[24%]", size: "w-5 lg:w-8", anim: "hive-bob", dur: "6.5s", delay: "1.8s", cls: "hidden md:block blur-[1px] opacity-70" },
  { src: hivLogo, pos: "right-[9%] bottom-[8%]", size: "w-6 sm:w-8 lg:w-12", anim: "hive-bob", dur: "7s", delay: "0.4s", cls: SHADOW_SM },
  { src: virusImg, pos: "right-[46%] top-[28%]", size: "w-5 lg:w-8", anim: "hive-drift", dur: "11s", delay: "1.1s", rot: "6deg", cls: "hidden lg:block opacity-70 blur-[1px]" },
  { src: virusImg, pos: "right-[1%] top-[52%]", size: "w-5 sm:w-7 lg:w-9", anim: "hive-spin", dur: "24s", cls: "opacity-80" },
  { src: hivLogo, pos: "left-[22%] bottom-[30%]", size: "w-5 lg:w-8", anim: "hive-drift", dur: "9.5s", delay: "0.7s", rot: "-10deg", cls: "hidden sm:block opacity-80" },
  { src: virusImg, pos: "left-[10%] bottom-[2%]", size: "w-5 sm:w-6 lg:w-8", anim: "hive-bob", dur: "6s", delay: "1.5s", cls: "opacity-80" },
];

const playFloat = [
  { src: virusImg, pos: "left-[3%] top-[8%]", size: "w-12 sm:w-20 lg:w-28", anim: "hive-drift", dur: "11s", rot: "-10deg", cls: "opacity-90" },
  { src: hivLogo, pos: "right-[4%] top-[6%]", size: "w-14 sm:w-20 lg:w-28", anim: "hive-bob", dur: "7s", delay: "1s", cls: "opacity-90" },
  { src: virusImg, pos: "left-[6%] bottom-[7%]", size: "w-10 sm:w-16 lg:w-24", anim: "hive-bob", dur: "8s", delay: "0.6s", cls: "opacity-80" },
  { src: hivLogo, pos: "right-[7%] bottom-[8%]", size: "w-10 sm:w-14 lg:w-20", anim: "hive-drift", dur: "10s", delay: "1.6s", rot: "12deg", cls: "opacity-80" },
  { src: virusImg, pos: "left-[48%] top-[3%]", size: "w-8 lg:w-14", anim: "hive-spin", dur: "30s", cls: "hidden sm:block opacity-60 blur-[1px]" },
];

const aboutFloat = [
  { src: virusImg, pos: "right-[2%] top-[4%]", size: "w-12 sm:w-20 lg:w-28", anim: "hive-drift", dur: "11s", rot: "10deg", cls: SHADOW },
  { src: hivLogo, pos: "left-[2%] bottom-[4%]", size: "w-12 sm:w-20 lg:w-28", anim: "hive-bob", dur: "7s", delay: "0.8s", cls: SHADOW },
  { src: virusImg, pos: "left-[45%] bottom-[3%]", size: "w-8 lg:w-14", anim: "hive-spin", dur: "28s", cls: "hidden md:block opacity-70" },
];

const communityFloat = [
  { src: virusImg, pos: "left-[3%] top-[5%]", size: "w-10 sm:w-16 lg:w-24", anim: "hive-drift", dur: "10s", rot: "-8deg", cls: "opacity-90" },
  { src: hivLogo, pos: "right-[4%] top-[6%]", size: "w-12 sm:w-20 lg:w-28", anim: "hive-bob", dur: "7s", delay: "0.5s", cls: "opacity-95" },
  { src: virusImg, pos: "left-[40%] bottom-[22%]", size: "w-8 lg:w-14", anim: "hive-spin", dur: "30s", cls: "hidden md:block opacity-60 blur-[1px]" },
];

const resourceFloat = [
  { src: virusImg, pos: "left-[1%] top-[5%]", size: "w-10 sm:w-14 lg:w-16", anim: "hive-drift", dur: "11s", rot: "-10deg", cls: "opacity-70" },
  { src: hivLogo, pos: "right-[1%] bottom-[4%]", size: "w-10 sm:w-14 lg:w-20", anim: "hive-bob", dur: "7s", cls: "opacity-70" },
];

const supportFloat = [
  { src: virusImg, pos: "left-[1%] top-[3%]", size: "w-10 sm:w-16 lg:w-24", anim: "hive-drift", dur: "10s", rot: "-12deg", cls: "opacity-90" },
  { src: hivLogo, pos: "right-[1%] top-[4%]", size: "w-12 sm:w-20 lg:w-28", anim: "hive-bob", dur: "7s", delay: "1s", cls: "opacity-95" },
  { src: virusImg, pos: "right-[3%] bottom-[3%]", size: "w-10 sm:w-14 lg:w-20", anim: "hive-drift", dur: "12s", delay: "1.5s", rot: "14deg", cls: "opacity-80" },
  { src: hivLogo, pos: "left-[2%] bottom-[3%]", size: "w-10 sm:w-14 lg:w-20", anim: "hive-bob", dur: "8s", delay: "0.8s", cls: "opacity-80" },
  { src: virusImg, pos: "left-[48%] bottom-[1%]", size: "w-8 lg:w-14", anim: "hive-spin", dur: "30s", cls: "hidden md:block opacity-60 blur-[1px]" },
];

const features = [
  {
    title: "3D Gameplay",
    text: "Immersive 3D environments with interactive scenarios",
    icon: gameplayIcon,
    alt: "3D Gameplay icon",
    variant: "gold",
  },
  {
    title: "Scenario-Based",
    text: "Real-life scenarios to learn HIV prevention",
    icon: scenarioIcon,
    alt: "Scenario-Based icon",
    variant: "red",
  },
  {
    title: "AI Assessment",
    text: "Behavioral risk assessment powered by artificial intelligence",
    icon: assessmentIcon,
    alt: "AI Assessment icon",
    variant: "red",
  },
  {
    title: "Player",
    text: "Engage in awareness challenges and interact with NPCs to learn more about HIV prevention.",
    icon: playerIcon,
    alt: "Player icon",
    variant: "gold",
  },
];

const featureStyles = {
  gold: {
    blob: "bg-[#EFAD32]/50",
    iconBox: "bg-[#EFD8A5] ring-4 ring-[#EFAD32]",
    bar: "from-[#F7CA60] to-[#E28D26]",
  },
  red: {
    blob: "bg-[#B2200F]/30",
    iconBox: "bg-[#EFD8A5] ring-4 ring-[#CA571F]",
    bar: "from-[#CA571F] to-[#B2200F]",
  },
};

const aboutPoints = [
  "Experience a story-driven HIV awareness game where your choices shape outcomes and influence your risk level.",
  "Make decisions, interact with characters, and explore real-life scenarios in a guided narrative experience.",
  "Powered by AI, HIVe adapts to your choices to provide personalized behavioral risk insights.",
];

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  className: "h-6 w-6",
};

const resources = [
  {
    title: "HIV FACTS",
    to: "/learn",
    body: "Accurate, easy-to-understand information about HIV prevention, transmission, and common myths.",
    icon: (
      <svg {...iconProps}>
        <path d="M4 5a2 2 0 0 1 2-2h12v15H6a2 2 0 0 0-2 2V5z" />
        <path d="M6 18h12v3H6" />
      </svg>
    ),
  },
  {
    title: "SERVICES",
    body: "Explore testing, counseling, and support programs to take action and protect your well-being.",
    icon: (
      <svg {...iconProps}>
        <path d="M12 21s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z" />
      </svg>
    ),
  },
  {
    title: "TRANSPARENCY",
    to: "/public-community",
    body: "View data, reports, and insights on HIV awareness, built on openness and trust.",
    icon: (
      <svg {...iconProps}>
        <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />
      </svg>
    ),
  },
];

const platformLinks = [
  { to: "/", label: "Home" },
  { to: "/public-community", label: "Community" },
  { to: "/play", label: "Play Game" },
  { to: "/learn", label: "Learn HIV" },
  { to: "/clinics", label: "Clinic Directory" },
];

/* ---- 6th section data ---- */
const phoneTabs = [
  {
    key: "learn",
    label: "Learn",
    rows: [
      { title: "What is HIV?", sub: "Start here · 3 min read" },
      { title: "Prevention basics", sub: "Condoms, PrEP, testing" },
      { title: "Myths vs. facts", sub: "Clear, simple answers" },
    ],
  },
  {
    key: "clinics",
    label: "Clinics",
    rows: [
      { title: "Confidential testing", sub: "Quick and private" },
      { title: "Counseling", sub: "Talk to a trained provider" },
      { title: "Treatment services", sub: "Care that fits your life" },
    ],
  },
  {
    key: "support",
    label: "Support",
    rows: [
      { title: "Community posts", sub: "Real stories, no stigma" },
      { title: "Peer support", sub: "You are not alone" },
      { title: "Play the game", sub: "Learn through choices" },
    ],
  },
];

const floatingChips = [
  { text: "Confidential", pos: "left-0 top-[14%] sm:-left-10", tilt: "-6deg", delay: "0s", dot: "bg-[#B2200F]" },
  { text: "Free testing info", pos: "right-0 top-[38%] sm:-right-14", tilt: "5deg", delay: "0.8s", dot: "bg-[#CA571F]" },
  { text: "No stigma", pos: "left-2 bottom-[16%] sm:-left-12", tilt: "4deg", delay: "1.5s", dot: "bg-[#EFAD32]" },
];

const statPills = [
  { value: "24/7", label: "ACCESS" },
  { value: "100%", label: "PRIVACY FOCUSED" },
  { value: "Local", label: "SUPPORT" },
];

const tabIcons = {
  learn: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M4 5a2 2 0 0 1 2-2h12v15H6a2 2 0 0 0-2 2V5z" />
      <path d="M6 18h12v3H6" />
    </svg>
  ),
  clinics: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M12 21s-7-5-7-11a7 7 0 0 1 14 0c0 6-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  ),
  support: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M12 21s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z" />
    </svg>
  ),
};

/* Interactive phone mockup used in the 6th section */
function PhoneMockup() {
  const [tab, setTab] = useState("learn");
  const active = phoneTabs.find((t) => t.key === tab) || phoneTabs[0];

  return (
    <div className="group relative mx-auto w-[230px] sm:w-[260px] lg:w-[290px]">
      {/* glow behind phone */}
      <div className="hive-glow pointer-events-none absolute -inset-6 rounded-[3rem] bg-[#FFF3C4]/70 blur-3xl" />

      {/* floating info chips */}
      {floatingChips.map((chip) => (
        <div
          key={chip.text}
          className={`absolute z-20 hidden sm:block ${chip.pos}`}
        >
          <div
            className={`hive-float-sm flex items-center gap-2 rounded-full border-2 border-white bg-white px-3.5 py-1.5 shadow-[0_6px_0_rgba(72,23,6,0.22)] hover:scale-110 ${POP}`}
            style={{ "--tilt": chip.tilt, animationDelay: chip.delay }}
          >
            <span className={`h-2.5 w-2.5 rounded-full ${chip.dot}`} />
            <span className="text-xs font-bold text-[#481706]">{chip.text}</span>
          </div>
        </div>
      ))}

      {/* phone body: tilts upright and lifts on hover */}
      <div className="hive-float">
        <div className="rotate-[4deg] transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-translate-y-2 group-hover:rotate-0 group-hover:scale-[1.03]">
          <div className="relative rounded-[2.6rem] bg-gradient-to-br from-[#F7CA60] via-[#B8862B] to-[#EFAD32] p-[5px] shadow-[0_28px_50px_rgba(0,0,0,0.5)]">
            {/* side buttons */}
            <span className="absolute -left-[3px] top-24 h-10 w-[3px] rounded-l bg-[#8C6420]" />
            <span className="absolute -left-[3px] top-40 h-14 w-[3px] rounded-l bg-[#8C6420]" />
            <span className="absolute -right-[3px] top-32 h-16 w-[3px] rounded-r bg-[#8C6420]" />

            <div className="relative rounded-[2.3rem] bg-[#1a0803] p-[7px]">
              <div className="relative flex aspect-[9/18.5] flex-col overflow-hidden rounded-[1.9rem] bg-gradient-to-b from-[#FFFDF5] to-[#FFF0C9]">
                {/* status bar */}
                <div className="relative z-10 flex items-center justify-between bg-gradient-to-b from-[#B2200F] to-[#CA571F] px-5 pb-1 pt-2 text-[10px] font-bold text-white">
                  <span>9:41</span>
                  <span className="absolute left-1/2 top-1.5 h-4 w-16 -translate-x-1/2 rounded-full bg-black" />
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                    <span className="h-1.5 w-1.5 rounded-full bg-white/50" />
                  </span>
                </div>

                {/* app header */}
                <div className="bg-gradient-to-b from-[#CA571F] to-[#E28D26] px-4 pb-5 pt-3">
                  <div className="flex items-center gap-2">
                    <img src={logoBg} alt="HIVe app logo" className="h-9 w-auto object-contain" />
                    <div className="leading-tight">
                      <p className="f-head text-sm text-white">HIVe</p>
                      <p className="text-[10px] font-semibold text-[#FFF3C4]">Chain of Choices</p>
                    </div>
                    <span className="relative ml-auto flex h-2.5 w-2.5">
                      <span className="hive-ping absolute inline-flex h-full w-full rounded-full bg-[#F7CA60]" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#F7CA60]" />
                    </span>
                  </div>
                  <p className="f-head mt-3 text-lg leading-tight text-white">
                    Learn, connect, and stay supported
                  </p>
                </div>

                {/* screen body */}
                <div className="-mt-3 flex-1 rounded-t-2xl bg-[#FFFDF5] px-3 pt-3">
                  <div key={active.key} className="hive-screen space-y-2">
                    {active.rows.map((row, i) => (
                      <div
                        key={row.title}
                        className="flex items-center gap-2.5 rounded-xl border border-[#EFAD32]/60 bg-white px-2.5 py-2 shadow-[0_3px_0_rgba(72,23,6,0.12)] transition-transform duration-300 hover:translate-x-1"
                        style={{ animationDelay: `${i * 70}ms` }}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#F7CA60] to-[#E28D26] text-[#481706]">
                          {tabIcons[active.key]}
                        </span>
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block truncate text-[11px] font-bold text-[#481706]">{row.title}</span>
                          <span className="block truncate text-[9px] font-medium text-[#5F2609]/70">{row.sub}</span>
                        </span>
                        <span className="text-xs font-bold text-[#CA571F]">›</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* bottom tab bar */}
                <div className="grid grid-cols-3 gap-1 border-t border-[#EFAD32]/50 bg-white px-2 pb-3 pt-1.5">
                  {phoneTabs.map((t) => {
                    const isActive = t.key === tab;
                    return (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => setTab(t.key)}
                        aria-pressed={isActive}
                        className={`flex flex-col items-center gap-0.5 rounded-lg py-1 text-[9px] font-bold transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-0.5 active:scale-90 ${
                          isActive
                            ? "bg-gradient-to-b from-[#CA571F] to-[#B2200F] text-white shadow-[0_3px_0_rgba(72,23,6,0.3)]"
                            : "text-[#5F2609]/80 hover:bg-[#FFF3C4]"
                        }`}
                      >
                        {tabIcons[t.key]}
                        {t.label}
                      </button>
                    );
                  })}
                </div>

                {/* home indicator */}
                <span className="absolute bottom-1 left-1/2 h-1 w-16 -translate-x-1/2 rounded-full bg-[#481706]/40" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* folder */}
      <svg
        viewBox="0 0 130 110"
        className="absolute -bottom-6 -right-4 z-20 w-[100px] drop-shadow-xl transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:translate-x-1 group-hover:rotate-6 sm:-right-10 sm:w-[120px]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="hiveFolderGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#F7CA60" />
            <stop offset="1" stopColor="#B8862B" />
          </linearGradient>
        </defs>
        <rect x="16" y="14" width="86" height="74" rx="5" fill="#EFD8A5" />
        <rect x="26" y="6" width="86" height="74" rx="5" fill="#FFF8E6" stroke="#D9B26A" />
        <path d="M42 24h56M42 34h56M42 44h40" stroke="#D9B26A" strokeWidth="3" strokeLinecap="round" />
        <path
          d="M4 34h40l8 9h70v58a7 7 0 0 1-7 7H11a7 7 0 0 1-7-7z"
          fill="url(#hiveFolderGrad)"
          stroke="#8C6420"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}

/* thick gradient divider between sections */
const Divider = () => (
  <div className="h-2.5 w-full bg-gradient-to-r from-[#481706] via-[#B2200F] to-[#EFAD32]" />
);

/* itch.io page for HIVe: Chain of Choices (Get it on itch.io / Play Now buttons) */
const ITCH_URL = "https://hivedevdynamos.itch.io/hive-chain-of-choices";

/* "GET IT ON itch.io" badge */
const ItchButton = () => (
  <a
    href={ITCH_URL}
    target="_blank"
    rel="noreferrer"
    className={`btn-shine flex items-center justify-center gap-4 rounded-2xl border-[3px] border-white bg-gradient-to-b from-[#2a2a2a] to-black px-6 py-3 text-left text-white shadow-[0_8px_0_rgba(72,23,6,0.4),0_14px_26px_rgba(0,0,0,0.35)] hover:border-[#FA5C5C] ${POP}`}
  >
    <svg viewBox="0 0 24 24" className="h-10 w-10" fill="#FA5C5C" aria-hidden="true">
      <path d="M6 7h12a4.5 4.5 0 0 1 4.4 3.6l.5 3A3.2 3.2 0 0 1 17.6 16L15.8 14H8.2L6.4 16A3.2 3.2 0 0 1 1.1 13.6l.5-3A4.5 4.5 0 0 1 6 7zm1.2 2.2v1.2H6v1.6h1.2v1.2h1.6V12H10v-1.6H8.8V9.2H7.2zm8.6.4a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm2.4 1.8a1 1 0 1 0 0 2 1 1 0 0 0 0-2z" />
    </svg>
    <span className="flex flex-col leading-tight">
      <span className="text-[11px] font-semibold tracking-wide">GET IT ON</span>
      <span className="f-head text-3xl tracking-tight">itch.io</span>
    </span>
  </a>
);

const openLogin = () => window.dispatchEvent(new Event("hive:open-public-login"));

/* after a link, the next page always opens on its FIRST section */
const goTop = () => window.scrollTo({ top: 0, left: 0, behavior: "instant" });

/* small send icon for the feedback form */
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

/* row of 5 stars (read only) */
function StarRow({ value = 0, size = "text-base" }) {
  return (
    <span
      className="inline-flex items-center gap-0.5 whitespace-nowrap"
      aria-label={`${value} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          className={`${size} leading-none ${
            star <= Math.round(value) ? "text-[#E28D26]" : "text-[#EFD8A5]"
          }`}
        >
          ★
        </span>
      ))}
    </span>
  );
}

/* If the visitor turns the music OFF with the navbar button, we remember it
   while they browse (going to another page and coming back keeps it off).
   It resets when the page is refreshed. */
let musicTurnedOffByVisitor = false;

function PublicHome() {

  // 1st section: background video (30s, loops forever, has music).
  // DEFAULT = MUSIC ON. On load we try to play the video WITH sound.
  // Browsers can block sound until the visitor interacts with the page, so if
  // that happens the video keeps playing muted and the music starts on the
  // visitor's first click / tap / key press. If the visitor turns the music off
  // with the navbar button, the page never turns it on by itself again.
  const heroRef = useRef(null);
  const videoRef = useRef(null);
  const [videoMuted, setVideoMuted] = useState(true);
  const heroVisibleRef = useRef(true);

  // 4th section: real community posts from the database.
  const [communityPosts, setCommunityPosts] = useState([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [postsError, setPostsError] = useState("");

  // 6th section: game feedback (visitors can send feedback, no account needed).
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackItems, setFeedbackItems] = useState([]);
  const [feedbackLoading, setFeedbackLoading] = useState(true);
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");
  const [feedbackSuccess, setFeedbackSuccess] = useState("");
  const [selectedRating, setSelectedRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);

  useEffect(() => {
    document.title = "Home | HIVe";
  }, []);

  // Keep the video element in sync with the muted state.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = videoMuted;
  }, [videoMuted]);

  // Tell the navbar music button whether the music is on or off.
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("hive:hero-music-state", {
        detail: { on: !videoMuted },
      })
    );
  }, [videoMuted]);

  // Try to play the video WITH sound. Returns true if the music is now playing.
  // If the browser blocks it, the video goes back to playing muted (so the
  // picture never freezes) and we return false.
  const startMusic = async () => {
    const video = videoRef.current;
    if (!video) return false;

    try {
      video.muted = false;
      await video.play();
      setVideoMuted(false);
      return true;
    } catch (error) {
      video.muted = true;
      video.play().catch(() => {});
      setVideoMuted(true);
      return false;
    }
  };

  // Always call the latest version from effects and events.
  const startMusicRef = useRef(startMusic);
  startMusicRef.current = startMusic;

  // DEFAULT = MUSIC ON.
  // 1) try to start the music right away
  // 2) if the browser blocked it, start it on the first click / tap / key press
  useEffect(() => {
    if (musicTurnedOffByVisitor) return undefined;

    let cancelled = false;
    const events = ["pointerdown", "keydown", "touchstart"];

    const stopListening = () => {
      events.forEach((name) => window.removeEventListener(name, onInteract));
    };

    function onInteract(event) {
      // the navbar music button handles itself (it is the visitor's own choice)
      if (event?.target?.closest?.("[data-hive-music-toggle]")) return;

      if (musicTurnedOffByVisitor) {
        stopListening();
        return;
      }

      if (!heroVisibleRef.current) return;

      startMusicRef.current().then((ok) => {
        if (ok) stopListening();
      });
    }

    startMusicRef.current().then((ok) => {
      if (cancelled || ok) return;

      events.forEach((name) =>
        window.addEventListener(name, onInteract, { passive: true })
      );
    });

    return () => {
      cancelled = true;
      stopListening();
    };
  }, []);

  // Pause the video (and its music) when the hero is off screen, resume when back.
  useEffect(() => {
    const hero = heroRef.current;
    const video = videoRef.current;
    if (!hero || !video || typeof IntersectionObserver === "undefined") {
      return undefined;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        heroVisibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.1 }
    );
    io.observe(hero);

    return () => io.disconnect();
  }, []);

  // Music on / off (called by the navbar button).
  const toggleVideoSound = async () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.muted) {
      // visitor turned the music ON
      musicTurnedOffByVisitor = false;
      await startMusicRef.current();
    } else {
      // visitor turned the music OFF: never auto-start it again
      musicTurnedOffByVisitor = true;
      video.muted = true;
      setVideoMuted(true);
    }
  };

  // Always call the latest version of the toggle from the navbar event.
  const toggleRef = useRef(toggleVideoSound);
  toggleRef.current = toggleVideoSound;

  // Listen to the navbar music button.
  useEffect(() => {
    const onToggle = () => toggleRef.current();

    const onRequest = () => {
      window.dispatchEvent(
        new CustomEvent("hive:hero-music-state", {
          detail: { on: videoRef.current ? !videoRef.current.muted : false },
        })
      );
    };

    window.addEventListener("hive:hero-music-toggle", onToggle);
    window.addEventListener("hive:hero-music-request", onRequest);

    return () => {
      window.removeEventListener("hive:hero-music-toggle", onToggle);
      window.removeEventListener("hive:hero-music-request", onRequest);

      // leaving the landing page: the music is off
      window.dispatchEvent(
        new CustomEvent("hive:hero-music-state", { detail: { on: false } })
      );
    };
  }, []);

  // Load the latest community posts (same endpoint as the Community page).
  useEffect(() => {
    let isMounted = true;

    const fetchPosts = async () => {
      if (!API_BASE) {
        setPostsError("The backend URL is not configured.");
        setIsLoadingPosts(false);
        return;
      }

      try {
        setIsLoadingPosts(true);

        const response = await axios.get(COMMUNITY_POSTS_URL, {
          withCredentials: true,
        });

        if (!isMounted) return;

        const loaded = Array.isArray(response.data?.posts)
          ? response.data.posts
          : [];

        setCommunityPosts(loaded.slice(0, MAX_HOME_POSTS));
        setPostsError("");
      } catch (error) {
        console.error("Failed to load community posts for home:", error);

        if (!isMounted) return;

        setPostsError(
          error.response?.status === 401 || error.response?.status === 403
            ? "Join the community to see the latest posts."
            : "Unable to load community posts right now."
        );
      } finally {
        if (isMounted) setIsLoadingPosts(false);
      }
    };

    fetchPosts();

    return () => {
      isMounted = false;
    };
  }, []);

  // Load the public game feedback.
  const loadFeedback = async () => {
    try {
      setFeedbackLoading(true);

      const response = await submissionService.getPublicFeedback();

      const items = (response.results || []).map((item) => ({
        id: item.id,
        author: "Anonymous",
        text: item.message || "",
        stars: item.rating,
        created_at: item.created_at,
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

  // Any visitor can send feedback (no login needed).
  const submitFeedback = async () => {
    const message = feedbackText.trim();

    if (feedbackSubmitting) return;

    if (!message || selectedRating < 1) {
      setFeedbackSuccess("");
      setFeedbackError("Please enter feedback and select a star rating.");
      return;
    }

    try {
      setFeedbackSubmitting(true);
      setFeedbackError("");
      setFeedbackSuccess("");

      await submissionService.submitFeedback({
        message,
        rating: selectedRating,
      });

      setFeedbackText("");
      setSelectedRating(0);
      setHoverRating(0);
      setFeedbackSuccess("Thank you! Your feedback was sent.");

      await loadFeedback();
    } catch (error) {
      const status = error.response?.status;
      const data = error.response?.data;

      // the real reason stays in the browser console for the developer
      console.error("Unable to submit game feedback:", status, data || error.message);

      const serverMessage =
        data?.error || data?.detail || data?.message || data?.non_field_errors?.[0];

      if (!error.response) {
        setFeedbackError(
          "Unable to reach the server. Please check your connection and try again."
        );
      } else if (status === 401 || status === 403) {
        setFeedbackError(
          "We couldn't send your feedback right now. Please try again later."
        );
      } else if (typeof serverMessage === "string") {
        setFeedbackError(serverMessage);
      } else {
        setFeedbackError("Unable to submit feedback. Please try again.");
      }
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  return (
    <div className="f-body w-full max-w-full overflow-x-clip bg-[#EFD8A5] text-[#481706]">
      <style>{FONT_IMPORT}</style>
      <style>{PAGE_CSS}</style>

      {/* ================= 1st / HERO (light overlays over web_landingvid.mp4) ================= */}
      <div
        ref={heroRef}
        className="relative flex min-h-screen w-full items-start overflow-hidden lg:items-center"
      >
        {/* background video: 30s, LOOPS forever. The music button is in the navbar.
            `loop` does the looping, and onEnded is a safety net that restarts the
            video if a browser ever stops it at the end. */}
        <video
          ref={videoRef}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          src={heroVideo}
          poster={houseOverview}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          onEnded={(event) => {
            const video = event.currentTarget;
            video.currentTime = 0;
            video.play().catch(() => {});
          }}
        />

        {/* LESS YELLOW: neutral white overlays (only enough tint to keep the text readable) */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/70 via-white/25 to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-[#481706]/10" />
        <div className="hive-glow pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-white/35 blur-3xl" />
        <div className="hive-glow pointer-events-none absolute -right-20 bottom-24 h-80 w-80 rounded-full bg-white/30 blur-3xl" />

        {/* floating HIV logo + viruses (big + lots of little ones) */}
        <FloatField items={heroFloat} />

        {/* BIG characters (desktop): glued to the bottom edge */}
        <div className="pointer-events-none absolute bottom-0 right-[2%] z-10 hidden h-full w-[58%] items-end justify-end lg:flex xl:right-[8%]">
          <img
            src={newChar}
            alt="HIVe characters"
            className="h-[82%] w-auto max-w-none object-contain object-bottom drop-shadow-[0_20px_30px_rgba(72,23,6,0.35)]"
          />
        </div>

        <div className="relative z-20 mx-auto w-full max-w-[1700px] px-5 pt-28 sm:px-10 lg:px-16 lg:pt-24">
          <div className="flex flex-col items-center text-center lg:w-[58%] lg:items-start lg:pl-20 lg:text-left">
            {/* CHAIN OF CHOICES */}
            <h1
              className="f-head hive-rise bg-gradient-to-b from-[#B2200F] via-[#5F2609] to-[#481706] bg-clip-text text-5xl uppercase leading-[1.08] text-transparent drop-shadow-[0_4px_0_rgba(255,255,255,0.85)] sm:text-6xl lg:text-[6rem] xl:text-[7rem]"
              style={{ animationDelay: "120ms" }}
            >
              Chain of
              <br />
              Choices
            </h1>

            {/* DESCRIPTION (frosted card keeps it readable on any background) */}
            <p
              className="hive-rise mt-6 max-w-[580px] rounded-3xl border-2 border-white/80 bg-white/55 px-5 py-4 text-base font-semibold leading-[1.75] text-[#481706] shadow-[0_8px_24px_rgba(72,23,6,0.15)] backdrop-blur-md sm:text-lg xl:text-xl"
              style={{ animationDelay: "240ms" }}
            >
              HIVe: Chain of Choices is an interactive mobile experience that
              uses behavioral science and AI to help understand HIV-related risk
              patterns and promote awareness.
            </p>

            {/* BUTTONS */}
            <div
              className="hive-rise mt-8 flex flex-wrap items-center justify-center gap-5 lg:justify-start"
              style={{ animationDelay: "360ms" }}
            >
              <button
                type="button"
                onClick={openLogin}
                className={`btn-shine hive-ring group flex items-center gap-3 rounded-full border-4 border-white bg-gradient-to-b from-[#E28D26] via-[#CA571F] to-[#B2200F] px-9 py-4 ${POP}`}
              >
                <span className="f-head text-lg uppercase tracking-wide text-white sm:text-xl">
                  Join The Community
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm text-[#B2200F] transition-transform duration-300 group-hover:translate-x-1.5">
                  ▶
                </span>
              </button>

              <ItchButton />
            </div>
          </div>

          {/* characters (mobile / tablet): touch the bottom edge too */}
          <div className="mt-8 flex justify-center lg:hidden">
            <img
              src={newChar}
              alt="HIVe characters"
              className="block h-auto max-h-[420px] w-auto max-w-full object-contain object-bottom drop-shadow-[0_20px_30px_rgba(72,23,6,0.35)] sm:max-h-[500px]"
            />
          </div>
        </div>
      </div>

      <Divider />

      {/* ================= 2nd SECTION (glass, no characters, soft cream instead of yellow) ================= */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FFFAF3] via-[#F8E8D8] to-[#EFCFB0]/70 py-14 sm:py-20 lg:py-24">
        {/* color blobs: they show through the glass */}
        <div className="hive-glow pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#CA571F]/25 blur-3xl" />
        <div className="hive-glow pointer-events-none absolute -right-24 bottom-10 h-80 w-80 rounded-full bg-[#B2200F]/20 blur-3xl" />
        <div className="pointer-events-none absolute left-1/3 top-1/2 h-64 w-64 rounded-full bg-white/60 blur-3xl" />

        <FloatField items={playFloat} />

        <div className="relative z-10 mx-auto max-w-[1300px] px-4 sm:px-6 lg:px-10">
          {/* SECTION HEADING */}
          <Reveal className="mb-10 text-center">
            <h2 className="f-head text-4xl text-[#481706] drop-shadow-[0_3px_0_rgba(255,255,255,0.85)] sm:text-5xl lg:text-6xl">
              Play. Choose. Learn.
            </h2>

            <p className="mx-auto mt-3 max-w-2xl text-base font-medium text-[#5F2609] sm:text-lg">
              Meet the HIVe crew and see what makes Chain of Choices different.
            </p>
          </Reveal>

          {/* GLASS PANEL */}
          <Reveal variant="zoom">
            <div className="glass rounded-[34px] p-4 sm:p-6 lg:p-10">
              {/* FEATURE CARDS */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
                {features.map((f, i) => {
                  const s = featureStyles[f.variant];

                  return (
                    <Reveal
                      key={f.title}
                      variant="up"
                      delay={i * 110}
                      className="h-full"
                    >
                      <article
                        className={`group relative flex h-full flex-col items-center overflow-hidden rounded-[26px] border-2 border-white/90 bg-white/50 px-5 pb-6 pt-7 text-center shadow-[0_10px_0_rgba(72,23,6,0.16)] backdrop-blur-md hover:-translate-y-2 hover:rotate-1 ${POP_SOFT}`}
                      >
                        {/* accent glow + top bar */}
                        <div className={`pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full blur-2xl ${s.blob}`} />
                        <div className={`absolute inset-x-0 top-0 h-2 bg-gradient-to-r ${s.bar}`} />

                        <div
                          className={`relative flex h-20 w-20 items-center justify-center rounded-[22px] border-4 border-white shadow-md transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110 ${s.iconBox}`}
                        >
                          <img
                            src={f.icon}
                            alt={f.alt}
                            className="h-11 w-11 object-contain"
                          />
                        </div>

                        <h3 className="f-head relative mt-4 text-2xl leading-none text-[#481706] sm:text-[1.7rem]">
                          {f.title}
                        </h3>

                        <p className="relative mt-2 text-base font-medium leading-snug text-[#5F2609]">
                          {f.text}
                        </p>
                      </article>
                    </Reveal>
                  );
                })}
              </div>

              {/* LABELS */}
              <Reveal className="mt-8">
                <div className="flex flex-wrap justify-center gap-3 text-center text-sm font-semibold text-[#5F2609] sm:text-base">
                  {[
                    "Educational Use",
                    "Privacy Protected",
                    "Anonymized Data",
                  ].map((l) => (
                    <span
                      key={l}
                      className={`flex items-center gap-2 rounded-full border-2 border-white bg-white/60 px-4 py-1.5 shadow-sm backdrop-blur ${POP}`}
                    >
                      <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-br from-[#EFAD32] to-[#B2200F]" />
                      {l}
                    </span>
                  ))}
                </div>
              </Reveal>
            </div>
          </Reveal>
        </div>
      </section>

      <Divider />

      {/* ================= 3rd SECTION (house2.png background + picture collage) ================= */}
      <section
        className="relative overflow-hidden bg-cover bg-center bg-no-repeat py-14 sm:py-20 lg:py-24"
        style={{ backgroundImage: `url(${house2})` }}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/60 via-white/25 to-[#F3E3D3]/55" />
        <div className="hive-glow pointer-events-none absolute -left-20 top-20 h-72 w-72 rounded-full bg-white/40 blur-3xl" />

        <FloatField items={aboutFloat} />

        <div className="relative z-10 mx-auto grid max-w-[1500px] items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:px-10">
          {/* LEFT: picture collage */}
          <Reveal variant="left">
            <div className="relative mx-auto w-full max-w-[640px]">
              {/* sticker */}
              <div
                className="hive-float-sm absolute -left-2 -top-4 z-20 rounded-full border-[3px] border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-4 py-1.5 shadow-[0_5px_0_rgba(72,23,6,0.35)] sm:-left-5"
                style={{ "--tilt": "-6deg" }}
              >
                <span className="f-head text-sm text-white sm:text-base">Real scenarios</span>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:gap-5">
                <div className={`group col-span-2 -rotate-1 overflow-hidden rounded-[26px] border-4 border-white shadow-[0_10px_0_rgba(72,23,6,0.3)] hover:rotate-0 ${POP_SOFT}`}>
                  <img
                    src={upperImage}
                    alt="HIVe gameplay screenshot"
                    loading="lazy"
                    className="h-[200px] w-full object-cover transition-transform duration-700 group-hover:scale-110 sm:h-[290px] lg:h-[320px]"
                  />
                </div>
                <div className={`group rotate-1 overflow-hidden rounded-[22px] border-4 border-white shadow-[0_8px_0_rgba(72,23,6,0.3)] hover:rotate-0 ${POP_SOFT}`}>
                  <img
                    src={clinicImage}
                    alt="HIVe clinic"
                    loading="lazy"
                    className="h-[130px] w-full object-cover transition-transform duration-700 group-hover:scale-110 sm:h-[190px] lg:h-[200px]"
                  />
                </div>
                <div className={`group -rotate-2 overflow-hidden rounded-[22px] border-4 border-white shadow-[0_8px_0_rgba(72,23,6,0.3)] hover:rotate-0 ${POP_SOFT}`}>
                  <img
                    src={schoolImage}
                    alt="HIVe school"
                    loading="lazy"
                    className="h-[130px] w-full object-cover transition-transform duration-700 group-hover:scale-110 sm:h-[190px] lg:h-[200px]"
                  />
                </div>
              </div>
            </div>
          </Reveal>

          {/* RIGHT: about card */}
          <Reveal variant="right" delay={120} className="h-full">
            <div className="glass h-full rounded-[30px] bg-white/70 px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
              {/* rings */}
              <div className="mb-6 flex justify-between">
                {[...Array(11)].map((_, index) => (
                  <div
                    key={index}
                    className="hive-pulse h-5 w-5 rounded-full border-2 border-[#CA571F] bg-gradient-to-b from-[#F7CA60] to-[#EFAD32] shadow-md sm:h-7 sm:w-7"
                    style={{ animationDelay: `${index * 120}ms` }}
                  />
                ))}
              </div>

              {/* TITLE: logo sits right next to the words, subtitle centered */}
              <div className="text-center">
                <h2 className="f-head flex flex-wrap items-center justify-center text-4xl text-[#481706] sm:text-5xl lg:text-6xl">
                  <span className="-mr-7">What</span>

                  <img
                    src={logoBg}
                    alt="HIVe logo"
                    className={`h-20 w-auto object-contain sm:h-24 lg:h-28 ${POP}`}
                  />

                  <span className="-ml-7">is About</span>
                </h2>

                <p
                  className="f-head -mt-1 text-3xl text-white sm:text-4xl lg:text-5xl"
                  style={{
                    WebkitTextStroke: "2px #B2200F",
                    paintOrder: "stroke fill",
                    textShadow: "0 4px 0 #481706",
                  }}
                >
                  CHAIN OF CHOICES
                </p>
              </div>

              {/* points joined by a timeline line */}
              <div className="relative mt-8 space-y-4">
                <div className="pointer-events-none absolute bottom-6 left-[20px] top-6 w-1 rounded-full bg-gradient-to-b from-[#EFAD32] to-[#B2200F]/60" />
                {aboutPoints.map((text, i) => (
                  <Reveal key={text} delay={i * 120}>
                    <div
                      className={`relative flex items-center gap-4 rounded-2xl border-2 border-[#CA571F]/25 bg-white/80 p-4 shadow-[0_4px_0_rgba(72,23,6,0.15)] ${POP_SOFT}`}
                    >
                      <span className="f-head z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#EFAD32] to-[#CA571F] text-xl text-white shadow">
                        {i + 1}
                      </span>
                      <p className="text-base font-medium leading-snug text-[#5F2609] sm:text-lg">
                        {text}
                      </p>
                    </div>
                  </Reveal>
                ))}
              </div>

              <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6">
                <a
                  href={ITCH_URL}
                  target="_blank"
                  rel="noreferrer"
                  className={`btn-shine f-head w-full rounded-full border-2 border-white bg-gradient-to-b from-[#EFAD32] to-[#CA571F] px-10 py-3 text-center text-xl text-white shadow-lg sm:w-auto ${POP}`}
                >
                  PLAY NOW!
                </a>

                <Link
                  to="/play"
                  onClick={goTop}
                  className={`btn-shine f-head w-full rounded-full border-2 border-white bg-gradient-to-b from-[#B2200F] to-[#481706] px-8 py-3 text-center text-lg text-white shadow-lg sm:w-auto sm:text-xl ${POP}`}
                >
                  LEARN MORE ABOUT THE GAME
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <Divider />

      {/* ================= 4th SECTION (hi_new + group_phone, REAL community posts) =================
          MOBILE / TABLET: the characters stand at the bottom of the section, BEHIND the
          history posts and buttons (the posts are slightly see-through so they show).
          DESKTOP (lg+): unchanged. */}
      <section
        className="relative overflow-hidden pb-14 pt-12 sm:pb-20 sm:pt-14 lg:py-14"
        style={{
          backgroundImage: `url(${fourthSectionBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#481706]/55 via-[#B2200F]/25 to-[#CA571F]/25" />

        <FloatField items={communityFloat} />

        {/* mobile / tablet characters: behind the posts, standing on the bottom edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] flex items-end justify-center lg:hidden"
        >
          <img
            src={groupPhone}
            alt=""
            className="hive-sway -mr-8 block h-[300px] w-auto max-w-[48%] object-contain object-bottom drop-shadow-xl sm:-mr-10 sm:h-[420px]"
            style={{ animationDelay: "0.8s" }}
          />
          <img
            src={hiNew}
            alt=""
            className="hive-sway block h-[390px] w-auto max-w-[52%] object-contain object-bottom drop-shadow-xl sm:h-[540px]"
          />
        </div>

        {/* desktop characters: both stand on the bottom edge of the section */}
        <div className="pointer-events-none absolute inset-y-0 right-0 z-0 hidden w-[52%] items-end justify-end lg:flex xl:w-[56%]">
          <img
            src={groupPhone}
            alt="Community phone"
            className="hive-sway relative z-0 -mr-10 h-[58%] w-auto max-w-none object-contain object-bottom drop-shadow-2xl xl:h-[64%]"
            style={{ animationDelay: "0.8s" }}
          />
          <img
            src={hiNew}
            alt="Community character"
            className="hive-sway relative z-10 h-[84%] w-auto max-w-none object-contain object-bottom drop-shadow-2xl xl:h-[90%]"
          />
        </div>

        <div className="relative z-10 mx-auto flex max-w-[1600px] items-center px-4 sm:px-6 lg:min-h-[820px] lg:px-10">
          <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="relative z-10">
              <div className="flex flex-col gap-6 lg:ml-8">
                {isLoadingPosts ? (
                  <div className="w-full max-w-[700px] rounded-[18px] border-2 border-[#481706] bg-gradient-to-br from-[#FFF8E6] to-[#EFD8A5] px-6 py-10 text-center shadow-[0_6px_0_rgba(72,23,6,0.55)]">
                    <span className="mx-auto block h-9 w-9 animate-spin rounded-full border-4 border-[#EFD8A5] border-t-[#B2200F]" />
                    <p className="mt-3 text-sm font-semibold text-[#5F2609]">
                      Loading community posts...
                    </p>
                  </div>
                ) : postsError ? (
                  <div className="hive-screen w-full max-w-[700px] rounded-[18px] border-2 border-[#481706] bg-gradient-to-br from-[#FFF8E6] to-[#EFD8A5] px-6 py-8 text-center shadow-[0_6px_0_rgba(72,23,6,0.55)]">
                    <p className="f-head text-2xl text-[#B2200F]">
                      Community posts
                    </p>
                    <p className="mt-2 text-sm font-semibold text-[#5F2609]">
                      {postsError}
                    </p>
                  </div>
                ) : communityPosts.length === 0 ? (
                  <div className="hive-screen w-full max-w-[700px] rounded-[18px] border-2 border-[#481706] bg-gradient-to-br from-[#FFF8E6] to-[#EFD8A5] px-6 py-8 text-center shadow-[0_6px_0_rgba(72,23,6,0.55)]">
                    <p className="f-head text-2xl text-[#B2200F]">
                      No community posts yet
                    </p>
                    <p className="mt-2 text-sm font-semibold text-[#5F2609]">
                      Be the first to share something with the community.
                    </p>
                  </div>
                ) : (
                  communityPosts.map((post, index) => {
                    const style = postTones[post.category] || postTones.Others;
                    const authorName = post.author_display || "Community Member";
                    const likeCount = post.likes_count || 0;
                    const commentCount =
                      post.comments_count ?? post.comment_count ?? 0;

                    return (
                      <Reveal
                        key={post.id}
                        variant={index % 2 === 0 ? "left" : "right"}
                        delay={index * 80}
                        className={`w-full max-w-[700px] ${index % 2 === 0 ? "" : "sm:ml-12"}`}
                      >
                        <Link to="/public-community" className="block">
                          <article
                            className={`relative w-full rounded-[18px] border-2 border-[#481706] bg-gradient-to-br ${style.tone} px-5 py-4 shadow-[0_6px_0_rgba(72,23,6,0.55)] max-lg:opacity-[0.88] sm:px-6 ${POP_SOFT}`}
                          >
                            <div
                              className={`absolute -left-3 top-1/2 h-8 w-8 -translate-y-1/2 rounded-full border-2 border-[#481706] sm:-left-5 sm:h-10 sm:w-10 ${style.accent}`}
                            />
                            <div className="flex items-start justify-between gap-4">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#CA571F] sm:text-sm">
                                  <span
                                    className={`rounded-full bg-gradient-to-r px-3 py-1 text-white ${style.badge}`}
                                  >
                                    {post.category || "General"}
                                  </span>
                                  <span>by: {authorName}</span>
                                  {post.created_at && (
                                    <span className="text-[#5F2609]/60">
                                      · {timeAgo(post.created_at)}
                                    </span>
                                  )}
                                </div>
                                <h3 className="f-head clamp-2 mt-2 break-words text-xl text-[#481706] sm:text-2xl">
                                  {post.title}
                                </h3>
                                <p className="clamp-2 mt-1 max-w-[430px] break-words text-sm font-medium leading-snug text-[#5F2609] sm:text-base">
                                  {post.content}
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-3 pt-1 text-sm text-[#5F2609]">
                                <span>♡{likeCount}</span>
                                <span>◔{commentCount}</span>
                              </div>
                            </div>
                            <div className="absolute bottom-[-12px] right-4 text-2xl font-bold text-[#B2200F]">⌂</div>
                          </article>
                        </Link>
                      </Reveal>
                    );
                  })
                )}
              </div>

              <div className="mt-10 flex flex-wrap items-center justify-center gap-4 lg:ml-[120px] lg:justify-start">
                <button
                  type="button"
                  onClick={openLogin}
                  className={`btn-shine hive-ring f-head rounded-full border-2 border-[#F7CA60] bg-gradient-to-b from-[#CA571F] via-[#B2200F] to-[#5F2609] px-10 py-4 text-xl text-white sm:px-16 sm:text-2xl ${POP}`}
                >
                  JOIN THE COMMUNITY ▶
                </button>

                <Link
                  to="/public-community"
                  className={`f-head rounded-full border-2 border-white bg-white/90 px-7 py-3 text-lg text-[#481706] shadow-[0_5px_0_rgba(72,23,6,0.35)] hover:bg-[#F7CA60] ${POP}`}
                >
                  View all posts
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Divider />

      {/* ================= 5th SECTION (compact) ================= */}
      <section className="relative w-full overflow-hidden bg-gradient-to-b from-[#F6EADB] to-[#EFD8A5]/80 py-8 sm:py-10">
        <FloatField items={resourceFloat} />

        <div className="relative z-10 mx-auto w-full max-w-[1100px] px-3 sm:px-5 lg:px-8">
          <Reveal variant="zoom">
            <div className="w-full rounded-[20px] border-4 border-[#EFAD32] bg-gradient-to-b from-white to-[#FFF4D6] px-4 py-5 shadow-[0_6px_0_rgba(72,23,6,0.2)] sm:px-6 lg:px-8 lg:py-6">
              {/* HEADER */}
              <div className="flex flex-col items-center gap-1 text-center">
                <h2 className="f-head bg-gradient-to-r from-[#B2200F] to-[#CA571F] bg-clip-text text-3xl leading-tight text-transparent sm:text-4xl">
                  CHAIN OF CHOICES
                </h2>

                <p className="text-sm font-semibold text-[#481706] sm:text-base">
                  HIVe connects gameplay with real-world health support
                </p>
              </div>

              {/* RESOURCE CARDS */}
              <div className="mt-5 grid gap-3 md:grid-cols-3 lg:gap-4">
                {resources.map((item, i) => (
                  <Reveal key={item.title} delay={i * 100} className="h-full">
                    <article
                      className={`group flex h-full flex-col rounded-[14px] border-2 border-white/70 bg-gradient-to-b px-4 py-4 shadow-[0_4px_0_rgba(72,23,6,0.22)] ${POP_SOFT} ${
                        i === 0
                          ? "from-[#F7DC5C] to-[#EBCB38]"
                          : i === 1
                            ? "from-[#CFE0E2] to-[#B9D1D4]"
                            : "from-[#F3E6A1] to-[#EFD88A]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/70 text-[#B2200F] shadow-sm transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
                          {item.icon}
                        </div>

                        <h3 className="f-head text-xl uppercase text-[#481706]">
                          {item.title}
                        </h3>
                      </div>

                      <p className="mt-2 flex-1 text-sm leading-snug text-[#5F2609]">
                        {item.body}
                      </p>

                      {item.to ? (
                        <Link
                          to={item.to}
                          onClick={goTop}
                          className={`btn-shine f-head mt-3 self-start rounded-[10px] bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-5 py-1.5 text-base text-white shadow-[0_3px_0_rgba(72,23,6,0.35)] ${POP}`}
                        >
                          EXPLORE ➊
                        </Link>
                      ) : (
                        <button
                          type="button"
                          className={`btn-shine f-head mt-3 self-start rounded-[10px] bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-5 py-1.5 text-base text-white shadow-[0_3px_0_rgba(72,23,6,0.35)] ${POP}`}
                        >
                          EXPLORE ➊
                        </button>
                      )}
                    </article>
                  </Reveal>
                ))}
              </div>

              {/* DASHBOARD INSIGHTS (compact strip) */}
              <Reveal className="mt-4">
                <div className="flex flex-col gap-3 rounded-[12px] bg-gradient-to-r from-[#EFD8A5] to-[#F7CA60]/60 px-4 py-3 shadow-[0_3px_0_rgba(72,23,6,0.18)] lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-gradient-to-br from-[#B2200F] to-[#481706] text-base text-white shadow-sm">
                      ▥
                    </div>

                    <div>
                      <h3 className="f-head text-lg text-[#481706]">
                        Dashboard Insights
                      </h3>
                      <p className="text-xs leading-snug text-[#5F2609] sm:text-sm">
                        Aggregated, privacy-safe data powers our public dashboard for awareness, research, and prevention.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {[
                      "Risk Distribution",
                      "Behavioral Patterns",
                      "Demographic Trends",
                    ].map((t) => (
                      <span
                        key={t}
                        className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#481706] shadow-sm"
                      >
                        <span className="h-2 w-2 rounded-full bg-gradient-to-br from-[#EFAD32] to-[#CA571F]" />
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </Reveal>
            </div>
          </Reveal>
        </div>
      </section>

      <Divider />

      {/* ================= 6th SECTION (golden card + PLAYER FEEDBACK side by side, right before the footer) ================= */}
      <section
        className="relative overflow-hidden py-14 sm:py-20 lg:pb-24 lg:pt-28"
        style={{
          backgroundImage: `url(${sixthSectionBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b1530]/35 via-[#0b1530]/15 to-[#0b1530]/40" />

        <FloatField items={supportFloat} />

        {/* xl and up: golden card (left) + feedback (right) side by side.
            Below xl: they stack, golden card first, feedback under it. */}
        <div className="relative z-10 mx-auto grid max-w-[1560px] gap-8 px-4 sm:px-6 lg:px-10 xl:grid-cols-[1.5fr_0.8fr] xl:items-stretch xl:gap-10">
          {/* ---------- LEFT: golden honeycomb card ---------- */}
          <Reveal variant="zoom" className="h-full">
            <div className="group/card relative h-full rounded-[32px] border-4 border-white/80 bg-gradient-to-br from-[#F7CA60] via-[#EFAD32] to-[#E28D26] shadow-[0_12px_0_rgba(72,23,6,0.35),0_30px_60px_rgba(0,0,0,0.4)]">
              <div
                className="pointer-events-none absolute inset-0 rounded-[28px] opacity-60"
                style={{ backgroundImage: HEX_BG, backgroundSize: "56px 98px" }}
              />
              <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/30 blur-3xl" />

              <div className="relative grid h-full items-center gap-12 px-6 py-10 sm:px-10 sm:py-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-6 lg:px-14">
                {/* ---------- text column ---------- */}
                <div className="flex flex-col items-start">
                  <Reveal variant="left" delay={80}>
                    <div
                      className={`mb-5 inline-flex items-center gap-2 rounded-full border-2 border-[#481706]/10 bg-white px-4 py-2 shadow-[0_3px_0_rgba(72,23,6,0.2)] ${POP}`}
                    >
                      <span className="relative flex h-3 w-3">
                        <span className="hive-ping absolute inline-flex h-full w-full rounded-full bg-[#B2200F]" />
                        <span className="relative inline-flex h-3 w-3 rounded-full bg-[#B2200F]" />
                      </span>
                      <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#5F2609]">
                        Community Resources
                      </span>
                    </div>
                  </Reveal>

                  <Reveal variant="left" delay={160}>
                    <h2 className="f-head max-w-[560px] text-4xl leading-[1.05] text-[#481706] sm:text-5xl lg:text-[3.4rem]">
                      Learn, Connect, and Stay Supported
                    </h2>
                  </Reveal>

                  <Reveal variant="left" delay={240}>
                    <p className="mt-4 max-w-[520px] text-base font-medium leading-relaxed text-[#5F2609] sm:text-lg">
                      Explore trusted HIV education, health services, and community support tools in one
                      place, designed for clarity, confidence, and action.
                    </p>
                  </Reveal>

                  <Reveal variant="up" delay={320}>
                    <div className="mt-7 flex flex-wrap gap-3">
                      <Link
                        to="/learn"
                        className={`btn-shine f-head rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#8F2A0C] px-7 py-3 text-lg text-white shadow-[0_5px_0_rgba(72,23,6,0.4)] ${POP}`}
                      >
                        Explore Support
                      </Link>
                      <Link
                        to="/clinics"
                        className={`f-head rounded-full border-2 border-[#481706] bg-white px-7 py-3 text-lg text-[#481706] shadow-[0_5px_0_rgba(72,23,6,0.2)] hover:bg-[#481706] hover:text-white ${POP}`}
                      >
                        View Services
                      </Link>
                    </div>
                  </Reveal>

                  {/* stat pills */}
                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    {statPills.map((item, i) => (
                      <Reveal key={item.label} variant="zoom" delay={400 + i * 110}>
                        <div
                          className={`flex items-center gap-2.5 rounded-2xl border-2 border-white/90 bg-gradient-to-b from-[#FFF8E6] to-[#F7CA60] px-4 py-2.5 shadow-[0_4px_0_rgba(72,23,6,0.25)] hover:-rotate-2 ${POP}`}
                        >
                          <span className="f-head text-2xl leading-none text-[#B2200F]">{item.value}</span>
                          <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#5F2609] sm:text-xs">
                            {item.label}
                          </span>
                        </div>
                      </Reveal>
                    ))}
                  </div>
                </div>

                {/* ---------- phone column ---------- */}
                <Reveal variant="tilt" delay={200} className="py-6 sm:py-8 lg:py-0">
                  <PhoneMockup />
                </Reveal>
              </div>
            </div>
          </Reveal>

          {/* ---------- RIGHT: PLAYER FEEDBACK (history + form) ----------
              Any visitor can send feedback, no account needed.
              xl: h-0 + min-h-full makes this card match the golden card's height
              (it never makes the row taller); the list scrolls inside it. */}
          <Reveal variant="right" delay={120} className="h-full xl:h-0 xl:min-h-full">
            <div className="flex h-full flex-col rounded-[32px] border-4 border-white/80 bg-gradient-to-b from-[#FFF8E6] to-[#EFD8A5] p-5 shadow-[0_12px_0_rgba(72,23,6,0.35),0_30px_60px_rgba(0,0,0,0.4)] sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <h3 className="f-head text-3xl text-[#B2200F] sm:text-4xl">
                  Player Feedback
                </h3>
                <span className="shrink-0 rounded-full bg-[#481706] px-3 py-1 text-xs font-semibold text-[#F7CA60] shadow">
                  {feedbackItems.length} total
                </span>
              </div>

              {/* FEEDBACK HISTORY */}
              <div className="feed-scroll mt-5 max-h-[320px] min-h-[140px] flex-1 space-y-3 overflow-y-auto pr-2 sm:max-h-[380px] xl:max-h-none">
                {feedbackLoading && (
                  <p className="py-4 text-center text-sm font-medium text-[#5F2609]">
                    Loading feedback...
                  </p>
                )}

                {!feedbackLoading && feedbackItems.length === 0 && (
                  <div className="rounded-2xl border-2 border-dashed border-[#EFAD32] bg-white/70 px-4 py-8 text-center">
                    <p className="f-head text-xl text-[#B2200F]">No feedback yet</p>
                    <p className="mt-1 text-sm font-medium text-[#5F2609]">
                      Be the first to share your thoughts!
                    </p>
                  </div>
                )}

                {feedbackItems.map((item) => (
                  <div
                    key={item.id}
                    className="hive-screen flex items-start gap-3 rounded-2xl border border-[#EFAD32]/50 bg-white/80 px-3 py-3 shadow-[0_3px_0_rgba(72,23,6,0.1)] transition-all duration-300 hover:translate-x-1 hover:bg-white sm:px-4"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#F7CA60] to-[#EFAD32] text-sm font-bold text-[#5F2609]">
                      A
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#481706]">
                          {item.author}
                          {item.created_at && (
                            <span className="ml-2 text-xs font-medium text-[#5F2609]/60">
                              · {timeAgo(item.created_at)}
                            </span>
                          )}
                        </span>
                        <StarRow value={item.stars || 0} size="text-sm" />
                      </div>

                      <p className="mt-1 break-words text-sm leading-relaxed text-[#5F2609]">
                        {item.text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* GIVE FEEDBACK (open to every visitor) */}
              <div className="mt-5 rounded-2xl bg-white px-4 py-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="f-head text-lg text-[#B2200F]">
                    Give Feedback
                  </span>

                  <div
                    className="flex items-center gap-0.5"
                    onMouseLeave={() => setHoverRating(0)}
                  >
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setSelectedRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        aria-label={`Rate ${star} out of 5 stars`}
                        aria-pressed={selectedRating === star}
                        className="p-0.5 text-2xl leading-none transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-125 active:scale-90"
                      >
                        <span
                          className={
                            star <= (hoverRating || selectedRating)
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

                <p className="mt-1 text-[11px] font-medium text-[#5F2609]/70">
                  No account needed. Everyone can leave anonymous feedback.
                </p>

                <div className="mt-3 flex items-center gap-2">
                  <input
                    type="text"
                    value={feedbackText}
                    onChange={(event) => {
                      setFeedbackText(event.target.value);
                      if (feedbackError) setFeedbackError("");
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") submitFeedback();
                    }}
                    maxLength={500}
                    placeholder="Send feedback about the game..."
                    aria-label="Send game feedback"
                    className="h-11 min-w-0 flex-1 rounded-full border border-[#EFAD32] bg-[#FFF8E6] px-4 text-sm text-[#481706] outline-none transition placeholder:text-[#5F2609]/50 focus:border-[#B2200F] focus:ring-2 focus:ring-[#F7CA60]"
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
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#CA571F] to-[#B2200F] text-white shadow-md transition hover:scale-110 active:scale-90 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
                  >
                    {feedbackSubmitting ? (
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    ) : (
                      <SendIcon />
                    )}
                  </button>
                </div>

                {feedbackError && (
                  <p role="alert" className="mt-2 text-xs font-semibold text-[#B2200F]">
                    {feedbackError}
                  </p>
                )}

                {feedbackSuccess && !feedbackError && (
                  <p role="status" className="mt-2 text-xs font-semibold text-green-700">
                    {feedbackSuccess}
                  </p>
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <Divider />

      {/* ================= FOOTER ================= */}
      <PublicFooter />
    </div>
  );
}

export default PublicHome;