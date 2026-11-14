import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import learnBg from "../../assets/learn-bg.png";
import learnVirus from "../../assets/learn-virus.png";
import logoBg from "../../assets/new_logo.png";

// ---- PLACEHOLDER IMAGES: replace these files in /assets later ----
import postImg1 from "../../assets/game3.png";
import postImg2 from "../../assets/game3.png";
import postImg3 from "../../assets/game3.png";
import factPrevention from "../../assets/prevention.jpg";
import factTesting from "../../assets/testing.jpg";
import factTreatment from "../../assets/Treatment.jpg";
import clinicImage from "../../assets/game3.png";
import playImage from "../../assets/game3.png";
import PublicFooter from "../../components/public/PublicFooter";
/*
  HIVe PALETTE
  #481706 dark maroon brown   #5F2609 deep reddish brown
  #B2200F crimson red         #CA571F burnt orange
  #E28D26 amber orange        #EFAD32 golden yellow
  #F7CA60 soft pastel yellow  #EFD8A5 light cream

  GAME FONTS
  Lilita One -> headings (class f-head)
  Fredoka -> body (class f-body)

  EMBED MODE (used by the Unity WebView)
  Open /learn?embed=1 to show ONLY the topic navigation and the
  official post sections. The hero, Quick Facts sidebar, Find a Clinic,
  Play & Learn, Sources block and footer are hidden.
*/

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Lilita+One&display=swap');";

const PAGE_CSS = `
/* NO SIDEWAYS MOVEMENT: the page can never be dragged left/right,
   so the white space behind the sections is never visible. */
html,body{max-width:100%;overflow-x:clip;overscroll-behavior-x:none}

.f-head{font-family:'Lilita One','Fredoka',cursive;letter-spacing:.02em}
.f-body{font-family:'Fredoka',system-ui,sans-serif}

/* topic navigation: ONE single line, scrolls sideways inside itself if it does not fit */
.topic-nav{
  flex-wrap:nowrap;
  overflow-x:auto;
  overflow-y:hidden;
  overscroll-behavior-x:contain;
  scrollbar-width:none;
  -ms-overflow-style:none;
  -webkit-overflow-scrolling:touch;
}
.topic-nav::-webkit-scrollbar{display:none}

/* scroll reveal */
.reveal{opacity:0;transition:opacity .6s ease,transform .6s cubic-bezier(.22,1,.36,1)}
.reveal-up{transform:translateY(32px)}
.reveal-left{transform:translateX(-40px)}
.reveal-right{transform:translateX(40px)}
.reveal-zoom{transform:scale(.92)}
.reveal.is-in{opacity:1;transform:none}

/* on phones the slide-in distance is small so nothing pokes outside the screen */
@media (max-width:640px){
  .reveal-left{transform:translateX(-14px)}
  .reveal-right{transform:translateX(14px)}
}

@keyframes hive-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
.hive-float{animation:hive-float 4.5s ease-in-out infinite}
@keyframes hive-rise{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
.hive-rise{animation:hive-rise .8s both cubic-bezier(.22,1,.36,1)}
@keyframes hive-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}
.hive-pulse{animation:hive-pulse 2.4s ease-in-out infinite}
@keyframes hive-drift{0%,100%{transform:translate(0,0) rotate(var(--r,0deg))}50%{transform:translate(6px,-12px) rotate(calc(var(--r,0deg) + 8deg))}}
.hive-drift{animation:hive-drift 7s ease-in-out infinite}
@keyframes hive-shine{0%{background-position:0% 50%}100%{background-position:200% 50%}}
.hive-shine{background-size:200% 100%;animation:hive-shine 6s linear infinite}

@media (prefers-reduced-motion:reduce){
  .reveal{opacity:1;transform:none;transition:none}
  .hive-float,.hive-rise,.hive-pulse,.hive-drift,.hive-shine{animation:none}
}

/* ---- EMBED MODE (Unity WebView) ---- */
html.embed .grecaptcha-badge{visibility:hidden!important}

/* tabs: smaller, stuck to the very top */
html.embed .topic-nav{top:0!important;padding:6px!important;gap:6px!important;border-radius:14px}
html.embed .topic-nav button{padding:4px 12px!important;font-size:13px!important}

/* section header: compact (the card already repeats the title) */
html.embed .section-head{margin-bottom:6px!important;gap:8px!important}
html.embed .section-head h2{font-size:20px!important}
html.embed .section-head > span:first-child{width:26px!important;height:26px!important;font-size:14px!important}
html.embed .posts-list{margin-top:10px!important;gap:16px!important}

/* card: image + text side by side, tighter */
html.embed .post-grid{
  grid-template-columns:0.7fr 1.3fr!important;
  gap:12px!important;
  padding:14px 12px 12px!important;
}
html.embed .post-grid.post-grid-right{grid-template-columns:1.3fr 0.7fr!important}
html.embed .post-grid.post-grid-right > *:first-child{order:2}
html.embed .post-grid img{aspect-ratio:16/11;max-height:160px}
html.embed .post-title{font-size:22px!important;margin-bottom:6px!important}
html.embed .post-grid p{font-size:13px!important;line-height:1.45!important}
`;

