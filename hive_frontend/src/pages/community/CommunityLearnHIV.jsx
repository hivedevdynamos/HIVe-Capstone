import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import learnBg from "../../assets/learn-bg.png";
import learnVirus from "../../assets/learn-virus.png";
import logoBg from "../../assets/new_logo.png";

// ---- PLACEHOLDER IMAGES: replace these files in /assets later ----
import learnHeroChar from "../../assets/Com-doc char.png";
import postImg1 from "../../assets/game3.png";
import postImg2 from "../../assets/game3.png";
import postImg3 from "../../assets/game3.png";
import factPrevention from "../../assets/prevention.jpg";
import factTesting from "../../assets/testing.jpg";
import factTreatment from "../../assets/Treatment.jpg";
import clinicImage from "../../assets/game3.png";
import playImage from "../../assets/game3.png";

/*
  HIVe PALETTE
  #481706 dark maroon brown   #5F2609 deep reddish brown
  #B2200F crimson red         #CA571F burnt orange
  #E28D26 amber orange        #EFAD32 golden yellow
  #F7CA60 soft pastel yellow  #EFD8A5 light cream
*/

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const OFFICIAL_POSTS_URL = `${API_BASE}/official_posts/public/`;

const heroPills = ["FAQ", "HIV Information", "Based on WHO guidelines"];

// Used when a post from the database has no image of its own.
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
  { top: "7%", left: "10%", size: "3.5rem", rotate: "-8deg", opacity: 0.85 },
  { top: "25%", left: "3%", size: "2.75rem", rotate: "12deg", opacity: 0.7 },
  { top: "60%", left: "7%", size: "4rem", rotate: "-4deg", opacity: 0.9 },
  { top: "80%", left: "20%", size: "2.5rem", rotate: "15deg", opacity: 0.65 },
  { top: "12%", left: "30%", size: "2rem", rotate: "-12deg", opacity: 0.6 },
  { top: "45%", left: "15%", size: "2.5rem", rotate: "18deg", opacity: 0.55 },
  { top: "10%", right: "11%", size: "3.5rem", rotate: "10deg", opacity: 0.8 },
  { top: "35%", right: "3%", size: "4rem", rotate: "-14deg", opacity: 0.7 },
  { top: "67%", right: "8%", size: "3rem", rotate: "8deg", opacity: 0.85 },
  { top: "82%", right: "23%", size: "2.5rem", rotate: "-10deg", opacity: 0.6 },
  { top: "20%", right: "29%", size: "2.25rem", rotate: "-8deg", opacity: 0.55 },
  { top: "52%", right: "16%", size: "2rem", rotate: "14deg", opacity: 0.65 },
  { top: "5%", left: "48%", size: "2rem", rotate: "12deg", opacity: 0.45 },
  { top: "84%", left: "43%", size: "2.25rem", rotate: "-15deg", opacity: 0.5 },
];

