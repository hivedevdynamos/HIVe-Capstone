import React, { useState } from "react";
import { Link } from "react-router-dom";

import heroBackground from "../../assets/bg-playgame.png";
import doctorImage from "../../assets/Com-doc char.png";
import chainImage from "../../assets/pg-chain.png";
import logoBg from "../../assets/new_logo.png";
import appleIcon from "../../assets/apple.png";
import playstoreIcon from "../../assets/playstore.png";

// ---- PLACEHOLDER IMAGES: replace these files in /assets later ----
import screen1 from "../../assets/game1.png";
import screen2 from "../../assets/game2.png";
import screen3 from "../../assets/game3.png";
import phoneMockup from "../../assets/game.png";
import waveCharacter from "../../assets/clinicDoc.png";

/*
  HIVe PALETTE
  #481706 dark maroon brown   #5F2609 deep reddish brown
  #B2200F crimson red         #CA571F burnt orange
  #E28D26 amber orange        #EFAD32 golden yellow
  #F7CA60 soft pastel yellow  #EFD8A5 light cream
*/

const badges = [
  { label: "Privacy Protected", position: "top-[10%] right-[2%]", delay: "0s" },
  { label: "Educational Use", position: "top-[30%] left-[0%]", delay: "0.8s" },
  { label: "AI Guidance", position: "top-[54%] right-[0%]", delay: "1.6s" },
  { label: "Anonymous Data", position: "top-[74%] left-[4%]", delay: "2.4s" },
];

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

const features = [
  {
    title: "AI Risk Assessment",
    text: "Your decisions are analyzed through an intelligent system that evaluates your behavioral risk level and provides personalized feedback.",
    bg: "bg-[#EFD8A5]",
    accent: "bg-[#B2200F]",
  },
  {
    title: "Choice Based Narrative",
    text: "Every interaction matters. Dialogue options and decisions influence relationships, events, and story progression.",
    bg: "bg-[#F7CA60]",
    accent: "bg-[#CA571F]",
  },
  {
    title: "Multiple Endings",
    text: "No two playthroughs are the same. Your choices lead to different outcomes and experiences.",
    bg: "bg-[#EFAD32]",
    accent: "bg-[#5F2609]",
  },
  {
    title: "Real-Scenario Behavior",
    text: "Encounter situations inspired by real-world experiences to promote awareness and informed decision-making.",
    bg: "bg-[#E28D26]",
    accent: "bg-[#481706]",
  },
];

const slides = [
  { src: screen1, caption: "Explore the neighborhood" },
  { src: screen2, caption: "Talk, choose, and see what happens" },
  { src: screen3, caption: "Every path leads somewhere new" },
];

const stats = [
  { value: "12.5k+", label: "Active users" },
  { value: "4.8", label: "Rating" },
  { value: "4+", label: "Scenarios" },
  { value: "100%", label: "Free to play" },
];

const platformLinks = [
  { to: "/", label: "HOME" },
  { to: "/public-community", label: "COMMUNITY" },
  { to: "/play", label: "PLAY GAME" },
  { to: "/learn", label: "LEARN HIV" },
  { to: "/clinics", label: "CLINIC DIRECTORY" },
];

const GamepadIcon = ({ className = "" }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M6 8h12a4 4 0 0 1 3.9 4.9l-.9 4a2.5 2.5 0 0 1-4.2 1.2L15 16H9l-1.8 2.1A2.5 2.5 0 0 1 3 16.9l-.9-4A4 4 0 0 1 6 8Z" />
    <path d="M8 10.5v3M6.5 12h3" />
    <circle cx="15.5" cy="11" r=".6" fill="currentColor" />
    <circle cx="17.5" cy="13" r=".6" fill="currentColor" />
  </svg>
);

const ArrowIcon = ({ dir = "right" }) => (
  <svg
    viewBox="0 0 24 24"
    className={`h-5 w-5 ${dir === "left" ? "rotate-180" : ""}`}
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M9 5l7 7-7 7" />
  </svg>
);