const POP =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95";

const POP_SOFT =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-[1.02] active:scale-[0.99]";

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const OFFICIAL_POSTS_URL = `${API_BASE}/official_posts/public/`;

const WHO_HIV_URL = "https://www.who.int/news-room/fact-sheets/detail/hiv-aids";

/* a pill with an `href` is clickable and opens in a new tab */
const heroPills = [
  { label: "FAQ" },
  { label: "HIV Information" },
  { label: "Based on WHO guidelines", href: WHO_HIV_URL },
];

const fallbackImages = [postImg1, postImg2, postImg3];

const quickFacts = [
  {
    title: "Prevention",
    text: "Condoms, PrEP, and regular testing all lower the risk of HIV.",
    image: factPrevention,
    tone: "from-[#F7CA60] to-[#EFAD32]",
  },
  {
    title: "Testing",
    text: "A quick, confidential test is the only way to know your status.",
    image: factTesting,
    tone: "from-[#EFAD32] to-[#E28D26]",
  },
  {
    title: "Treatment",
    text: "With treatment, people with HIV can live long, healthy lives.",
    image: factTreatment,
    tone: "from-[#E28D26] to-[#CA571F]",
  },
];

const virusDecorations = [
  { top: "6%", left: "3%", size: "3rem", rotate: "-8deg", opacity: 0.85 },
  { top: "20%", left: "1%", size: "2.25rem", rotate: "12deg", opacity: 0.7 },
  { top: "36%", left: "5%", size: "2.5rem", rotate: "20deg", opacity: 0.75 },
  { top: "52%", left: "2%", size: "3.25rem", rotate: "-4deg", opacity: 0.9 },
  { top: "68%", left: "6%", size: "2rem", rotate: "15deg", opacity: 0.65 },
  { top: "84%", left: "3%", size: "2.75rem", rotate: "-14deg", opacity: 0.8 },
  { top: "10%", left: "14%", size: "2rem", rotate: "-12deg", opacity: 0.6 },
  { top: "30%", left: "11%", size: "1.75rem", rotate: "18deg", opacity: 0.55 },
  { top: "76%", left: "13%", size: "2.25rem", rotate: "8deg", opacity: 0.65 },
  { top: "90%", left: "20%", size: "1.75rem", rotate: "-6deg", opacity: 0.5 },
  { top: "4%", left: "25%", size: "1.75rem", rotate: "12deg", opacity: 0.5 },
  { top: "88%", left: "30%", size: "2rem", rotate: "-15deg", opacity: 0.55 },
  { top: "3%", left: "42%", size: "1.75rem", rotate: "10deg", opacity: 0.4 },
  { top: "92%", left: "46%", size: "2rem", rotate: "-15deg", opacity: 0.45 },
  { top: "5%", left: "58%", size: "2rem", rotate: "-10deg", opacity: 0.4 },
  { top: "90%", left: "60%", size: "1.75rem", rotate: "14deg", opacity: 0.45 },
  { top: "6%", right: "25%", size: "1.75rem", rotate: "-8deg", opacity: 0.5 },
  { top: "88%", right: "28%", size: "2rem", rotate: "16deg", opacity: 0.55 },
  { top: "12%", right: "14%", size: "2rem", rotate: "12deg", opacity: 0.6 },
  { top: "32%", right: "12%", size: "1.75rem", rotate: "-18deg", opacity: 0.55 },
  { top: "72%", right: "13%", size: "2.25rem", rotate: "6deg", opacity: 0.65 },
  { top: "92%", right: "18%", size: "1.75rem", rotate: "-10deg", opacity: 0.5 },
  { top: "8%", right: "4%", size: "3rem", rotate: "10deg", opacity: 0.8 },
  { top: "22%", right: "2%", size: "2.25rem", rotate: "-6deg", opacity: 0.7 },
  { top: "38%", right: "5%", size: "3.25rem", rotate: "-14deg", opacity: 0.75 },
  { top: "54%", right: "2%", size: "2.5rem", rotate: "18deg", opacity: 0.7 },
  { top: "68%", right: "5%", size: "2.75rem", rotate: "8deg", opacity: 0.85 },
  { top: "84%", right: "3%", size: "2rem", rotate: "-10deg", opacity: 0.65 },
];

