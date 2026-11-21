import React, { useCallback, useEffect, useRef, useState } from "react";

import heroBackground from "../../assets/house_overview1.png"; // hero poster + fallback while the video loads
import heroVideo from "../../assets/web_landingvid.mp4"; // NEW hero background video (muted, loops, NO music)
import overviewBackground from "../../assets/overview2.jpg";
import chainImage from "../../assets/pg-chain.png";
import logoBg from "../../assets/new_logo.png";
import park1 from "../../assets/park1.png"; // Gameplay & Features background
import virusImg from "../../assets/learn-virus.png"; // floating virus decoration
import hivLogo from "../../assets/real_HIV_logo.png"; // floating HIV logo
import PublicFooter from "../../components/public/PublicFooter";

// ---- 6 location screenshots ----
import screen1 from "../../assets/S6.png";
import screen2 from "../../assets/H3.jpg";
import screen3 from "../../assets/P16.jpg";
import screen4 from "../../assets/C1.jpg";
import screen5 from "../../assets/N1.jpg";
import screen6 from "../../assets/M1.png";
/*
  HIVe PALETTE
  #481706 dark maroon brown   #5F2609 deep reddish brown
  #B2200F crimson red         #CA571F burnt orange
  #E28D26 amber orange        #EFAD32 golden yellow
  #F7CA60 soft pastel yellow  #EFD8A5 light cream

  FEATURE CARD COLORS (new palette)
  #EFD5A8 sand   #EFE5AA butter   #F9F8C3 pale lemon   #D7EDAB soft lime

  FONTS: Lilita One -> headings (f-head)   Fredoka -> body (f-body)

  HERO VIDEO: the 1st section plays web_landingvid.mp4 on a loop.
  It is ALWAYS muted (no music on this page, there is no music button here).
*/

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Lilita+One&display=swap');";

/* seconds each location stays on screen before the carousel moves on */
const AUTOPLAY_SECONDS = 6;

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
@keyframes hive-bob { 0%,100%{transform:translateY(0) rotate(-2deg)} 50%{transform:translateY(-8px) rotate(2deg)} }
@keyframes hive-virus { 0%,100%{transform:translate(0,0) rotate(0deg)} 33%{transform:translate(8px,-18px) rotate(9deg)} 66%{transform:translate(-8px,-6px) rotate(-7deg)} }
@keyframes hive-drift { 0%,100%{transform:translate(0,0)} 50%{transform:translate(6px,-10px)} }
@keyframes hive-progress { from{transform:scaleX(0)} to{transform:scaleX(1)} }
@keyframes hive-tag-in { from{opacity:0;transform:translateX(-18px) scale(.9)} to{opacity:1;transform:none} }
@keyframes hive-num-in { from{opacity:0;transform:translateY(16px) scale(.85)} to{opacity:1;transform:none} }

.hive-float{animation:hive-float 5s ease-in-out infinite}
.hive-badge{animation:hive-float 4s ease-in-out infinite}
.hive-wave{animation:hive-wave 4.5s ease-in-out infinite}
.hive-sway{transform-origin:top center;animation:hive-sway 5s ease-in-out infinite}
.hive-rise{animation:hive-rise .8s both cubic-bezier(.22,1,.36,1)}
.hive-pulse{animation:hive-pulse 2.4s ease-in-out infinite}
.hive-shine{background-size:200% 100%;animation:hive-shine 6s linear infinite}
.hive-bob{animation:hive-bob 3.5s ease-in-out infinite}
.hive-drift{animation:hive-drift 6s ease-in-out infinite}
.hive-virus{animation:hive-virus 8s ease-in-out infinite}
.hive-tag-in{animation:hive-tag-in .5s both cubic-bezier(.34,1.56,.64,1)}
.hive-num-in{animation:hive-num-in .55s both cubic-bezier(.22,1,.36,1)}

/* autoplay progress bar. When it finishes, the carousel moves to the next location.
   (CSS-driven: no setInterval, so nothing can leak or drift after deploy.) */
.hive-progress{transform-origin:left center;animation:hive-progress ${AUTOPLAY_SECONDS}s linear forwards}
.hive-progress.is-paused{animation-play-state:paused}

