import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

/*
  Shared footer (same one used on the public pages).
*/
import PublicFooter from "../../components/public/PublicFooter";

import hivLogo from "../../assets/real_HIV_logo.png";
import virusImg from "../../assets/learn-virus.png";
import houseOverview from "../../assets/house_overview1.png"; // 1st section video poster (shown while the video loads)
import heroVideo from "../../assets/web_landingvid.mp4"; // 1st section background video (loops, NO music)
import hiNew from "../../assets/hi_new.png"; // 1st section character
import upperImage from "../../assets/upper_image.jpg";
import lowerImage from "../../assets/S3.jpg";
import game2 from "../../assets/overview1.jpg";
import gameplayIcon from "../../assets/3d game.png";
import assessmentIcon from "../../assets/AI assessment.png";
import scenarioIcon from "../../assets/scenario.png";
import playerIcon from "../../assets/player.png";

/* -------------------------------------------------------------------------- */
/* ROUTES + API                                                               */
/* -------------------------------------------------------------------------- */

const FEED_PATH = "/community";
const HOME_PATH = "/community/home";
const LEARN_PATH = "/community/learn-hiv";
const CLINICS_PATH = "/community/clinics";
const PROFILE_PATH = "/community/profile";

// The game's itch.io page.
const ITCH_URL =
  "https://hivedevdynamos.itch.io/hive-chain-of-choices?fbclid=IwY2xjawVpRqVleHRuA2FlbQIxMQBwZG9mA3NydGMGYXBwX2lkATAAAR9rd2f4wTIw_-INsZ_HHaFNf3emiAGpRI-AjgStmX8DK9hCBdusTPe85fsVbg_aem_XbHIGzB49kgEHvpPsWVmBw";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
const COMMUNITY_POSTS_URL = `${API_BASE}/public_hive/community-posts/`;

/*
  Height of your top navbar in px. The hero is sized to
  (screen height - NAV_H) so the whole first section fits on screen,
  exactly like your reference image. Tweak this number if needed.
*/
const NAV_H = 118;

/*
  HIVe PALETTE
  #481706 dark maroon brown   #5F2609 deep reddish brown
  #B2200F crimson red         #CA571F burnt orange
  #E28D26 amber orange        #EFAD32 golden yellow
  #F7CA60 soft pastel yellow  #EFD8A5 light cream
*/

/* -------------------------------------------------------------------------- */
/* STYLES                                                                     */
/* -------------------------------------------------------------------------- */
const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Lilita+One&display=swap');";

const PAGE_CSS = `
.community-home { font-family: 'Fredoka', system-ui, sans-serif; }
.community-home .f-head { font-family: 'Lilita One', 'Fredoka', cursive; letter-spacing: .02em; }
.community-home .f-body { font-family: 'Fredoka', system-ui, sans-serif; }

/* scroll reveal: animates IN when visible and OUT when it leaves */
.community-home .reveal {
  opacity: 0;
  filter: blur(6px);
  transition: opacity .8s ease, transform .85s cubic-bezier(.22,1,.36,1), filter .8s ease;
}
.community-home .reveal-up { transform: translateY(48px); }
.community-home .reveal-left { transform: translateX(-64px); }
.community-home .reveal-right { transform: translateX(64px); }
.community-home .reveal-zoom { transform: scale(.88); }
.community-home .reveal-pop { transform: scale(.7) translateY(20px); }
.community-home .reveal-flip { transform: perspective(900px) rotateX(22deg) translateY(46px) scale(.95); transform-origin: 50% 100%; }
.community-home .reveal-tilt { transform: translateX(80px) translateY(30px) rotate(8deg) scale(.9); }
.community-home .reveal-drop { transform: translateY(-36px) scale(.94); }
.community-home .reveal.is-in { opacity: 1; transform: none; filter: none; }

@keyframes hive-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-14px); } }
@keyframes hive-float-sm { 0%,100% { transform: translateY(0) rotate(var(--tilt,0deg)); } 50% { transform: translateY(-8px) rotate(var(--tilt,0deg)); } }
@keyframes hive-blob { 0%,100% { opacity: .55; transform: scale(1); } 50% { opacity: .9; transform: scale(1.08); } }
@keyframes hive-rise { from { opacity: 0; transform: translateY(35px); } to { opacity: 1; transform: translateY(0); } }
@keyframes hive-pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.18); } }
@keyframes hive-ping { 0% { transform: scale(1); opacity: .7; } 80%,100% { transform: scale(2.4); opacity: 0; } }
@keyframes hive-shimmer { 0% { background-position: -400px 0; } 100% { background-position: 400px 0; } }

/* floating viruses / HIV logo */
@keyframes hive-drift {
  0%,100% { transform: translate3d(0,0,0) rotate(var(--r,0deg)); }
  25% { transform: translate3d(14px,-18px,0) rotate(calc(var(--r,0deg) + 9deg)); }
  50% { transform: translate3d(-8px,-30px,0) rotate(calc(var(--r,0deg) - 7deg)); }
  75% { transform: translate3d(-16px,-10px,0) rotate(calc(var(--r,0deg) + 5deg)); }
}
@keyframes hive-bob { 0%,100% { transform: translateY(0) scale(1) rotate(var(--r,0deg)); } 50% { transform: translateY(-22px) scale(1.07) rotate(var(--r,0deg)); } }
@keyframes hive-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

/* shiny sweep across buttons */
@keyframes hive-shine { 0%,55% { left: -80%; } 100% { left: 140%; } }

/* pulsing glow ring for the main call to action
   (same 6px drop as the other hero buttons so all three line up) */
@keyframes hive-ring {
  0%,100% { box-shadow: 0 6px 0 rgba(72,23,6,.45), 0 0 0 0 rgba(239,173,50,.65); }
  60% { box-shadow: 0 6px 0 rgba(72,23,6,.45), 0 0 0 16px rgba(239,173,50,0); }
}

/* ---- hero entrance + ambient motion ---- */
@keyframes hive-letter {
  0% { opacity: 0; transform: translateY(70px) rotate(10deg) scale(.5); filter: blur(8px); }
  60% { opacity: 1; transform: translateY(-10px) rotate(-3deg) scale(1.08); filter: blur(0); }
  100% { opacity: 1; transform: none; filter: none; }
}
@keyframes hive-enter-right {
  0% { opacity: 0; transform: translateX(140px) scale(.9); }
  100% { opacity: 1; transform: none; }
}
@keyframes hive-enter-up {
  0% { opacity: 0; transform: translateY(120px) scale(.92); }
  100% { opacity: 1; transform: none; }
}
@keyframes hive-pop-in {
  0% { opacity: 0; transform: scale(.6) translateY(24px); }
  70% { opacity: 1; transform: scale(1.07) translateY(-3px); }
  100% { opacity: 1; transform: none; }
}
@keyframes hive-underline { from { transform: scaleX(0); opacity: 0; } to { transform: scaleX(1); opacity: 1; } }
@keyframes hive-bounce-down { 0%,100% { transform: translateY(0); opacity: .95; } 50% { transform: translateY(9px); opacity: .45; } }
@keyframes hive-wheel { 0% { transform: translateY(0); opacity: 1; } 100% { transform: translateY(10px); opacity: 0; } }
@keyframes hive-flow { from { background-position: 0 0; } to { background-position: 24px 0; } }

.community-home .hive-float { animation: hive-float 5s ease-in-out infinite; }
.community-home .hive-float-sm { animation: hive-float-sm 4s ease-in-out infinite; }
.community-home .hive-blob { animation: hive-blob 5s ease-in-out infinite; }
.community-home .hive-pulse { animation: hive-pulse 2.4s ease-in-out infinite; }
.community-home .hive-ping { animation: hive-ping 2s cubic-bezier(0,0,.2,1) infinite; }
.community-home .hive-rise { animation: hive-rise .8s ease-out both; }
.community-home .hive-rise-delay-1 { animation: hive-rise .8s ease-out .15s both; }
.community-home .hive-rise-delay-2 { animation: hive-rise .8s ease-out .3s both; }
.community-home .hive-rise-delay-3 { animation: hive-rise .8s ease-out .45s both; }
.community-home .hive-rise-delay-4 { animation: hive-rise .8s ease-out .6s both; }
.community-home .hive-drift { animation: hive-drift 9s ease-in-out infinite; }
.community-home .hive-bob { animation: hive-bob 6s ease-in-out infinite; }
.community-home .hive-spin { animation: hive-spin 28s linear infinite; }
.community-home .hive-ring { animation: hive-ring 2.4s ease-out infinite; }
.community-home .hive-letter { animation: hive-letter .95s cubic-bezier(.22,1,.36,1) both; }
.community-home .hive-enter-right { animation: hive-enter-right 1.1s cubic-bezier(.22,1,.36,1) .35s both; }
.community-home .hive-enter-up { animation: hive-enter-up 1s cubic-bezier(.22,1,.36,1) .35s both; }
.community-home .hive-pop-in { animation: hive-pop-in .8s cubic-bezier(.34,1.56,.64,1) both; }
.community-home .hive-underline { animation: hive-underline .8s cubic-bezier(.22,1,.36,1) 1.5s both; }
.community-home .hive-bounce-down { animation: hive-bounce-down 1.8s ease-in-out infinite; }
.community-home .hive-wheel { animation: hive-wheel 1.6s ease-in-out infinite; }
.community-home .hive-flow {
  background-image: linear-gradient(90deg, #CA571F 50%, transparent 50%);
  background-size: 24px 3px;
  background-repeat: repeat-x;
  animation: hive-flow 1.2s linear infinite;
}
.community-home .hive-skeleton {
  background: linear-gradient(90deg, rgba(255,255,255,.05) 25%, rgba(255,255,255,.14) 50%, rgba(255,255,255,.05) 75%);
  background-size: 800px 100%;
  animation: hive-shimmer 1.6s linear infinite;
}

.community-home .btn-shine { position: relative; overflow: hidden; }
.community-home .btn-shine::after {
  content: ""; position: absolute; top: 0; left: -80%; width: 45%; height: 100%; pointer-events: none;
  background: linear-gradient(120deg, transparent, rgba(255,255,255,.65), transparent);
  transform: skewX(-20deg); animation: hive-shine 3.6s ease-in-out infinite;
}

/* frosted glass (light, used on the 2nd section) */
.community-home .glass {
  background: linear-gradient(135deg, rgba(255,255,255,.62), rgba(255,255,255,.2));
  -webkit-backdrop-filter: blur(18px) saturate(170%);
  backdrop-filter: blur(18px) saturate(170%);
  border: 1.5px solid rgba(255,255,255,.75);
  box-shadow: 0 12px 40px rgba(72,23,6,.18), inset 0 1px 0 rgba(255,255,255,.95);
}

/* CLEAR glass (hero): see-through, no yellow tint, the picture shows through */
.community-home .glass-clear {
  background: linear-gradient(135deg, rgba(255,255,255,.34), rgba(255,255,255,.1));
  -webkit-backdrop-filter: blur(14px) saturate(160%);
  backdrop-filter: blur(14px) saturate(160%);
  border: 1.5px solid rgba(255,255,255,.65);
  box-shadow: 0 10px 34px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.8);
}
.community-home .text-lift { text-shadow: 0 1px 0 rgba(255,255,255,.7), 0 2px 14px rgba(255,255,255,.55); }

/* dark glass (2nd section call to action) */
.community-home .glass-dark {
  background: linear-gradient(135deg, rgba(72,23,6,.92), rgba(95,38,9,.85));
  -webkit-backdrop-filter: blur(16px);
  backdrop-filter: blur(16px);
  border: 1.5px solid rgba(247,202,96,.35);
  box-shadow: 0 16px 40px rgba(72,23,6,.35), inset 0 1px 0 rgba(255,255,255,.12);
}

@media (prefers-reduced-motion: reduce) {
  .community-home .reveal { opacity: 1; transform: none; filter: none; transition: none; }
  .community-home .parallax { transform: none !important; }
  .community-home .hive-float,
  .community-home .hive-float-sm,
  .community-home .hive-blob,
  .community-home .hive-pulse,
  .community-home .hive-ping,
  .community-home .hive-rise,
  .community-home .hive-rise-delay-1,
  .community-home .hive-rise-delay-2,
  .community-home .hive-rise-delay-3,
  .community-home .hive-rise-delay-4,
  .community-home .hive-drift,
  .community-home .hive-bob,
  .community-home .hive-spin,
  .community-home .hive-ring,
  .community-home .hive-letter,
  .community-home .hive-enter-right,
  .community-home .hive-enter-up,
  .community-home .hive-pop-in,
  .community-home .hive-underline,
  .community-home .hive-bounce-down,
  .community-home .hive-wheel,
  .community-home .hive-flow,
  .community-home .hive-skeleton { animation: none !important; }
  .community-home .btn-shine::after { animation: none; display: none; }
}
`;

