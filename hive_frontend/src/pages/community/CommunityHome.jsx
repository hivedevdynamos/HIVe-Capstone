
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

import heroCharacter from "../../assets/6th sec char.png";
import latestCharacter from "../../assets/4thsec char.png";
import logoBg from "../../assets/logo-x bg.png";

// Adjust these to match the routes in your App.jsx.
const CLINICS_PATH = "/clinics";
const FEED_PATH = "/community";
const LEARN_PATH = "/learn";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
const COMMUNITY_POSTS_URL = `${API_BASE}/public_hive/community-posts/`;

const infoCards = [
  {
    title: "Know Your Status",
    text: "Regular HIV testing is key to prevention. Find a testing center near you.",
    linkLabel: "Find a Clinic →",
    to: CLINICS_PATH,
    card: "bg-[#fde8ec] border-[#a3206b]",
    iconColor: "text-[#e11d48]",
    icon: (
      <>
        <path d="M19.7 14a6.9 6.9 0 0 0 .3-2V5l-8-3-3.2 1.2" />
        <path d="m2 2 20 20" />
        <path d="M4.7 4.7 4 5v7c0 6 8 10 8 10a20.3 20.3 0 0 0 5.62-4.38" />
      </>
    ),
  },
  {
    title: "Join the Conversation",
    text: "Share experiences, ask questions, and support others in our community feed.",
    linkLabel: "Go to Feed →",
    to: FEED_PATH,
    card: "bg-[#fdf4fb] border-[#f59cf0]",
    iconColor: "text-[#f472b6]",
    icon: <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />,
  },
  {
    title: "Learn About HIV",
    text: "Access verified information about HIV prevention, treatment, and living well.",
    linkLabel: "Read More →",
    to: LEARN_PATH,
    card: "bg-[#fdf3e3] border-[#fbd98c]",
    iconColor: "text-[#f59e0b]",
    icon: (
      <>
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </>
    ),
  },
];

// Category colors for the community post cards.
const categoryStyles = {
  Awareness: {
    pill: "bg-[#f4a0a0] text-[#b32525]",
    avatar: "bg-[#e57f7f]",
  },
  Prevention: {
    pill: "bg-[#2f7a43] text-white",
    avatar: "bg-[#b9e3c1]",
  },
  Support: {
    pill: "bg-[#1d4ed8] text-white",
    avatar: "bg-[#a9bdf7]",
  },
  Testing: {
    pill: "bg-[#f0a060] text-white",
    avatar: "bg-[#f0c9a0]",
  },
  General: {
    pill: "bg-[#d97706] text-white",
    avatar: "bg-[#f5d48a]",
  },
  Others: {
    pill: "bg-[#7c3aed] text-white",
    avatar: "bg-[#cdbaf7]",
  },
};

// Staggered offsets for the community cards on desktop.
const cardOffsets = [
  "md:ml-[4%]",
  "md:ml-[13.5%]",
  "md:ml-[6.5%]",
  "md:ml-[1.6%]",
];

function CircleRow({ count = 17, className = "" }) {
  return (
    <div
      className={`flex items-center justify-between gap-2 overflow-hidden px-4 sm:px-8 lg:px-12 ${className}`}
      aria-hidden="true"
    >
      {Array.from({ length: count }).map((_, index) => (
        <span
          key={index}
          className="h-8 w-8 shrink-0 rounded-full border border-[#2b2b2b] bg-[#f4c3c3] shadow-[0_6px_5px_rgba(0,0,0,0.28)] sm:h-9 sm:w-9"
        />
      ))}
    </div>
  );
}

const HeartIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="12"
    height="12"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
  </svg>
);

const CommentIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="12"
    height="12"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
  </svg>
);

const RibbonIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="none"
    stroke="#f0506e"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3a4 4 0 0 0-4 4c0 3 4 6 4 6s4-3 4-6a4 4 0 0 0-4-4Z" />
    <path d="M10 12 6 21" />
    <path d="M14 12l4 9" />
  </svg>
);

