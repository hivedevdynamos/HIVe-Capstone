import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import heroBackground from "../../assets/house_overview1.png"; // NEW hero background
import overviewBackground from "../../assets/bg-playgame.png";
import chainImage from "../../assets/pg-chain.png";
import logoBg from "../../assets/new_logo.png";
import park1 from "../../assets/park1.png"; // Gameplay & Features background
import virusImg from "../../assets/learn-virus.png"; // floating virus decoration
import hivLogo from "../../assets/real_HIV_logo.png"; // floating HIV logo

// ---- PLACEHOLDER IMAGES: replace with your 6 real location screenshots later ----
import screen1 from "../../assets/game1.png";
import screen2 from "../../assets/game2.png";
import screen3 from "../../assets/game3.png";

/*
  HIVe PALETTE
  #481706 dark maroon brown   #5F2609 deep reddish brown
  #B2200F crimson red         #CA571F burnt orange
  #E28D26 amber orange        #EFAD32 golden yellow
  #F7CA60 soft pastel yellow  #EFD8A5 light cream

  FEATURE CARD COLORS (new palette)
  #EFD5A8 sand   #EFE5AA butter   #F9F8C3 pale lemon   #D7EDAB soft lime

  FONTS: Lilita One -> headings (f-head)   Fredoka -> body (f-body)
*/

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Lilita+One&display=swap');";

const PAGE_CSS = `
.f-head{font-family:'Lilita One','Fredoka',cursive;letter-spacing:.02em}
.f-body{font-family:'Fredoka',system-ui,sans-serif}

.reveal{opacity:0;transition:opacity .7s ease,transform .7s cubic-bezier(.22,1,.36,1)}
.reveal-up{transform:translateY(48px)}
.reveal-left{transform:translateX(-64px)}
.reveal-right{transform:translateX(64px)}
.reveal-zoom{transform:scale(.88)}
.reveal.is-in{opacity:1;transform:none}

@keyframes hive-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-12px)} }
@keyframes hive-sway { 0%,100%{transform:rotate(-1.5deg)} 50%{transform:rotate(1.5deg)} }
@keyframes hive-wave { 0%,100%{transform:rotate(-1deg) translateY(0)} 50%{transform:rotate(1.5deg) translateY(-8px)} }
@keyframes hive-rise { from{opacity:0;transform:translateY(30px)} to{opacity:1;transform:none} }
@keyframes hive-pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.18)} }
@keyframes hive-shine { 0%{background-position:0% 50%} 100%{background-position:200% 50%} }
@keyframes hive-slide { from{opacity:0;transform:translateX(40px) scale(.96)} to{opacity:1;transform:none} }
@keyframes hive-pop { from{opacity:0;transform:scale(.9) translateY(20px)} to{opacity:1;transform:none} }
@keyframes hive-fade { from{opacity:0} to{opacity:1} }
@keyframes hive-bob { 0%,100%{transform:translateY(0) rotate(-2deg)} 50%{transform:translateY(-8px) rotate(2deg)} }
@keyframes hive-virus { 0%,100%{transform:translate(0,0) rotate(0deg)} 33%{transform:translate(8px,-18px) rotate(9deg)} 66%{transform:translate(-8px,-6px) rotate(-7deg)} }
@keyframes hive-drift { 0%,100%{transform:translate(0,0)} 50%{transform:translate(6px,-10px)} }

.hive-float{animation:hive-float 5s ease-in-out infinite}
.hive-badge{animation:hive-float 4s ease-in-out infinite}
.hive-wave{animation:hive-wave 4.5s ease-in-out infinite}
.hive-sway{transform-origin:top center;animation:hive-sway 5s ease-in-out infinite}
.hive-rise{animation:hive-rise .8s both cubic-bezier(.22,1,.36,1)}
.hive-pulse{animation:hive-pulse 2.4s ease-in-out infinite}
.hive-shine{background-size:200% 100%;animation:hive-shine 6s linear infinite}
.hive-slide{animation:hive-slide .55s both cubic-bezier(.22,1,.36,1)}
.hive-pop{animation:hive-pop .4s both cubic-bezier(.34,1.56,.64,1)}
.hive-fade{animation:hive-fade .3s both ease}
.hive-bob{animation:hive-bob 3.5s ease-in-out infinite}
.hive-drift{animation:hive-drift 6s ease-in-out infinite}
.hive-virus{animation:hive-virus 8s ease-in-out infinite}

.hex-bg{
  background-color:#EFAD32;
  background-image:
    radial-gradient(circle at 20% 15%,rgba(247,202,96,.9),transparent 45%),
    radial-gradient(circle at 85% 90%,rgba(202,87,31,.35),transparent 50%),
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='98' viewBox='0 0 56 98'%3E%3Cpath d='M28 2l26 15v30L28 62 2 47V17zM28 64l26 15v30M28 64L2 79v30' fill='none' stroke='rgba(255,255,255,0.28)' stroke-width='2'/%3E%3C/svg%3E");
}

.hex-lines{
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='98' viewBox='0 0 56 98'%3E%3Cpath d='M28 2l26 15v30L28 62 2 47V17zM28 64l26 15v30M28 64L2 79v30' fill='none' stroke='white' stroke-width='2'/%3E%3C/svg%3E");
}

@media (prefers-reduced-motion: reduce){
  .reveal{opacity:1;transform:none;transition:none}
  .hive-float,.hive-badge,.hive-wave,.hive-sway,.hive-rise,.hive-pulse,
  .hive-shine,.hive-slide,.hive-pop,.hive-fade,.hive-bob,.hive-drift,.hive-virus{animation:none}
}
`;

const POP =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95";
const POP_SOFT =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-[1.03] active:scale-[0.98]";

const ITCH_URL = "https://itch.io"; // TODO: replace with your game's itch.io page