/* springy pop in / pop out on hover + press */
const POP =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95";
const POP_SOFT =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-1.5 hover:scale-[1.02] active:scale-[0.98]";

/* honeycomb pattern (2nd + 3rd section) */
const HEX_BG = `url("data:image/svg+xml,%3Csvg width='28' height='49' viewBox='0 0 28 49' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.35' fill-rule='nonzero'%3E%3Cpath d='M13.99 9.25l13 7.5v15l-13 7.5L1 31.75v-15l12.99-7.5zM3 17.9v12.7l10.99 6.34 11-6.35V17.9l-11-6.34L3 17.9zM0 15l12.98-7.5V0h-2v6.35L0 12.69v2.3zm0 18.5L12.98 41v8h-2v-6.85L0 35.81v-2.3zM15 0v7.5L27.99 15H28v-2.31h-.01L17 6.35V0h-2zm0 49v-8l12.99-7.5H28v2.31h-.01L17 42.15V49h-2z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`;

/* same pattern in brown, for the light 2nd section */
const HEX_BG_DARK = HEX_BG.replace("%23ffffff", "%235F2609");

/* -------------------------------------------------------------------------- */
/* DATA                                                                       */
/* -------------------------------------------------------------------------- */

const gameFeatures = [
  {
    title: "3D Gameplay",
    text: "Explore immersive 3D worlds and interactive scenes.",
    icon: gameplayIcon,
    variant: "gold",
  },
  {
    title: "Scenario-Based",
    text: "Learn HIV prevention through real-life situations.",
    icon: scenarioIcon,
    variant: "red",
  },
  {
    title: "AI Assessment",
    text: "Behavioral risk insights powered by AI.",
    icon: assessmentIcon,
    variant: "red",
  },
  {
    title: "Your Choices Matter",
    text: "Talk to characters and see how decisions shape outcomes.",
    icon: playerIcon,
    variant: "gold",
  },
];

const featureStyles = {
  gold: {
    glow: "bg-[#EFAD32]/45",
    icon: "from-[#F7CA60] to-[#E28D26]",
    bar: "from-[#F7CA60] to-[#E28D26]",
    num: "text-[#E28D26]/35",
  },
  red: {
    glow: "bg-[#B2200F]/25",
    icon: "from-[#CA571F] to-[#B2200F]",
    bar: "from-[#CA571F] to-[#B2200F]",
    num: "text-[#B2200F]/25",
  },
};

const playSteps = [
  {
    n: "01",
    title: "Meet the characters",
    text: "Step into 3D scenes and talk to people in real-life situations.",
  },
  {
    n: "02",
    title: "Make your choices",
    text: "Every decision you make changes how the story unfolds.",
  },
  {
    n: "03",
    title: "See your insights",
    text: "Get private, AI-powered feedback on your behavioral risk.",
  },
];

const heroChips = [
  {
    label: "Education",
    icon: (
      <>
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
        <path d="M9 12l2 2 4-4" />
      </>
    ),
  },
  {
    label: "Awareness",
    icon: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m21 21-4.3-4.3" />
      </>
    ),
  },
  {
    label: "Support",
    icon: <path d="M12 21s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9Z" />,
  },
];

const pillars = [
  { label: "Share", text: "Tell your story", dot: "bg-[#F7CA60]" },
  { label: "Connect", text: "Meet others", dot: "bg-[#CA571F]" },
  { label: "Support", text: "Lift each other up", dot: "bg-[#EFAD32]" },
];

const categoryStyles = {
  Awareness: "bg-[#F7CA60] text-[#481706]",
  Prevention: "bg-[#E28D26] text-[#481706]",
  Support: "bg-[#5F2609] text-white",
  Testing: "bg-[#CA571F] text-white",
  General: "bg-[#EFD8A5] text-[#481706]",
  Others: "bg-[#B2200F] text-white",
};

