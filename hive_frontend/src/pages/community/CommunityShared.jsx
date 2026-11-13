import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import learnBg from "../../assets/learn-bg.png";
import learnVirus from "../../assets/learn-virus.png";
import logoBg from "../../assets/new_logo.png";

/*
  HIVe PALETTE
  #481706 dark maroon brown   #5F2609 deep reddish brown
  #B2200F crimson red         #CA571F burnt orange
  #E28D26 amber orange        #EFAD32 golden yellow
  #F7CA60 soft pastel yellow  #EFD8A5 light cream
*/

/* ------------------------------------------------------------------
   ROUTES: only "/community/clinics" is confirmed from your code.
   Change the others to match your App.jsx.
------------------------------------------------------------------- */
export const COMMUNITY_ROUTES = {
  feed: "/community",
  home: "/community/home",
  learn: "/community/learn",
  clinics: "/community/clinics",
  profile: "/community/profile",
  account: "/community/account",
};

/* Footer "Platform" links: same order as the community navbar. */
export const communityPlatformLinks = [
  { to: COMMUNITY_ROUTES.feed, label: "Community" },
  { to: COMMUNITY_ROUTES.home, label: "Home" },
  { to: COMMUNITY_ROUTES.learn, label: "Learn HIV" },
  { to: COMMUNITY_ROUTES.clinics, label: "Clinic Directory" },
  { to: COMMUNITY_ROUTES.profile, label: "Profile" },
];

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

@keyframes hive-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
.hive-float{animation:hive-float 4.5s ease-in-out infinite}
@keyframes hive-rise{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:none}}
.hive-rise{animation:hive-rise .8s both cubic-bezier(.22,1,.36,1)}
@keyframes hive-drift{0%,100%{transform:translate(0,0) rotate(var(--r,0deg))}50%{transform:translate(8px,-16px) rotate(calc(var(--r,0deg) + 8deg))}}
.hive-drift{animation:hive-drift 7s ease-in-out infinite}
@keyframes hive-shine{0%{background-position:0% 50%}100%{background-position:200% 50%}}
.hive-shine{background-size:200% 100%;animation:hive-shine 6s linear infinite}