const highlights = [
  {
    title: "Relationships",
    text: "Navigate trust, communication, and consent in everyday situations.",
  },
  {
    title: "Peer Pressure",
    text: "Face social moments where the easy choice isn't always the safe one.",
  },
  {
    title: "Health Decisions",
    text: "Learn how testing, prevention, and care shape your story.",
  },
];

/* NEW feature colors: #EFD5A8, #EFE5AA, #F9F8C3, #D7EDAB */
const features = [
  {
    title: "AI Risk Assessment",
    text: "Your decisions are analyzed by an intelligent system that evaluates your behavioral risk level and gives personalized feedback.",
    bg: "bg-[#EFD5A8]",
    accent: "bg-[#B2200F]",
  },
  {
    title: "Choice Based Narrative",
    text: "Every interaction matters. Dialogue options and decisions influence relationships, events, and story progression.",
    bg: "bg-[#EFE5AA]",
    accent: "bg-[#CA571F]",
  },
  {
    title: "Multiple Endings",
    text: "No two playthroughs are the same. Your choices lead to different outcomes and experiences.",
    bg: "bg-[#F9F8C3]",
    accent: "bg-[#5F2609]",
  },
  {
    title: "Real-Scenario Behavior",
    text: "Encounter situations inspired by real-world experiences to promote awareness and informed decision-making.",
    bg: "bg-[#D7EDAB]",
    accent: "bg-[#481706]",
  },
];

/* 6 GAME LOCATIONS — TODO: replace names, summaries and images with the real ones */
const locations = [
  {
    name: "Town Plaza",
    tag: "Location 1",
    img: screen1,
    short: "The heart of the neighborhood where every story begins.",
    summary:
      "The town plaza is where you meet friends, allies and strangers. Conversations here introduce the story, and the choices you make set the tone for the rest of your journey.",
  },
  {
    name: "Community Clinic",
    tag: "Location 2",
    img: screen2,
    short: "Learn about testing, prevention, and care.",
    summary:
      "Visit the clinic to learn how testing, prevention and treatment work. Your decisions here shape your health outcomes and unlock supportive guidance.",
  },
  {
    name: "School Grounds",
    tag: "Location 3",
    img: screen3,
    short: "Face peer pressure and everyday social moments.",
    summary:
      "Classmates, group hangouts and social pressure test how you communicate, set boundaries and think about consent in real situations.",
  },
  {
    name: "Night Street",
    tag: "Location 4",
    img: screen1,
    short: "Where the easy choice isn't always the safe one.",
    summary:
      "After dark, riskier situations appear. Every dialogue option matters, and the AI tracks the patterns behind your decisions.",
  },
  {
    name: "Neighborhood Park",
    tag: "Location 5",
    img: screen2,
    short: "Quiet moments, honest talks, and trust-building.",
    summary:
      "A calmer place to talk with the people you care about. Open conversations here strengthen relationships and change how later events unfold.",
  },
  {
    name: "Your Home",
    tag: "Location 6",
    img: screen3,
    short: "Reflect on your path and discover your ending.",
    summary:
      "Home is where the story comes together. Review your choices, see your personalized AI risk insights, and discover which ending you earned.",
  },
];

const heroChips = ["Privacy Protected", "Educational Use", "AI Guidance", "Anonymous Data"];

const reasons = [
  { icon: "🎮", title: "Real choices", text: "See how every decision changes your story." },
  { icon: "📍", title: "6 locations, many endings", text: "No two playthroughs are the same." },
  { icon: "🔒", title: "Private and stigma-free", text: "Anonymous data with personalized AI insights." },
];

/* floating virus positions (edges of a section so they never cover content) */
const virusSpots = [
  { pos: "left-[2%] top-[7%]", size: "w-10 sm:w-16", delay: "0s", dur: "8s", o: 0.9 },
  { pos: "left-[6%] top-[36%]", size: "w-7 sm:w-10", delay: "1.2s", dur: "9s", o: 0.75 },
  { pos: "left-[2%] top-[68%]", size: "w-12 sm:w-20", delay: "2.1s", dur: "10s", o: 0.9 },
  { pos: "right-[2%] top-[10%]", size: "w-12 sm:w-20", delay: "0.6s", dur: "9s", o: 0.9 },
  { pos: "right-[6%] top-[42%]", size: "w-8 sm:w-12", delay: "1.8s", dur: "8s", o: 0.8 },
  { pos: "right-[2%] top-[76%]", size: "w-10 sm:w-16", delay: "2.8s", dur: "11s", o: 0.9 },
  { pos: "left-[16%] top-[88%] hidden md:block", size: "w-8 sm:w-12", delay: "3.2s", dur: "9s", o: 0.65 },
  { pos: "right-[18%] top-[4%] hidden md:block", size: "w-8 sm:w-10", delay: "1.5s", dur: "10s", o: 0.65 },
];

const stats = [
  { value: "12.5k+", label: "Active users" },
  { value: "4.8", label: "Rating" },
  { value: "6", label: "Locations" },
  { value: "100%", label: "Free to play" },
];

const platformLinks = [
  { to: "/", label: "Home" },
  { to: "/public-community", label: "Community" },
  { to: "/play", label: "Play Game" },
  { to: "/learn", label: "Learn HIV" },
  { to: "/clinics", label: "Clinic Directory" },
];

/* ---------- helpers ---------- */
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
      { threshold: 0.12 }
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

