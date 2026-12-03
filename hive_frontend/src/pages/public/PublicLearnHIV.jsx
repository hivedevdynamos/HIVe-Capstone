import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useSearchParams } from "react-router-dom";

import learnBg from "../../assets/learn-bg.png";
import learnVirus from "../../assets/learn-virus.png";

// ---- PLACEHOLDER IMAGES: replace these files in /assets later ----
import postImg1 from "../../assets/game3.png";
import postImg2 from "../../assets/game3.png";
import postImg3 from "../../assets/game3.png";
import factPrevention from "../../assets/prevention.jpg";
import factTesting from "../../assets/testing.jpg";
import factTreatment from "../../assets/Treatment.jpg";
import clinicImage from "../../assets/clinicTop.png";
import playImage from "../../assets/game.png";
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

/* pop-up modal */
@keyframes hive-fade{from{opacity:0}to{opacity:1}}
.hive-fade{animation:hive-fade .25s both ease}
@keyframes hive-pop{from{opacity:0;transform:scale(.92) translateY(18px)}to{opacity:1;transform:none}}
.hive-pop{animation:hive-pop .4s both cubic-bezier(.34,1.56,.64,1)}
@keyframes hive-tab{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.hive-tab{animation:hive-tab .35s both cubic-bezier(.22,1,.36,1)}

/* thin scrollbar inside the modal */
.modal-scroll{scrollbar-width:thin;scrollbar-color:#CA571F #FFF1D0;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.modal-scroll::-webkit-scrollbar{width:8px}
.modal-scroll::-webkit-scrollbar-track{background:#FFF1D0;border-radius:999px}
.modal-scroll::-webkit-scrollbar-thumb{background:#CA571F;border-radius:999px}

/* MODAL FIX: the pop-up is rendered on top of EVERYTHING (above the navbar),
   and its height is measured against the visible screen so the header
   and footer are never cut off. */
.hive-modal-overlay{z-index:2147483000}
.hive-modal-panel{max-height:calc(100vh - 1.5rem)}
@supports (height:100dvh){
  .hive-modal-panel{max-height:calc(100dvh - 1.5rem)}
}
@media (min-width:640px){
  .hive-modal-panel{max-height:calc(100vh - 3rem)}
  @supports (height:100dvh){
    .hive-modal-panel{max-height:calc(100dvh - 3rem)}
  }
}

@media (prefers-reduced-motion:reduce){
  .reveal{opacity:1;transform:none;transition:none}
  .hive-float,.hive-rise,.hive-pulse,.hive-drift,.hive-shine,.hive-fade,.hive-pop,.hive-tab{animation:none}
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
html.embed .update-badge{font-size:11px!important;padding:1px 8px!important}
html.embed .update-meta{font-size:11px!important;margin-bottom:6px!important}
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

/* Official itch.io page of the game */
const ITCH_URL = "https://hivedevdynamos.itch.io/hive-chain-of-choices";

/* Links shown inside the FAQ / HIV Information pop-up */
const LINKS = {
  who: { label: "WHO HIV Fact Sheet", href: WHO_HIV_URL },
  doh: { label: "Department of Health Philippines", href: "https://doh.gov.ph/" },
  cdc: { label: "CDC: HIV Basics", href: "https://www.cdc.gov/hiv/" },
  unaids: { label: "UNAIDS", href: "https://www.unaids.org/" },
  transmission: {
    label: "HIV.gov: How is HIV transmitted?",
    href: "https://www.hiv.gov/hiv-basics/overview/about-hiv-and-aids/how-is-hiv-transmitted",
  },
  loveYourself: { label: "Love Yourself (Philippines)", href: "https://www.loveyourself.ph/" },
};

/* a pill with an `href` opens a link; a pill with a `modal` opens the pop-up */
const heroPills = [
  { label: "FAQ", modal: "faq" },
  { label: "HIV Information", modal: "info" },
  { label: "Based on WHO guidelines", href: WHO_HIV_URL },
];

/* ---------------- POP-UP CONTENT ---------------- */

const faqItems = [
  {
    q: "What is HIV?",
    a: "HIV (Human Immunodeficiency Virus) is a virus that attacks the body's immune system, especially the cells that help fight infection. Without treatment, it can slowly weaken the immune system and lead to AIDS.",
    links: [LINKS.who],
  },
  {
    q: "Is HIV the same as AIDS?",
    a: "No. HIV is the virus. AIDS is the most advanced stage of HIV infection, when the immune system is badly damaged. With proper treatment, most people with HIV never develop AIDS.",
    links: [LINKS.cdc],
  },
  {
    q: "How is HIV spread?",
    a: "HIV spreads through certain body fluids: blood, semen, pre-seminal fluid, rectal fluids, vaginal fluids, and breast milk. This mainly happens through sex without a condom or other protection, sharing needles or syringes, and from a mother to her baby during pregnancy, birth, or breastfeeding.",
    links: [LINKS.transmission],
  },
  {
    q: "How is HIV NOT spread?",
    a: "You cannot get HIV from hugging, shaking hands, sharing food or drinks, using the same toilet, coughing or sneezing, mosquito bites, or everyday contact at school or work. The virus does not survive well outside the body.",
    links: [LINKS.who],
  },
  {
    q: "How can I protect myself?",
    a: "Use condoms correctly every time, get tested regularly, and never share needles. Ask a health worker about PrEP (medicine taken before possible exposure) and PEP (emergency medicine taken within 72 hours after a possible exposure). Treating HIV and reaching an undetectable viral load also stops the virus from being passed on.",
    links: [LINKS.cdc, LINKS.unaids],
  },
  {
    q: "How do I know if I have HIV?",
    a: "The only way to know is to get tested. Many people with HIV have no symptoms for years, so you cannot tell by how you look or feel. Testing is quick, and a health worker can explain which test to take and when.",
    links: [LINKS.doh],
  },
  {
    q: "Is there a cure for HIV?",
    a: "There is no cure yet, but treatment called antiretroviral therapy (ART) keeps the virus under control. People who start treatment early and take it every day can live long, healthy lives.",
    links: [LINKS.who],
  },
  {
    q: "Is HIV testing confidential?",
    a: "Yes. HIV testing and results are meant to be private and confidential, and Philippine law (RA 11166, the Philippine HIV and AIDS Policy Act) protects the privacy of people who get tested and live with HIV.",
    links: [LINKS.doh],
  },
  {
    q: "Where can I get tested or find support?",
    a: "You can get tested and counseled at clinics, social hygiene clinics, and community organizations. Use our Clinic Directory to find services near you.",
    links: [LINKS.loveYourself],
    internal: { to: "/clinics", label: "Open the Clinic Directory" },
  },
];

const hivStages = [
  {
    title: "Acute HIV",
    text: "The first weeks after infection. Some people feel flu-like symptoms; others feel nothing. The amount of virus in the body is very high, so it spreads more easily.",
  },
  {
    title: "Chronic HIV",
    text: "The virus keeps multiplying at low levels. Without treatment this stage can last for years with few symptoms. With treatment, it can last for decades.",
  },
  {
    title: "AIDS",
    text: "The most advanced stage, when the immune system is badly damaged and serious infections can occur. Treatment can prevent this stage.",
  },
];

const infoTools = [
  { icon: "🛡️", title: "Condoms", text: "Used correctly every time, they greatly lower the risk of HIV and other STIs." },
  { icon: "💊", title: "PrEP", text: "Daily medicine for people at higher risk that helps prevent HIV infection." },
  { icon: "⏱️", title: "PEP", text: "Emergency medicine taken as soon as possible, within 72 hours, after a possible exposure." },
  { icon: "🧪", title: "Regular testing", text: "Knowing your status early protects you and the people you care about." },
  { icon: "💉", title: "Safe needles", text: "Never share needles, syringes, or other injecting equipment." },
  { icon: "❤️", title: "Treatment (ART)", text: "Keeps the virus under control, protects health, and helps stop it from being passed on." },
];

const helpfulLinks = [
  LINKS.who,
  LINKS.cdc,
  LINKS.unaids,
  LINKS.doh,
  LINKS.transmission,
  LINKS.loveYourself,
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

/* ---------------- POST IMAGE HELPERS ----------------
   The admin page shows the real uploaded image, but the public page showed the
   grey placeholder (game3.png). Two things caused that:
   1) the public API can send a RELATIVE path ("/media/..."), which the browser
      then loads from the website address instead of the backend, so it fails
      and the placeholder is used;
   2) after the admin replaces the picture, the browser/CDN can keep showing
      the OLD file because the address did not change.
   These helpers fix both.
*/

/* Turns whatever the API sends into a full, loadable image address. */
function resolveImageUrl(raw) {
  if (!raw) return "";

  let value = raw;

  if (typeof value === "object") {
    value = value.url || value.file_url || value.src || value.path || "";
  }

  value = String(value).trim();

  if (!value) return "";

  // already complete (or inline) -> leave it alone
  if (/^(https?:)?\/\//i.test(value) || /^(data|blob):/i.test(value)) {
    return value;
  }

  // relative path from Django (e.g. "/media/official/x.png" or "media/x.png")
  return `${API_BASE}${value.startsWith("/") ? "" : "/"}${value}`;
}

/* Adds ?v=<last update time> so a replaced picture is downloaded again.
   Addresses that already have a query string (signed links) are not touched. */
function withCacheBust(url, version) {
  if (!url || !version) return url;
  if (/^(data|blob):/i.test(url)) return url;
  if (url.includes("?")) return url;

  const stamp = new Date(version).getTime();
  const token = Number.isNaN(stamp) ? String(version) : String(stamp);

  return `${url}?v=${encodeURIComponent(token)}`;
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

/* ---------------- "UPDATED" / "NEW" LABEL ----------------
   Uses the two dates the backend already sends:
   - updated_at clearly later than created_at  -> "Updated" (for 1 month)
   - never edited, but posted in the last month -> "New"
   After 1 month (30 days) the label disappears. The "Updated on" date stays.
   A gap under 1 minute is ignored because the server sets both dates when a
   post is first saved. */
const UPDATE_GAP_MS = 60 * 1000;
const LABEL_WINDOW_MS = 30 * 24 * 60 * 60 * 1000; // 1 month

function toTime(value) {
  const t = new Date(value || 0).getTime();
  return Number.isNaN(t) ? 0 : t;
}

function isPostUpdated(post) {
  const created = toTime(post.created_at);
  const updated = toTime(post.updated_at);
  return updated > 0 && created > 0 && updated - created > UPDATE_GAP_MS;
}

function isPostNew(post) {
  const created = toTime(post.created_at);
  return created > 0 && Date.now() - created < LABEL_WINDOW_MS && !isPostUpdated(post);
}

// Only controls the red "Updated" label, not the "Updated on" date.
function showUpdatedLabel(post) {
  return (
    isPostUpdated(post) &&
    Date.now() - toTime(post.updated_at) < LABEL_WINDOW_MS
  );
}

function formatPostDate(value) {
  const t = toTime(value);
  if (!t) return "";
  return new Date(t).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function UpdateBadge({ post, className = "" }) {
  const updated = showUpdatedLabel(post);
  const fresh = isPostNew(post);

  if (!updated && !fresh) return null;

  return (
    <span
      className={`update-badge f-head inline-flex shrink-0 items-center rounded-full border border-white px-2.5 py-0.5 text-xs uppercase tracking-wide text-white shadow-[0_2px_0_rgba(72,23,6,0.3)] ${
        updated
          ? "bg-gradient-to-b from-[#CA571F] to-[#B2200F]"
          : "bg-gradient-to-b from-[#EFAD32] to-[#E28D26] !text-[#481706]"
      } ${className}`}
    >
      {updated ? "Updated" : "New"}
    </span>
  );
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

function ChevronIcon({ open }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-4 w-4 shrink-0 transition-transform duration-300 ${
        open ? "rotate-180" : ""
      }`}
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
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

/* ================================================================ */
/* FAQ + HIV INFORMATION POP-UP                                     */
/*   Opens from the hero pills. Esc, the X, the Close button and a  */
/*   click outside all close it. The page behind cannot scroll.     */
/*                                                                  */
/*   FIX: the pop-up is now rendered through a portal straight into */
/*   <body> with a very high z-index, so the website navbar can no  */
/*   longer cover the header ("HIV Information" / "Frequently Asked */
/*   Questions"). Its height also follows the visible screen.       */
/* ================================================================ */

function ExternalLinkChip({ link }) {
  return (
    <a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex max-w-full items-center gap-2 rounded-full border-2 border-white bg-gradient-to-r from-[#B2200F] to-[#CA571F] px-4 py-1.5 text-xs font-semibold text-white shadow-[0_3px_0_rgba(72,23,6,0.28)] hover:brightness-110 sm:text-sm ${POP_SOFT}`}
    >
      <LinkIcon />
      <span className="truncate">{link.label}</span>
    </a>
  );
}

function FaqTab() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="hive-tab space-y-3">
      <p className="text-sm font-medium leading-relaxed text-[#5F2609] sm:text-base">
        Quick, clear answers to the questions people ask most about HIV. Tap a
        question to open it.
      </p>

      {faqItems.map((item, index) => {
        const isOpen = openIndex === index;

        return (
          <div
            key={item.q}
            className={`overflow-hidden rounded-2xl border-2 bg-white shadow-[0_3px_0_rgba(72,23,6,0.12)] transition-colors duration-300 ${
              isOpen ? "border-[#CA571F]" : "border-[#EFAD32]/60"
            }`}
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? -1 : index)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
            >
              <span className="flex min-w-0 items-center gap-3">
                <span className="f-head flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#CA571F] to-[#B2200F] text-sm text-white">
                  {index + 1}
                </span>
                <span className="f-head break-words text-base leading-tight text-[#B2200F] sm:text-lg">
                  {item.q}
                </span>
              </span>

              <span className="text-[#CA571F]">
                <ChevronIcon open={isOpen} />
              </span>
            </button>

            {isOpen && (
              <div className="hive-tab border-t border-dashed border-[#EFAD32]/70 bg-[#FFF8E6] px-4 pb-4 pt-3">
                <p className="break-words text-sm font-medium leading-relaxed text-[#481706] sm:text-[0.95rem]">
                  {item.a}
                </p>

                {(item.links?.length > 0 || item.internal) && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {item.links?.map((link) => (
                      <ExternalLinkChip key={link.href} link={link} />
                    ))}

                    {item.internal && (
                      <Link
                        to={item.internal.to}
                        className={`f-head inline-flex items-center gap-2 rounded-full border-2 border-white bg-[#481706] px-4 py-1.5 text-sm text-[#F7CA60] shadow-[0_3px_0_#2a0d04] ${POP_SOFT}`}
                      >
                        {item.internal.label} →
                      </Link>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function InfoTab() {
  return (
    <div className="hive-tab space-y-6">
      {/* basics */}
      <div className="rounded-2xl border-2 border-[#EFAD32]/60 bg-white p-4 shadow-[0_3px_0_rgba(72,23,6,0.12)] sm:p-5">
        <h3 className="f-head text-xl text-[#B2200F] sm:text-2xl">
          HIV at a glance
        </h3>

        <p className="mt-2 break-words text-sm font-medium leading-relaxed text-[#481706] sm:text-[0.95rem]">
          HIV (Human Immunodeficiency Virus) weakens the body's immune system.
          It is passed on through blood, semen, pre-seminal fluid, rectal
          fluids, vaginal fluids, and breast milk, and it is not spread through
          hugging, sharing food, or everyday contact. There is no cure yet, but
          daily treatment keeps the virus under control, so people with HIV can
          live long, healthy lives.
        </p>
      </div>

      {/* stages */}
      <div>
        <h3 className="f-head mb-3 text-xl text-[#481706] sm:text-2xl">
          The 3 stages of HIV
        </h3>

        <div className="grid gap-3 sm:grid-cols-3">
          {hivStages.map((stage, i) => (
            <div
              key={stage.title}
              className="rounded-2xl border-2 border-white bg-gradient-to-b from-[#F7CA60] to-[#EFAD32] p-4 shadow-[0_4px_0_rgba(72,23,6,0.22)]"
            >
              <span className="f-head flex h-8 w-8 items-center justify-center rounded-full bg-[#481706] text-base text-[#F7CA60]">
                {i + 1}
              </span>

              <h4 className="f-head mt-2 text-lg text-[#481706]">
                {stage.title}
              </h4>

              <p className="mt-1 text-[13px] font-medium leading-relaxed text-[#481706]/90">
                {stage.text}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* prevention, testing, treatment tools */}
      <div>
        <h3 className="f-head mb-3 text-xl text-[#481706] sm:text-2xl">
          Prevention, testing, and treatment
        </h3>

        <div className="grid gap-3 sm:grid-cols-2">
          {infoTools.map((tool) => (
            <div
              key={tool.title}
              className="flex items-start gap-3 rounded-2xl border border-[#CA571F]/25 bg-white p-3 shadow-[0_3px_0_rgba(72,23,6,0.1)]"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F7CA60] to-[#E28D26] text-xl">
                {tool.icon}
              </span>

              <span className="min-w-0 leading-tight">
                <span className="f-head block text-base text-[#B2200F]">
                  {tool.title}
                </span>
                <span className="mt-0.5 block text-[13px] font-medium leading-snug text-[#5F2609]">
                  {tool.text}
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* helpful links */}
      <div className="rounded-2xl border-2 border-dashed border-[#CA571F]/50 bg-[#FFF1D0] p-4">
        <h3 className="f-head text-xl text-[#481706]">Helpful links</h3>

        <div className="mt-3 flex flex-wrap gap-2">
          {helpfulLinks.map((link) => (
            <ExternalLinkChip key={link.href} link={link} />
          ))}
        </div>
      </div>
    </div>
  );
}

function HivInfoModal({ tab, onTabChange, onClose }) {
  const closeButtonRef = useRef(null);

  // Esc closes, the page behind stops scrolling, focus moves into the pop-up.
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", onKey);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    closeButtonRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const tabs = [
    { key: "faq", label: "FAQ" },
    { key: "info", label: "HIV Information" },
  ];

  if (typeof document === "undefined") return null;

  // Rendered through a portal into <body> so no parent element can trap it
  // underneath the navbar, and with a z-index above the navbar.
  return createPortal(
    <div
      className="hive-modal-overlay hive-fade fixed inset-0 flex items-center justify-center bg-[#2a0d04]/80 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="hiv-modal-title"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="hive-modal-panel hive-pop relative flex w-full max-w-[860px] flex-col overflow-hidden rounded-[26px] border-4 border-white bg-[#FFF8E6] shadow-[0_12px_0_rgba(0,0,0,0.3)]"
      >
        {/* header */}
        <div className="relative shrink-0 bg-gradient-to-r from-[#481706] via-[#5F2609] to-[#B2200F] px-5 py-4 pr-16 sm:px-7">
          <span className="f-head inline-block rounded-full bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-3 py-0.5 text-xs uppercase tracking-wide text-[#481706]">
            Learn HIV
          </span>

          <h2
            id="hiv-modal-title"
            className="f-head mt-1 text-2xl leading-tight text-white sm:text-3xl"
          >
            {tab === "faq" ? "Frequently Asked Questions" : "HIV Information"}
          </h2>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#CA571F] to-[#B2200F] text-2xl leading-none text-white shadow-lg transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:rotate-90 hover:scale-110"
          >
            ×
          </button>
        </div>

        {/* tabs */}
        <div
          role="tablist"
          aria-label="Learn HIV pop-up sections"
          className="flex shrink-0 gap-2 border-b-2 border-[#EFAD32]/50 bg-[#EFD8A5] px-4 py-2.5 sm:px-6"
        >
          {tabs.map((item) => {
            const isActive = tab === item.key;

            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(item.key)}
                className={`rounded-full px-4 py-1.5 text-sm transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-0.5 active:scale-95 sm:px-5 sm:text-base ${
                  isActive
                    ? "f-head border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] text-white shadow-[0_3px_0_rgba(72,23,6,0.3)]"
                    : "border border-[#EFAD32] bg-white font-semibold text-[#5F2609]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* scrollable content */}
        <div className="modal-scroll min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-7 sm:py-5">
          {tab === "faq" ? <FaqTab key="faq" /> : <InfoTab key="info" />}
        </div>

        {/* footer */}
        <div className="flex shrink-0 flex-col gap-3 border-t-2 border-dashed border-[#CA571F]/40 bg-[#F7CA60]/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <p className="text-xs font-semibold leading-snug text-[#5F2609]">
            For education only, not medical advice. Talk to a qualified
            healthcare professional about your situation.
          </p>

          <div className="flex shrink-0 flex-wrap gap-2">
            <Link
              to="/clinics"
              onClick={onClose}
              className={`f-head rounded-full border-2 border-white bg-[#481706] px-4 py-1.5 text-sm text-[#F7CA60] shadow-[0_3px_0_#2a0d04] ${POP}`}
            >
              Find a clinic
            </Link>

            <button
              type="button"
              onClick={onClose}
              className={`f-head rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-5 py-1.5 text-sm text-white shadow-[0_3px_0_rgba(72,23,6,0.35)] ${POP}`}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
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

  // A new image address (admin replaced the picture) gets a fresh try.
  useEffect(() => {
    setImageFailed(false);
  }, [post.image]);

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
                key={imageSrc}
                src={imageSrc}
                alt={post.title || "Official post"}
                loading="lazy"
                onError={() => {
                  console.warn(
                    "Official post image could not be loaded, using the placeholder instead:",
                    post.image
                  );
                  setImageFailed(true);
                }}
                className="aspect-[16/11] w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </div>
          </div>

          {/* CONTENT */}
          <div className="flex min-w-0 flex-col justify-center">
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h3 className="post-title f-head m-0 min-w-0 break-words text-2xl text-[#B2200F] sm:text-3xl">
                {post.title}
              </h3>
              <UpdateBadge post={post} />
            </div>

            {isPostUpdated(post) ? (
              <p className="update-meta -mt-1 mb-3 text-xs font-semibold text-[#5F2609]/80">
                Updated on {formatPostDate(post.updated_at)}
              </p>
            ) : isPostNew(post) ? (
              <p className="update-meta -mt-1 mb-3 text-xs font-semibold text-[#5F2609]/80">
                Posted on {formatPostDate(post.created_at)}
              </p>
            ) : null}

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
              {/* Opens the game on itch.io in a new tab */}
              <a
                href={ITCH_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={`f-head rounded-full border-2 border-[#F7CA60] bg-gradient-to-b from-[#EFAD32] to-[#CA571F] px-6 py-2 text-lg text-white shadow-[0_4px_0_rgba(0,0,0,0.3)] ${POP}`}
              >
                Play the game
              </a>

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
  const [modalTab, setModalTab] = useState(null); // null = closed, "faq" or "info" = open
  const pendingScrollRef = useRef("");
  const navRef = useRef(null);

  const closeModal = useCallback(() => setModalTab(null), []);

  // The "html.embed ..." CSS rules only apply when <html> has the embed class.
  useEffect(() => {
    document.documentElement.classList.toggle("embed", isEmbed);
    return () => document.documentElement.classList.remove("embed");
  }, [isEmbed]);

  useEffect(() => {
    document.title = "Learn HIV | HIVe";

    let isMounted = true;

    // showLoading = true  -> first load (spinner)
    // showLoading = false -> quiet refresh when the visitor comes back to this tab,
    //                        so a picture the admin just replaced shows up
    const fetchOfficialPosts = async (showLoading = true) => {
      try {
        if (showLoading) setLoading(true);
        setError("");

        const response = await fetch(OFFICIAL_POSTS_URL, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        });

        if (!response.ok) {
          throw new Error(
            `Unable to load official posts. Server returned ${response.status}.`
          );
        }

        const result = await response.json();

        const receivedPosts = Array.isArray(result.data) ? result.data : [];

        const formattedPosts = receivedPosts.map((post) => {
          // the image can arrive under a few different field names
          const rawImage =
            post.offpost_image ??
            post.offpost_image_url ??
            post.offpost_media_url ??
            post.offpost_media ??
            post.image ??
            "";

          const updatedAt =
            post.offpost_updated_at || post.offpost_created_at || "";

          return {
            id: post.offpost_id,
            section_key: post.offpost_section_key,
            title: post.offpost_title,
            text: post.offpost_text,
            image: withCacheBust(resolveImageUrl(rawImage), updatedAt),
            status: post.offpost_status,
            created_at: post.offpost_created_at,
            updated_at: post.offpost_updated_at,
            deleted_at: post.offpost_deleted_at,
            lines: Array.isArray(post.lines)
              ? post.lines.map((line) => ({
                  id: line.line_id,
                  line_order: line.line_order,
                  line_content: line.line_content,
                }))
              : [],
          };
        });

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
            // keep the topic the visitor is already on
            setActiveTopic(
              (current) =>
                current ||
                getSectionId(uniquePosts[0].section_key, uniquePosts[0].id)
            );
          }
        }
      } catch (err) {
        // a failed quiet refresh must not replace the page with an error
        if (isMounted && showLoading) {
          setError(
            err.message || "Unable to load official posts. Please try again."
          );
        }
      } finally {
        if (isMounted && showLoading) {
          setLoading(false);
        }
      }
    };

    fetchOfficialPosts(true);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchOfficialPosts(false);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      isMounted = false;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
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
    updated: showUpdatedLabel(post),
    fresh: isPostNew(post),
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

                    // pill with a pop-up (FAQ, HIV Information) -> opens the modal
                    if (pill.modal) {
                      return (
                        <button
                          key={pill.label}
                          type="button"
                          onClick={() => setModalTab(pill.modal)}
                          aria-haspopup="dialog"
                          className={`${pillClass} cursor-pointer`}
                        >
                          <span className="inline-block skew-x-12">
                            {pill.label}
                          </span>
                        </button>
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
                            {(topic.updated || topic.fresh) && (
                              <span
                                className={`f-head ml-2 inline-block rounded-full px-2 py-px align-middle text-[10px] uppercase tracking-wide ${
                                  topic.updated
                                    ? "bg-[#B2200F] text-white"
                                    : "bg-[#EFAD32] text-[#481706]"
                                }`}
                              >
                                {topic.updated ? "Updated" : "New"}
                              </span>
                            )}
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
                    2026 HIVe: CHAIN OF CHOIES 
                  </p>
                </div>
              </>
            )}

          </div>
        </div>
      </main>

      {!isEmbed && <PublicFooter platformLinks={platformLinks} />}

      {/* ================= FAQ / HIV INFORMATION POP-UP ================= */}
      {modalTab && (
        <HivInfoModal
          tab={modalTab}
          onTabChange={setModalTab}
          onClose={closeModal}
        />
      )}
    </div>
  );
}

export default PublicLearnHIV;