const categoryAccent = {
  Awareness: "bg-[#F7CA60]",
  Prevention: "bg-[#E28D26]",
  Support: "bg-[#5F2609]",
  Testing: "bg-[#CA571F]",
  General: "bg-[#EFD8A5]",
  Others: "bg-[#B2200F]",
};

/* footer "Platform" column: Home, Community, Learn HIV, Clinic Directory, Profile */
const footerLinks = [
  { to: HOME_PATH, label: "Home" },
  { to: FEED_PATH, label: "Community" },
  { to: LEARN_PATH, label: "Learn HIV" },
  { to: CLINICS_PATH, label: "Clinic Directory" },
  { to: PROFILE_PATH, label: "Profile" },
];

/* ---- floating viruses / HIV logo per section ---- */
const SHADOW = "drop-shadow-[0_10px_14px_rgba(72,23,6,0.35)]";
const TINY_SHADOW = "drop-shadow-[0_3px_5px_rgba(72,23,6,0.3)]";

const heroFloat = [
  /* ---- original (bigger) ones ---- */
  { src: hivLogo, pos: "right-[4%] top-[9%]", size: "w-14 sm:w-20 lg:w-28 xl:w-32", anim: "hive-bob", dur: "6s", cls: SHADOW },
  { src: virusImg, pos: "left-[2%] top-[38%]", size: "w-9 sm:w-14 lg:w-16", anim: "hive-drift", dur: "10s", delay: "0.5s", rot: "-12deg", cls: SHADOW },
  { src: virusImg, pos: "left-[47%] top-[10%]", size: "w-8 sm:w-12 lg:w-14", anim: "hive-spin", dur: "26s", cls: "opacity-80" },
  { src: hivLogo, pos: "left-[5%] bottom-[8%]", size: "w-12 sm:w-16 lg:w-20", anim: "hive-bob", dur: "7.5s", delay: "1.2s", cls: `hidden sm:block ${SHADOW}` },
  { src: virusImg, pos: "right-[2%] bottom-[32%]", size: "w-10 sm:w-14 lg:w-20", anim: "hive-drift", dur: "12s", delay: "2s", rot: "15deg", cls: SHADOW },
  { src: virusImg, pos: "right-[36%] bottom-[10%]", size: "w-14 lg:w-20", anim: "hive-drift", dur: "11s", delay: "1s", cls: "hidden lg:block blur-[1.5px]" },

  /* ---- NEW: tiny viruses scattered around the hero ---- */
  { src: virusImg, pos: "left-[10%] top-[6%]", size: "w-4 sm:w-5 lg:w-6", anim: "hive-drift", dur: "8s", delay: "0.2s", rot: "10deg", cls: `opacity-80 ${TINY_SHADOW}` },
  { src: virusImg, pos: "left-[22%] top-[16%]", size: "w-3 sm:w-4 lg:w-5", anim: "hive-bob", dur: "5.5s", delay: "0.9s", rot: "-14deg", cls: `opacity-70 ${TINY_SHADOW}` },
  { src: virusImg, pos: "left-[33%] top-[5%]", size: "w-4 lg:w-5", anim: "hive-spin", dur: "20s", cls: `hidden sm:block opacity-70 ${TINY_SHADOW}` },
  { src: virusImg, pos: "left-[58%] top-[18%]", size: "w-3 sm:w-4 lg:w-6", anim: "hive-drift", dur: "9s", delay: "1.4s", rot: "20deg", cls: `opacity-75 ${TINY_SHADOW}` },
  { src: virusImg, pos: "left-[70%] top-[6%]", size: "w-4 sm:w-5 lg:w-6", anim: "hive-bob", dur: "6.5s", delay: "0.4s", rot: "-8deg", cls: `hidden sm:block opacity-80 ${TINY_SHADOW}` },
  { src: virusImg, pos: "right-[14%] top-[30%]", size: "w-3 sm:w-4 lg:w-5", anim: "hive-drift", dur: "7s", delay: "1.8s", rot: "12deg", cls: `opacity-70 ${TINY_SHADOW}` },
  { src: virusImg, pos: "left-[6%] top-[22%]", size: "w-3 sm:w-4", anim: "hive-bob", dur: "6s", delay: "2.2s", rot: "-6deg", cls: `opacity-70 ${TINY_SHADOW}` },
  { src: virusImg, pos: "left-[16%] top-[52%]", size: "w-4 sm:w-5 lg:w-6", anim: "hive-drift", dur: "10s", delay: "0.7s", rot: "16deg", cls: `hidden sm:block opacity-75 ${TINY_SHADOW}` },
  { src: virusImg, pos: "left-[40%] top-[44%]", size: "w-3 lg:w-4", anim: "hive-spin", dur: "24s", delay: "1s", cls: `hidden lg:block opacity-60 ${TINY_SHADOW}` },
  { src: virusImg, pos: "right-[22%] top-[52%]", size: "w-3 sm:w-4 lg:w-5", anim: "hive-bob", dur: "7.5s", delay: "1.1s", rot: "-18deg", cls: `hidden md:block opacity-70 ${TINY_SHADOW}` },
  { src: virusImg, pos: "right-[7%] top-[46%]", size: "w-4 sm:w-5", anim: "hive-drift", dur: "9.5s", delay: "0.3s", rot: "8deg", cls: `opacity-80 ${TINY_SHADOW}` },
  { src: virusImg, pos: "left-[28%] bottom-[20%]", size: "w-3 sm:w-4 lg:w-5", anim: "hive-drift", dur: "8.5s", delay: "1.6s", rot: "-10deg", cls: `hidden sm:block opacity-70 ${TINY_SHADOW}` },
  { src: virusImg, pos: "left-[48%] bottom-[6%]", size: "w-4 lg:w-6", anim: "hive-bob", dur: "6.8s", delay: "0.5s", rot: "14deg", cls: `hidden lg:block opacity-75 ${TINY_SHADOW}` },
  { src: virusImg, pos: "right-[28%] bottom-[22%]", size: "w-3 sm:w-4", anim: "hive-spin", dur: "22s", delay: "0.8s", cls: `opacity-65 ${TINY_SHADOW}` },
  { src: virusImg, pos: "right-[5%] bottom-[10%]", size: "w-4 sm:w-5 lg:w-6", anim: "hive-drift", dur: "11s", delay: "2.4s", rot: "-12deg", cls: `opacity-80 ${TINY_SHADOW}` },
  { src: virusImg, pos: "left-[12%] bottom-[30%]", size: "w-3 sm:w-4", anim: "hive-bob", dur: "5.8s", delay: "1.3s", rot: "6deg", cls: `opacity-70 ${TINY_SHADOW}` },

  /* ---- NEW: tiny real HIV logos ---- */
  { src: hivLogo, pos: "left-[18%] top-[8%]", size: "w-5 sm:w-7 lg:w-9", anim: "hive-bob", dur: "7s", delay: "0.6s", rot: "-8deg", cls: `opacity-90 ${TINY_SHADOW}` },
  { src: hivLogo, pos: "left-[38%] top-[30%]", size: "w-5 lg:w-7", anim: "hive-drift", dur: "9s", delay: "1.5s", rot: "10deg", cls: `hidden lg:block opacity-80 ${TINY_SHADOW}` },
  { src: hivLogo, pos: "right-[18%] top-[6%]", size: "w-5 sm:w-6 lg:w-8", anim: "hive-bob", dur: "6.4s", delay: "0.2s", rot: "6deg", cls: `hidden sm:block opacity-90 ${TINY_SHADOW}` },
  { src: hivLogo, pos: "right-[10%] top-[60%]", size: "w-5 sm:w-6 lg:w-8", anim: "hive-drift", dur: "10.5s", delay: "1s", rot: "-12deg", cls: `opacity-85 ${TINY_SHADOW}` },
  { src: hivLogo, pos: "left-[3%] top-[62%]", size: "w-5 sm:w-6 lg:w-7", anim: "hive-bob", dur: "7.8s", delay: "2s", rot: "8deg", cls: `opacity-85 ${TINY_SHADOW}` },
  { src: hivLogo, pos: "left-[30%] bottom-[8%]", size: "w-5 lg:w-7", anim: "hive-drift", dur: "8.8s", delay: "0.9s", rot: "-6deg", cls: `hidden md:block opacity-80 ${TINY_SHADOW}` },
  { src: hivLogo, pos: "right-[30%] bottom-[6%]", size: "w-5 sm:w-6 lg:w-8", anim: "hive-bob", dur: "6.2s", delay: "1.7s", rot: "14deg", cls: `hidden sm:block opacity-90 ${TINY_SHADOW}` },
];