@media (prefers-reduced-motion:reduce){
  .reveal{opacity:1;transform:none;transition:none}
  .hive-float,.hive-rise,.hive-drift,.hive-shine{animation:none}
}
`;

/* springy pop in / pop out on hover + press */
export const POP =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95";
export const POP_SOFT =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-[1.02] active:scale-[0.99]";

/* Same virus layout used on the Learn HIV hero. */
const virusDecorations = [
  { top: "6%", left: "3%", size: "3.5rem", rotate: "-8deg", opacity: 0.85 },
  { top: "20%", left: "1%", size: "2.75rem", rotate: "12deg", opacity: 0.7 },
  { top: "36%", left: "5%", size: "3rem", rotate: "20deg", opacity: 0.75 },
  { top: "52%", left: "2%", size: "4rem", rotate: "-4deg", opacity: 0.9 },
  { top: "68%", left: "6%", size: "2.5rem", rotate: "15deg", opacity: 0.65 },
  { top: "84%", left: "3%", size: "3.25rem", rotate: "-14deg", opacity: 0.8 },
  { top: "10%", left: "14%", size: "2.25rem", rotate: "-12deg", opacity: 0.6 },
  { top: "30%", left: "11%", size: "2rem", rotate: "18deg", opacity: 0.55 },
  { top: "76%", left: "13%", size: "2.75rem", rotate: "8deg", opacity: 0.65 },
  { top: "90%", left: "20%", size: "2rem", rotate: "-6deg", opacity: 0.5 },
  { top: "4%", left: "25%", size: "2rem", rotate: "12deg", opacity: 0.5 },
  { top: "88%", left: "30%", size: "2.5rem", rotate: "-15deg", opacity: 0.55 },
  { top: "3%", left: "42%", size: "2rem", rotate: "10deg", opacity: 0.4 },
  { top: "92%", left: "46%", size: "2.25rem", rotate: "-15deg", opacity: 0.45 },
  { top: "5%", left: "58%", size: "2.25rem", rotate: "-10deg", opacity: 0.4 },
  { top: "90%", left: "60%", size: "2rem", rotate: "14deg", opacity: 0.45 },
  { top: "6%", right: "25%", size: "2rem", rotate: "-8deg", opacity: 0.5 },
  { top: "88%", right: "28%", size: "2.5rem", rotate: "16deg", opacity: 0.55 },
  { top: "12%", right: "14%", size: "2.25rem", rotate: "12deg", opacity: 0.6 },
  { top: "32%", right: "12%", size: "2rem", rotate: "-18deg", opacity: 0.55 },
  { top: "72%", right: "13%", size: "2.75rem", rotate: "6deg", opacity: 0.65 },
  { top: "92%", right: "18%", size: "2rem", rotate: "-10deg", opacity: 0.5 },
  { top: "8%", right: "4%", size: "3.5rem", rotate: "10deg", opacity: 0.8 },
  { top: "22%", right: "2%", size: "2.75rem", rotate: "-6deg", opacity: 0.7 },
  { top: "38%", right: "5%", size: "4rem", rotate: "-14deg", opacity: 0.75 },
  { top: "54%", right: "2%", size: "3rem", rotate: "18deg", opacity: 0.7 },
  { top: "68%", right: "5%", size: "3.25rem", rotate: "8deg", opacity: 0.85 },
  { top: "84%", right: "3%", size: "2.5rem", rotate: "-10deg", opacity: 0.65 },
  { top: "26%", left: "21%", size: "1.75rem", rotate: "22deg", opacity: 0.45 },
  { top: "62%", left: "22%", size: "1.75rem", rotate: "-20deg", opacity: 0.45 },
  { top: "24%", right: "22%", size: "1.75rem", rotate: "-22deg", opacity: 0.45 },
  { top: "64%", right: "23%", size: "1.75rem", rotate: "20deg", opacity: 0.45 },
  { top: "46%", left: "9%", size: "1.75rem", rotate: "10deg", opacity: 0.5 },
  { top: "48%", right: "9%", size: "1.75rem", rotate: "-12deg", opacity: 0.5 },
];

/* Fades/slides in when scrolled into view and back out when it leaves. */
export function Reveal({ children, className = "", variant = "up", delay = 0 }) {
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

export const Divider = () => (
  <div className="h-2.5 w-full bg-gradient-to-r from-[#481706] via-[#B2200F] to-[#EFAD32]" />
);

/* Section title with a round badge (number or icon) and a fading line. */
export function SectionHeader({ children, description, icon, number }) {
  return (
    <Reveal>
      <div className="mb-6 flex items-center gap-3 sm:gap-4">
        {(icon || number !== undefined) && (
          <span className="f-head flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#CA571F] to-[#B2200F] text-xl text-white shadow-[0_4px_0_rgba(72,23,6,0.35)]">
            {icon || number}
          </span>
        )}

        <div className="min-w-0">
          <h2 className="f-head text-3xl text-[#481706] sm:text-4xl">{children}</h2>
          {description && (
            <p className="text-sm font-medium text-[#79513A] sm:text-base">{description}</p>
          )}
        </div>

        <span className="hidden h-[4px] flex-1 rounded-full bg-gradient-to-r from-[#EFAD32] via-[#E28D26]/60 to-transparent sm:block" />
      </div>
    </Reveal>
  );
}

/*
  Centered hero (no character), same look as Learn HIV.
  overlap = true leaves room at the bottom so a card can overlap the hero.
*/
export function HeroBanner({ pill, title, subtitle, pills = [], overlap = false }) {
  return (
    <>
      <section
        className={`relative w-full overflow-hidden px-4 pt-12 sm:px-8 sm:pt-16 lg:px-16 lg:pt-20 ${
          overlap ? "pb-28 sm:pb-32 lg:pb-36" : "pb-12 sm:pb-16 lg:pb-20"
        }`}
        style={{
          backgroundImage: `linear-gradient(135deg, #481706 0%, #5F2609 25%, #B2200F 60%, #CA571F 100%), url(${learnBg})`,
          backgroundBlendMode: "multiply",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/40" />

        <div className="pointer-events-none absolute inset-0">
          {virusDecorations.map((v, i) => (
            <img
              key={i}
              src={learnVirus}
              alt=""
              aria-hidden="true"
              className="hive-drift pointer-events-none absolute hidden select-none drop-shadow-lg sm:block"
              style={{
                top: v.top,
                left: v.left,
                right: v.right,
                width: v.size,
                height: v.size,
                opacity: v.opacity,
                "--r": v.rotate,
                animationDelay: `${i * 300}ms`,
                animationDuration: `${6 + (i % 4)}s`,
              }}
            />
          ))}
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-[1700px] flex-col items-center gap-5 text-center">
          {pill && (
            <span
              className="f-head hive-rise rounded-full border-2 border-white/80 bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-6 py-2 text-lg uppercase tracking-wide text-[#481706] shadow-lg"
              style={{ animationDelay: "60ms" }}
            >
              {pill}
            </span>
          )}

          <h1
            className="f-head hive-rise bg-gradient-to-b from-[#FFF3E2] via-[#E8C49F] to-[#C18B58] bg-clip-text text-5xl uppercase leading-[1.08] text-transparent drop-shadow-[0_5px_8px_rgba(0,0,0,0.9)] sm:text-6xl lg:text-7xl xl:text-[5.5rem]"
            style={{ animationDelay: "160ms" }}
          >
            {title}
          </h1>

          {subtitle && (
            <p
              className="hive-rise max-w-2xl text-base font-semibold leading-[1.8] text-[#FFF8EF] [text-shadow:0_2px_5px_rgba(0,0,0,0.95)] sm:text-lg"
              style={{ animationDelay: "260ms" }}
            >
              {subtitle}
            </p>
          )}

          {pills.length > 0 && (
            <div
              className="hive-rise flex flex-wrap justify-center gap-3 pt-2"
              style={{ animationDelay: "340ms" }}
            >
              {pills.map((p) => (
                <span
                  key={p}
                  className={`f-head -skew-x-12 border border-[#EFAD32] bg-[#5F2609]/70 px-6 py-2.5 text-base tracking-wide text-[#EFAD32] shadow-[0_6px_15px_rgba(0,0,0,0.4)] hover:bg-[#EFAD32] hover:text-[#481706] sm:text-lg ${POP}`}
                >
                  <span className="inline-block skew-x-12">{p}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {!overlap && <Divider />}
    </>
  );
}

export function HiveFooter({ platformLinks = communityPlatformLinks }) {
  return (
    <footer className="f-body relative w-full bg-gradient-to-r from-[#2a0d04] via-[#3a1205] to-[#481706] text-white">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#EFAD32] via-[#E28D26] to-[#E60002]" />

      <div className="mx-auto w-full max-w-[1600px] px-6 py-12 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-4">
          <div className="space-y-6">
            <div
              className="flex h-16 w-[190px] items-center bg-gradient-to-r from-[#EFAD32] to-[#E28D26] pl-4"
              style={{ clipPath: "polygon(0 0, 100% 0, 84% 100%, 0 100%)" }}
            >
              <img src={logoBg} alt="HIVe" className="h-14 w-auto object-contain" />
            </div>

            <p className="max-w-[340px] text-base leading-relaxed text-white/80">
              An HIV awareness and behavioral analytics platform powered by a mobile game and AI
              promoting education without stigma.
            </p>

            <div>
              <label
                htmlFor="footer-feedback"
                className="f-head mb-2 block text-lg tracking-wide text-[#E28D26]"
              >
                Send your feedback here
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="footer-feedback"
                  placeholder="feedback modal"
                  className="w-full rounded-full border border-[#E28D26]/40 bg-[#2a0d04]/70 px-4 py-3 text-sm text-white placeholder:text-white/50 focus:border-[#E28D26] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Send feedback"
                  className={`h-10 w-10 shrink-0 rounded-full border-2 border-[#E60002] bg-[#7a0a0a]/50 shadow-md hover:bg-[#E60002] ${POP} hover:scale-110`}
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
              <div>
                <h4 className="f-head mb-3 text-xl uppercase tracking-wide text-[#E28D26]">Platform</h4>
                <ul className="space-y-2 text-base font-medium text-white">
                  {platformLinks.map((l) => (
                    <li key={`${l.to}-${l.label}`}>
                      <Link
                        to={l.to}
                        className="inline-block transition-all duration-300 hover:translate-x-2 hover:text-[#E28D26]"
                      >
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
                    <li
                      key={t}
                      className="cursor-pointer transition-all duration-300 hover:translate-x-2 hover:text-[#E28D26]"
                    >
                      {t}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="f-head mb-3 text-xl uppercase tracking-wide text-[#E28D26]">Legal</h4>
                <ul className="space-y-2 text-base font-medium text-white/80">
                  {["Privacy Policy", "Terms of Service", "Contact"].map((t) => (
                    <li
                      key={t}
                      className="cursor-pointer transition-all duration-300 hover:translate-x-2 hover:text-[#E28D26]"
                    >
                      {t}
                    </li>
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
  );
}

export function BackToTop() {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 500);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={`f-head fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#F7CA60] bg-gradient-to-br from-[#F7CA60] to-[#EFAD32] text-3xl text-[#481706] shadow-[0_5px_0_rgba(72,23,6,0.4)] sm:bottom-8 sm:right-8 sm:h-16 sm:w-16 sm:text-4xl ${POP} ${
        showTop ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"
      }`}
    >
      ↑
    </button>
  );
}

/* Wraps a community page: fonts, animation CSS, footer, back-to-top. */
export function CommunityPageShell({ children }) {
  return (
    <div className="f-body m-0 flex min-h-screen w-full flex-col overflow-x-hidden bg-[#EFD8A5] p-0 text-[#481706]">
      <style>{FONT_IMPORT}</style>
      <style>{PAGE_CSS}</style>

      <main className="m-0 flex w-full flex-1 flex-col p-0">{children}</main>

      <HiveFooter />
      <BackToTop />
    </div>
  );
}