function CommunityHome() {
  const [latestPosts, setLatestPosts] = useState([]);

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
      }
    };

    fetchLatestPosts();
  }, []);

  return (
    <div className="w-full bg-[#fff7f7]">
      {/* HERO SECTION */}
      <section className="relative min-h-[240px] overflow-hidden border-b-2 border-l border-t border-[#e5a3a3] border-t-[#d9534f] bg-[#fff3f3]">
        <span className="absolute left-[6%] top-6 inline-flex items-center gap-2 rounded-full bg-[#fcd5d9] px-3 py-1 text-[10px] font-semibold text-[#c81e3a]">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            width="12"
            height="12"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 21s-7-4.35-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.65-7 10-7 10Z" />
          </svg>
          HIV Awareness &amp; Community
        </span>

        <div className="relative z-10 mx-auto flex max-w-[760px] flex-col items-center px-6 pb-8 pt-8 text-center">
          <h1 className="text-4xl font-semibold text-[#1a1a1a] sm:text-5xl">
            Welcome to <span className="font-bold text-[#e11d1d]">Hive</span>
            <span className="text-[10px] text-[#1a1a1a]">.</span>
          </h1>

          <p className="mt-8 max-w-[520px] text-xs leading-relaxed text-[#8b2d2d] sm:text-[13px]">
            A safe, supportive community dedicated to HIV education, awareness,
            and prevention. Together, we can break stigma and build
            understanding.
          </p>

          <Link
            to={LEARN_PATH}
            className="mt-9 inline-flex items-center gap-2 rounded-xl bg-[#c24545] px-9 py-3 text-lg font-black uppercase tracking-wide text-white shadow-[0_4px_0_rgba(0,0,0,0.2)] transition hover:bg-[#ad3a3a]"
            style={{ textShadow: "2px 2px 0 rgba(0,0,0,0.45)" }}
          >
            Learn More
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        <img
          src={heroCharacter}
          alt="HIVe mascot waving"
          className="pointer-events-none absolute bottom-0 right-0 hidden h-[125%] w-auto max-w-[40%] object-contain object-bottom sm:block"
        />
      </section>

      {/* CIRCLES AND INFORMATION CARDS */}
      <section className="pb-8 pt-8">
        <CircleRow />

        <div className="mx-auto mt-10 grid max-w-[900px] grid-cols-1 gap-8 px-6 md:grid-cols-3">
          {infoCards.map((item) => (
            <article
              key={item.title}
              className={`relative flex min-h-[280px] flex-col items-center border-2 px-6 pb-4 pt-9 text-center shadow-[0_3px_6px_rgba(0,0,0,0.12)] ${item.card}`}
            >
              <span
                className="absolute left-1/2 top-0 h-0 w-0 -translate-x-1/2 border-x-[31px] border-t-[20px] border-x-transparent border-t-[#c47a2b]"
                aria-hidden="true"
              />

              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                width="26"
                height="26"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={item.iconColor}
                aria-hidden="true"
              >
                {item.icon}
              </svg>

              <h3 className="mt-3 text-lg font-bold text-[#111]">
                {item.title}
              </h3>

              <p className="mt-6 text-[15px] leading-relaxed text-[#222]">
                {item.text}
              </p>

              <Link
                to={item.to}
                className="mt-auto pt-6 text-[11px] font-extrabold text-[#e11d1d] hover:underline"
              >
                {item.linkLabel}
              </Link>
            </article>
          ))}
        </div>

        <CircleRow className="mt-10" />
      </section>

      {/* SHARE YOUR EXPERIENCE */}
      <section
        className="relative min-h-[540px] overflow-hidden border-t border-[#2b4a6e] pb-8 pt-[88px]"
        style={{
          backgroundColor: "#4f86bf",
          backgroundImage:
            "repeating-linear-gradient(90deg, rgba(0,0,0,0.14) 0, rgba(0,0,0,0.14) 3px, transparent 3px, transparent 190px)",
        }}
      >
        <span className="absolute left-[8%] top-3 z-20 w-[300px] max-w-[80%] rounded-2xl bg-[#c81e1e] py-2.5 text-center text-sm font-black uppercase tracking-wide text-white shadow-[0_4px_0_rgba(0,0,0,0.4)] md:left-[37%] md:w-[340px]">
          Share your experience!
        </span>

        {/* Dotted curve */}
        <svg
          className="pointer-events-none absolute left-[calc(37%+330px)] top-[30px] z-20 hidden h-[60px] w-[130px] lg:block"
          viewBox="0 0 130 60"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M0 8 C 40 6, 90 16, 124 50"
            stroke="#c81e1e"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray="0 22"
          />
        </svg>

        {/* Decorative pole */}
        <div
          className="pointer-events-none absolute bottom-0 left-[79%] top-0 z-10 hidden w-[14px] border-x-2 border-[#2b2b2b] bg-[#fde8e8] md:block"
          aria-hidden="true"
        />

        {/* Latest community posts */}
        <div className="relative z-20 flex flex-col gap-6 px-4 md:px-0">
          {latestPosts.length === 0 ? (
            <div className="mx-auto w-full max-w-[520px] rounded-xl border border-[#2b2b2b] bg-white px-5 py-6 text-center text-sm text-[#6b6b6b] shadow-[3px_3px_0_#111] md:ml-[4%] md:mr-0">
              No posts yet. Be the first to share your experience with the
              community.
            </div>
          ) : (
            latestPosts.map((post, index) => {
              const style =
                categoryStyles[post.category] || categoryStyles.Others;

              return (
                <Link
                  key={post.id}
                  to={FEED_PATH}
                  className={`relative block w-full rounded-xl border border-[#2b2b2b] bg-white py-2.5 pl-12 pr-10 shadow-[3px_3px_0_#111] transition hover:-translate-y-0.5 md:w-[60%] ${
                    cardOffsets[index % cardOffsets.length]
                  }`}
                >
                  <span
                    className={`absolute -left-3 top-1/2 h-9 w-9 -translate-y-1/2 rounded-full ${style.avatar}`}
                    aria-hidden="true"
                  />

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`shrink-0 rounded-full px-3 py-0.5 text-[10px] font-bold ${style.pill}`}
                      >
                        {post.category}
                      </span>

                      <span className="truncate text-[10px] font-semibold text-[#9f2f2f]">
                        by: {post.author_display || "Community Member"}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-3 text-[10px] text-[#444]">
                      <span className="flex items-center gap-1">
                        <HeartIcon />
                        {post.likes_count ?? 0}
                      </span>

                      <span className="flex items-center gap-1">
                        <CommentIcon />
                        {post.comments_count ?? 0}
                      </span>
                    </div>
                  </div>

                  <p className="mt-1 truncate text-[10px] font-semibold text-[#a63a3a]">
                    {post.title}
                  </p>

                  <p className="truncate text-[10px] font-bold text-[#1a1a1a]">
                    {post.content}
                  </p>

                  <span className="absolute -bottom-2 right-3">
                    <RibbonIcon />
                  </span>
                </Link>
              );
            })
          )}
        </div>

        <img
          src={latestCharacter}
          alt="HIVe mascot carrying groceries"
          className="pointer-events-none absolute bottom-0 right-0 z-10 hidden h-full w-auto max-w-[30%] object-contain object-bottom md:block"
        />
      </section>

      {/* BOTTOM CIRCLES */}
      <div className="border-t-2 border-[#555]/70 bg-[#fff7f7] py-3">
        <CircleRow count={16} />
      </div>

      {/* FOOTER */}
      <footer className="w-full bg-[#0f0f0f] text-[#d9d9d9]">
        <div className="mx-auto w-full max-w-[1600px] px-6 py-12 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-4">
            {/* Brand and feedback */}
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-white shadow-sm">
                  <img
                    src={logoBg}
                    alt="HIVe logo"
                    className="h-8 w-8 object-contain"
                  />
                </div>

                <span className="font-extrabold text-white">HIVe</span>
              </div>

              <p className="max-w-[320px] text-[0.9rem] leading-relaxed text-[#cfcfcf]">
                An HIV awareness and behavioral analytics platform powered by
                a mobile game and AI, promoting education without stigma.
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
                    type="text"
                    placeholder="Share your thoughts..."
                    className="w-full rounded-full bg-[#222] px-4 py-3 text-sm text-[#ddd] placeholder:text-[#8a8a8a] focus:outline-none focus:ring-2 focus:ring-[#c24545]"
                  />

                  <button
                    type="button"
                    aria-label="Send feedback"
                    title="Send feedback"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#8a1b1b] text-white shadow-md transition hover:bg-[#a72a2a]"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m22 2-7 20-4-9-9-4Z" />
                      <path d="M22 2 11 13" />
                    </svg>
                  </button>
                </div>

                <p className="mt-2 text-xs text-[#888]">
                  Feedback submission is not connected yet.
                </p>
              </div>
            </div>

            {/* Footer navigation */}
            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-white">
                    Platform
                  </h4>

                  <ul className="space-y-2 text-[0.95rem] text-[#9f9f9f]">
                    <li>
                      <Link
                        to="/"
                        className="transition-colors hover:text-white hover:underline"
                      >
                        HOME
                      </Link>
                    </li>

                    <li>
                      <Link
                        to={FEED_PATH}
                        className="transition-colors hover:text-white hover:underline"
                      >
                        COMMUNITY
                      </Link>
                    </li>

                    <li>
                      <Link
                        to="/play"
                        className="transition-colors hover:text-white hover:underline"
                      >
                        PLAY GAME
                      </Link>
                    </li>

                    <li>
                      <Link
                        to={LEARN_PATH}
                        className="transition-colors hover:text-white hover:underline"
                      >
                        LEARN HIV
                      </Link>
                    </li>

                    <li>
                      <Link
                        to={CLINICS_PATH}
                        className="transition-colors hover:text-white hover:underline"
                      >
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

        {/* Copyright */}
        <div className="border-t border-[#232323] bg-[#0b0b0b] py-4">
          <div className="mx-auto w-full max-w-[1600px] px-6 text-sm text-[#7f7f7f] sm:px-8 lg:px-12">
            © 2026 HIVe. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default CommunityHome;