const publicPlatformLinks = [
  { to: "/", label: "Home" },
  { to: "/public-community", label: "Community" },
  { to: "/play", label: "Play Game" },
  { to: "/learn", label: "Learn HIV" },
  { to: "/clinics", label: "Clinic Directory" },
];

function getSectionId(sectionKey, postId) {
  const slug = String(sectionKey || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return `${slug || "official-post"}-${postId}`;
}

function normalizedPostText(post) {
  return `${post.title || ""} ${post.section_key || ""}`
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ");
}

/* "How HIV Spreads?" and "how hiv spreads" count as the same title */
function normalizedTitle(post) {
  return String(post.title || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/* Keep only the first post of every title (the list is already newest first),
   so a duplicated post never shows twice in the navigation or the page. */
function removeDuplicatePosts(list) {
  const seen = new Set();

  return list.filter((post) => {
    const key = normalizedTitle(post) || `id-${post.id}`;

    if (seen.has(key)) return false;

    seen.add(key);
    return true;
  });
}

function isWhatIsHiv(post) {
  return /what\s*is\s*hiv/.test(normalizedPostText(post));
}

function isDohUpdates(post) {
  return /updates?\s*from\s*doh/.test(normalizedPostText(post));
}

/* "What is HIV?" and "Updates from DOH" are always open; the rest open on click */
function isDefaultPost(post) {
  return isWhatIsHiv(post) || isDohUpdates(post);
}

function getPostRank(post) {
  if (isWhatIsHiv(post)) return 0;
  if (isDohUpdates(post)) return 1;
  return 2;
}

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

const Divider = () => (
  <div className="h-1.5 w-full bg-gradient-to-r from-[#481706] via-[#B2200F] to-[#EFAD32]" />
);

function FormattedText({ content }) {
  if (!content) return null;

  const paragraphs = String(content).split(/\n\s*\n/);

  return (
    <div className="space-y-3">
      {paragraphs.map((paragraph, paragraphIndex) => (
        <p
          key={paragraphIndex}
          className="whitespace-pre-line break-words text-sm font-medium leading-relaxed text-[#5F2609] sm:text-[0.95rem]"
        >
          {paragraph.split(/(\*\*.*?\*\*)/g).map((part, partIndex) => {
            if (part.startsWith("**") && part.endsWith("**")) {
              return (
                <strong key={partIndex} className="font-bold text-[#481706]">
                  {part.slice(2, -2)}
                </strong>
              );
            }

            return <span key={partIndex}>{part}</span>;
          })}
        </p>
      ))}
    </div>
  );
}

function LinkIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0"
    >
      <path d="M10 13a5 5 0 007.07 0l1.93-1.93a5 5 0 00-7.07-7.07L10.5 5.5" />
      <path d="M14 11a5 5 0 00-7.07 0L5 12.93a5 5 0 007.07 7.07L13.5 18.5" />
    </svg>
  );
}

function SectionHeader({ children, id, number }) {
  return (
    <Reveal>
      <div
        id={id}
        className="section-head mb-4 flex scroll-mt-24 items-center gap-3"
      >
        {number !== undefined ? (
          <span className="f-head flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#CA571F] to-[#B2200F] text-lg text-white shadow-[0_3px_0_rgba(72,23,6,0.3)]">
            {number}
          </span>
        ) : (
          <span className="h-7 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-[#EFAD32] to-[#B2200F]" />
        )}

        <h2 className="f-head min-w-0 break-words text-2xl text-[#481706] sm:text-3xl">
          {children}
        </h2>

        <span className="hidden h-[3px] flex-1 rounded-full bg-gradient-to-r from-[#EFAD32] via-[#E28D26]/60 to-transparent sm:block" />
      </div>
    </Reveal>
  );
}

/* Dynamic official post card */
function OfficialPostCard({ post, index }) {
  const hasLines = Array.isArray(post.lines) && post.lines.length > 0;

  const orderedLines = hasLines
    ? [...post.lines].sort(
        (a, b) => Number(a.line_order) - Number(b.line_order)
      )
    : [];

  const [imageFailed, setImageFailed] = useState(false);
  const fallback = fallbackImages[index % fallbackImages.length];
  const imageSrc = post.image && !imageFailed ? post.image : fallback;
  const imageOnRight = index % 2 === 1;

  return (
    <Reveal variant={imageOnRight ? "right" : "left"}>
      <article className="relative overflow-hidden rounded-3xl border-2 border-white bg-gradient-to-br from-white via-[#FFF8E6] to-[#EFD8A5] shadow-[0_6px_0_rgba(72,23,6,0.28)]">
        <span className="hive-shine absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#481706] via-[#B2200F] to-[#EFAD32]" />

        <div
          className={`post-grid ${
            imageOnRight ? "post-grid-right" : ""
          } grid gap-5 p-4 pt-6 sm:p-6 sm:pt-7 lg:grid-cols-[0.75fr_1.25fr] lg:gap-8 lg:p-7 lg:pt-8 ${
            imageOnRight
              ? "lg:grid-cols-[1.25fr_0.75fr] lg:[&>*:first-child]:order-2"
              : ""
          }`}
        >
          {/* IMAGE */}
          <div className="relative flex min-w-0 items-center justify-center">
            <div className="absolute inset-3 rounded-3xl bg-gradient-to-br from-[#F7CA60] to-[#E28D26] opacity-50 blur-xl" />

            <div
              className={`group relative w-full overflow-hidden rounded-2xl border-2 border-white bg-[#EFD8A5] shadow-[0_6px_0_rgba(72,23,6,0.25)] transition-transform duration-500 hover:rotate-0 ${
                imageOnRight ? "rotate-1" : "-rotate-1"
              }`}
            >
              <img
                src={imageSrc}
                alt={post.title || "Official post"}
                loading="lazy"
                onError={() => setImageFailed(true)}
                className="aspect-[16/11] w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </div>
          </div>

          {/* CONTENT */}
          <div className="flex min-w-0 flex-col justify-center">
            <h3 className="post-title f-head mb-3 break-words text-2xl text-[#B2200F] sm:text-3xl">
              {post.title}
            </h3>

            {hasLines ? (
              <ul className="space-y-2">
                {orderedLines.map((line, lineIndex) => (
                  <li
                    key={line.id ?? `${post.id}-${line.line_order}`}
                    className={`flex items-start gap-2.5 rounded-xl border border-[#CA571F]/25 bg-white/80 px-3 py-2 shadow-[0_2px_0_rgba(72,23,6,0.1)] ${POP_SOFT}`}
                    style={{ transitionDelay: `${lineIndex * 20}ms` }}
                  >
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-gradient-to-br from-[#EFAD32] to-[#B2200F]" />

                    <span className="min-w-0">
                      <FormattedText content={line.line_content} />
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <FormattedText content={post.text} />
            )}

            {post.subtext && (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-[#EFAD32] bg-gradient-to-r from-[#F7CA60]/60 to-[#EFD8A5] px-4 py-3 shadow-[0_2px_0_rgba(72,23,6,0.12)]">
                <span className="mt-0.5 h-5 w-1 shrink-0 rounded-full bg-[#B2200F]" />

                <div className="min-w-0 text-sm font-semibold leading-relaxed text-[#481706]">
                  <FormattedText content={post.subtext} />
                </div>
              </div>
            )}
          </div>
        </div>
      </article>
    </Reveal>
  );
}

/* QUICK FACTS: VERTICAL LEFT SIDEBAR */
function QuickFacts() {
  return (
    <div className="flex flex-col gap-4">
      {quickFacts.map((fact, i) => (
        <Reveal
          key={fact.title}
          variant="left"
          delay={i * 90}
          className="w-full"
        >
          <div
            className={`group overflow-hidden rounded-3xl border-2 border-white bg-gradient-to-b ${fact.tone} shadow-[0_6px_0_rgba(72,23,6,0.28)] ${POP_SOFT}`}
          >
            <div className="h-28 overflow-hidden bg-[#EFD8A5]/60">
              <img
                src={fact.image}
                alt={fact.title}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </div>

            <div className="p-4 text-center">
              <h3 className="f-head text-xl uppercase tracking-wide text-[#481706]">
                {fact.title}
              </h3>

              <p className="mt-1 text-sm font-medium leading-relaxed text-[#481706]/90">
                {fact.text}
              </p>
            </div>
          </div>
        </Reveal>
      ))}
    </div>
  );
}

function FindClinicSection() {
  return (
    <Reveal variant="zoom">
      <div className="grid items-center gap-4 overflow-hidden rounded-3xl border-2 border-white bg-gradient-to-br from-[#F7CA60] via-[#EFAD32] to-[#E28D26] shadow-[0_6px_0_rgba(72,23,6,0.28)] md:grid-cols-[1.4fr_0.6fr]">
        <div className="flex flex-col items-start gap-4 p-5 sm:p-7">
          <p className="text-base font-semibold leading-relaxed text-[#481706] sm:text-lg">
            Ready to get tested or talk to someone about HIV? Find a clinic near
            you through our Clinic Directory for testing, counseling, and
            treatment services.
          </p>

          <Link
            to="/clinics"
            className={`f-head rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-7 py-2.5 text-lg text-white shadow-[0_4px_0_rgba(72,23,6,0.35)] ${POP}`}
          >
            Go to Clinic Directory
          </Link>
        </div>

        <div className="group h-40 overflow-hidden md:h-full md:min-h-[180px]">
          <img
            src={clinicImage}
            alt="Clinic"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        </div>
      </div>
    </Reveal>
  );
}

function PlayAndLearnSection() {
  return (
    <Reveal variant="zoom">
      <div className="relative overflow-hidden rounded-3xl border-2 border-[#F7CA60]/70 bg-gradient-to-br from-[#481706] via-[#5F2609] to-[#B2200F] shadow-[0_6px_0_rgba(72,23,6,0.35)]">
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-[#EFAD32]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-14 -left-10 h-44 w-44 rounded-full bg-[#CA571F]/30 blur-3xl" />

        <div className="relative grid items-center gap-5 p-5 sm:p-7 md:grid-cols-[1.4fr_0.6fr]">
          <div className="flex flex-col items-start gap-3">
            <span className="f-head rounded-full bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-3.5 py-1 text-xs uppercase tracking-wide text-[#481706]">
              Play &amp; learn
            </span>

            <h2 className="f-head text-2xl text-white sm:text-4xl">
              Put your knowledge to the test
            </h2>

            <p className="max-w-xl text-sm font-medium leading-relaxed text-[#EFD8A5] sm:text-base">
              Make choices in HIVe: Chain of Choices and see how your decisions
              shape your story — and your health.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/play"
                className={`f-head rounded-full border-2 border-[#F7CA60] bg-gradient-to-b from-[#EFAD32] to-[#CA571F] px-6 py-2 text-lg text-white shadow-[0_4px_0_rgba(0,0,0,0.3)] ${POP}`}
              >
                Play the game
              </Link>

              <Link
                to="/play"
                className={`f-head rounded-full border-2 border-[#F7CA60]/70 px-6 py-2 text-lg text-[#F7CA60] hover:bg-[#F7CA60]/15 ${POP}`}
              >
                Learn more
              </Link>
            </div>
          </div>

          <div className="flex justify-center">
            <img
              src={playImage}
              alt="HIVe game"
              className="hive-float max-h-44 w-auto max-w-full rounded-2xl border-2 border-[#F7CA60] object-cover shadow-[0_10px_20px_rgba(0,0,0,0.4)]"
            />
          </div>
        </div>
      </div>
    </Reveal>
  );
}

function SourcesSection() {
  const sources = [
    {
      label: "World Health Organization (WHO) HIV Fact Sheet",
      href: WHO_HIV_URL,
    },
    {
      label: "Department of Health Philippines",
      href: "https://doh.gov.ph/",
    },
  ];

  return (
    <Reveal>
      <div>
        <h2 className="f-head mb-3 text-xl tracking-[0.12em] text-[#481706]">
          SOURCES
        </h2>

        <div className="grid gap-3 sm:grid-cols-2">
          {sources.map((source) => (
            <a
              key={source.href}
              href={source.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex min-w-0 items-center gap-3 rounded-full border-2 border-white bg-gradient-to-r from-[#B2200F] to-[#CA571F] px-5 py-2.5 text-sm font-semibold text-white underline decoration-white/60 underline-offset-2 shadow-[0_4px_0_rgba(72,23,6,0.28)] ${POP_SOFT}`}
            >
              <LinkIcon />
              <span className="truncate">{source.label}</span>
            </a>
          ))}
        </div>
      </div>
    </Reveal>
  );
}

/*
  Shared Learn HIV page.
  - Public side:    <PublicLearnHIV />
  - Community side: <PublicLearnHIV platformLinks={[...]} />
  - Unity WebView:  /learn?embed=1  (topic navigation + posts only)
*/
function PublicLearnHIV({
  platformLinks = publicPlatformLinks,
  navOffset = "7rem",
}) {
  // ?embed=1 -> show only the topic navigation and the official posts
  const [searchParams] = useSearchParams();
  const isEmbed = searchParams.get("embed") === "1";

  const [activeTopic, setActiveTopic] = useState("");
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showTop, setShowTop] = useState(false);
  const [selectedId, setSelectedId] = useState(""); // "" = default view (What is HIV? + Updates from DOH)
  const pendingScrollRef = useRef("");
  const navRef = useRef(null);

  // Mark <html> so the embed CSS (see PAGE_CSS) can apply
  useEffect(() => {
    if (!isEmbed) return undefined;

    document.documentElement.classList.add("embed");

    return () => document.documentElement.classList.remove("embed");
  }, [isEmbed]);

  useEffect(() => {
    document.title = "Learn HIV | HIVe";

    let isMounted = true;

    const fetchOfficialPosts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(OFFICIAL_POSTS_URL, {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/json" },
        });

        if (!response.ok) {
          throw new Error(
            `Unable to load official posts. Server returned ${response.status}.`
          );
        }

        const result = await response.json();

        const receivedPosts = Array.isArray(result.data) ? result.data : [];

        const formattedPosts = receivedPosts.map((post) => ({
          id: post.offpost_id,
          section_key: post.offpost_section_key,
          title: post.offpost_title,
          text: post.offpost_text,
          image: post.offpost_image,
          status: post.offpost_status,
          created_at: post.offpost_created_at,
          deleted_at: post.offpost_deleted_at,
          lines: Array.isArray(post.lines)
            ? post.lines.map((line) => ({
                id: line.line_id,
                line_order: line.line_order,
                line_content: line.line_content,
              }))
            : [],
        }));

        // newest first, then the pinned ones ("What is HIV?", "Updates from DOH")
        const sortedPosts = formattedPosts
          .sort((a, b) => {
            const dateA = new Date(a.created_at || 0).getTime();
            const dateB = new Date(b.created_at || 0).getTime();
            return dateB - dateA;
          })
          .sort((a, b) => getPostRank(a) - getPostRank(b));

        // a post that exists twice (same title) is only shown once
        const uniquePosts = removeDuplicatePosts(sortedPosts);

        if (isMounted) {
          setPosts(uniquePosts);

          if (uniquePosts.length > 0) {
            setActiveTopic(
              getSectionId(uniquePosts[0].section_key, uniquePosts[0].id)
            );
          }
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.message || "Unable to load official posts. Please try again."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchOfficialPosts();

    return () => {
      isMounted = false;
    };
  }, []);

  // Back-to-top button visibility
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 500);

    onScroll();

    window.addEventListener("scroll", onScroll, { passive: true });

    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Highlight the topic currently visible on screen
  useEffect(() => {
    if (posts.length === 0 || typeof IntersectionObserver === "undefined") {
      return undefined;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveTopic(entry.target.id);
        });
      },
      { rootMargin: "-30% 0px -60% 0px" }
    );

    posts.forEach((post) => {
      const el = document.getElementById(
        getSectionId(post.section_key, post.id)
      );

      if (el) io.observe(el);
    });

    return () => io.disconnect();
  }, [posts, selectedId]);

  // After a hidden topic opens, scroll to it once it has rendered
  useEffect(() => {
    const id = pendingScrollRef.current;
    if (!id) return;
    pendingScrollRef.current = "";
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }, [selectedId]);

  // Keep the active pill visible inside the one-line navigation
  // (only moves the nav sideways, never the page)
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    const active = nav.querySelector('[aria-pressed="true"]');
    if (!active) return;

    const target =
      active.offsetLeft - nav.clientWidth / 2 + active.offsetWidth / 2;

    nav.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
  }, [activeTopic, selectedId, posts]);

  // Default: "What is HIV?" + "Updates from DOH". After a click: only that topic.
  const isOpen = (post) =>
    selectedId
      ? getSectionId(post.section_key, post.id) === selectedId
      : isDefaultPost(post);

  const topics = posts.map((post, index) => ({
    label: post.title || "Official post",
    id: getSectionId(post.section_key, post.id),
    number: index + 1,
  }));

  const handleTopicClick = (topic) => {
    setActiveTopic(topic.id);

    // clicking the open topic again goes back to the default view
    if (topic.id === selectedId) {
      const firstDefault = posts.find(isDefaultPost);
      pendingScrollRef.current = firstDefault
        ? getSectionId(firstDefault.section_key, firstDefault.id)
        : "";
      setSelectedId("");
      return;
    }

    pendingScrollRef.current = topic.id;
    setSelectedId(topic.id);
  };

  const retryLoadingPosts = () => {
    window.location.reload();
  };

  return (
    <div className="f-body m-0 flex min-h-screen w-full max-w-full flex-col overflow-x-clip bg-[#EFD8A5] p-0 text-[#481706]">
      <style>{FONT_IMPORT}</style>
      <style>{PAGE_CSS}</style>

      <main className="m-0 w-full max-w-full flex-1 overflow-x-clip p-0">

        {/* ================= HERO (hidden in embed mode) ================= */}
        {!isEmbed && (
          <>
            <section
              className="relative w-full max-w-full overflow-hidden px-4 pb-10 pt-[calc(2rem+var(--nav-offset))] sm:px-8 sm:pb-12 sm:pt-[calc(2.5rem+var(--nav-offset))] lg:px-16 lg:pb-14 lg:pt-[calc(3rem+var(--nav-offset))]"
              style={{
                "--nav-offset": navOffset,
                backgroundImage: `linear-gradient(135deg, #481706 0%, #5F2609 25%, #B2200F 60%, #CA571F 100%), url(${learnBg})`,
                backgroundBlendMode: "multiply",
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            >
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/40" />

              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden"
                style={{ top: navOffset }}
              >
                {virusDecorations
                  .filter((_, i) => i % 2 === 0)
                  .map((v, i) => (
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

              <div className="relative z-10 mx-auto flex w-full max-w-[1700px] flex-col items-center gap-4 text-center">
                <span
                  className="f-head hive-rise rounded-full border-2 border-white/80 bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-5 py-1.5 text-base uppercase tracking-wide text-[#481706] shadow-lg"
                  style={{ animationDelay: "60ms" }}
                >
                  HIV Information
                </span>

                <h1
                  className="f-head hive-rise bg-gradient-to-b from-[#FFF3E2] via-[#E8C49F] to-[#C18B58] bg-clip-text text-4xl uppercase leading-[1.1] text-transparent drop-shadow-[0_4px_6px_rgba(0,0,0,0.85)] sm:text-5xl lg:text-6xl xl:text-7xl"
                  style={{ animationDelay: "160ms" }}
                >
                  Know the facts.
                  <br />
                  Make informed choices
                </h1>

                <div
                  className="hive-rise flex flex-wrap justify-center gap-2.5 pt-1"
                  style={{ animationDelay: "280ms" }}
                >
                  {heroPills.map((pill) => {
                    const pillClass = `f-head -skew-x-12 border border-[#EFAD32] bg-[#5F2609]/70 px-4 py-1.5 text-sm tracking-wide text-[#EFAD32] shadow-[0_4px_10px_rgba(0,0,0,0.35)] hover:bg-[#EFAD32] hover:text-[#481706] sm:text-base ${POP}`;

                    // pill with a link (WHO guidelines) -> real clickable link
                    if (pill.href) {
                      return (
                        <a
                          key={pill.label}
                          href={pill.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${pill.label} (opens the WHO HIV fact sheet in a new tab)`}
                          className={`${pillClass} cursor-pointer`}
                        >
                          <span className="inline-block skew-x-12">
                            {pill.label}
                          </span>
                        </a>
                      );
                    }

                    return (
                      <span key={pill.label} className={pillClass}>
                        <span className="inline-block skew-x-12">
                          {pill.label}
                        </span>
                      </span>
                    );
                  })}
                </div>
              </div>
            </section>

            <Divider />
          </>
        )}

        {/* ================= CONTENT ================= */}
        <div className="w-full max-w-full overflow-x-clip bg-gradient-to-b from-[#EFD8A5] via-[#F7CA60]/40 to-[#EFD8A5]">
          <div
            className={`mx-auto w-full max-w-[1600px] ${
              isEmbed
                ? "px-3 pb-3 pt-3"
                : "px-4 pb-4 pt-8 sm:px-8 sm:pt-10 lg:px-12"
            }`}
          >

            {/* TWO-COLUMN LAYOUT (single column in embed mode) */}
            <div
              className={`grid grid-cols-1 items-start ${
                isEmbed
                  ? "gap-4"
                  : "gap-8 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)]"
              }`}
            >

              {/* ================= LEFT SIDEBAR (hidden in embed mode) ================= */}
              {!isEmbed && (
                <aside className="w-full min-w-0 lg:sticky lg:top-24">
                  <div className="mb-5">
                    <SectionHeader>Quick Facts</SectionHeader>
                  </div>

                  {/* Prevention, Testing, Treatment */}
                  <QuickFacts />
                </aside>
              )}

              {/* ================= RIGHT CONTENT ================= */}
              <div className="min-w-0">

                {loading && (
                  <div className="rounded-3xl border-2 border-white bg-white px-6 py-10 text-center shadow-[0_6px_0_rgba(72,23,6,0.2)]">
                    <div
                      className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-[#EFD8A5] border-t-[#B2200F]"
                      role="status"
                      aria-label="Loading official posts"
                    />

                    <p className="text-sm font-medium text-[#5F2609]">
                      Loading official HIV information...
                    </p>
                  </div>
                )}

                {!loading && error && (
                  <div className="rounded-3xl border-2 border-white bg-white px-6 py-9 text-center shadow-[0_6px_0_rgba(178,32,15,0.3)]">
                    <h2 className="f-head text-xl text-[#481706]">
                      Unable to load official posts
                    </h2>

                    <p className="mt-2 text-sm text-[#5F2609]">{error}</p>

                    <button
                      type="button"
                      onClick={retryLoadingPosts}
                      className={`f-head mt-5 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-7 py-2 text-lg text-white shadow-[0_4px_0_rgba(72,23,6,0.3)] ${POP}`}
                    >
                      Try again
                    </button>
                  </div>
                )}

                {!loading && !error && posts.length > 0 && (
                  <>
                    {/* OFFICIAL POST NAVIGATION: always ONE line (scrolls sideways if too long) */}
                    <nav
                      ref={navRef}
                      aria-label="Official post sections"
                      className="topic-nav sticky top-2 z-30 flex items-center gap-2 rounded-2xl border border-[#EFAD32]/60 bg-[#EFD8A5]/90 p-2 shadow-[0_4px_0_rgba(72,23,6,0.12)] backdrop-blur-md"
                    >
                      {topics.map((topic) => {
                        const isActive = selectedId
                          ? topic.id === selectedId
                          : topic.id === activeTopic;

                        return (
                          <button
                            key={topic.id}
                            type="button"
                            onClick={() => handleTopicClick(topic)}
                            aria-pressed={isActive}
                            className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-0.5 hover:scale-105 active:scale-95 ${
                              isActive
                                ? "f-head border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] text-base text-white shadow-[0_3px_0_rgba(72,23,6,0.3)]"
                                : "border border-[#EFAD32] bg-white font-semibold text-[#5F2609]"
                            }`}
                          >
                            {topic.label}
                          </button>
                        );
                      })}
                    </nav>

                    {/* OFFICIAL POSTS */}
                    <div className="posts-list mt-8 flex flex-col gap-9">
                      {posts.map((post, index) => {
                        if (!isOpen(post)) return null;

                        const sectionId = getSectionId(
                          post.section_key,
                          post.id
                        );

                        return (
                          <section key={post.id}>
                            <SectionHeader
                              id={sectionId}
                              number={index + 1}
                            >
                              {post.title}
                            </SectionHeader>

                            <OfficialPostCard
                              post={post}
                              index={index}
                            />
                          </section>
                        );
                      })}
                    </div>
                  </>
                )}

                {!loading && !error && posts.length === 0 && (
                  <div className="rounded-3xl border-2 border-white bg-white px-6 py-10 text-center shadow-[0_6px_0_rgba(72,23,6,0.2)]">
                    <h2 className="f-head text-xl text-[#481706]">
                      No official posts available yet
                    </h2>

                    <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#5F2609]">
                      Official HIV information will appear here after an
                      administrator publishes a post.
                    </p>
                  </div>
                )}

              </div>
            </div>

            {/* ============ EVERYTHING BELOW THE POSTS (hidden in embed mode) ============ */}
            {!isEmbed && (
              <>
                {/* ================= FIND A CLINIC ================= */}
                <div className="mt-9">
                  <SectionHeader id="find-a-clinic">
                    Find a Clinic
                  </SectionHeader>

                  <FindClinicSection />
                </div>

                {/* ================= OTHER SECTIONS ================= */}
                <div className="mt-9 flex flex-col gap-9">
                  <PlayAndLearnSection />
                  <SourcesSection />

                  <p className="f-head pb-3 text-center text-sm tracking-wide text-[#B2200F]">
                    2026 HIVe: Crossroads — Gamified HIV Education Platform
                  </p>
                </div>
              </>
            )}

          </div>
        </div>
      </main>

      {!isEmbed && <PublicFooter platformLinks={platformLinks} />}
    </div>
  );
}

export default PublicLearnHIV;