const gameFloat = [
  { src: virusImg, pos: "left-[2%] top-[4%]", size: "w-12 sm:w-20 lg:w-24", anim: "hive-drift", dur: "11s", rot: "-10deg", cls: "opacity-70" },
  { src: hivLogo, pos: "right-[3%] top-[3%]", size: "w-14 sm:w-20 lg:w-24", anim: "hive-bob", dur: "7s", delay: "1s", cls: "opacity-70" },
  { src: virusImg, pos: "left-[4%] bottom-[3%]", size: "w-10 sm:w-16 lg:w-20", anim: "hive-bob", dur: "8s", delay: "0.6s", cls: "opacity-60" },
  { src: hivLogo, pos: "right-[5%] bottom-[3%]", size: "w-10 sm:w-14 lg:w-16", anim: "hive-drift", dur: "10s", delay: "1.6s", rot: "12deg", cls: "opacity-60" },
];

const postsFloat = [
  { src: virusImg, pos: "left-[3%] top-[5%]", size: "w-10 sm:w-16 lg:w-24", anim: "hive-drift", dur: "10s", rot: "-8deg", cls: "opacity-30" },
  { src: hivLogo, pos: "right-[4%] top-[4%]", size: "w-12 sm:w-20 lg:w-28", anim: "hive-bob", dur: "7s", delay: "0.5s", cls: "opacity-30" },
  { src: virusImg, pos: "left-[6%] bottom-[4%]", size: "w-10 sm:w-14 lg:w-20", anim: "hive-bob", dur: "8s", delay: "1s", cls: "opacity-25" },
  { src: virusImg, pos: "right-[8%] bottom-[6%]", size: "w-8 lg:w-14", anim: "hive-spin", dur: "30s", cls: "hidden md:block opacity-25" },
];

/* -------------------------------------------------------------------------- */
/* ICONS                                                                      */
/* -------------------------------------------------------------------------- */

const svgBase = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

const ArrowIcon = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" {...svgBase}>
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);

const HeartIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" {...svgBase}>
    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
  </svg>
);

const CommentIcon = ({ size = 15 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} {...svgBase}>
    <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
  </svg>
);

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
    <path d="M8 5v14l11-7z" />
  </svg>
);

/* -------------------------------------------------------------------------- */
/* SMALL COMPONENTS                                                           */
/* -------------------------------------------------------------------------- */