const BinderRings = ({ count = 16, tone = "gold" }) => (
  <div className="absolute left-0 right-0 top-4 flex justify-evenly px-5 sm:px-8 md:px-10">
    {Array.from({ length: count }).map((_, index) => (
      <span
        key={index}
        className={`h-6 w-6 rounded-full border-2 shadow-[inset_0_-2px_3px_rgba(0,0,0,0.2),0_3px_4px_rgba(0,0,0,0.3)] sm:h-8 sm:w-8 md:h-9 md:w-9 ${
          tone === "gold"
            ? "border-[#CA571F] bg-[#F7CA60]"
            : "border-[#5F2609]/40 bg-[#EFD8A5]"
        }`}
      />
    ))}
  </div>
);

const StoreButton = ({ icon, alt, small, big }) => (
  <button
    type="button"
    className="group flex min-h-[68px] w-full items-center justify-center gap-3 rounded-2xl border border-white/10 bg-[#481706] px-6 py-3 text-left text-white shadow-[0_10px_25px_rgba(72,23,6,0.45)] transition-all duration-300 hover:-translate-y-1 hover:bg-[#5F2609] hover:shadow-[0_16px_30px_rgba(72,23,6,0.55)] active:translate-y-0 active:scale-[0.98]"
    style={{ fontFamily: "Poppins, sans-serif" }}
  >
    <img src={icon} alt={alt} className="h-8 w-8 shrink-0 object-contain" />
    <span className="flex flex-col leading-tight">
      <span className="text-[11px] font-medium uppercase tracking-wider text-[#EFD8A5]">
        {small}
      </span>
      <span className="text-[18px] font-semibold">{big}</span>
    </span>
  </button>
);