/* how many carousel squares fit: 1 phone / 2 tablet / 3 desktop */
function useVisibleCount() {
  const calc = () => {
    if (typeof window === "undefined") return 3;
    if (window.innerWidth < 640) return 1;
    if (window.innerWidth < 1024) return 2;
    return 3;
  };
  const [count, setCount] = useState(calc);
  useEffect(() => {
    const onResize = () => setCount(calc());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return count;
}

/* floating virus images (+ optional floating HIV logo), purely decorative */
const FloatingDecor = ({ logo = "", viruses = true }) => (
  <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
    {viruses &&
      virusSpots.map((v, i) => (
        <img
          key={i}
          src={virusImg}
          alt=""
          style={{ animationDelay: v.delay, animationDuration: v.dur, opacity: v.o }}
          className={`hive-virus absolute object-contain drop-shadow-[0_6px_10px_rgba(72,23,6,0.35)] ${v.size} ${v.pos}`}
        />
      ))}
    {logo && (
      <img
        src={hivLogo}
        alt=""
        className={`hive-float absolute w-20 object-contain drop-shadow-[0_10px_16px_rgba(72,23,6,0.4)] sm:w-28 ${logo}`}
      />
    )}
  </div>
);

const Divider = () => (
  <div className="h-2.5 w-full bg-gradient-to-r from-[#481706] via-[#B2200F] to-[#EFAD32]" />
);

const GamepadIcon = ({ className = "" }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 8h12a4 4 0 0 1 3.9 4.9l-.9 4a2.5 2.5 0 0 1-4.2 1.2L15 16H9l-1.8 2.1A2.5 2.5 0 0 1 3 16.9l-.9-4A4 4 0 0 1 6 8Z" />
    <path d="M8 10.5v3M6.5 12h3" />
    <circle cx="15.5" cy="11" r=".6" fill="currentColor" />
    <circle cx="17.5" cy="13" r=".6" fill="currentColor" />
  </svg>
);

const ArrowIcon = ({ dir = "right" }) => (
  <svg viewBox="0 0 24 24" className={`h-5 w-5 ${dir === "left" ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 5l7 7-7 7" />
  </svg>
);

const BookIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="#481706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 4h11a1 1 0 0 1 1 1v15H7a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1z" />
    <path d="M9 8h6" />
  </svg>
);

const BinderRings = ({ count = 16 }) => (
  <div className="absolute left-0 right-0 top-4 flex justify-evenly px-5 sm:px-8 md:px-10">
    {Array.from({ length: count }).map((_, index) => (
      <span
        key={index}
        className="hive-pulse h-5 w-5 rounded-full border-2 border-[#CA571F] bg-[#F7CA60] shadow-[inset_0_-2px_3px_rgba(0,0,0,0.2),0_3px_4px_rgba(0,0,0,0.3)] sm:h-7 sm:w-7"
        style={{ animationDelay: `${index * 120}ms` }}
      />
    ))}
  </div>
);

const ItchButton = () => (
  <a
    href={ITCH_URL}
    target="_blank"
    rel="noreferrer"
    className="group inline-flex items-center gap-3 rounded-2xl border-2 border-[#FA5C5C] bg-[#481706] px-4 py-3 text-white shadow-[0_8px_0_#2a0d04,0_12px_20px_rgba(0,0,0,0.25)] transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-1 hover:scale-[1.03] hover:bg-[#5F2609] active:translate-y-1 active:shadow-none sm:gap-4 sm:px-6 sm:py-4"
  >
    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FA5C5C] transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 sm:h-14 sm:w-14">
      <svg viewBox="0 0 24 24" className="h-7 w-7 sm:h-9 sm:w-9" fill="white" aria-hidden="true">
        <path d="M6 7h12a4.5 4.5 0 0 1 4.4 3.6l.5 3A3.2 3.2 0 0 1 17.6 16L15.8 14H8.2L6.4 16A3.2 3.2 0 0 1 1.1 13.6l.5-3A4.5 4.5 0 0 1 6 7zm1.2 2.2v1.2H6v1.6h1.2v1.2h1.6V12H10v-1.6H8.8V9.2H7.2zm8.6.4a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm2.4 1.8a1 1 0 1 0 0 2 1 1 0 0 0 0-2z" />
      </svg>
    </div>
    <span className="flex flex-col items-start leading-tight">
      <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#F7CA60] sm:text-[11px]">PLAY HIVe ON</span>
      <span className="f-head text-[26px] tracking-tight text-white sm:text-[32px]">itch.io</span>
      <span className="text-[10px] font-medium text-white/65 sm:text-[11px]">Click to explore the game</span>
    </span>
    <div className="ml-1 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition-all duration-300 group-hover:translate-x-1 group-hover:bg-[#FA5C5C]">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 17 17 7M7 7h10v10" />
      </svg>
    </div>
  </a>
);

/* ---------- PHONE SHOWCASE (matches the phone image: Learn screen + floating chips + folder) ---------- */
const PhoneChip = ({ label, dot, className, delay }) => (
  <div
    style={{ animationDelay: delay }}
    className={`hive-badge absolute z-30 flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#481706] shadow-[0_6px_14px_rgba(72,23,6,0.3)] sm:px-4 sm:py-2 sm:text-[13px] ${className}`}
  >
    <span className="h-2.5 w-2.5 rounded-full" style={{ background: dot }} />
    {label}
  </div>
);

const PhoneShowcase = () => {
  const items = [
    { t: "What is HIV?", s: "Start here · 3 min read" },
    { t: "Prevention basics", s: "Condoms, PrEP, testing" },
    { t: "Myths vs. facts", s: "Clear, simple answers" },
  ];
  return (
    <div className="relative mx-auto w-[250px] sm:w-[280px]">
      <div className="hive-float relative">
        {/* phone frame */}
        <div className="rounded-[2.6rem] border-[8px] border-[#E28D26] bg-[#481706] p-1 shadow-[0_24px_40px_rgba(72,23,6,0.45)]">
          <div className="relative flex aspect-[9/19.5] flex-col overflow-hidden rounded-[2.1rem] bg-[#FFF8E6]">
            {/* notch */}
            <div className="absolute left-1/2 top-2 z-20 h-5 w-24 -translate-x-1/2 rounded-full bg-black" />
            {/* header */}
            <div className="bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-4 pb-9 pt-9">
              <div className="flex items-center gap-3">
                <img src={logoBg} alt="HIVe" className="h-10 w-10 object-contain" />
                <div className="leading-tight text-white">
                  <div className="f-head text-lg">HIVe</div>
                  <div className="text-[11px] font-semibold">Chain of Choices</div>
                </div>
              </div>
              <h3 className="f-head mt-3 text-[19px] leading-tight text-white">
                Learn, connect, and stay supported
              </h3>
            </div>
            {/* cards */}
            <div className="-mt-6 flex flex-1 flex-col justify-center gap-2.5 rounded-t-3xl bg-[#FFF8E6] px-3 pb-3 pt-3">
              {items.map((it, i) => (
                <div
                  key={it.t}
                  style={{ animationDelay: `${i * 120 + 200}ms` }}
                  className="hive-rise flex items-center gap-3 rounded-2xl border border-[#EFAD32]/60 bg-white p-3 shadow-sm"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F7CA60] to-[#EFAD32]">
                    <BookIcon />
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-[14px] font-bold text-[#481706]">{it.t}</span>
                    <span className="block truncate text-[11px] font-medium text-[#5F2609]/70">{it.s}</span>
                  </span>
                  <span className="text-[#CA571F]">›</span>
                </div>
              ))}
            </div>
            {/* bottom nav */}
            <div className="mt-1 flex items-center justify-around border-t border-[#EFAD32]/30 bg-white px-3 py-3 text-[11px] font-semibold text-[#5F2609]">
              <span className="rounded-xl bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-5 py-2 text-white shadow">Learn</span>
              <span>Clinics</span>
              <span>Support</span>
            </div>
          </div>
        </div>
      </div>

      <PhoneChip label="Confidential" dot="#B2200F" className="-left-2 top-[14%] sm:-left-10" delay="0s" />
      <PhoneChip label="Free testing info" dot="#CA571F" className="-right-1 top-[38%] sm:-right-8" delay="0.9s" />
      <PhoneChip label="No stigma" dot="#EFAD32" className="-left-1 bottom-[16%] sm:-left-8" delay="1.8s" />

      {/* folder */}
      <svg viewBox="0 0 120 90" className="hive-drift absolute -bottom-4 -right-2 z-30 w-24 drop-shadow-[0_8px_10px_rgba(72,23,6,0.35)] sm:-right-8 sm:w-32" aria-hidden="true">
        <rect x="14" y="8" width="70" height="40" rx="4" fill="#FFF8E6" stroke="#EFD8A5" />
        <path d="M24 20h40M24 28h40" stroke="#E28D26" strokeWidth="3" strokeLinecap="round" />
        <path d="M4 30a6 6 0 0 1 6-6h28l8 8h60a6 6 0 0 1 6 6v40a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6z" fill="#F7CA60" />
        <path d="M4 42h112v34a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6z" fill="#EFAD32" />
      </svg>
    </div>
  );
};

/* ---------- LOCATION MODAL ---------- */
const LocationModal = ({ loc, onClose }) => {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return (
    <div
      className="hive-fade fixed inset-0 z-50 flex items-center justify-center bg-[#2a0d04]/80 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={loc.name}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="hive-pop relative max-h-[92vh] w-full max-w-[880px] overflow-y-auto rounded-[26px] border-4 border-white bg-[#FFF8E6] shadow-[0_12px_0_rgba(0,0,0,0.3)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className={`absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-[#B2200F] text-xl font-bold text-white shadow-lg ${POP}`}
        >
          ×
        </button>
        <div className="grid md:grid-cols-2">
          <img src={loc.img} alt={loc.name} className="aspect-square w-full object-cover md:h-full" />
          <div className="flex flex-col justify-center p-6 sm:p-8">
            <span className="f-head w-fit rounded-full bg-[#EFAD32] px-4 py-1 text-sm uppercase text-[#481706]">
              {loc.tag}
            </span>
            <h3 className="f-head mt-3 text-[30px] uppercase leading-none text-[#B2200F] sm:text-[38px]">
              {loc.name}
            </h3>
            <div className="mt-3 h-1.5 w-16 rounded-full bg-gradient-to-r from-[#EFAD32] to-[#B2200F]" />
            <p className="mt-4 text-[16px] font-medium leading-relaxed text-[#5F2609] sm:text-[17px]">
              {loc.summary}
            </p>
            <a
              href={ITCH_URL}
              target="_blank"
              rel="noreferrer"
              className={`f-head mt-6 inline-flex w-fit items-center gap-2 rounded-full border-2 border-white bg-[#481706] px-6 py-2.5 text-lg text-[#F7CA60] shadow-[0_5px_0_#2a0d04] ${POP}`}
            >
              Play this location <ArrowIcon />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------- PAGE ---------- */
const PublicPlayGame = () => {
  const [feedback, setFeedback] = useState("");
  const [sent, setSent] = useState(false);
  const [start, setStart] = useState(0);
  const [paused, setPaused] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const [selected, setSelected] = useState(null);

  const visible = useVisibleCount();
  const total = locations.length;
  const prev = useCallback(() => setStart((i) => (i - 1 + total) % total), [total]);
  const next = useCallback(() => setStart((i) => (i + 1) % total), [total]);
  const closeModal = useCallback(() => setSelected(null), []);

  const shown = Array.from({ length: visible }, (_, k) => locations[(start + k) % total]);

  useEffect(() => {
    document.title = "Play Game | HIVe";
  }, []);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 500);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Auto-play, paused on hover/focus or while the modal is open
  useEffect(() => {
    if (paused || selected) return undefined;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return undefined;
    const timer = setInterval(next, 5000);
    return () => clearInterval(timer);
  }, [paused, selected, next]);

  const handleCarouselKey = (e) => {
    if (e.key === "ArrowLeft") prev();
    if (e.key === "ArrowRight") next();
  };

  const handleFeedback = (e) => {
    e.preventDefault();
    if (!feedback.trim()) return;
    // TODO: connect to feedback modal / API
    setSent(true);
    setFeedback("");
    setTimeout(() => setSent(false), 3000);
  };

  return (
    <main className="f-body w-full overflow-x-hidden bg-[#EFD8A5] text-[#481706]">
      <style>{FONT_IMPORT}</style>
      <style>{PAGE_CSS}</style>

      {/* ============ HERO ============ */}
      <section
        className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${heroBackground})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-[#481706]/25 via-transparent to-[#EFD8A5]" />
        <div className="hive-drift pointer-events-none absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-[#F7CA60]/40 blur-3xl" />
        <div className="hive-drift pointer-events-none absolute -right-24 bottom-1/4 h-80 w-80 rounded-full bg-[#CA571F]/30 blur-3xl" style={{ animationDelay: "2s" }} />
        <FloatingDecor logo="left-[8%] top-[22%] hidden lg:block" />

        <div className="relative z-10 mx-auto flex w-full max-w-[1000px] flex-col items-center px-5 pb-24 pt-28 text-center sm:px-10">
          <span
            className="hive-rise inline-flex items-center gap-2 rounded-full border-2 border-white bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#B2200F] shadow-[0_4px_0_rgba(72,23,6,0.3)] sm:px-5 sm:text-[12px]"
            style={{ animationDelay: "60ms" }}
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#B2200F]" />
            HIV Awareness Mobile Game
          </span>

          <h1
            className="f-head hive-rise mt-5 text-[clamp(40px,8vw,104px)] uppercase leading-[0.98] text-white drop-shadow-[5px_5px_0_#B2200F]"
            style={{ animationDelay: "160ms" }}
          >
            Chain of Choices
          </h1>

          <div className="hive-shine mx-auto mt-4 h-1.5 w-32 rounded-full bg-gradient-to-r from-[#EFAD32] via-[#B2200F] to-[#EFAD32]" />

          {/* GLASS CARD, centered */}
          <div
            className="hive-rise mt-8 w-full max-w-[760px] rounded-[28px] border border-white/70 bg-white/25 p-6 shadow-[0_20px_50px_rgba(72,23,6,0.35)] backdrop-blur-xl sm:p-10"
            style={{ animationDelay: "280ms" }}
          >
            <p className="text-[16px] font-semibold leading-relaxed text-[#481706] sm:text-[20px]">
              HIVe: Chain of Choices is an interactive mobile experience that
              uses behavioral science and AI to help understand HIV-related
              risk patterns and promote awareness.
            </p>

            <div className="mt-7 flex justify-center">
              <ItchButton />
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13px] font-bold text-[#5F2609] sm:text-[14px]">
              <span>✓ Free to play</span>
              <span>✓ No personal data collected</span>
              <span>✓ Stigma-free learning</span>
            </div>
          </div>

          {/* glass chips */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {heroChips.map((c, i) => (
              <span
                key={c}
                style={{ animationDelay: `${i * 0.7}s` }}
                className="hive-badge inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/30 px-4 py-2 text-[13px] font-bold text-[#481706] shadow-[0_6px_16px_rgba(72,23,6,0.2)] backdrop-blur-md"
              >
                <span className="h-2 w-2 rounded-full bg-[#B2200F]" />
                {c}
              </span>
            ))}
          </div>
        </div>
      </section>

      <Divider />

      {/* ============ GAME INFORMATION ============ */}
      <section className="relative overflow-hidden px-4 pb-10 pt-10 sm:px-8 lg:px-16 xl:px-24">
        <div className="absolute inset-0 bg-[#EFD8A5]/25" />
        <FloatingDecor />
        <Reveal variant="zoom">
          <div className="relative mx-auto w-full max-w-[1150px] rounded-[28px] border-4 border-white bg-white px-5 pb-16 pt-14 shadow-[0_10px_0_rgba(72,23,6,0.35)] sm:px-8 md:px-12 lg:px-16">
            <BinderRings />

            <div className="mt-8 grid items-center gap-5 md:grid-cols-[0.9fr_1.1fr] md:gap-10">
              <Reveal variant="left">
                <div className="text-center md:text-left">
                  <div className="f-head text-[26px] uppercase leading-none text-[#B2200F] sm:text-[32px] md:text-[38px]">
                    Chain of Choices
                  </div>
                  <div className="hive-shine mx-auto mt-3 h-1.5 w-24 rounded-full bg-gradient-to-r from-[#EFAD32] via-[#B2200F] to-[#EFAD32] md:mx-0" />
                </div>
              </Reveal>

              <Reveal variant="right">
                {/* MINIMIZED quote */}
                <blockquote className="f-head text-center text-[18px] leading-snug text-[#481706] sm:text-[20px] md:text-left md:text-[24px]">
                  “Step into a story where your choices matter.”
                </blockquote>
              </Reveal>
            </div>

            <Reveal>
              <p className="mx-auto mt-6 max-w-[1000px] text-center text-[15px] font-medium leading-relaxed text-[#5F2609] sm:text-[16px] md:text-[17px]">
                HIVe is a story-driven, interactive game that places players in
                real-life scenarios where their choices influence outcomes
                related to HIV awareness and prevention. Through immersive
                storytelling and character interactions, players explore
                situations involving relationships, peer pressure, and health
                decisions.
              </p>
            </Reveal>

            <div className="mt-8 grid gap-5 md:grid-cols-3 lg:gap-8">
              {highlights.map((item, i) => (
                <Reveal key={item.title} variant="zoom" delay={i * 110} className="h-full">
                  <div className={`group h-full rounded-[22px] border-4 border-white bg-gradient-to-b from-[#FFF8E6] to-[#EFD8A5] p-5 text-center shadow-[0_8px_0_rgba(72,23,6,0.25)] hover:-rotate-1 ${POP_SOFT}`}>
                    <span className="f-head mx-auto flex h-11 w-11 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#CA571F] to-[#B2200F] text-xl text-white shadow-md transition-transform duration-300 group-hover:rotate-12">
                      {i + 1}
                    </span>
                    <h3 className="f-head mt-3 text-[21px] uppercase tracking-wide text-[#B2200F]">{item.title}</h3>
                    <p className="mt-2 text-[15px] font-medium leading-relaxed text-[#5F2609]">{item.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>

            <Reveal className="mt-10">
              <div className="relative mx-auto max-w-[960px]">
                <div className="relative z-40 rounded-[22px] border-4 border-[#EFAD32] bg-gradient-to-r from-[#F7CA60]/60 to-[#EFD8A5] px-5 py-4 text-center text-[15px] font-semibold italic leading-relaxed text-[#481706] shadow-[0_8px_0_rgba(72,23,6,0.22)] sm:px-8 sm:text-[18px]">
                  Engage in meaningful conversations, respond to critical
                  moments, and discover how your actions influence outcomes!
                </div>

                {[
                  "left-[3%] hidden sm:block",
                  "left-[18%] hidden md:block",
                  "right-[18%] hidden md:block",
                  "right-[3%] hidden sm:block",
                ].map((pos, i) => (
                  <img
                    key={i}
                    src={chainImage}
                    alt=""
                    aria-hidden="true"
                    style={{ animationDelay: `${i * 0.6}s` }}
                    className={`hive-sway absolute -bottom-[80px] z-10 h-[100px] w-auto object-contain opacity-95 ${pos}`}
                  />
                ))}
              </div>
            </Reveal>
          </div>
        </Reveal>
      </section>

      {/* ============ GAMEPLAY & FEATURES ============ */}
      <section
        className="relative overflow-hidden bg-cover bg-center px-4 pb-14 pt-10 sm:px-8 lg:px-16 xl:px-24"
        style={{ backgroundImage: `url(${park1})` }}
      >
        <div className="absolute inset-0 bg-[#EFD8A5]/25" />
        <FloatingDecor logo="right-[3%] top-[3%] hidden xl:block" />
        <Reveal variant="zoom">
          <div className="relative mx-auto w-full max-w-[1150px] rounded-[28px] border-4 border-white bg-white px-5 pb-10 pt-14 shadow-[0_10px_0_rgba(72,23,6,0.35)] sm:px-8 md:px-12 lg:px-16">
            <BinderRings />

            <Reveal>
              <div className="mt-6 text-center">
                {/* MINIMIZED heading */}
                <h2 className="f-head text-[clamp(24px,3.4vw,38px)] uppercase leading-none tracking-tight text-[#481706]">
                  Gameplay <span className="text-[#B2200F]">&amp;</span> Features
                </h2>
                <p className="mx-auto mt-2 max-w-[640px] text-[14px] font-medium italic text-[#5F2609] sm:text-[16px]">
                  Make choices, explore different paths, and see how your
                  decisions shape the story.
                </p>
              </div>
            </Reveal>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
              {features.map((f, i) => (
                <Reveal key={f.title} variant={i % 2 === 0 ? "left" : "right"} delay={i * 100} className="h-full">
                  <article className={`group relative flex h-full flex-col items-center rounded-[20px] border-4 border-white p-5 text-center shadow-[0_6px_0_rgba(72,23,6,0.25)] hover:-rotate-1 ${POP_SOFT} ${f.bg}`}>
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl border-2 border-white text-[#F7CA60] shadow-md transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110 ${f.accent}`}>
                      <GamepadIcon className="h-7 w-7" />
                    </div>
                    <h3 className="f-head mt-4 text-[19px] uppercase leading-tight text-[#481706]">{f.title}</h3>
                    <div className="mt-2 h-1 w-8 rounded-full bg-[#481706]/30" />
                    <p className="mt-2 text-[14px] font-medium leading-relaxed text-[#481706]/90">{f.text}</p>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      <Divider />

      {/* ============ GAME OVERVIEW — 6 LOCATIONS CAROUSEL ============ */}
      <section
        id="game-overview"
        className="relative overflow-hidden bg-cover bg-center px-4 py-16 sm:px-6 lg:px-12"
        style={{ backgroundImage: `url(${overviewBackground})` }}
      >
        <div className="absolute inset-0 bg-[#481706]/65 backdrop-blur-[3px]" />
        <FloatingDecor logo="left-[3%] top-[6%] hidden xl:block" />

        <div className="relative z-10 mx-auto max-w-[1300px] text-center">
          <Reveal variant="zoom">
            <span className="f-head inline-block rounded-2xl border-4 border-[#F7CA60] bg-[#B2200F] px-8 py-2.5 text-[22px] uppercase tracking-[0.1em] text-[#F7CA60] shadow-[0_8px_0_rgba(0,0,0,0.35)] sm:text-[30px]">
              Game Overview
            </span>
          </Reveal>

          <Reveal delay={100}>
            <p className="mx-auto mt-4 max-w-[640px] text-[15px] font-medium text-[#EFD8A5] sm:text-[17px]">
              Explore the 6 locations of HIVe. Tap any place to see what
              happens there.
            </p>
          </Reveal>

          <Reveal>
            <div
              className="mt-10 flex items-center justify-center gap-2 sm:gap-4"
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              onFocus={() => setPaused(true)}
              onBlur={() => setPaused(false)}
              onKeyDown={handleCarouselKey}
              role="group"
              aria-roledescription="carousel"
              aria-label="Game locations"
            >
              <button
                type="button"
                onClick={prev}
                aria-label="Previous location"
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-white bg-[#F7CA60] text-[#B2200F] shadow-[0_5px_0_rgba(0,0,0,0.3)] hover:bg-[#EFAD32] sm:h-14 sm:w-14 ${POP}`}
              >
                <ArrowIcon dir="left" />
              </button>

              <div
                className="grid min-w-0 flex-1 gap-4 sm:gap-5"
                style={{ gridTemplateColumns: `repeat(${visible}, minmax(0, 1fr))` }}
              >
                {shown.map((loc, k) => (
                  <article
                    key={`${loc.name}-${start}-${k}`}
                    style={{ animationDelay: `${k * 90}ms` }}
                    className={`hive-slide group flex flex-col overflow-hidden rounded-[22px] border-4 border-white bg-[#FFF8E6] text-left shadow-[0_8px_0_rgba(0,0,0,0.3)] hover:-translate-y-1 ${POP_SOFT}`}
                  >
                    {/* SQUARE image */}
                    <div className="relative aspect-square w-full overflow-hidden bg-[#5F2609]">
                      <img
                        src={loc.img}
                        alt={loc.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                      <span className="f-head absolute left-3 top-3 rounded-full border-2 border-white bg-[#B2200F] px-3 py-0.5 text-sm text-[#F7CA60] shadow">
                        {loc.tag}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="f-head text-[22px] uppercase leading-tight text-[#B2200F]">{loc.name}</h3>
                      <p className="mt-1 flex-1 text-[14px] font-medium leading-snug text-[#5F2609]">{loc.short}</p>
                      <button
                        type="button"
                        onClick={() => setSelected(loc)}
                        className={`f-head mt-3 inline-flex items-center justify-center gap-2 rounded-full border-2 border-white bg-gradient-to-r from-[#CA571F] to-[#B2200F] px-5 py-2 text-base text-white shadow-[0_4px_0_#481706] ${POP}`}
                      >
                        View more <ArrowIcon />
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              <button
                type="button"
                onClick={next}
                aria-label="Next location"
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-white bg-[#F7CA60] text-[#B2200F] shadow-[0_5px_0_rgba(0,0,0,0.3)] hover:bg-[#EFAD32] sm:h-14 sm:w-14 ${POP}`}
              >
                <ArrowIcon />
              </button>
            </div>

            {/* dots */}
            <div className="mt-6 flex items-center justify-center gap-2">
              {locations.map((l, i) => (
                <button
                  key={l.name}
                  type="button"
                  onClick={() => setStart(i)}
                  aria-label={`Go to ${l.name}`}
                  aria-current={i === start}
                  className={`h-2.5 rounded-full transition-all duration-300 ${
                    i === start ? "w-8 bg-[#F7CA60]" : "w-2.5 bg-[#F7CA60]/40 hover:bg-[#F7CA60]/80"
                  }`}
                />
              ))}
            </div>
          </Reveal>

          <Reveal variant="zoom">
            <div className="mx-auto mt-8 max-w-[760px] rounded-2xl border-4 border-dashed border-[#EFAD32] bg-[#EFD8A5] px-5 py-4 text-[15px] font-semibold italic leading-relaxed text-[#481706] shadow-[0_8px_0_rgba(0,0,0,0.3)] sm:text-[17px]">
              HIVe presents real-life scenarios that may challenge your
              decision-making. Your choices will influence outcomes and
              generate personalized insights.
            </div>
          </Reveal>
        </div>
      </section>

      <Divider />

      {/* ============ PLAY HIVE NOW (final call to action) ============ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#2a0d04] via-[#5a0e08] to-[#8a1408] px-4 py-20 sm:px-6 lg:px-12 lg:py-28">
        {/* glow + honeycomb texture */}
        <div className="hex-lines pointer-events-none absolute inset-0 opacity-[0.07]" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#EFAD32]/15 blur-3xl lg:left-[72%]" />
        <FloatingDecor logo="right-[4%] top-[6%] hidden md:block" />

        <div className="relative z-10 mx-auto grid max-w-[1200px] items-center gap-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
          {/* LEFT: the pitch */}
          <div className="text-center lg:text-left">
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#EFAD32]/60 bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-5 py-2 text-[12px] font-bold uppercase tracking-[0.14em] text-[#481706] shadow-[0_4px_0_rgba(0,0,0,0.3)]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#B2200F]" />
                Play HIVe now
              </span>
            </Reveal>

            <Reveal delay={80}>
              <h2 className="f-head mt-5 text-[clamp(36px,5.8vw,74px)] uppercase leading-[1.02] tracking-tight text-[#FFF1D6] drop-shadow-[0_4px_0_rgba(0,0,0,0.35)]">
                Your choices <br />
                <span className="bg-gradient-to-r from-[#F7CA60] via-[#EFAD32] to-[#E28D26] bg-clip-text text-transparent">
                  write the ending.
                </span>
              </h2>
            </Reveal>

            <Reveal delay={160}>
              <p className="mx-auto mt-4 max-w-[540px] text-[16px] font-medium leading-relaxed text-[#EFD8A5] sm:text-[18px] lg:mx-0">
                Learn about HIV prevention through real conversations and real
                decisions. It is free, private, and takes just a few minutes
                to start.
              </p>
            </Reveal>

            <ul className="mx-auto mt-7 grid max-w-[560px] gap-3 text-left lg:mx-0">
              {reasons.map((r, i) => (
                <Reveal key={r.title} delay={i * 100}>
                  <li className={`group flex items-center gap-4 rounded-2xl border border-[#EFAD32]/30 bg-white/5 px-4 py-3 backdrop-blur-sm hover:border-[#EFAD32]/70 hover:bg-white/10 ${POP_SOFT}`}>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F7CA60] to-[#E28D26] text-xl shadow-md transition-transform duration-300 group-hover:rotate-12">
                      {r.icon}
                    </span>
                    <span className="leading-tight">
                      <span className="f-head block text-[19px] tracking-wide text-[#F7CA60]">{r.title}</span>
                      <span className="block text-[14px] font-medium text-[#EFD8A5]/90">{r.text}</span>
                    </span>
                  </li>
                </Reveal>
              ))}
            </ul>

            <Reveal delay={200}>
              <div className="mt-8 flex justify-center lg:justify-start">
                <div className="relative">
                  <div className="hive-pulse absolute inset-0 -z-0 rounded-2xl bg-[#EFAD32]/40 blur-xl" />
                  <div className="relative">
                    <ItchButton />
                  </div>
                </div>
              </div>
            </Reveal>

            {/* stats strip */}
            <Reveal delay={260}>
              <div className="mx-auto mt-9 grid max-w-[560px] grid-cols-4 divide-x divide-[#EFAD32]/25 lg:mx-0">
                {stats.map((s) => (
                  <div key={s.label} className="px-1 text-center first:pl-0 last:pr-0">
                    <div className="f-head text-[24px] leading-none text-[#F7CA60] sm:text-[30px]">{s.value}</div>
                    <div className="mt-1 text-[10px] font-bold uppercase tracking-wide text-[#EFD8A5]/80 sm:text-[11px]">{s.label}</div>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>

          {/* RIGHT: phone with halo */}
          <Reveal variant="right">
            <div className="relative flex justify-center px-6 sm:px-10">
              <div className="hive-pulse absolute left-1/2 top-1/2 h-[330px] w-[330px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-[#EFAD32]/40 sm:h-[400px] sm:w-[400px]" />
              <div className="absolute left-1/2 top-1/2 h-[260px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#EFAD32]/25 blur-2xl sm:h-[320px] sm:w-[320px]" />
              <PhoneShowcase />
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ FOOTER ============ */}
      <footer className="f-body relative w-full bg-gradient-to-r from-[#2a0d04] via-[#3a1205] to-[#481706] text-white">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#EFAD32] via-[#E28D26] to-[#E60002]" />

        <div className="mx-auto w-full max-w-[1600px] px-6 py-12 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-4">
            <div className="space-y-6">
              <div className="flex h-16 w-[190px] items-center bg-gradient-to-r from-[#EFAD32] to-[#E28D26] pl-4" style={{ clipPath: "polygon(0 0, 100% 0, 84% 100%, 0 100%)" }}>
                <img src={logoBg} alt="HIVe" className="h-14 w-auto object-contain" />
              </div>

              <p className="max-w-[340px] text-base leading-relaxed text-white/80">
                An HIV awareness and behavioral analytics platform powered by a
                mobile game and AI promoting education without stigma.
              </p>

              <form onSubmit={handleFeedback}>
                <label htmlFor="footer-feedback" className="f-head mb-2 block text-lg tracking-wide text-[#E28D26]">
                  Send your feedback here
                </label>
                <div className="flex items-center gap-3">
                  <input
                    id="footer-feedback"
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Share your thoughts..."
                    className="w-full rounded-full border border-[#E28D26]/40 bg-[#2a0d04]/70 px-4 py-3 text-sm text-white placeholder:text-white/50 focus:border-[#E28D26] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Send feedback"
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#E60002] bg-[#7a0a0a]/50 text-white shadow-md hover:bg-[#E60002] ${POP} hover:scale-110`}
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>
                </div>
                {sent && <p className="mt-2 text-sm font-semibold text-[#F7CA60]">Thank you for your feedback!</p>}
              </form>
            </div>

            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
                <div>
                  <h4 className="f-head mb-3 text-xl uppercase tracking-wide text-[#E28D26]">Platform</h4>
                  <ul className="space-y-2 text-base font-medium text-white">
                    {platformLinks.map((l) => (
                      <li key={l.to}>
                        <Link to={l.to} className="inline-block transition-all duration-300 hover:translate-x-2 hover:text-[#E28D26]">
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="f-head mb-3 text-xl uppercase tracking-wide text-[#E28D26]">Resources</h4>
                  <ul className="space-y-2 text-base font-medium text-white/80">
                    {["FAQ", "Data Transparency", "Accessibility"].map((t) => (
                      <li key={t} className="cursor-pointer transition-all duration-300 hover:translate-x-2 hover:text-[#E28D26]">{t}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="f-head mb-3 text-xl uppercase tracking-wide text-[#E28D26]">Legal</h4>
                  <ul className="space-y-2 text-base font-medium text-white/80">
                    {["Privacy Policy", "Terms of Service", "Contact"].map((t) => (
                      <li key={t} className="cursor-pointer transition-all duration-300 hover:translate-x-2 hover:text-[#E28D26]">{t}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-[#E28D26]/30 bg-[#1a0803] py-4">
          <div className="mx-auto w-full max-w-[1600px] px-6 text-sm text-white/60 sm:px-8 lg:px-12">
            © 2026 HIVe. All rights reserved.
          </div>
        </div>
      </footer>

      {/* LOCATION MODAL */}
      {selected && <LocationModal loc={selected} onClose={closeModal} />}

      {/* BACK TO TOP */}
      <button
        type="button"
        aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className={`f-head fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#F7CA60] bg-gradient-to-br from-[#F7CA60] to-[#EFAD32] text-3xl text-[#481706] shadow-[0_5px_0_rgba(72,23,6,0.4)] sm:bottom-8 sm:right-8 sm:h-16 sm:w-16 sm:text-4xl ${POP} ${
          showTop ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"
        }`}
      >
        <span className="hive-bob">↑</span>
      </button>
    </main>
  );
};

export default PublicPlayGame;
