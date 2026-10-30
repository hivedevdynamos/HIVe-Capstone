
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import learnBg from "../../assets/learn-bg.png";
import learnVirus from "../../assets/learn-virus.png";
import logoBg from "../../assets/logo-x bg.png";

const RED = "#C72720";
const RED_DARK = "#A31F19";

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const OFFICIAL_POSTS_URL = `${API_BASE}/public_hive/official-posts/`;

const heroPills = ["FAQ", "HIV Information", "Based on WHO guidelines"];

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

/* Render basic Markdown bold markers without injecting HTML. */
function FormattedText({ content }) {
  if (!content) return null;

  const paragraphs = String(content).split(/\n\s*\n/);

  return (
    <div className="space-y-4">
      {paragraphs.map((paragraph, paragraphIndex) => (
        <p
          key={paragraphIndex}
          className="whitespace-pre-line text-sm leading-relaxed text-[#3B2C2C] sm:text-base"
        >
          {paragraph.split(/(\*\*.*?\*\*)/g).map((part, partIndex) => {
            if (part.startsWith("**") && part.endsWith("**")) {
              return (
                <strong key={partIndex} className="font-bold">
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

function SectionHeader({ children, id }) {
  return (
    <div
      id={id}
      className="mb-4 flex scroll-mt-6 items-center gap-2"
    >
      <span
        className="h-5 w-1.5 rounded-full"
        style={{ backgroundColor: RED }}
      />

      <h2 className="text-base font-semibold text-[#2B1E1E] sm:text-lg">
        {children}
      </h2>
    </div>
  );
}

/* Dynamic official post card. */
function OfficialPostCard({ post }) {
  const hasLines = Array.isArray(post.lines) && post.lines.length > 0;

  const orderedLines = hasLines
    ? [...post.lines].sort(
        (a, b) => Number(a.line_order) - Number(b.line_order)
      )
    : [];

  return (
    <article
      className="relative overflow-hidden rounded-2xl border border-[#F3D9D6] bg-white p-6 sm:p-8"
    >
      <span
        className="absolute inset-x-0 top-0 h-1.5"
        style={{
          background: `linear-gradient(90deg, ${RED_DARK}, ${RED})`,
        }}
      />

      {post.image && (
        <img
          src={post.image}
          alt={post.title || "Official post"}
          loading="lazy"
          className="mb-6 max-h-[360px] w-full rounded-xl object-cover"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
      )}

      <h3 className="mb-4 text-lg font-bold text-[#2B1E1E] sm:text-xl">
        {post.title}
      </h3>

      <FormattedText content={post.text} />

      {hasLines && (
        <ul className="mt-5 space-y-3">
          {orderedLines.map((line) => (
            <li
              key={line.id ?? `${post.id}-${line.line_order}`}
              className="flex items-start gap-3 text-sm leading-relaxed text-[#3B2C2C] sm:text-base"
            >
              <span
                className="mt-2 h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: RED }}
              />

              <span>
                <FormattedText content={line.line_content} />
              </span>
            </li>
          ))}
        </ul>
      )}

      {post.subtext && (
        <div className="mt-6 flex items-start gap-3 rounded-xl bg-[#FBE6E5] px-5 py-4">
          <span
            className="mt-1 h-6 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: RED }}
          />

          <div
            className="text-sm font-medium leading-relaxed"
            style={{ color: RED }}
          >
            <FormattedText content={post.subtext} />
          </div>
        </div>
      )}
    </article>
  );
}

function FindClinicSection() {
  return (
    <div className="flex flex-col items-start gap-4 rounded-2xl border border-[#F3D9D6] bg-white p-6 sm:p-8">
      <p className="text-sm leading-relaxed text-[#3B2C2C] sm:text-base">
        Ready to get tested or talk to someone about HIV? Find a clinic near
        you through our Clinic Directory for testing, counseling, and treatment
        services.
      </p>

      <Link
        to="/clinics"
        className="rounded-full px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
        style={{ backgroundColor: RED }}
      >
        Go to Clinic Directory
      </Link>
    </div>
  );
}

function PlayAndLearnSection() {
  return (
    <div className="flex flex-col items-start gap-6 rounded-2xl bg-[#1A1626] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <div className="flex flex-col items-start gap-3">
        <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-semibold text-[#1A1626]">
          Play &amp; learn
        </span>

        <h2 className="text-lg font-bold text-white sm:text-xl">
          Put your knowledge to the test
        </h2>

        <p className="max-w-lg text-sm text-white/70">
          Make choices in HIVe: Chain of Choices and see how your decisions
          shape your story — and your health.
        </p>

        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            to="/play"
            className="rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
            style={{ backgroundColor: RED }}
          >
            Play the game
          </Link>

          <Link
            to="/play"
            className="rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Learn more
          </Link>
        </div>
      </div>

      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[#3A1420]">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="#F4B400"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-9 w-9"
        >
          <rect x="3" y="8" width="18" height="9" rx="4" />
          <path d="M7.5 12h3M9 10.5v3" />
          <circle cx="15.5" cy="11.5" r="0.8" fill="#F4B400" />
          <circle cx="17.5" cy="13.5" r="0.8" fill="#F4B400" />
        </svg>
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
      <h2 className="mb-4 text-sm font-bold tracking-wide text-[#2B1E1E]">
        SOURCES
      </h2>

      <div className="grid gap-3 sm:grid-cols-2">
        {sources.map((source) => (
          <a
            key={source.href}
            href={source.href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-w-0 items-center gap-2 rounded-full px-5 py-3 text-sm font-medium text-white underline decoration-white/60 underline-offset-2 transition hover:opacity-90"
            style={{ backgroundColor: RED }}
          >
            <LinkIcon />
            <span className="truncate">{source.label}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

function PublicLearnHIV() {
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
          headers: {
            Accept: "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(
            `Unable to load official posts. Server returned ${response.status}.`
          );
        }

        const data = await response.json();

        const receivedPosts = Array.isArray(data)
          ? data
          : Array.isArray(data.posts)
            ? data.posts
            : [];

        const publishedPosts = receivedPosts
          .filter(
            (post) =>
              String(post.status).toLowerCase() === "published" &&
              !post.deleted_at
          )
          .sort((a, b) => {
            const dateA = new Date(a.created_at || 0).getTime();
            const dateB = new Date(b.created_at || 0).getTime();
            return dateB - dateA;
          });

        if (isMounted) {
          setPosts(publishedPosts);

          if (publishedPosts.length > 0) {
            setActiveTopic(
              getSectionId(
                publishedPosts[0].section_key,
                publishedPosts[0].id
              )
            );
          }
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.message ||
              "Unable to load official posts. Please try again."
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
    <div className="m-0 flex min-h-screen w-full flex-col bg-[#FDF1EF] p-0 font-['Poppins',_sans-serif]">
      <main className="m-0 w-full flex-1 p-0">
        {/* HERO */}
        <section
          className="relative w-full overflow-hidden rounded-none px-4 py-9 sm:px-8 sm:py-12 lg:px-12 lg:py-14"
          style={{
            backgroundImage: `linear-gradient(135deg, #7A1620 0%, ${RED_DARK} 35%, ${RED} 65%, #D9584F 100%), url(${learnBg})`,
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

          <div className="relative z-10 mx-auto flex min-h-[300px] w-full max-w-5xl flex-col items-center justify-center gap-5 py-6 text-center sm:min-h-[360px] sm:gap-6 lg:min-h-[400px]">
            <span className="translate-y-6 rounded-full bg-white/15 px-5 py-2 text-sm font-medium text-white ring-1 ring-white/30 backdrop-blur-sm">
              HIV Information
            </span>

            <h1 className="max-w-4xl text-3xl font-extrabold leading-tight text-white sm:text-4xl md:text-5xl lg:text-[3.5rem]">
              Know the facts. Make informed choices
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
              Official HIV information and educational content published by
              HIVe administrators.
            </p>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              {heroPills.map((pill) => (
                <span
                  key={pill}
                  className="rounded-full border border-white/70 px-4 py-2.5 text-xs font-medium text-white sm:px-5 sm:text-sm"
                >
                  {pill}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* DATABASE-DRIVEN OFFICIAL POSTS */}
        <div className="mx-auto w-full max-w-7xl px-4 pb-0 pt-6 sm:px-8 sm:pt-8 lg:px-12">
          {loading && (
            <div className="rounded-2xl border border-[#F3D9D6] bg-white px-6 py-12 text-center">
              <div
                className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-[#F3D9D6] border-t-[#C72720]"
                role="status"
                aria-label="Loading official posts"
              />

              <p className="text-sm text-[#6B5B5B]">
                Loading official HIV information...
              </p>
            </div>
          )}

          {!loading && error && (
            <div className="rounded-2xl border border-red-200 bg-white px-6 py-10 text-center">
              <h2 className="text-lg font-bold text-[#2B1E1E]">
                Unable to load official posts
              </h2>

              <p className="mt-2 text-sm text-[#6B5B5B]">
                {error}
              </p>

              <button
                type="button"
                onClick={retryLoadingPosts}
                className="mt-5 rounded-full px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
                style={{ backgroundColor: RED }}
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && posts.length > 0 && (
            <>
              <nav
                aria-label="Official post sections"
                className="flex flex-wrap justify-center gap-3 sm:justify-start"
              >
                {topics.map((topic) => {
                  const isActive = topic.id === activeTopic;

                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => handleTopicClick(topic.id)}
                      aria-pressed={isActive}
                      className="rounded-full px-4 py-2.5 text-sm font-medium transition hover:-translate-y-0.5 sm:px-5"
                      style={
                        isActive
                          ? {
                              backgroundColor: RED,
                              color: "#fff",
                              fontWeight: 600,
                              boxShadow: "0 1px 2px rgba(0,0,0,0.08)",
                            }
                          : {
                              backgroundColor: "#fff",
                              color: "#3B2C2C",
                              border: "1px solid #E8C9C6",
                            }
                      }
                    >
                      {topic.label}
                    </button>
                  );
                })}
              </nav>

              <div className="mt-8 flex flex-col gap-10">
                {posts.map((post) => {
                  const sectionId = getSectionId(
                    post.section_key,
                    post.id
                  );

                  return (
                    <section key={post.id}>
                      <SectionHeader id={sectionId}>
                        {post.title}
                      </SectionHeader>

                      <OfficialPostCard post={post} />
                    </section>
                  );
                })}
              </div>
            </>
          )}

          {!loading && !error && posts.length === 0 && (
            <div className="rounded-2xl border border-[#F3D9D6] bg-white px-6 py-12 text-center">
              <h2 className="text-lg font-bold text-[#2B1E1E]">
                No official posts available yet
              </h2>

              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#6B5B5B]">
                Official HIV information will appear here after an administrator
                publishes a post.
              </p>
            </div>
          )}

          {/* Keep the clinic directory available to public visitors. */}
          <div className="mt-10">
            <SectionHeader id="find-a-clinic">
              Find a Clinic
            </SectionHeader>

            <FindClinicSection />
          </div>

          <div className="mt-10 flex flex-col gap-10">
            <PlayAndLearnSection />
            <SourcesSection />

            <p
              className="pb-2 text-center text-xs font-medium"
              style={{ color: RED }}
            >
              2026 HIVe: Crossroads — Gamified HIV Education Platform
            </p>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="m-0 mt-auto w-full shrink-0 bg-[#0f0f0f] p-0 text-[#d9d9d9]">
        <div className="m-0 w-full px-5 py-10 sm:px-8 sm:py-12 lg:px-12">
          <div className="mx-auto grid w-full max-w-[1600px] grid-cols-1 gap-10 lg:grid-cols-4 lg:gap-12">
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-white shadow-sm">
                  <img
                    src={logoBg}
                    alt="HIVe"
                    className="h-8 w-8 object-contain"
                  />
                </div>

                <span className="font-extrabold text-white">HIVe</span>
              </div>

              <p className="max-w-[320px] text-[0.9rem] leading-relaxed text-[#cfcfcf]">
                An HIV awareness and behavioral analytics platform powered by
                a mobile game and AI promoting education without stigma.
              </p>

              <div>
                <label
                  htmlFor="footer-feedback"
                  className="mb-2 block text-sm font-semibold text-[#bfbfbf]"
                >
                  Send your feedback here
                </label>

                <div className="flex items-center gap-3">
                  <input
                    id="footer-feedback"
                    placeholder="Share your feedback"
                    className="w-full min-w-0 rounded-full bg-[#222] px-4 py-3 text-sm text-[#ddd] placeholder:text-[#8a8a8a] focus:outline-none focus:ring-2 focus:ring-[#C72720]"
                  />

                  <button
                    type="button"
                    aria-label="Send feedback"
                    className="h-10 w-10 shrink-0 rounded-full bg-[#8a1b1b] shadow-md transition hover:bg-[#C72720]"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-white">
                    Platform
                  </h4>

                  <ul className="space-y-2 text-[0.95rem] text-[#9f9f9f]">
                    <li>
                      <Link to="/" className="transition-opacity hover:text-white hover:underline">
                        HOME
                      </Link>
                    </li>

                    <li>
                      <Link to="/public-community" className="transition-opacity hover:text-white hover:underline">
                        COMMUNITY
                      </Link>
                    </li>

                    <li>
                      <Link to="/play" className="transition-opacity hover:text-white hover:underline">
                        PLAY GAME
                      </Link>
                    </li>

                    <li>
                      <Link to="/learn" className="transition-opacity hover:text-white hover:underline">
                        LEARN HIV
                      </Link>
                    </li>

                    <li>
                      <Link to="/clinics" className="transition-opacity hover:text-white hover:underline">
                        CLINIC DIRECTORY
                      </Link>
                    </li>
                  </ul>
                </div>

                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-white">
                    Resources
                  </h4>

                  <ul className="space-y-2 text-[0.95rem] text-[#9f9f9f]">
                    <li className="opacity-60">FAQ</li>
                    <li className="opacity-60">Data Transparency</li>
                    <li className="opacity-60">Accessibility</li>
                  </ul>
                </div>

                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-white">
                    Legal
                  </h4>

                  <ul className="space-y-2 text-[0.95rem] text-[#9f9f9f]">
                    <li className="opacity-60">Privacy Policy</li>
                    <li className="opacity-60">Terms of Service</li>
                    <li className="opacity-60">Contact</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="m-0 w-full border-t border-[#232323] bg-[#0b0b0b] px-5 py-4 text-sm text-[#7f7f7f] sm:px-8 lg:px-12">
          <div className="mx-auto w-full max-w-[1600px]">
            © 2026 HIVe. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default PublicLearnHIV;