/* slow zoom on the active location image */
.ov-img{transition:opacity .8s ease,transform 6.5s ease-out}
.ov-img.is-off{opacity:0;transform:scale(1.12)}
.ov-img.is-on{opacity:1;transform:scale(1)}

/* hide the scrollbar helper */
.no-scrollbar{scrollbar-width:none}
.no-scrollbar::-webkit-scrollbar{display:none}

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
  .hive-shine,.hive-bob,.hive-drift,.hive-virus,.hive-tag-in,.hive-num-in,.hive-progress{animation:none}
  .ov-img{transition:opacity .2s ease}
  .ov-img.is-off,.ov-img.is-on{transform:none}
}
`;

const POP =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95";
const POP_SOFT =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-[1.03] active:scale-[0.98]";

/* Official itch.io page of the game */
const ITCH_URL = "https://hivedevdynamos.itch.io/hive-chain-of-choices";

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

/* 6 GAME LOCATIONS */
const locations = [
  {
    name: "HIVe School",
    tag: "Location 1",
    img: screen1,
    short: "A bustling school of crowded boards, hidden notes, and quiet corners at day's end.",
    summary:
      "A busy school building in the afternoon, from a noisy hallway to the locker area, a bulletin board corner, and a quiet bench near the exit. Health posters hang beside anonymous handwritten notes, and a crowd of classmates gathers around the board. By the end of the day the building is nearly empty, and one student sits alone on the corner bench.",
  },
  {
    name: "HIVe House",
    tag: "Location 2",
    img: screen2,
    short: "Quiet rooms where muted screens and hidden clues tell the real story.",
    summary:
      "A family house in the evening, with a living room, kitchen, bathroom, and bedroom. A TV plays the news, and the mother mutes it whenever HIV comes up. Six objects in the rooms show what the family already believes: an old magazine with an outdated article, a box of gloves with a sticky note, a barangay health pamphlet hidden under a mattress, a phone showing a neighborhood Facebook thread, the TV remote, and a text message on a phone.",
  },
  {
    name: "HIVe Park",
    tag: "Location 3",
    img: screen3,
    short: "Crowded benches and a fading walkway where casual stories twist into spreading rumors.",
    summary:
      "A park near the school in the late afternoon, with an entrance, central benches, and a covered walkway. Friends trade stories and rumors in loud, informal groups. The rumor spreads from person to person like a web, and each retelling changes it. The covered walkway grows quieter and emptier as the light fades.",
  },
  {
    name: "HIVe Clinic",
    tag: "Location 4",
    img: screen4,
    short: "A calm, confidential space for honest answers, free testing, and real support.",
    summary:
      "A clean, calm clinic with a reception and waiting area, a consultation room, and a small counseling corner with low chairs. A nurse at the desk and a doctor offer free, confidential testing and clear answers about how HIV spreads, how testing works, and treatment. The people waiting seated don’t make eye contact, and the room feels quiet on purpose.",
  },
  {
    name: "HIVe Night Club",
    tag: "Location 5",
    img: screen5,
    short: "Loud music, flashing lights, and split-second choices where peer pressure runs high",
    summary:
      "A dimly lit club with an entrance and bar counter, a main floor, and a back booth. The music is loud, and the space is full of drinks and social offers from people in the crowd. As closing time nears, the crowd thins and the back booth becomes quiet.",
  },
  {
    name: "HIVe Motel",
    tag: "Location 6",
    img: screen6,
    short: "Quiet rooms and intimate moments where safety and trust matter most.",
    summary:
      "A cheap motel with a corridor, a single room, and a doorway. The room has a bed, a closed door, and low lighting, with the feel of a private place away from school, family, and the hospital. Someone is already waiting inside.",
  },
];

const heroChips = ["Privacy Protected", "Educational Use", "AI Guidance", "Anonymous Data"];

/* hero trust line: each item gets a circle (same style as the chip dots), no check icon */
const heroTrust = ["Free to play", "No personal data collected", "Stigma-free learning"];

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
    rel="noopener noreferrer"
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
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
    <div className="relative mx-auto w-[250px] sm:w-[260px] lg:w-[230px] xl:w-[250px]">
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
      <svg viewBox="0 0 120 90" className="hive-drift absolute -bottom-4 -right-2 z-30 w-24 drop-shadow-[0_8px_10px_rgba(72,23,6,0.35)] sm:-right-8 sm:w-32 lg:w-28" aria-hidden="true">
        <rect x="14" y="8" width="70" height="40" rx="4" fill="#FFF8E6" stroke="#EFD8A5" />
        <path d="M24 20h40M24 28h40" stroke="#E28D26" strokeWidth="3" strokeLinecap="round" />
        <path d="M4 30a6 6 0 0 1 6-6h28l8 8h60a6 6 0 0 1 6 6v40a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6z" fill="#F7CA60" />
        <path d="M4 42h112v34a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6z" fill="#EFAD32" />
      </svg>
    </div>
  );
};

/* ================================================================ */
/* GAME OVERVIEW: featured location stage + thumbnail selector      */
/*   - big image crossfades with a slow zoom                        */
/*   - text panels share ONE grid cell, so the height never jumps   */
/*   - autoplay is a CSS progress bar (no timers to leak)           */
/*   - swipe (touch), arrow keys, arrow buttons and thumbnails      */
/*   - pauses on hover / focus                                      */
/* ================================================================ */
const GameOverview = () => {
  const total = locations.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);

  const next = useCallback(() => setIndex((i) => (i + 1) % total), [total]);
  const prev = useCallback(() => setIndex((i) => (i - 1 + total) % total), [total]);

  const handleKey = (event) => {
    if (event.key === "ArrowLeft") prev();
    if (event.key === "ArrowRight") next();
  };

  const handleTouchStart = (event) => {
    touchStartX.current = event.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event) => {
    if (touchStartX.current == null) return;

    const endX = event.changedTouches?.[0]?.clientX ?? touchStartX.current;
    const distance = endX - touchStartX.current;

    touchStartX.current = null;

    if (Math.abs(distance) < 50) return;

    if (distance < 0) next();
    else prev();
  };

  const active = locations[index];
  const pad = (n) => String(n).padStart(2, "0");

  return (
    <section
      id="game-overview"
      className="relative overflow-hidden bg-cover bg-center px-4 py-14 sm:px-6 sm:py-16 lg:px-12"
      style={{ backgroundImage: `url(${overviewBackground})` }}
    >
      <div className="absolute inset-0 bg-[#481706]/70 backdrop-blur-[3px]" />
      <FloatingDecor logo="left-[3%] top-[6%] hidden xl:block" />

      <div className="relative z-10 mx-auto max-w-[1200px]">
        {/* HEADER */}
        <div className="text-center">
          <Reveal variant="zoom">
            <span className="f-head inline-block rounded-2xl border-4 border-[#F7CA60] bg-[#B2200F] px-6 py-2 text-[22px] uppercase tracking-[0.1em] text-[#F7CA60] shadow-[0_8px_0_rgba(0,0,0,0.35)] sm:px-8 sm:py-2.5 sm:text-[30px]">
              Game Overview
            </span>
          </Reveal>

          <Reveal delay={100}>
            <p className="mx-auto mt-4 max-w-[640px] text-[15px] font-medium text-[#EFD8A5] sm:text-[17px]">
              Explore the 6 locations of HIVe. Tap any place to see what
              happens there.
            </p>
          </Reveal>
        </div>

        {/* STAGE */}
        <Reveal className="mt-8 sm:mt-10">
          <div
            role="group"
            aria-roledescription="carousel"
            aria-label="Game locations"
            tabIndex={0}
            onKeyDown={handleKey}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="rounded-[28px] outline-none focus-visible:ring-4 focus-visible:ring-[#F7CA60]/70"
          >
            <div className="grid overflow-hidden rounded-[28px] border-4 border-white bg-[#FFF8E6] shadow-[0_10px_0_rgba(0,0,0,0.35)] lg:grid-cols-[1.1fr_0.9fr]">
              {/* ---- IMAGE SIDE ---- */}
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#5F2609] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[440px]">
                {locations.map((loc, i) => (
                  <img
                    key={loc.name}
                    src={loc.img}
                    alt={i === index ? loc.name : ""}
                    aria-hidden={i !== index}
                    loading={i === 0 ? "eager" : "lazy"}
                    draggable={false}
                    className={`ov-img absolute inset-0 h-full w-full object-cover ${
                      i === index ? "is-on z-10" : "is-off z-0"
                    }`}
                  />
                ))}

                {/* soft gradient so the chips are always readable */}
                <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-[#481706]/70 via-transparent to-[#481706]/25" />

                {/* tag chip (re-animates every time the location changes) */}
                <span
                  key={`tag-${index}`}
                  className="hive-tag-in f-head absolute left-3 top-3 z-30 rounded-full border-2 border-white bg-[#B2200F] px-4 py-1 text-sm text-[#F7CA60] shadow-lg sm:left-5 sm:top-5 sm:text-base"
                >
                  {active.tag}
                </span>

                {/* big counter */}
                <span
                  key={`num-${index}`}
                  className="hive-num-in f-head pointer-events-none absolute bottom-2 right-4 z-30 text-[56px] leading-none text-white/90 drop-shadow-[0_4px_0_rgba(72,23,6,0.55)] sm:bottom-3 sm:right-6 sm:text-[84px]"
                  aria-hidden="true"
                >
                  {pad(index + 1)}
                  <span className="text-[24px] text-[#F7CA60] sm:text-[34px]">/{pad(total)}</span>
                </span>

                {/* arrows over the image */}
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Previous location"
                  className={`absolute left-2 top-1/2 z-30 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#F7CA60] text-[#B2200F] shadow-[0_4px_0_rgba(0,0,0,0.3)] hover:bg-[#EFAD32] sm:left-4 sm:h-12 sm:w-12 ${POP}`}
                >
                  <ArrowIcon dir="left" />
                </button>

                <button
                  type="button"
                  onClick={next}
                  aria-label="Next location"
                  className={`absolute right-2 top-1/2 z-30 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#F7CA60] text-[#B2200F] shadow-[0_4px_0_rgba(0,0,0,0.3)] hover:bg-[#EFAD32] sm:right-4 sm:h-12 sm:w-12 ${POP}`}
                >
                  <ArrowIcon />
                </button>
              </div>

              {/* ---- TEXT SIDE ---- */}
              <div className="flex flex-col justify-center p-5 text-left sm:p-8 lg:p-10">
                {/* All panels sit in the same grid cell: the box keeps the height of the tallest one. */}
                <div className="grid" aria-live="polite">
                  {locations.map((loc, i) => {
                    const isActive = i === index;

                    return (
                      <div
                        key={loc.name}
                        aria-hidden={!isActive}
                        className={`col-start-1 row-start-1 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isActive
                            ? "translate-y-0 opacity-100"
                            : "pointer-events-none translate-y-4 opacity-0"
                        }`}
                      >
                        <h3 className="f-head text-[30px] uppercase leading-none text-[#B2200F] sm:text-[38px] lg:text-[42px]">
                          {loc.name}
                        </h3>

                        <div className="mt-3 h-1.5 w-16 rounded-full bg-gradient-to-r from-[#EFAD32] to-[#B2200F]" />

                        <p className="mt-4 rounded-xl border-l-4 border-[#CA571F] bg-[#F7CA60]/35 px-3 py-2 text-[15px] font-semibold italic leading-snug text-[#481706] sm:text-[16px]">
                          {loc.short}
                        </p>

                        <p className="mt-4 text-[15px] font-medium leading-relaxed text-[#5F2609] sm:text-[16px]">
                          {loc.summary}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href={ITCH_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`f-head inline-flex items-center gap-2 rounded-full border-2 border-white bg-[#481706] px-6 py-2.5 text-lg text-[#F7CA60] shadow-[0_5px_0_#2a0d04] ${POP}`}
                  >
                    Play this location <ArrowIcon />
                  </a>

                  <span className="text-[13px] font-semibold text-[#5F2609]/70">
                    {pad(index + 1)} of {pad(total)}
                  </span>
                </div>
              </div>
            </div>

            {/* ---- THUMBNAIL SELECTOR (with the autoplay progress bar on the active one) ---- */}
            <div className="mt-5 grid grid-cols-3 gap-2 sm:mt-6 sm:grid-cols-6 sm:gap-3">
              {locations.map((loc, i) => {
                const isActive = i === index;

                return (
                  <button
                    key={loc.name}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Show ${loc.name}`}
                    aria-current={isActive}
                    className={`group relative overflow-hidden rounded-2xl border-4 bg-[#5F2609] text-left transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                      isActive
                        ? "-translate-y-1 border-[#F7CA60] shadow-[0_8px_0_rgba(0,0,0,0.35)]"
                        : "border-white/70 opacity-75 hover:-translate-y-0.5 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={loc.img}
                      alt=""
                      loading="lazy"
                      draggable={false}
                      className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />

                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#2a0d04]/90 to-transparent px-2 pb-2.5 pt-6">
                      <span className="f-head block truncate text-[11px] uppercase leading-tight text-white sm:text-[13px]">
                        {loc.name.replace(/^HIVe\s+/, "")}
                      </span>
                    </span>

                    {isActive && (
                      <span className="absolute inset-x-0 bottom-0 h-1.5 bg-black/40">
                        <span
                          key={`progress-${index}`}
                          onAnimationEnd={next}
                          className={`hive-progress block h-full w-full bg-[#F7CA60] ${
                            paused ? "is-paused" : ""
                          }`}
                        />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </Reveal>

        <Reveal variant="zoom">
          <div className="mx-auto mt-8 max-w-[760px] rounded-2xl border-4 border-dashed border-[#EFAD32] bg-[#EFD8A5] px-5 py-4 text-center text-[15px] font-semibold italic leading-relaxed text-[#481706] shadow-[0_8px_0_rgba(0,0,0,0.3)] sm:text-[17px]">
            HIVe presents real-life scenarios that may challenge your
            decision-making. Your choices will influence outcomes and
            generate personalized insights.
          </div>
        </Reveal>
      </div>
    </section>
  );
};

/* ---------- PAGE ---------- */
const PublicPlayGame = () => {
  // 1st section: background video. ALWAYS muted, no music on this page.
  const heroRef = useRef(null);
  const videoRef = useRef(null);

  useEffect(() => {
    document.title = "Play Game | HIVe";
  }, []);

  // React does not always set the muted attribute on a video, so we set it here.
  // This also keeps the video playing in browsers that block autoplay with sound.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;
    video.defaultMuted = true;
    video.volume = 0;
    video.play().catch(() => {});
  }, []);

  // Pause the video when the hero is off screen (saves battery / data), resume when back.
  useEffect(() => {
    const hero = heroRef.current;
    const video = videoRef.current;
    if (!hero || !video || typeof IntersectionObserver === "undefined") {
      return undefined;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.muted = true;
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

  return (
    <main className="f-body w-full max-w-full overflow-x-clip bg-[#EFD8A5] text-[#481706]">
      <style>{FONT_IMPORT}</style>
      <style>{PAGE_CSS}</style>

      {/* ============ HERO (background VIDEO, muted, loops, no music) ============ */}
      <section
        ref={heroRef}
        className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${heroBackground})` }}
      >
        {/* background video: muted, loops forever. The image above is the fallback
            if the video cannot load, and the poster while it loads. */}
        <video
          ref={videoRef}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          src={heroVideo}
          poster={heroBackground}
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

            {/* trust line: circle markers (no check icons) */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13px] font-bold text-[#5F2609] sm:text-[14px]">
              {heroTrust.map((item) => (
                <span key={item} className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#B2200F]" aria-hidden="true" />
                  {item}
                </span>
              ))}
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

      {/* ============ GAME OVERVIEW: 6 LOCATIONS ============ */}
      <GameOverview />

      <Divider />

      {/* ============ PLAY HIVE NOW (final call to action) ============
          Mobile keeps its original roomy layout.
          From lg up (web) everything is tighter so the section is less bulky. */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#2a0d04] via-[#5a0e08] to-[#8a1408] px-4 py-14 sm:px-6 sm:py-16 lg:px-12 lg:py-12 xl:py-14">
        {/* glow + honeycomb texture */}
        <div className="hex-lines pointer-events-none absolute inset-0 opacity-[0.07]" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#EFAD32]/15 blur-3xl lg:left-[72%] lg:h-[420px] lg:w-[420px]" />
        <FloatingDecor logo="right-[4%] top-[6%] hidden md:block" />

        <div className="relative z-10 mx-auto grid max-w-[1100px] items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-8">
          {/* LEFT: the pitch */}
          <div className="text-center lg:text-left">
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#EFAD32]/60 bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-5 py-2 text-[12px] font-bold uppercase tracking-[0.14em] text-[#481706] shadow-[0_4px_0_rgba(0,0,0,0.3)] lg:py-1.5">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#B2200F]" />
                Play HIVe now
              </span>
            </Reveal>

            <Reveal delay={80}>
              <h2 className="f-head mt-4 text-[clamp(34px,4.4vw,56px)] uppercase leading-[1.02] tracking-tight text-[#FFF1D6] drop-shadow-[0_4px_0_rgba(0,0,0,0.35)] lg:mt-3">
                Your choices <br />
                <span className="bg-gradient-to-r from-[#F7CA60] via-[#EFAD32] to-[#E28D26] bg-clip-text text-transparent">
                  write the ending.
                </span>
              </h2>
            </Reveal>

            <Reveal delay={160}>
              <p className="mx-auto mt-4 max-w-[520px] text-[16px] font-medium leading-relaxed text-[#EFD8A5] sm:text-[17px] lg:mx-0 lg:mt-3 lg:text-[16px]">
                Learn about HIV prevention through real conversations and real
                decisions. It is free, private, and takes just a few minutes
                to start.
              </p>
            </Reveal>

            <ul className="mx-auto mt-6 grid max-w-[520px] gap-3 text-left lg:mx-0 lg:mt-5 lg:gap-2">
              {reasons.map((r, i) => (
                <Reveal key={r.title} delay={i * 100}>
                  <li className={`group flex items-center gap-4 rounded-2xl border border-[#EFAD32]/30 bg-white/5 px-4 py-3 backdrop-blur-sm hover:border-[#EFAD32]/70 hover:bg-white/10 lg:gap-3 lg:py-2 ${POP_SOFT}`}>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F7CA60] to-[#E28D26] text-xl shadow-md transition-transform duration-300 group-hover:rotate-12 lg:h-9 lg:w-9 lg:text-lg">
                      {r.icon}
                    </span>
                    <span className="leading-tight">
                      <span className="f-head block text-[19px] tracking-wide text-[#F7CA60] lg:text-[17px]">{r.title}</span>
                      <span className="block text-[14px] font-medium text-[#EFD8A5]/90 lg:text-[13px]">{r.text}</span>
                    </span>
                  </li>
                </Reveal>
              ))}
            </ul>

            <Reveal delay={200}>
              <div className="mt-7 flex justify-center lg:mt-6 lg:justify-start">
                <div className="relative">
                  <div className="hive-pulse absolute inset-0 -z-0 rounded-2xl bg-[#EFAD32]/40 blur-xl" />
                  <div className="relative">
                    <ItchButton />
                  </div>
                </div>
              </div>
            </Reveal>
          </div>

          {/* RIGHT: phone with halo */}
          <Reveal variant="right">
            <div className="relative flex justify-center px-6 sm:px-10 lg:px-4">
              <div className="hive-pulse absolute left-1/2 top-1/2 h-[330px] w-[330px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-[#EFAD32]/40 sm:h-[400px] sm:w-[400px] lg:h-[340px] lg:w-[340px]" />
              <div className="absolute left-1/2 top-1/2 h-[260px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#EFAD32]/25 blur-2xl sm:h-[320px] sm:w-[320px] lg:h-[270px] lg:w-[270px]" />
              <PhoneShowcase />
            </div>
          </Reveal>
        </div>
      </section>

      {/* ================= FOOTER ================= */}
      <PublicFooter />
    </main>
  );
};

export default PublicPlayGame;