/* Fades/slides in when scrolled into view and back out when it leaves */
function Reveal({ children, className = "", variant = "up", delay = 0 }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;

    if (!el || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setShown(entry.isIntersecting),
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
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

/* Letter-by-letter bouncy heading (each letter keeps the vertical gradient) */
function SplitText({ text, baseDelay = 0.3, step = 0.05 }) {
  let index = 0;

  return (
    <span aria-label={text}>
      {text.split(" ").map((word, w) => (
        <span key={w} aria-hidden="true" className="inline-block whitespace-nowrap">
          {Array.from(word).map((ch, i) => {
            const delay = baseDelay + index * step;
            index += 1;

            return (
              <span
                key={i}
                className="hive-letter inline-block bg-gradient-to-b from-[#B2200F] via-[#5F2609] to-[#481706] bg-clip-text text-transparent"
                style={{ animationDelay: `${delay}s` }}
              >
                {ch}
              </span>
            );
          })}
          {w < text.split(" ").length - 1 ? "\u00A0" : ""}
        </span>
      ))}
    </span>
  );
}

/* Floating virus / HIV-logo layer: decorative, scales on every screen size.
   `speed` adds a gentle scroll parallax (only the hero section sets --sy). */
function FloatField({ items, speed = 0 }) {
  return (
    <div
      aria-hidden="true"
      className="parallax pointer-events-none absolute inset-0 z-[5] overflow-hidden"
      style={
        speed
          ? { transform: `translate3d(0, calc(var(--sy, 0) * ${speed}px), 0)` }
          : undefined
      }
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

/* thick gradient divider between sections */
const Divider = () => (
  <div className="h-2.5 w-full bg-gradient-to-r from-[#481706] via-[#B2200F] to-[#EFAD32]" />
);

/*
  "GET IT ON itch.io" badge.
  compact = the hero size: fixed height + full width, so it lines up exactly
  with the "Explore HIVe" and "Visit Community" buttons next to it.
*/
const ItchButton = ({ className = "", compact = false }) => (
  <a
    href={ITCH_URL}
    target="_blank"
    rel="noreferrer"
    className={`btn-shine flex items-center justify-center rounded-2xl border-[3px] border-white bg-gradient-to-b from-[#2a2a2a] to-black text-left text-white shadow-[0_6px_0_rgba(72,23,6,0.4),0_12px_22px_rgba(0,0,0,0.3)] hover:border-[#FA5C5C] ${
      compact ? "h-14 gap-2.5 px-3" : "gap-4 px-6 py-3"
    } ${POP} ${className}`}
  >
    <svg
      viewBox="0 0 24 24"
      className={compact ? "h-7 w-7 shrink-0" : "h-10 w-10"}
      fill="#FA5C5C"
      aria-hidden="true"
    >
      <path d="M6 7h12a4.5 4.5 0 0 1 4.4 3.6l.5 3A3.2 3.2 0 0 1 17.6 16L15.8 14H8.2L6.4 16A3.2 3.2 0 0 1 1.1 13.6l.5-3A4.5 4.5 0 0 1 6 7zm1.2 2.2v1.2H6v1.6h1.2v1.2h1.6V12H10v-1.6H8.8V9.2H7.2zm8.6.4a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm2.4 1.8a1 1 0 1 0 0 2 1 1 0 0 0 0-2z" />
    </svg>
    <span className="flex flex-col leading-tight">
      <span className="text-[10px] font-semibold tracking-wide">GET IT ON</span>
      <span className={`f-head tracking-tight ${compact ? "text-xl" : "text-3xl"}`}>
        itch.io
      </span>
    </span>
  </a>
);

/* "Mar 4" style date, empty if the API sends nothing usable */
const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

/*
  POST MEDIA
  Community posts store their pictures / videos in `media_items`
  (each item: { media_link, media_type: "image" | "video" }), the same
  field the Community page uses. Older field names are still checked as
  a fallback. A relative path such as "/media/posts/a.jpg" is turned into
  a full URL using the backend's address.
*/
function resolveMediaUrl(value) {
  if (!value || typeof value !== "string") return "";

  const url = value.trim();

  if (!url) return "";
  if (/^(https?:)?\/\//i.test(url) || url.startsWith("data:") || url.startsWith("blob:")) {
    return url;
  }

  let origin = "";

  try {
    origin = new URL(API_BASE).origin;
  } catch {
    origin = "";
  }

  return `${origin}${url.startsWith("/") ? "" : "/"}${url}`;
}

/* legacy single-picture field names (fallback only) */
function getLegacyImage(post) {
  const first = (value) => {
    if (Array.isArray(value)) value = value[0];

    if (value && typeof value === "object") {
      return value.url ?? value.image ?? value.image_url ?? value.file ?? "";
    }

    return value;
  };

  return resolveMediaUrl(
    first(post.image_url) ||
      first(post.image) ||
      first(post.post_image) ||
      first(post.photo) ||
      first(post.picture) ||
      first(post.thumbnail) ||
      first(post.media_url) ||
      first(post.media) ||
      first(post.images) ||
      first(post.attachments)
  );
}

/* Returns the picture to show for a post: { url, type, extra } */
function getPostMedia(post) {
  if (!post) return { url: "", type: "image", extra: 0 };

  const items = Array.isArray(post.media_items)
    ? post.media_items.filter((item) => item && item.media_link)
    : [];

  if (items.length > 0) {
    const firstImage = items.find((item) => item.media_type !== "video");
    const chosen = firstImage || items[0];

    return {
      url: resolveMediaUrl(chosen.media_link),
      type: chosen.media_type === "video" ? "video" : "image",
      extra: items.length - 1,
    };
  }

  return { url: getLegacyImage(post), type: "image", extra: 0 };
}

/* Picture (or video preview) inside a post. Hides itself if it cannot load. */
function PostImage({ media, alt, className = "" }) {
  const [failed, setFailed] = useState(false);

  if (!media?.url || failed) return null;

  if (media.type === "video") {
    return (
      <video
        src={media.url}
        muted
        playsInline
        preload="metadata"
        onError={() => setFailed(true)}
        className={`bg-black object-cover ${className}`}
      />
    );
  }

  return (
    <img
      src={media.url}
      alt={alt}
      loading="lazy"
      draggable="false"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}

/* One community post card (featured = large, compact = timeline entry) */
function PostCard({ post, featured = false }) {
  const categoryClass = categoryStyles[post.category] || categoryStyles.Others;
  const accent = categoryAccent[post.category] || categoryAccent.Others;
  const author = post.author_display || "Community Member";
  const date = formatDate(post.created_at);
  const media = getPostMedia(post);
  const hasMedia = Boolean(media.url);
  const isVideo = media.type === "video";

  return (
    <Link
      to={FEED_PATH}
      className={`group relative flex h-full flex-col overflow-hidden rounded-3xl border-[3px] border-white/80 bg-[#FFF9EC] shadow-[0_8px_0_rgba(0,0,0,0.3)] hover:border-[#F7CA60] hover:shadow-[0_12px_0_rgba(0,0,0,0.3)] ${POP_SOFT} ${
        featured ? "min-h-[340px] p-6 sm:p-9" : "p-4 sm:p-5"
      }`}
    >
      {/* category colour stripe */}
      <span className={`absolute left-0 top-0 h-full w-2 ${accent}`} />

      {/* big decorative quote mark (only when the post has no picture) */}
      {!hasMedia && (
        <span
          className={`f-head pointer-events-none absolute right-4 top-0 select-none leading-none text-[#EFD8A5]/60 transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110 ${
            featured ? "text-[7rem]" : "text-[4.5rem]"
          }`}
          aria-hidden="true"
        >
          &ldquo;
        </span>
      )}

      <div className="relative flex flex-wrap items-center gap-2.5">
        {featured && (
          <span className="rounded-full bg-gradient-to-r from-[#B2200F] to-[#CA571F] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white">
            Latest story
          </span>
        )}
        <span
          className={`rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide ${categoryClass}`}
        >
          {post.category || "Others"}
        </span>
        {date && (
          <span className="text-[11px] font-semibold text-[#5F2609]/60">{date}</span>
        )}
      </div>

      {/* title + text (compact posts: picture thumbnail on the left) */}
      <div className={!featured && hasMedia ? "relative mt-3 flex items-start gap-3" : "relative"}>
        {!featured && hasMedia && (
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 border-white shadow-[0_3px_0_rgba(72,23,6,0.2)] sm:h-24 sm:w-24">
            <PostImage
              media={media}
              alt={post.title || "Community post picture"}
              className="h-full w-full"
            />
            {isVideo && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/30 text-white">
                <PlayIcon />
              </span>
            )}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h3
            className={`f-head text-[#481706] transition-colors group-hover:text-[#B2200F] ${
              featured
                ? "mt-3 line-clamp-2 text-3xl sm:text-4xl"
                : `line-clamp-1 text-lg sm:text-xl ${hasMedia ? "" : "mt-3"}`
            }`}
          >
            {post.title}
          </h3>

          <p
            className={`mt-2 text-[#5F2609]/85 ${
              featured
                ? `${hasMedia ? "line-clamp-3" : "line-clamp-5"} text-base leading-8 sm:text-lg`
                : "line-clamp-2 text-sm leading-6"
            }`}
          >
            {post.content}
          </p>
        </div>
      </div>

      {/* featured post: the picture fills the space under the text */}
      {featured && hasMedia && (
        <div className="relative mb-4 mt-5 min-h-[200px] flex-1 overflow-hidden rounded-2xl border-[3px] border-white shadow-[0_5px_0_rgba(72,23,6,0.2)]">
          <PostImage
            media={media}
            alt={post.title || "Community post picture"}
            className="absolute inset-0 h-full w-full transition-transform duration-700 group-hover:scale-105"
          />

          {isVideo && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/25">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-[#B2200F] shadow-lg">
                <PlayIcon />
              </span>
            </span>
          )}

          {media.extra > 0 && (
            <span className="f-head absolute bottom-3 right-3 rounded-full bg-[#481706]/85 px-3 py-1 text-sm text-[#F7CA60] shadow">
              +{media.extra} more
            </span>
          )}
        </div>
      )}

      <div className="relative mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[#EFD8A5] pt-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="f-head flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#EFAD32] to-[#CA571F] text-sm text-white shadow">
            {author.charAt(0).toUpperCase()}
          </span>
          <span className="truncate text-xs font-semibold text-[#5F2609]/80">
            {author}
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold text-[#5F2609]/70">
          <span className="flex items-center gap-1.5">
            <HeartIcon />
            {post.likes_count ?? 0}
          </span>
          <span className="flex items-center gap-1.5">
            <CommentIcon />
            {post.comments_count ?? 0}
          </span>
          <span className="flex items-center gap-1 text-[#B2200F] opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100">
            <ArrowIcon />
          </span>
        </div>
      </div>
    </Link>
  );
}

/* -------------------------------------------------------------------------- */
/* PAGE                                                                       */
/* -------------------------------------------------------------------------- */

function CommunityHome() {
  const [latestPosts, setLatestPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(Boolean(API_BASE));

  const heroRef = useRef(null);
  const barRef = useRef(null);

  // 1st section background video: loops forever, always muted (NO music).
  const videoRef = useRef(null);

  useEffect(() => {
    document.title = "Home | HIVe";

    const fetchLatestPosts = async () => {
      if (!API_BASE) return;

      try {
        const response = await axios.get(COMMUNITY_POSTS_URL, {
          withCredentials: true,
        });

        setLatestPosts((response.data.posts || []).slice(0, 4));
      } catch (error) {
        console.error("Failed to load latest posts:", error);
      } finally {
        setPostsLoading(false);
      }
    };

    fetchLatestPosts();
  }, []);

  // Hero video: keep it muted (no music) and make sure it plays.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;
    video.loop = true;
    video.play().catch(() => {});
  }, []);

  // Pause the hero video when the hero is off screen, resume when it is back.
  useEffect(() => {
    const hero = heroRef.current;
    const video = videoRef.current;

    if (!hero || !video || typeof IntersectionObserver === "undefined") {
      return undefined;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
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

  // Scroll progress bar + hero parallax
  // (the back-to-top button lives in PublicFooter)
  useEffect(() => {
    let ticking = false;

    const update = () => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;

      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
      }

      if (heroRef.current) {
        heroRef.current.style.setProperty("--sy", String(Math.min(y, 1000)));
      }

      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const [featuredPost, ...otherPosts] = latestPosts;

  return (
    /*
      overflow-x-CLIP (not "hidden"): "hidden" turns this <main> into its own
      scroll container, which is what produced the SECOND scroll bar next to
      the browser's one. "clip" hides sideways overflow without creating a
      scroll container, so only the normal page scroll bar remains.
    */
    <main className="community-home w-full max-w-full overflow-x-clip bg-[#EFD8A5] text-[#481706]">
      <style>{FONT_IMPORT}</style>
      <style>{PAGE_CSS}</style>

      {/* scroll progress bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[60] h-1.5 w-full"
      >
        <div
          ref={barRef}
          className="h-full origin-left bg-gradient-to-r from-[#F7CA60] via-[#E28D26] to-[#B2200F]"
          style={{ transform: "scaleX(0)" }}
        />
      </div>

      {/* ============================================================
          1. HERO: background VIDEO (loops, no music) + clear glassy look,
             fits under the navbar
             (web_landingvid.mp4, house_overview1.png as poster, hi_new.png)
      ============================================================ */}
      <section
        ref={heroRef}
        className="relative flex w-full flex-col overflow-hidden lg:h-[var(--hero-h)] lg:min-h-[600px]"
        style={{
          "--hero-h": `calc(100svh - ${NAV_H}px)`,
          minHeight: `calc(100svh - ${NAV_H}px)`,
        }}
      >
        {/* background video: LOOPS forever, always muted (no music).
            onEnded is a safety net that restarts it if a browser ever stops it. */}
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

        {/* only a whisper of white so the picture stays clear (no yellow) */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/25 via-white/5 to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-transparent" />

        {/* floating HIV logo + viruses (drift upward slightly while scrolling) */}
        <FloatField items={heroFloat} speed={-0.14} />

        {/* ---------- Desktop character: stands on the bottom edge ---------- */}
        <div
          className="parallax pointer-events-none absolute bottom-0 right-[3%] z-10 hidden h-full w-[46%] items-end justify-center lg:flex xl:right-[9%] xl:w-[42%]"
          style={{ transform: "translate3d(0, calc(var(--sy, 0) * 0.1px), 0)" }}
        >
          <div className="hive-enter-right flex h-[84%] w-full items-end justify-center">
            <img
              src={hiNew}
              alt="HIVe character"
              className="hive-float block h-full w-auto max-w-full object-contain object-bottom drop-shadow-[0_20px_30px_rgba(72,23,6,0.35)]"
            />
          </div>
        </div>

        <div className="relative z-20 mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 pt-5 sm:px-10 sm:pt-7 lg:px-16 lg:pb-10 lg:pt-6">
          {/* ---------- TOP + CENTER: chips and the welcome heading ---------- */}
          <div className="flex flex-col items-center text-center">
            <div
              className="hive-pop-in glass-clear inline-flex flex-wrap items-center justify-center gap-2 rounded-full py-1.5 pl-3 pr-3 sm:gap-3"
              style={{ animationDelay: "0.1s" }}
            >
              <img
                src={hivLogo}
                alt="HIV awareness ribbon"
                className="h-11 w-auto object-contain drop-shadow-[0_3px_6px_rgba(72,23,6,0.35)] sm:h-12"
              />

              {heroChips.map((chip, i) => (
                <span
                  key={chip.label}
                  className={`hive-pop-in flex items-center gap-1.5 rounded-full border border-white/70 bg-white/25 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#481706] backdrop-blur-md hover:border-white hover:bg-white/60 hover:text-[#B2200F] sm:text-xs ${POP}`}
                  style={{ animationDelay: `${0.3 + i * 0.12}s` }}
                >
                  <svg viewBox="0 0 24 24" width="14" height="14" {...svgBase}>
                    {chip.icon}
                  </svg>
                  {chip.label}
                </span>
              ))}
            </div>

            <h1 className="f-head mt-4 text-5xl leading-[1.05] drop-shadow-[0_4px_0_rgba(255,255,255,0.85)] sm:text-6xl lg:text-7xl">
              <SplitText text="WELCOME TO HIVE !!" baseDelay={0.45} step={0.055} />
            </h1>

            {/* underline swoosh that draws itself */}
            <span className="hive-underline mt-2 block h-1.5 w-40 origin-center rounded-full bg-gradient-to-r from-[#F7CA60] via-[#E28D26] to-[#B2200F] sm:w-56" />
          </div>

          {/* ---------- MAIN CONTENT ---------- */}
          <div className="flex flex-1 items-center py-8 lg:py-4">
            <div className="relative z-20 mx-auto w-full max-w-xl text-center lg:mx-0 lg:w-[54%] lg:max-w-none lg:text-left">
              <p className="f-body hive-rise-delay-2 glass-clear text-lift mx-auto max-w-xl rounded-3xl px-5 py-4 text-base font-semibold leading-7 text-[#481706] sm:text-lg lg:mx-0">
                A safe and supportive space for HIV education, awareness, and
                prevention. Together, we can break stigma, share knowledge, and
                build a more informed community.
              </p>

              {/* Buttons: one row, same height + same width, perfectly aligned */}
              <div className="mx-auto mt-7 grid w-full max-w-xl grid-cols-1 gap-3 sm:grid-cols-3 lg:mx-0 lg:max-w-[600px]">
                <Link
                  to={LEARN_PATH}
                  className={`hive-pop-in btn-shine hive-ring f-head group flex h-14 w-full items-center justify-center gap-2 rounded-full border-[3px] border-white bg-gradient-to-b from-[#E28D26] via-[#CA571F] to-[#B2200F] px-3 text-base uppercase tracking-wide text-white ${POP}`}
                  style={{ animationDelay: "1.3s" }}
                >
                  Explore HIV
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#B2200F] transition-transform duration-300 group-hover:translate-x-1">
                    <ArrowIcon />
                  </span>
                </Link>

                <Link
                  to={FEED_PATH}
                  className={`hive-pop-in glass-clear f-head flex h-14 w-full items-center justify-center rounded-full border-[3px] border-white px-3 text-base uppercase tracking-wide text-[#481706] shadow-[0_6px_0_rgba(72,23,6,0.2)] hover:bg-[#B2200F] hover:text-white ${POP}`}
                  style={{ animationDelay: "1.45s" }}
                >
                  Visit Community
                </Link>

                <div className="hive-pop-in w-full" style={{ animationDelay: "1.6s" }}>
                  <ItchButton compact className="w-full" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ---------- Mobile / tablet character: touches the bottom edge ---------- */}
        <div className="hive-enter-up pointer-events-none relative z-10 flex justify-center lg:hidden">
          <img
            src={hiNew}
            alt="HIVe character"
            className="hive-float block h-auto max-h-[380px] w-auto max-w-[80%] object-contain object-bottom drop-shadow-[0_20px_30px_rgba(72,23,6,0.35)] sm:max-h-[500px]"
          />
        </div>

        {/* scroll cue */}
        <div
          aria-hidden="true"
          className="hive-pop-in pointer-events-none absolute bottom-3 left-1/2 z-20 hidden -translate-x-1/2 lg:block"
          style={{ animationDelay: "2s" }}
        >
          <div className="hive-bounce-down flex h-10 w-6 items-start justify-center rounded-full border-2 border-[#5F2609]/60 bg-white/30 pt-1.5 backdrop-blur">
            <span className="hive-wheel block h-2 w-1 rounded-full bg-[#B2200F]" />
          </div>
        </div>
      </section>

      <Divider />

      {/* ============================================================
          2. MEET THE GAME
      ============================================================ */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#FFF8E6] via-[#FBE6B4] to-[#F7CA60]/70 px-4 py-14 sm:px-6 sm:py-20 lg:px-10 lg:py-24">
        {/* honeycomb texture + soft colour glows */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: HEX_BG_DARK, backgroundSize: "56px 98px" }}
        />
        <div className="hive-blob pointer-events-none absolute -left-28 top-16 h-80 w-80 rounded-full bg-[#CA571F]/25 blur-3xl" />
        <div className="hive-blob pointer-events-none absolute -right-28 bottom-24 h-96 w-96 rounded-full bg-[#B2200F]/20 blur-3xl" />
        <div className="pointer-events-none absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 rounded-full bg-white/70 blur-3xl" />

        <FloatField items={gameFloat} />

        <div className="relative z-10 mx-auto max-w-[1300px]">
          {/* ---- heading ---- */}
          <div className="mx-auto mb-14 flex max-w-3xl flex-col items-center text-center">
            <Reveal variant="drop">
              <div className={`mb-5 inline-flex items-center gap-2 rounded-full border border-[#CA571F]/30 bg-white/70 px-4 py-2 shadow-[0_4px_14px_rgba(72,23,6,0.12)] backdrop-blur ${POP}`}>
                <span className="relative flex h-3 w-3">
                  <span className="hive-ping absolute inline-flex h-full w-full rounded-full bg-[#B2200F]" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-[#B2200F]" />
                </span>
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#5F2609]">
                  Meet the game
                </span>
              </div>
            </Reveal>

            <Reveal variant="pop" delay={80}>
              <h2 className="f-head text-4xl leading-[1.05] text-[#481706] drop-shadow-[0_3px_0_rgba(255,255,255,0.85)] sm:text-5xl lg:text-6xl">
                HIVe:{" "}
                <span className="bg-gradient-to-r from-[#B2200F] to-[#CA571F] bg-clip-text text-transparent">
                  Chain of Choices
                </span>
              </h2>
            </Reveal>

            <Reveal variant="up" delay={160}>
              <p className="mt-5 text-base font-medium leading-8 text-[#5F2609] sm:text-lg">
                An interactive mobile experience that uses behavioral science
                and AI to promote HIV awareness. Make decisions, meet
                characters, and see how every choice shapes your story and your
                risk level.
              </p>
            </Reveal>
          </div>

          {/* ---- showcase + features ---- */}
          <div className="grid items-center gap-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16">
            {/* LEFT: gameplay showcase (framed screen + overlapping shots) */}
            <Reveal variant="left">
              <div className="relative mx-auto w-full max-w-[620px] pb-12 sm:pb-14">
                {/* glow behind the frame */}
                <div className="pointer-events-none absolute -inset-4 rounded-[44px] bg-gradient-to-br from-[#EFAD32]/50 via-[#CA571F]/25 to-[#B2200F]/30 blur-2xl" />

                {/* sticker */}
                <div
                  className="hive-float-sm absolute -left-2 -top-5 z-30 flex items-center gap-2 rounded-full border-[3px] border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-4 py-1.5 shadow-[0_5px_0_rgba(72,23,6,0.35)] sm:-left-5"
                  style={{ "--tilt": "-6deg" }}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-[#F7CA60]" />
                  <span className="f-head text-sm text-white sm:text-base">Mobile Game</span>
                </div>

                {/* floating glass badge */}
                <div
                  className="hive-float-sm glass absolute -right-1 top-10 z-30 hidden items-center gap-2 rounded-2xl px-3 py-2 sm:flex sm:-right-4"
                  style={{ "--tilt": "4deg", animationDelay: "0.8s" }}
                >
                  <img src={assessmentIcon} alt="" className="h-7 w-7 object-contain" />
                  <div className="leading-tight">
                    <p className="f-head text-sm text-[#481706]">AI Assessment</p>
                    <p className="text-[10px] font-semibold text-[#5F2609]/70">Private &amp; anonymized</p>
                  </div>
                </div>

                {/* main framed screenshot */}
                <Reveal variant="flip">
                  <div className={`group relative overflow-hidden rounded-[30px] border-4 border-white bg-[#481706] shadow-[0_14px_0_rgba(72,23,6,0.28),0_30px_50px_rgba(72,23,6,0.25)] ${POP_SOFT}`}>
                    {/* fake window bar */}
                    <div className="flex items-center gap-1.5 bg-gradient-to-r from-[#481706] to-[#5F2609] px-4 py-2.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#B2200F]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#EFAD32]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#F7CA60]" />
                      <span className="f-head ml-3 truncate text-xs tracking-wide text-[#EFD8A5]/80">
                        Chain of Choices
                      </span>
                    </div>

                    <div className="relative overflow-hidden">
                      <img
                        src={upperImage}
                        alt="HIVe: Chain of Choices gameplay"
                        loading="lazy"
                        className="h-[220px] w-full object-cover transition-transform duration-700 group-hover:scale-105 sm:h-[320px] lg:h-[340px]"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#481706]/55 to-transparent" />
                    </div>
                  </div>
                </Reveal>

                {/* overlapping shots */}
                <Reveal variant="pop" delay={150} className="absolute -bottom-0 left-2 z-20 w-[42%] sm:left-0">
                  <div className={`group -rotate-3 overflow-hidden rounded-[20px] border-4 border-white shadow-[0_8px_0_rgba(72,23,6,0.3)] hover:rotate-0 ${POP_SOFT}`}>
                    <img
                      src={lowerImage}
                      alt="HIVe: Chain of Choices scene"
                      loading="lazy"
                      className="h-[100px] w-full object-cover transition-transform duration-700 group-hover:scale-110 sm:h-[140px]"
                    />
                  </div>
                </Reveal>

                <Reveal variant="pop" delay={280} className="absolute -bottom-0 right-2 z-20 w-[42%] sm:right-0">
                  <div className={`group rotate-3 overflow-hidden rounded-[20px] border-4 border-white shadow-[0_8px_0_rgba(72,23,6,0.3)] hover:rotate-0 ${POP_SOFT}`}>
                    <img
                      src={game2}
                      alt="HIVe: Chain of Choices gameplay scene"
                      loading="lazy"
                      className="h-[100px] w-full object-cover transition-transform duration-700 group-hover:scale-110 sm:h-[140px]"
                    />
                  </div>
                </Reveal>
              </div>
            </Reveal>

            {/* RIGHT: feature cards */}
            <div>
              <Reveal variant="right">
                <p className="f-head mb-5 flex items-center gap-3 text-2xl text-[#B2200F] sm:text-3xl">
                  What you can do
                  <span className="h-1 flex-1 rounded-full bg-gradient-to-r from-[#CA571F]/60 to-transparent" />
                </p>
              </Reveal>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
                {gameFeatures.map((feature, index) => {
                  const s = featureStyles[feature.variant];

                  return (
                    <Reveal key={feature.title} variant="flip" delay={index * 110} className="h-full">
                      <article
                        className={`group relative flex h-full flex-col overflow-hidden rounded-[26px] border-2 border-white bg-white/70 p-5 shadow-[0_10px_0_rgba(72,23,6,0.14),0_18px_30px_rgba(72,23,6,0.1)] backdrop-blur-md hover:border-[#F7CA60] ${POP_SOFT}`}
                      >
                        {/* top colour bar */}
                        <div className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${s.bar}`} />
                        {/* corner glow */}
                        <div className={`pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full blur-2xl transition-opacity duration-500 group-hover:opacity-100 ${s.glow} opacity-70`} />
                        {/* big number */}
                        <span className={`f-head pointer-events-none absolute right-4 top-3 select-none text-5xl leading-none ${s.num}`}>
                          0{index + 1}
                        </span>

                        <div
                          className={`relative flex h-16 w-16 items-center justify-center rounded-2xl border-[3px] border-white bg-gradient-to-br shadow-[0_5px_0_rgba(72,23,6,0.2)] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110 ${s.icon}`}
                        >
                          <img src={feature.icon} alt="" className="h-9 w-9 object-contain" />
                        </div>

                        <h3 className="f-head relative mt-4 text-2xl leading-tight text-[#481706]">
                          {feature.title}
                        </h3>
                        <p className="relative mt-1.5 text-sm font-medium leading-relaxed text-[#5F2609] sm:text-[15px]">
                          {feature.text}
                        </p>
                      </article>
                    </Reveal>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ---- how it plays ---- */}
          <div className="mt-20">
            <Reveal variant="up">
              <div className="mb-10 text-center">
                <p className="f-head text-3xl text-[#481706] sm:text-4xl">How it plays</p>
                <span className="mx-auto mt-2 block h-1.5 w-24 rounded-full bg-gradient-to-r from-[#F7CA60] via-[#E28D26] to-[#B2200F]" />
              </div>
            </Reveal>

            <div className="relative grid gap-6 md:grid-cols-3 md:gap-8">
              {/* animated dashed connector (desktop) */}
              <div
                aria-hidden="true"
                className="hive-flow pointer-events-none absolute left-[16%] right-[16%] top-9 z-0 hidden h-[3px] md:block"
              />

              {playSteps.map((step, index) => (
                <Reveal key={step.n} variant="up" delay={index * 140} className="relative z-10">
                  <div className={`glass group flex h-full flex-col items-center rounded-[26px] px-6 pb-7 pt-5 text-center ${POP_SOFT}`}>
                    <span className="f-head flex h-[58px] w-[58px] items-center justify-center rounded-full border-[3px] border-white bg-gradient-to-br from-[#E28D26] to-[#B2200F] text-2xl text-white shadow-[0_5px_0_rgba(72,23,6,0.3)] transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110">
                      {step.n}
                    </span>
                    <h4 className="f-head mt-4 text-xl text-[#481706] sm:text-2xl">{step.title}</h4>
                    <p className="mt-2 text-sm font-medium leading-relaxed text-[#5F2609] sm:text-base">
                      {step.text}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          {/* ---- CTA bar ---- */}
          <Reveal variant="flip" delay={100} className="mt-16">
            <div className="glass-dark relative overflow-hidden rounded-[32px] px-6 py-8 sm:px-10 lg:px-12">
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.1]"
                style={{ backgroundImage: HEX_BG, backgroundSize: "56px 98px" }}
              />
              <div className="hive-blob pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#EFAD32]/30 blur-3xl" />

              <div className="relative flex flex-col items-center justify-between gap-7 lg:flex-row">
                <div className="text-center lg:text-left">
                  <p className="f-head text-3xl text-white sm:text-4xl">
                    Ready to make your{" "}
                    <span className="bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] bg-clip-text text-transparent">
                      first choice?
                    </span>
                  </p>

                  <div className="mt-4 flex flex-wrap justify-center gap-2.5 lg:justify-start">
                    {["Educational Use", "Privacy Protected", "Anonymized Data"].map((label) => (
                      <span
                        key={label}
                        className="flex items-center gap-2 rounded-full border border-[#F7CA60]/40 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#EFD8A5] backdrop-blur sm:text-sm"
                      >
                        <span className="h-2 w-2 rounded-full bg-gradient-to-br from-[#F7CA60] to-[#CA571F]" />
                        {label}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col items-center gap-4 sm:flex-row">
                  <ItchButton />

                  <Link
                    to={LEARN_PATH}
                    className={`btn-shine f-head inline-flex items-center gap-2 rounded-full border-2 border-white bg-gradient-to-b from-[#F7CA60] to-[#EFAD32] px-7 py-3.5 text-lg text-[#481706] shadow-[0_5px_0_#CA571F] ${POP}`}
                  >
                    Learn About HIV
                    <ArrowIcon />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <Divider />

      {/* ============================================================
          3. COMMUNITY POST HISTORY (posts show their picture / video)
      ============================================================ */}
      <section className="relative overflow-hidden bg-[#481706] px-4 py-10 sm:px-6 sm:py-14 lg:px-10 lg:py-16">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_10%,rgba(202,87,31,0.30),transparent_55%),linear-gradient(160deg,#2D1005_0%,#481706_55%,#5F2609_100%)]" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{ backgroundImage: HEX_BG, backgroundSize: "56px 98px" }}
        />
        <div className="hive-blob pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-[#CA571F]/20 blur-3xl" />

        <FloatField items={postsFloat} />

        <div className="relative z-10 mx-auto max-w-7xl">
          {/* Header */}
          <div className="mb-10 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <Reveal variant="left">
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#F7CA60]/40 bg-[#5F2609]/60 px-4 py-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="hive-ping absolute inline-flex h-full w-full rounded-full bg-[#F7CA60]" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#F7CA60]" />
                  </span>
                  <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#F7CA60]">
                    Community voices
                  </span>
                </div>
              </Reveal>

              <Reveal variant="left" delay={80}>
                <h2 className="f-head text-4xl leading-[1.05] text-white sm:text-5xl lg:text-6xl">
                  Share. Connect.{" "}
                  <span className="bg-gradient-to-r from-[#F7CA60] via-[#EFAD32] to-[#CA571F] bg-clip-text text-transparent">
                    Support.
                  </span>
                </h2>
              </Reveal>

              <Reveal variant="left" delay={160}>
                <p className="mt-5 max-w-xl text-base leading-8 text-[#EFD8A5]/85 sm:text-lg">
                  Every voice matters. Read real stories, ask questions, and
                  find encouragement from members of the HIVe community.
                </p>
              </Reveal>
            </div>

            <Reveal variant="right">
              <Link
                to={FEED_PATH}
                className={`btn-shine f-head inline-flex w-fit items-center gap-3 rounded-full border-2 border-[#F7CA60] bg-gradient-to-b from-[#F7CA60] to-[#EFAD32] px-8 py-3.5 text-xl text-[#481706] shadow-[0_6px_0_#CA571F] hover:shadow-[0_8px_0_#CA571F] ${POP}`}
              >
                Explore Community
                <ArrowIcon />
              </Link>
            </Reveal>
          </div>

          {/* Pillars */}
          <div className="mb-10 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {pillars.map((pillar, index) => (
              <Reveal key={pillar.label} variant="pop" delay={index * 110}>
                <div className={`flex items-center gap-3 rounded-2xl border border-[#EFD8A5]/20 bg-white/5 px-5 py-4 backdrop-blur-sm hover:border-[#F7CA60]/60 hover:bg-white/10 ${POP_SOFT}`}>
                  <span className={`h-3 w-3 shrink-0 rounded-full ${pillar.dot}`} />
                  <div>
                    <p className="f-head text-lg leading-none text-white">{pillar.label}</p>
                    <p className="mt-1 text-xs text-[#EFD8A5]/70">{pillar.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          {/* Posts */}
          {postsLoading ? (
            <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
              <div className="hive-skeleton h-[340px] rounded-3xl" />
              <div className="flex flex-col gap-5">
                <div className="hive-skeleton h-[110px] rounded-3xl" />
                <div className="hive-skeleton h-[110px] rounded-3xl" />
                <div className="hive-skeleton h-[110px] rounded-3xl" />
              </div>
            </div>
          ) : latestPosts.length === 0 ? (
            <Reveal variant="zoom">
              <div className="rounded-3xl border-2 border-dashed border-[#EFD8A5]/25 bg-white/5 px-6 py-16 text-center">
                <div className="hive-float-sm mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F7CA60]/15 text-[#F7CA60]">
                  <CommentIcon size={26} />
                </div>

                <h3 className="f-head mt-5 text-2xl text-white">
                  No community posts yet
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#EFD8A5]/70">
                  Be the first to start a conversation. Community posts will
                  appear here once members begin sharing.
                </p>

                <Link
                  to={FEED_PATH}
                  className={`btn-shine f-head mt-7 inline-flex items-center gap-2 rounded-full bg-[#F7CA60] px-7 py-3 text-lg text-[#481706] shadow-[0_5px_0_#CA571F] ${POP}`}
                >
                  Share Your Story
                  <ArrowIcon />
                </Link>
              </div>
            </Reveal>
          ) : (
            <div className="grid items-stretch gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
              {/* latest story */}
              {featuredPost && (
                <Reveal variant="flip" className="h-full">
                  <PostCard post={featuredPost} featured />
                </Reveal>
              )}

              {/* history timeline */}
              {otherPosts.length > 0 && (
                <div>
                  <Reveal variant="right">
                    <p className="f-head mb-4 flex items-center gap-3 text-xl text-[#F7CA60]">
                      Recent history
                      <span className="h-1 flex-1 rounded-full bg-gradient-to-r from-[#F7CA60]/50 to-transparent" />
                    </p>
                  </Reveal>

                  <div className="relative space-y-5">
                    <span className="pointer-events-none absolute bottom-6 left-[10px] top-6 w-1 rounded-full bg-gradient-to-b from-[#F7CA60] via-[#CA571F] to-[#B2200F]/40" />

                    {otherPosts.map((post, index) => (
                      <Reveal key={post.id} variant="right" delay={index * 130}>
                        <div className="relative pl-9 sm:pl-10">
                          <span className="hive-pulse absolute left-0 top-6 h-6 w-6 rounded-full border-4 border-[#481706] bg-gradient-to-br from-[#F7CA60] to-[#CA571F] shadow-[0_0_0_3px_rgba(247,202,96,0.35)]" />
                          <PostCard post={post} />
                        </div>
                      </Reveal>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Bottom call to action */}
          <Reveal variant="flip" delay={100} className="mt-12">
            <div className="flex flex-col items-center justify-between gap-4 rounded-3xl border border-[#F7CA60]/30 bg-gradient-to-r from-[#5F2609]/70 to-[#B2200F]/40 px-6 py-6 text-center backdrop-blur-sm sm:flex-row sm:px-8 sm:text-left">
              <div>
                <p className="f-head text-2xl text-white">Have something to share?</p>
                <p className="mt-1 text-sm text-[#EFD8A5]/80">
                  Your experience could help someone feel less alone.
                </p>
              </div>

              <Link
                to={FEED_PATH}
                className={`btn-shine f-head inline-flex shrink-0 items-center gap-2 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#8F2A0C] px-7 py-3 text-lg text-white shadow-[0_5px_0_rgba(0,0,0,0.35)] ${POP}`}
              >
                Join the Conversation
                <ArrowIcon />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============================================================
          FOOTER: shared PublicFooter
      ============================================================ */}
      <PublicFooter platformLinks={footerLinks} />
    </main>
  );
}

export default CommunityHome;