/* Convert section keys into safe, consistent navigation IDs. */
function getSectionId(sectionKey, postId) {
  const slug = String(sectionKey || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return `${slug || "official-post"}-${postId}`;
}

/* "What is HIV?" should always be the first post. */
function isWhatIsHiv(post) {
  const haystack = `${post.title || ""} ${post.section_key || ""}`
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ");
  return /what\s*is\s*hiv/.test(haystack);
}

/* Render basic Markdown bold markers without injecting HTML. */
function FormattedText({ content }) {
  if (!content) return null;

  const paragraphs = String(content).split(/\n\s*\n/);

  return (
    <div className="space-y-4">
      {paragraphs.map((paragraph, paragraphIndex) => (
        <p
          key={paragraphIndex}
          className="whitespace-pre-line text-sm leading-relaxed text-[#5F2609] sm:text-base"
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
    <div id={id} className="mb-5 flex scroll-mt-6 items-center gap-3">
      {number !== undefined ? (
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#CA571F] to-[#B2200F] text-sm font-extrabold text-white shadow-md">
          {number}
        </span>
      ) : (
        <span className="h-6 w-1.5 rounded-full bg-gradient-to-b from-[#EFAD32] to-[#B2200F]" />
      )}

      <h2 className="text-xl font-extrabold text-[#481706] sm:text-2xl">
        {children}
      </h2>

      <span className="hidden h-[3px] flex-1 rounded-full bg-gradient-to-r from-[#EFAD32]/70 to-transparent sm:block" />
    </div>
  );
}

/* Dynamic official post card — image + content, alternating sides. */
function OfficialPostCard({ post, index }) {
  const hasLines = Array.isArray(post.lines) && post.lines.length > 0;
  const orderedLines = hasLines
    ? [...post.lines].sort((a, b) => Number(a.line_order) - Number(b.line_order))
    : [];

  const [imageFailed, setImageFailed] = useState(false);
  const fallback = fallbackImages[index % fallbackImages.length];
  const imageSrc = post.image && !imageFailed ? post.image : fallback;
  const imageOnRight = index % 2 === 1;

  return (
    <article className="relative overflow-hidden rounded-3xl border-2 border-[#EFAD32]/50 bg-gradient-to-br from-white via-[#FFF8E6] to-[#EFD8A5]/60 shadow-[0_10px_0_rgba(72,23,6,0.12),0_18px_30px_rgba(72,23,6,0.12)]">
      <span className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-[#481706] via-[#B2200F] via-50% to-[#EFAD32]" />

      <div
        className={`grid gap-6 p-6 pt-8 sm:p-8 sm:pt-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-10 ${
          imageOnRight ? "lg:[&>*:first-child]:order-2" : ""
        }`}
      >
        {/* IMAGE */}
        <div className="relative flex items-center justify-center">
          <div className="absolute inset-4 rounded-[2rem] bg-gradient-to-br from-[#F7CA60] to-[#E28D26] opacity-60 blur-2xl" />
          <div
            className={`relative w-full overflow-hidden rounded-2xl border-4 border-white bg-[#EFD8A5] shadow-[0_12px_24px_rgba(72,23,6,0.3)] transition-transform duration-500 hover:rotate-0 ${
              imageOnRight ? "rotate-1" : "-rotate-1"
            }`}
          >
            <img
              src={imageSrc}
              alt={post.title || "Official post"}
              loading="lazy"
              onError={() => setImageFailed(true)}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>

        {/* CONTENT */}
        <div className="flex flex-col justify-center">
          <h3 className="mb-4 text-xl font-extrabold text-[#B2200F] sm:text-2xl">
            {post.title}
          </h3>

          <FormattedText content={post.text} />

          {hasLines && (
            <ul className="mt-5 space-y-3">
              {orderedLines.map((line) => (
                <li
                  key={line.id ?? `${post.id}-${line.line_order}`}
                  className="flex items-start gap-3 rounded-xl bg-white/70 px-4 py-3 text-sm leading-relaxed text-[#5F2609] shadow-sm sm:text-base"
                >
                  <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-gradient-to-br from-[#EFAD32] to-[#B2200F]" />
                  <span className="min-w-0">
                    <FormattedText content={line.line_content} />
                  </span>
                </li>
              ))}
            </ul>
          )}

          {post.subtext && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border-2 border-[#EFAD32] bg-gradient-to-r from-[#F7CA60]/60 to-[#EFD8A5] px-5 py-4 shadow-sm">
              <span className="mt-1 h-6 w-1.5 shrink-0 rounded-full bg-[#B2200F]" />
              <div className="text-sm font-semibold leading-relaxed text-[#481706]">
                <FormattedText content={post.subtext} />
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function QuickFacts() {
  return (
    <div className="grid gap-5 sm:grid-cols-3">
      {quickFacts.map((fact) => (
        <div
          key={fact.title}
          className={`group overflow-hidden rounded-2xl border-2 border-white bg-gradient-to-b ${fact.tone} shadow-[0_8px_0_rgba(72,23,6,0.25)] transition-transform duration-300 hover:-translate-y-2`}
        >
          <div className="h-36 overflow-hidden bg-[#EFD8A5]/60">
            <img
              src={fact.image}
              alt={fact.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
          </div>
          <div className="p-5 text-center">
            <h3 className="text-lg font-extrabold uppercase tracking-wide text-[#481706]">
              {fact.title}
            </h3>
            <p className="mt-2 text-sm font-medium leading-relaxed text-[#481706]/90">
              {fact.text}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

function FindClinicSection() {
  return (
    <div className="grid items-center gap-6 overflow-hidden rounded-3xl border-2 border-[#EFAD32]/60 bg-gradient-to-br from-[#F7CA60] via-[#EFAD32] to-[#E28D26] shadow-[0_10px_0_rgba(72,23,6,0.2)] md:grid-cols-[1.2fr_0.8fr]">
      <div className="flex flex-col items-start gap-4 p-6 sm:p-8">
        <p className="text-sm font-semibold leading-relaxed text-[#481706] sm:text-base">
          Ready to get tested or talk to someone about HIV? Find a clinic near
          you through our Clinic Directory for testing, counseling, and
          treatment services.
        </p>

        <Link
          to="/clinics"
          className="rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-7 py-3 text-sm font-extrabold text-white shadow-[0_5px_0_rgba(72,23,6,0.4)] transition hover:-translate-y-1 active:translate-y-0"
        >
          Go to Clinic Directory
        </Link>
      </div>

      <div className="h-48 md:h-full md:min-h-[220px]">
        <img
          src={clinicImage}
          alt="Clinic"
          className="h-full w-full object-cover"
        />
      </div>
    </div>
  );
}

function PlayAndLearnSection() {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#481706] via-[#5F2609] to-[#B2200F] shadow-[0_10px_0_rgba(72,23,6,0.35)]">
      <div className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-[#EFAD32]/20 blur-3xl" />

      <div className="relative grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[1.3fr_0.7fr]">
        <div className="flex flex-col items-start gap-3">
          <span className="rounded-full bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#481706]">
            Play &amp; learn
          </span>

          <h2 className="text-xl font-extrabold text-white sm:text-2xl">
            Put your knowledge to the test
          </h2>

          <p className="max-w-lg text-sm leading-relaxed text-[#EFD8A5]">
            Make choices in HIVe: Chain of Choices and see how your decisions
            shape your story — and your health.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              to="/play"
              className="rounded-full border-2 border-[#F7CA60] bg-gradient-to-b from-[#EFAD32] to-[#CA571F] px-6 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_rgba(0,0,0,0.3)] transition hover:-translate-y-1"
            >
              Play the game
            </Link>

            <Link
              to="/play"
              className="rounded-full border-2 border-[#F7CA60]/60 px-6 py-2.5 text-sm font-bold text-[#F7CA60] transition hover:bg-[#F7CA60]/15"
            >
              Learn more
            </Link>
          </div>
        </div>

        <div className="flex justify-center">
          <img
            src={playImage}
            alt="HIVe game"
            className="max-h-56 w-auto rounded-2xl border-4 border-[#F7CA60] object-cover shadow-[0_12px_24px_rgba(0,0,0,0.4)]"
          />
        </div>
      </div>
    </div>
  );
}

function SourcesSection() {
  const sources = [
    {
      label: "World Health Organization (WHO) HIV Fact Sheet",
      href: "https://www.who.int/news-room/fact-sheets/detail/hiv-aids",
    },
    {
      label: "Department of Health Philippines",
      href: "https://doh.gov.ph/",
    },
  ];

  return (
    <div>
      <h2 className="mb-4 text-sm font-extrabold tracking-[0.18em] text-[#481706]">
        SOURCES
      </h2>

      <div className="grid gap-3 sm:grid-cols-2">
        {sources.map((source) => (
          <a
            key={source.href}
            href={source.href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-w-0 items-center gap-2 rounded-full bg-gradient-to-r from-[#B2200F] to-[#CA571F] px-5 py-3 text-sm font-semibold text-white underline decoration-white/60 underline-offset-2 shadow-[0_4px_0_rgba(72,23,6,0.3)] transition hover:-translate-y-1"
          >
            <LinkIcon />
            <span className="truncate">{source.label}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

function CommunityLearnHIV() {
  const [activeTopic, setActiveTopic] = useState("");
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

        // Django returns the posts inside result.data.
        const receivedPosts = Array.isArray(result.data) ? result.data : [];

        // Convert Django field names into the names used by this React page.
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

        // Newest first, then pin "What is HIV?" to the very top.
        const sortedPosts = formattedPosts
          .sort((a, b) => {
            const dateA = new Date(a.created_at || 0).getTime();
            const dateB = new Date(b.created_at || 0).getTime();
            return dateB - dateA;
          })
          .sort((a, b) => Number(isWhatIsHiv(b)) - Number(isWhatIsHiv(a)));

        if (isMounted) {
          setPosts(sortedPosts);

          if (sortedPosts.length > 0) {
            setActiveTopic(
              getSectionId(sortedPosts[0].section_key, sortedPosts[0].id)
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

  const topics = posts.map((post) => ({
    label: post.title || "Official post",
    id: getSectionId(post.section_key, post.id),
  }));

  const handleTopicClick = (id) => {
    setActiveTopic(id);
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const retryLoadingPosts = () => {
    window.location.reload();
  };

  return (
    <div className="m-0 flex min-h-screen w-full flex-col bg-gradient-to-b from-[#EFD8A5] via-[#F7CA60]/40 to-[#EFD8A5] p-0 font-['Poppins',_sans-serif] text-[#481706]">
      <main className="m-0 w-full flex-1 p-0">
        {/* HERO */}
        <section
          className="relative w-full overflow-hidden px-4 py-9 sm:px-8 sm:py-12 lg:px-12 lg:py-14"
          style={{
            backgroundImage: `linear-gradient(135deg, #481706 0%, #5F2609 25%, #B2200F 60%, #CA571F 100%), url(${learnBg})`,
            backgroundBlendMode: "multiply",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          {virusDecorations.map((v, i) => (
            <img
              key={i}
              src={learnVirus}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute hidden select-none drop-shadow-lg sm:block"
              style={{
                top: v.top,
                left: v.left,
                right: v.right,
                width: v.size,
                height: v.size,
                transform: `rotate(${v.rotate})`,
                opacity: v.opacity,
              }}
            />
          ))}

          <div className="relative z-10 mx-auto grid min-h-[300px] w-full max-w-6xl items-center gap-6 py-6 sm:min-h-[360px] lg:min-h-[420px] lg:grid-cols-[1.2fr_0.8fr]">
            <div className="flex translate-y-10 flex-col items-center gap-5 text-center sm:gap-6 lg:items-start lg:text-left">
              <span className="rounded-full bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-5 py-2 text-sm font-extrabold text-[#481706] shadow-lg">
                HIV Information
              </span>

              <h1 className="max-w-4xl text-3xl font-extrabold leading-tight text-white drop-shadow-[0_4px_0_rgba(72,23,6,0.5)] sm:text-4xl md:text-5xl lg:text-[3.5rem]">
                Know the facts. Make informed choices
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-[#EFD8A5] sm:text-base">
                Official HIV information and educational content published by
                HIVe administrators.
              </p>

              <div className="flex flex-wrap justify-center gap-3 pt-2 lg:justify-start">
                {heroPills.map((pill) => (
                  <span
                    key={pill}
                    className="rounded-full border border-[#F7CA60]/80 bg-[#481706]/30 px-4 py-2.5 text-xs font-semibold text-[#F7CA60] backdrop-blur-sm sm:px-5 sm:text-sm"
                  >
                    {pill}
                  </span>
                ))}
              </div>
            </div>

            <div className="relative hidden items-end justify-center lg:flex">
              <div className="absolute bottom-0 h-64 w-64 rounded-full bg-[#F7CA60]/40 blur-3xl" />
              <img
                src={learnHeroChar}
                alt="HIVe character"
                className="relative z-10 translate-x-[-40px] translate-y-6 scale-130 max-h-[400px] w-auto object-contain drop-shadow-[0_16px_20px_rgba(0,0,0,0.4)]"
              />
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 h-2.5 bg-gradient-to-r from-[#EFAD32] via-[#F7CA60] to-[#EFAD32]" />
        </section>

        <div className="mx-auto w-full max-w-7xl px-4 pb-0 pt-8 sm:px-8 sm:pt-10 lg:px-12">
          {/* QUICK FACTS */}
          <div className="mb-10">
            <SectionHeader>Quick Facts</SectionHeader>
            <QuickFacts />
          </div>

          {loading && (
            <div className="rounded-3xl border-2 border-[#EFAD32]/50 bg-white px-6 py-12 text-center">
              <div
                className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-[#EFD8A5] border-t-[#B2200F]"
                role="status"
                aria-label="Loading official posts"
              />
              <p className="text-sm font-medium text-[#5F2609]">
                Loading official HIV information...
              </p>
            </div>
          )}

          {!loading && error && (
            <div className="rounded-3xl border-2 border-[#B2200F]/40 bg-white px-6 py-10 text-center">
              <h2 className="text-lg font-bold text-[#481706]">
                Unable to load official posts
              </h2>
              <p className="mt-2 text-sm text-[#5F2609]">{error}</p>
              <button
                type="button"
                onClick={retryLoadingPosts}
                className="mt-5 rounded-full bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-6 py-2.5 text-sm font-bold text-white shadow-[0_4px_0_rgba(72,23,6,0.35)] transition hover:-translate-y-1"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && posts.length > 0 && (
            <>
              <nav
                aria-label="Official post sections"
                className="sticky top-2 z-30 flex flex-wrap justify-center gap-3 rounded-2xl border border-[#EFAD32]/50 bg-[#EFD8A5]/90 p-3 shadow-md backdrop-blur-md sm:justify-start"
              >
                {topics.map((topic) => {
                  const isActive = topic.id === activeTopic;

                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => handleTopicClick(topic.id)}
                      aria-pressed={isActive}
                      className={`rounded-full px-4 py-2.5 text-sm transition hover:-translate-y-0.5 sm:px-5 ${
                        isActive
                          ? "bg-gradient-to-b from-[#CA571F] to-[#B2200F] font-bold text-white shadow-[0_3px_0_rgba(72,23,6,0.35)]"
                          : "border border-[#EFAD32] bg-white font-medium text-[#5F2609]"
                      }`}
                    >
                      {topic.label}
                    </button>
                  );
                })}
              </nav>

              <div className="mt-10 flex flex-col gap-12">
                {posts.map((post, index) => {
                  const sectionId = getSectionId(post.section_key, post.id);

                  return (
                    <section key={post.id}>
                      <SectionHeader id={sectionId} number={index + 1}>
                        {post.title}
                      </SectionHeader>

                      <OfficialPostCard post={post} index={index} />
                    </section>
                  );
                })}
              </div>
            </>
          )}

          {!loading && !error && posts.length === 0 && (
            <div className="rounded-3xl border-2 border-[#EFAD32]/50 bg-white px-6 py-12 text-center">
              <h2 className="text-lg font-bold text-[#481706]">
                No official posts available yet
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#5F2609]">
                Official HIV information will appear here after an
                administrator publishes a post.
              </p>
            </div>
          )}

          {/* Keep the clinic directory available to public visitors. */}
          <div className="mt-12">
            <SectionHeader id="find-a-clinic">Find a Clinic</SectionHeader>
            <FindClinicSection />
          </div>

          <div className="mt-12 flex flex-col gap-12">
            <PlayAndLearnSection />
            <SourcesSection />

            <p className="pb-4 text-center text-xs font-bold text-[#B2200F]">
              2026 HIVe: Crossroads — Gamified HIV Education Platform
            </p>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="m-0 mt-auto w-full shrink-0 bg-gradient-to-b from-[#481706] to-[#2e0d03] p-0 text-[#EFD8A5]">
        <div className="h-2.5 w-full bg-gradient-to-r from-[#481706] via-[#B2200F] to-[#EFAD32]" />

        <div className="m-0 w-full px-5 py-10 sm:px-8 sm:py-12 lg:px-12">
          <div className="mx-auto grid w-full max-w-[1600px] grid-cols-1 gap-10 lg:grid-cols-4 lg:gap-12">
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-white shadow-sm">
                  <img src={logoBg} alt="HIVe" className="h-8 w-8 object-contain" />
                </div>
                <span className="font-extrabold text-[#F7CA60]">HIVe</span>
              </div>

              <p className="max-w-[320px] text-[0.9rem] leading-relaxed text-[#EFD8A5]/80">
                An HIV awareness and behavioral analytics platform powered by a
                mobile game and AI promoting education without stigma.
              </p>

              <div>
                <label
                  htmlFor="footer-feedback"
                  className="mb-2 block text-sm font-semibold text-[#EFAD32]"
                >
                  Send your feedback here
                </label>

                <div className="flex items-center gap-3">
                  <input
                    id="footer-feedback"
                    placeholder="Share your feedback"
                    className="w-full min-w-0 rounded-full border border-transparent bg-[#5F2609] px-4 py-3 text-sm text-[#EFD8A5] placeholder:text-[#EFD8A5]/50 focus:border-[#EFAD32] focus:outline-none"
                  />

                  <button
                    type="button"
                    aria-label="Send feedback"
                    className="h-10 w-10 shrink-0 rounded-full bg-gradient-to-br from-[#CA571F] to-[#B2200F] shadow-md transition hover:scale-110"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-[#F7CA60]">Platform</h4>
                  <ul className="space-y-2 text-[0.95rem] text-[#EFD8A5]/70">
                    <li><Link to="/" className="transition-colors hover:text-[#F7CA60] hover:underline">HOME</Link></li>
                    <li><Link to="/public-community" className="transition-colors hover:text-[#F7CA60] hover:underline">COMMUNITY</Link></li>
                    <li><Link to="/play" className="transition-colors hover:text-[#F7CA60] hover:underline">PLAY GAME</Link></li>
                    <li><Link to="/learn" className="transition-colors hover:text-[#F7CA60] hover:underline">LEARN HIV</Link></li>
                    <li><Link to="/clinics" className="transition-colors hover:text-[#F7CA60] hover:underline">CLINIC DIRECTORY</Link></li>
                  </ul>
                </div>

                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-[#F7CA60]">Resources</h4>
                  <ul className="space-y-2 text-[0.95rem] text-[#EFD8A5]/60">
                    <li>FAQ</li>
                    <li>Data Transparency</li>
                    <li>Accessibility</li>
                  </ul>
                </div>

                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-[#F7CA60]">Legal</h4>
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

        <div className="m-0 w-full border-t border-[#5F2609] bg-[#240a02] px-5 py-4 text-sm text-[#EFD8A5]/60 sm:px-8 lg:px-12">
          <div className="mx-auto w-full max-w-[1600px]">
            © 2026 HIVe. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default CommunityLearnHIV;