const PublicPlayGame = () => {
  const [feedback, setFeedback] = useState("");
  const [sent, setSent] = useState(false);
  const [active, setActive] = useState(0);

  const total = slides.length;
  const prev = () => setActive((i) => (i - 1 + total) % total);
  const next = () => setActive((i) => (i + 1) % total);
  const leftSlide = slides[(active - 1 + total) % total];
  const rightSlide = slides[(active + 1) % total];

  const handleFeedback = (e) => {
    e.preventDefault();
    if (!feedback.trim()) return;
    // TODO: connect to feedback modal / API
    setSent(true);
    setFeedback("");
    setTimeout(() => setSent(false), 3000);
  };

  return (
    <main className="w-full overflow-hidden bg-[#EFD8A5] text-[#481706]">
      <style>{`
        @keyframes hive-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        @keyframes hive-sway {
          0%, 100% { transform: rotate(-1.5deg); }
          50% { transform: rotate(1.5deg); }
        }
        @keyframes hive-wave {
          0%, 100% { transform: rotate(-1deg) translateY(0); }
          50% { transform: rotate(1.5deg) translateY(-8px); }
        }
        .hive-float { animation: hive-float 5s ease-in-out infinite; }
        .hive-badge { animation: hive-float 4s ease-in-out infinite; }
        .hive-wave { animation: hive-wave 4.5s ease-in-out infinite; }
        .hive-sway { transform-origin: top center; animation: hive-sway 5s ease-in-out infinite; }
      `}</style>

      {/* ============ HERO ============ */}
      <section
        className="relative flex min-h-screen w-full items-center bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${heroBackground})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-[#EFD8A5]/80 via-[#F7CA60]/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#EFD8A5] to-transparent" />

        <div className="relative z-10 mx-auto grid w-full max-w-[1280px] items-center gap-10 px-5 pb-24 pt-28 sm:px-8 lg:grid-cols-2 lg:px-14 lg:pt-24 xl:px-16">
          {/* LEFT */}
          <div className="text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#B2200F]/25 bg-[#F7CA60]/90 px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.14em] text-[#B2200F] shadow-sm backdrop-blur-sm">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#B2200F]" />
              HIV Awareness Mobile Game
            </span>

            <h1 className="mt-5 text-[clamp(40px,7vw,84px)] font-black uppercase leading-[0.95] tracking-tight text-white drop-shadow-[4px_4px_0_#B2200F]">
              Chain of
              <br />
              Choices
            </h1>

            <p className="mx-auto mt-6 max-w-[540px] rounded-2xl border border-[#EFAD32]/50 bg-[#EFD8A5]/85 p-4 text-[16px] font-semibold leading-relaxed text-[#481706] shadow-sm backdrop-blur-sm sm:text-[18px] lg:mx-0 lg:text-[20px]">
              HIVe: Chain of Choices is an interactive mobile experience that
              uses behavioral science and AI to help understand HIV-related
              risk patterns and promote awareness.
            </p>

            <div className="mx-auto mt-8 grid max-w-[540px] grid-cols-1 gap-4 sm:grid-cols-2 lg:mx-0">
              <StoreButton icon={appleIcon} alt="Apple" small="Download on the" big="App Store" />
              <StoreButton icon={playstoreIcon} alt="Google Play" small="Get it on" big="Google Play" />
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] font-bold text-[#5F2609] lg:justify-start">
              <span>✓ Free to play</span>
              <span>✓ No personal data collected</span>
              <span>✓ Stigma-free learning</span>
            </div>
          </div>

          {/* RIGHT */}
          <div className="relative mx-auto flex w-full max-w-[560px] translate-y-28 items-end justify-center lg:h-[640px]">
            <div className="absolute bottom-6 left-1/2 h-[75%] w-[75%] -translate-x-1/2 rounded-full bg-[#F7CA60]/50 blur-3xl" />

            {badges.map((badge) => (
              <div
                key={badge.label}
                style={{ animationDelay: badge.delay }}
                className={`hive-badge absolute z-30 hidden items-center gap-2 rounded-full border border-[#EFAD32] bg-[#F7CA60]/95 px-4 py-2 text-[13px] font-bold text-[#5F2609] shadow-[0_6px_16px_rgba(72,23,6,0.25)] backdrop-blur-sm sm:flex ${badge.position}`}
              >
                <span className="h-2 w-2 rounded-full bg-[#B2200F]" />
                {badge.label}
              </div>
            ))}

            <img
              src={doctorImage}
              alt="HIVe doctor character"
              className="hive-float relative z-20 w-[80%] max-w-[500px] object-contain drop-shadow-[0_18px_24px_rgba(72,23,6,0.35)] lg:w-[95%]"
            />
          </div>
        </div>
      </section>

      {/* ============ GAME INFORMATION ============ */}
      <section className="relative -mt-12 bg-[#EFD8A5] px-4 pb-28 sm:px-6 md:px-8 lg:px-12">
        <div className="relative mx-auto max-w-[1160px] rounded-2xl border border-[#EFAD32]/60 bg-white px-5 pb-14 pt-16 shadow-[0_12px_30px_rgba(72,23,6,0.25)] sm:px-8 md:px-12 lg:px-16">
          <BinderRings />

          <div className="mt-8 grid items-center gap-6 md:grid-cols-[0.9fr_1.1fr] md:gap-10">
            <div className="text-center md:text-left">
              <div className="text-[28px] font-black uppercase leading-none text-[#B2200F] sm:text-[34px] md:text-[44px]">
                Chain of Choices
              </div>
              <div className="mx-auto mt-3 h-1.5 w-24 rounded-full bg-[#EFAD32] md:mx-0" />
            </div>

            <blockquote className="text-center text-[22px] font-black italic leading-tight text-[#481706] sm:text-[26px] md:text-left md:text-[30px] lg:text-[34px]">
              “Step into a story where your choices matter.”
            </blockquote>
          </div>

          <p className="mx-auto mt-8 max-w-[880px] text-center text-[15px] font-semibold leading-relaxed text-[#5F2609] sm:text-[16px] md:text-[17px]">
            HIVe is a story-driven, interactive game that places players in
            real-life scenarios where their choices influence outcomes related
            to HIV awareness and prevention. Through immersive storytelling and
            character interactions, players explore situations involving
            relationships, peer pressure, and health decisions.
          </p>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {highlights.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-[#EFAD32]/50 bg-gradient-to-b from-[#FFF8E6] to-[#EFD8A5]/70 p-5 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
              >
                <h3 className="text-[16px] font-extrabold uppercase tracking-wide text-[#B2200F]">
                  {item.title}
                </h3>
                <p className="mt-2 text-[14px] font-medium leading-relaxed text-[#5F2609]">
                  {item.text}
                </p>
              </div>
            ))}
          </div>

          <div className="relative mx-auto mt-10 max-w-[850px]">
            <div className="relative z-40 rounded-xl border-4 border-[#EFAD32] bg-[#F7CA60]/50 px-5 py-4 text-center text-[15px] font-bold italic leading-relaxed text-[#481706] shadow-[0_8px_16px_rgba(72,23,6,0.22)] sm:px-8 sm:text-[17px]">
              Engage in meaningful conversations, respond to critical moments,
              and discover how your actions influence outcomes!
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
                className={`hive-sway absolute -bottom-[98px] z-10 h-[120px] w-auto object-contain opacity-95 ${pos}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ============ GAMEPLAY & FEATURES ============ */}
      <section className="relative bg-[#EFD8A5] px-4 pb-24 sm:px-6 md:px-8 lg:px-12">
        <div className="relative mx-auto max-w-[1160px] rounded-2xl border border-[#EFAD32]/60 bg-white px-5 pb-12 pt-16 shadow-[0_12px_30px_rgba(72,23,6,0.25)] sm:px-8 md:px-12">
          <BinderRings />

          <div className="mt-8 text-center">
            <h2 className="text-[clamp(28px,5vw,52px)] font-black uppercase leading-none tracking-tight text-[#481706]">
              Gameplay <span className="text-[#B2200F]">&amp;</span> Features
            </h2>
            <p className="mx-auto mt-3 max-w-[620px] text-[15px] font-semibold italic text-[#5F2609] sm:text-[17px]">
              Make choices, explore different paths, and see how your decisions
              shape the story.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <article
                key={f.title}
                className={`group relative flex flex-col items-center rounded-2xl border border-[#5F2609]/15 p-6 text-center shadow-[0_6px_14px_rgba(72,23,6,0.18)] transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_16px_28px_rgba(72,23,6,0.3)] ${f.bg}`}
              >
                <div
                  className={`flex h-16 w-16 items-center justify-center rounded-2xl text-[#F7CA60] shadow-md transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${f.accent}`}
                >
                  <GamepadIcon className="h-9 w-9" />
                </div>
                <h3 className="mt-5 text-[17px] font-black uppercase leading-tight text-[#481706]">
                  {f.title}
                </h3>
                <div className="mt-3 h-1 w-10 rounded-full bg-[#481706]/30" />
                <p className="mt-3 text-[13.5px] font-medium leading-relaxed text-[#481706]/90">
                  {f.text}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ============ GAME OVERVIEW (CAROUSEL) ============ */}
      <section
        id="game-overview"
        className="relative bg-cover bg-center px-4 py-20 sm:px-6 lg:px-12"
        style={{ backgroundImage: `url(${heroBackground})` }}
      >
        <div className="absolute inset-0 bg-[#481706]/55 backdrop-blur-[3px]" />
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#EFD8A5] to-transparent" />

        <div className="relative z-10 mx-auto max-w-[1160px] text-center">
          <span className="inline-block rounded-xl border-2 border-[#F7CA60] bg-[#B2200F] px-10 py-3 text-[20px] font-black uppercase tracking-[0.12em] text-[#F7CA60] shadow-[0_8px_18px_rgba(0,0,0,0.35)] sm:text-[24px]">
            Game Overview
          </span>

          <div className="relative mx-auto mt-12 flex items-center justify-center">
            {/* left peek */}
            <div className="hidden w-[24%] -rotate-6 rounded-xl bg-[#EFD8A5] p-3 opacity-80 shadow-xl transition-all duration-500 md:block">
              <img
                src={leftSlide.src}
                alt=""
                className="aspect-[4/5] w-full rounded-lg object-cover"
              />
            </div>

            {/* main */}
            <div className="relative z-10 mx-0 w-full max-w-[680px] rounded-2xl bg-white p-4 pb-5 shadow-[0_20px_40px_rgba(0,0,0,0.45)] md:-mx-6">
              <div className="mb-3 flex justify-evenly">
                {Array.from({ length: 14 }).map((_, i) => (
                  <span
                    key={i}
                    className="h-3.5 w-3.5 rounded-full bg-[#EFD8A5] shadow-inner sm:h-4 sm:w-4"
                  />
                ))}
              </div>

              <div className="relative overflow-hidden rounded-xl bg-[#5F2609]">
                <img
                  key={active}
                  src={slides[active].src}
                  alt={slides[active].caption}
                  className="aspect-video w-full object-cover transition-opacity duration-500"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#481706]/85 to-transparent px-4 pb-3 pt-10 text-left text-sm font-bold text-[#F7CA60]">
                  {slides[active].caption}
                </div>

                <button
                  type="button"
                  onClick={prev}
                  aria-label="Previous screen"
                  className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#F7CA60] text-[#B2200F] shadow-lg transition-all hover:scale-110 hover:bg-[#EFAD32] active:scale-95"
                >
                  <ArrowIcon dir="left" />
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Next screen"
                  className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#F7CA60] text-[#B2200F] shadow-lg transition-all hover:scale-110 hover:bg-[#EFAD32] active:scale-95"
                >
                  <ArrowIcon />
                </button>
              </div>

              <div className="mt-4 flex justify-center gap-2">
                {slides.map((s, i) => (
                  <button
                    key={s.caption}
                    type="button"
                    onClick={() => setActive(i)}
                    aria-label={`Go to screen ${i + 1}`}
                    className={`h-2.5 rounded-full transition-all duration-300 ${
                      i === active ? "w-8 bg-[#B2200F]" : "w-2.5 bg-[#EFAD32]/60"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* right peek */}
            <div className="hidden w-[24%] rotate-6 rounded-xl bg-[#EFD8A5] p-3 opacity-80 shadow-xl transition-all duration-500 md:block">
              <img
                src={rightSlide.src}
                alt=""
                className="aspect-[4/5] w-full rounded-lg object-cover"
              />
            </div>
          </div>

          <div className="mx-auto mt-8 max-w-[720px] rounded-xl border-4 border-dashed border-[#EFAD32] bg-[#EFD8A5] px-6 py-4 text-[15px] font-bold italic leading-relaxed text-[#481706] shadow-[0_8px_16px_rgba(0,0,0,0.3)] sm:text-[17px]">
            HIVe presents real-life scenarios that may challenge your
            decision-making. Your choices will influence outcomes and generate
            personalized insights.
          </div>
        </div>
      </section>

      {/* ============ PLAY HIVE NOW ============ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#F7CA60] via-[#EFAD32] to-[#E28D26] px-4 py-24 sm:px-6 lg:px-12">
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#EFD8A5]/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-[#CA571F]/30 blur-3xl" />

        <div className="relative z-10 mx-auto grid max-w-[1160px] items-center gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          {/* phone mockup */}
          <div className="relative mx-auto w-full max-w-[420px]">
            <div className="hive-float rounded-[2.5rem] border-[10px] border-[#481706] bg-[#481706] shadow-[0_24px_40px_rgba(72,23,6,0.5)]">
              <img
                src={phoneMockup}
                alt="HIVe game menu"
                className="aspect-[9/16] w-full rounded-[1.8rem] object-cover"
              />
            </div>
          </div>

          {/* content */}
          <div className="relative text-center lg:text-left">
            <span className="inline-block rounded-xl bg-[#B2200F] px-6 py-3 text-[15px] font-extrabold text-[#F7CA60] shadow-lg sm:text-[18px]">
              Ready to see where your choices lead?
            </span>

            <h2 className="mt-5 text-[clamp(36px,6vw,64px)] font-black uppercase leading-none tracking-tight text-[#481706]">
              Play <span className="text-[#B2200F]">HIVe</span> Now!
            </h2>

            <p className="mx-auto mt-4 max-w-[520px] text-[15px] font-semibold leading-relaxed text-[#5F2609] sm:text-[17px] lg:mx-0">
              Join thousands of players learning about HIV prevention through
              immersive 3D gameplay, AI-powered assessments, and personalized
              feedback.
            </p>

            <div className="mx-auto mt-8 grid max-w-[520px] grid-cols-2 gap-3 lg:mx-0">
              {stats.map((s) => (
                <div
                  key={s.label}
                  className="rounded-2xl border-2 border-[#B2200F]/30 bg-[#EFD8A5] px-4 py-3 text-center shadow-[0_5px_0_#B2200F]"
                >
                  <div className="text-[26px] font-black leading-none text-[#B2200F]">
                    {s.value}
                  </div>
                  <div className="mt-1 text-[12px] font-bold uppercase tracking-wide text-[#5F2609]">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>

            <div className="mx-auto mt-8 grid max-w-[520px] grid-cols-1 gap-4 sm:grid-cols-2 lg:mx-0">
              <StoreButton icon={appleIcon} alt="Apple" small="Download on the" big="App Store" />
              <StoreButton icon={playstoreIcon} alt="Google Play" small="Get it on" big="Google Play" />
            </div>

            <img
              src={waveCharacter}
              alt="HIVe character waving"
              className="hive-wave pointer-events-none mx-auto mt-10 w-[220px] object-contain drop-shadow-[0_14px_18px_rgba(72,23,6,0.4)] lg:absolute lg:-bottom-50 lg:-right-30 lg:mx-0 lg:mt-0 lg:w-[260px]"
            />
          </div>
        </div>
      </section>

      {/* ============ FOOTER ============ */}
      <footer className="w-full bg-[#481706] text-[#EFD8A5]">
        <div className="mx-auto w-full max-w-[1600px] px-6 py-14 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-4">
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-white shadow-sm">
                  <img src={logoBg} alt="HIVe" className="h-8 w-8 object-contain" />
                </div>
                <span className="text-lg font-extrabold text-[#F7CA60]">HIVe</span>
              </div>

              <p className="max-w-[320px] text-[0.9rem] leading-relaxed text-[#EFD8A5]/80">
                An HIV awareness and behavioral analytics platform powered by a
                mobile game and AI promoting education without stigma.
              </p>

              <form onSubmit={handleFeedback}>
                <label
                  htmlFor="footer-feedback"
                  className="mb-2 block text-sm font-semibold text-[#EFAD32]"
                >
                  Send your feedback here
                </label>
                <div className="flex items-center gap-3">
                  <input
                    id="footer-feedback"
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Share your thoughts..."
                    className="w-full rounded-full border border-transparent bg-[#5F2609] px-4 py-3 text-sm text-[#EFD8A5] placeholder:text-[#EFD8A5]/50 transition-colors focus:border-[#EFAD32] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Send feedback"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#B2200F] text-white shadow-md transition-all duration-300 hover:scale-110 hover:bg-[#CA571F] active:scale-95"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>
                </div>
                {sent && (
                  <p className="mt-2 text-xs font-semibold text-[#F7CA60]">
                    Thank you for your feedback!
                  </p>
                )}
              </form>
            </div>

            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
                <div>
                  <h4 className="mb-4 text-sm font-extrabold text-[#F7CA60]">Platform</h4>
                  <ul className="space-y-2 text-[0.95rem] text-[#EFD8A5]/70">
                    {platformLinks.map((l) => (
                      <li key={l.to}>
                        <Link
                          to={l.to}
                          className="transition-colors hover:text-[#F7CA60] hover:underline"
                        >
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="mb-4 text-sm font-extrabold text-[#F7CA60]">Resources</h4>
                  <ul className="space-y-2 text-[0.95rem] text-[#EFD8A5]/60">
                    <li>FAQ</li>
                    <li>Data Transparency</li>
                    <li>Accessibility</li>
                  </ul>
                </div>

                <div>
                  <h4 className="mb-4 text-sm font-extrabold text-[#F7CA60]">Legal</h4>
                  <ul className="space-y-2 text-[0.95rem] text-[#EFD8A5]/60">
                    <li>Privacy Policy</li>
                    <li>Terms of Service</li>
                    <li>Contact</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-[#5F2609] bg-[#3a1205] py-4">
          <div className="mx-auto w-full max-w-[1600px] px-6 text-sm text-[#EFD8A5]/60 sm:px-8 lg:px-12">
            © 2026 HIVe. All rights reserved.
          </div>
        </div>
      </footer>
    </main>
  );
};

export default PublicPlayGame;
