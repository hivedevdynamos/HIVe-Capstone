
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

import gameCharacter from "../../assets/character1.png";
import newLogo from "../../assets/new_logo.png";

// Routes
const CLINICS_PATH = "/clinics";
const FEED_PATH = "/community";
const LEARN_PATH = "/learn";

// API
const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
const COMMUNITY_POSTS_URL = `${API_BASE}/public_hive/community-posts/`;

// HIVe color palette
const COLORS = {
  dark: "#481706",
  brown: "#5F2609",
  red: "#B2200F",
  orange: "#CA571F",
  amber: "#E28D26",
  gold: "#EFAD32",
  yellow: "#F7CA60",
  cream: "#EFD8A5",
};

// Information cards
const infoCards = [
  {
    number: "01",
    title: "Know Your Status",
    text: "Regular HIV testing is an important step in prevention. Find a testing center and take charge of your health.",
    linkLabel: "Find a Clinic",
    to: CLINICS_PATH,
    icon: (
      <>
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
        <path d="M9 12l2 2 4-4" />
      </>
    ),
  },
  {
    number: "02",
    title: "Join the Conversation",
    text: "Connect with others, share experiences, ask questions, and help create a supportive community.",
    linkLabel: "Visit Community",
    to: FEED_PATH,
    icon: (
      <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
    ),
  },
  {
    number: "03",
    title: "Learn About HIV",
    text: "Explore reliable information about HIV, including prevention, testing, treatment, and living well.",
    linkLabel: "Start Learning",
    to: LEARN_PATH,
    icon: (
      <>
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
        <path d="M8 7h8M8 11h8" />
      </>
    ),
  },
];

// Community category styles
const categoryStyles = {
  Awareness: "bg-[#F7CA60] text-[#481706]",
  Prevention: "bg-[#E28D26] text-[#481706]",
  Support: "bg-[#5F2609] text-white",
  Testing: "bg-[#CA571F] text-white",
  General: "bg-[#EFD8A5] text-[#481706]",
  Others: "bg-[#B2200F] text-white",
};

// Icons
const ArrowIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="17"
    height="17"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);

const HeartIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="15"
    height="15"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
  </svg>
);

const CommentIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="15"
    height="15"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
  </svg>
);

const RibbonIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="25"
    height="25"
    fill="none"
    stroke="#B2200F"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3a4 4 0 0 0-4 4c0 3 4 6 4 6s4-3 4-6a4 4 0 0 0-4-4Z" />
    <path d="M10 12 6 21" />
    <path d="M14 12l4 9" />
  </svg>
);

// Decorative circles
function CircleRow({ count = 17, className = "" }) {
  return (
    <div
      className={`flex items-center justify-between gap-3 overflow-hidden px-4 sm:px-8 ${className}`}
      aria-hidden="true"
    >
      {Array.from({ length: count }).map((_, index) => (
        <span
          key={index}
          className="h-5 w-5 shrink-0 rounded-full border border-[#CA571F]/40 bg-[#F7CA60] shadow-sm sm:h-6 sm:w-6"
        />
      ))}
    </div>
  );
}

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
    <main className="w-full overflow-hidden bg-[#EFD8A5]/20 text-[#481706]">

      {/* HERO SECTION */}
      <section className="relative isolate min-h-[480px] overflow-hidden bg-[#EFD8A5] sm:min-h-[520px]">

        <div className="pointer-events-none absolute -right-24 -top-28 h-[360px] w-[360px] rounded-full border-[35px] border-[#F7CA60]/40" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 h-[300px] w-[300px] rounded-full bg-[#EFAD32]/20" />

        <div className="relative z-10 mx-auto flex min-h-[480px] max-w-7xl items-center px-6 py-16 sm:min-h-[520px] sm:px-10 lg:px-16">

          <div className="max-w-2xl text-center sm:text-left">

            <span className="inline-flex items-center gap-2 rounded-full border border-[#CA571F]/30 bg-white/50 px-4 py-2 text-xs font-bold uppercase tracking-[0.15em] text-[#B2200F]">
              <span className="h-2 w-2 rounded-full bg-[#B2200F]" />
              HIV Education &amp; Awareness
            </span>

            <h1 className="mt-7 text-4xl font-extrabold leading-tight tracking-tight text-[#481706] sm:text-5xl lg:text-6xl">
              Welcome to
              <span className="block text-[#B2200F]">HIVe.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#5F2609] sm:mx-0 sm:text-base">
              A safe and supportive space for HIV education, awareness, and
              prevention. Together, we can break stigma, share knowledge, and
              build a more informed community.
            </p>

            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">

              <Link
                to={LEARN_PATH}
                className="inline-flex items-center justify-center gap-3 rounded-xl bg-[#B2200F] px-8 py-3.5 text-sm font-bold text-white shadow-[0_5px_0_#481706] transition duration-200 hover:-translate-y-1 hover:bg-[#CA571F] hover:shadow-[0_7px_0_#481706] active:translate-y-1 active:shadow-none"
              >
                Explore HIVe
                <ArrowIcon />
              </Link>

              <Link
                to={FEED_PATH}
                className="inline-flex items-center justify-center rounded-xl border-2 border-[#5F2609] bg-white/40 px-8 py-3.5 text-sm font-bold text-[#5F2609] transition hover:bg-white"
              >
                Visit Community
              </Link>

            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-5 text-xs font-semibold text-[#5F2609] sm:justify-start">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#B2200F]" />
                Education
              </span>

              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#CA571F]" />
                Awareness
              </span>

              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#E28D26]" />
                Support
              </span>
            </div>

          </div>

          {/* GAME CHARACTER */}
          <img
            src={gameCharacter}
            alt="HIVe game character"
            className="pointer-events-none absolute bottom-0 right-0 z-0 hidden h-[90%] max-w-[43%] object-contain object-bottom sm:block lg:h-full"
          />

        </div>
      </section>

      {/* DECORATIVE DIVIDER */}
      <div className="bg-[#481706] py-3">
        <CircleRow count={17} />
      </div>

      {/* INFORMATION SECTION */}
      <section className="bg-[#EFD8A5]/20 px-6 py-20 sm:px-10">

        <div className="mx-auto max-w-7xl">

          <div className="mx-auto mb-12 max-w-2xl text-center">

            <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#CA571F]">
              Discover HIVe
            </span>

            <h2 className="mt-3 text-3xl font-extrabold text-[#481706] sm:text-4xl">
              Knowledge starts here.
            </h2>

            <p className="mt-4 text-sm leading-7 text-[#5F2609]/80 sm:text-base">
              Explore helpful resources and discover ways to become more
              informed, connected, and empowered.
            </p>

          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">

            {infoCards.map((item) => (
              <article
                key={item.title}
                className="group relative flex min-h-[320px] flex-col overflow-hidden rounded-2xl border border-[#E28D26]/40 bg-white p-7 shadow-[0_8px_25px_rgba(72,23,6,0.07)] transition duration-300 hover:-translate-y-2 hover:shadow-[0_15px_30px_rgba(72,23,6,0.13)]"
              >

                <div className="absolute right-5 top-4 text-4xl font-black text-[#EFD8A5]/70">
                  {item.number}
                </div>

                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F7CA60]/40 text-[#B2200F] transition group-hover:bg-[#F7CA60]">

                  <svg
                    viewBox="0 0 24 24"
                    width="29"
                    height="29"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    {item.icon}
                  </svg>

                </div>

                <h3 className="mt-6 text-xl font-extrabold text-[#481706]">
                  {item.title}
                </h3>

                <p className="mt-3 flex-1 text-sm leading-7 text-[#5F2609]/80">
                  {item.text}
                </p>

                <Link
                  to={item.to}
                  className="mt-7 inline-flex w-fit items-center gap-2 text-sm font-extrabold text-[#B2200F] transition group-hover:gap-4"
                >
                  {item.linkLabel}
                  <ArrowIcon />
                </Link>

                <div className="absolute bottom-0 left-0 h-1 w-full origin-left scale-x-0 bg-[#CA571F] transition-transform duration-300 group-hover:scale-x-100" />

              </article>
            ))}

          </div>
        </div>
      </section>

      {/* COMMUNITY POSTS SECTION */}
      <section className="relative overflow-hidden bg-[#481706] px-6 py-20 sm:px-10">

        <div className="pointer-events-none absolute -right-32 top-0 h-96 w-96 rounded-full border-[45px] border-white/[0.04]" />
        <div className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-[#CA571F]/10" />

        <div className="relative z-10 mx-auto max-w-7xl">

          <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">

            <div className="max-w-xl">

              <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#F7CA60]">
                Community voices
              </span>

              <h2 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">
                Share. Connect. Support.
              </h2>

              <p className="mt-4 text-sm leading-7 text-[#EFD8A5]/80 sm:text-base">
                Every voice matters. Discover conversations and experiences
                shared by members of the HIVe community.
              </p>

            </div>

            <Link
              to={FEED_PATH}
              className="inline-flex w-fit items-center gap-3 rounded-xl bg-[#F7CA60] px-6 py-3 font-extrabold text-[#481706] shadow-[0_4px_0_#CA571F] transition hover:-translate-y-1 hover:bg-[#EFAD32] hover:shadow-[0_6px_0_#CA571F]"
            >
              Explore Community
              <ArrowIcon />
            </Link>

          </div>

          {/* Latest posts */}
          {latestPosts.length === 0 ? (

            <div className="rounded-2xl border border-[#EFD8A5]/20 bg-white/5 px-6 py-14 text-center">

              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F7CA60]/15 text-[#F7CA60]">
                <CommentIcon />
              </div>

              <h3 className="mt-5 text-lg font-bold text-white">
                No community posts yet
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#EFD8A5]/70">
                Community posts will appear here when members start sharing
                their experiences.
              </p>

              <Link
                to={FEED_PATH}
                className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#F7CA60] hover:text-white"
              >
                Visit the Community
                <ArrowIcon />
              </Link>

            </div>

          ) : (

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

              {latestPosts.map((post) => {
                const categoryClass =
                  categoryStyles[post.category] || categoryStyles.Others;

                return (
                  <Link
                    key={post.id}
                    to={FEED_PATH}
                    className="group relative flex min-h-[190px] flex-col rounded-2xl border border-[#EFD8A5]/20 bg-[#FFF9EC] p-6 shadow-lg transition duration-300 hover:-translate-y-1 hover:border-[#F7CA60] hover:shadow-[0_15px_30px_rgba(0,0,0,0.2)]"
                  >

                    <div className="flex items-center justify-between gap-3">

                      <span className={`rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide ${categoryClass}`}>
                        {post.category || "Others"}
                      </span>

                      <RibbonIcon />

                    </div>

                    <h3 className="mt-4 line-clamp-1 text-lg font-extrabold text-[#481706] transition group-hover:text-[#B2200F]">
                      {post.title}
                    </h3>

                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#5F2609]/80">
                      {post.content}
                    </p>

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[#EFD8A5] pt-4">

                      <span className="truncate text-xs font-semibold text-[#5F2609]/70">
                        By {post.author_display || "Community Member"}
                      </span>

                      <div className="flex items-center gap-4 text-xs font-semibold text-[#5F2609]/70">

                        <span className="flex items-center gap-1.5">
                          <HeartIcon />
                          {post.likes_count ?? 0}
                        </span>

                        <span className="flex items-center gap-1.5">
                          <CommentIcon />
                          {post.comments_count ?? 0}
                        </span>

                      </div>
                    </div>

                  </Link>
                );
              })}

            </div>
          )}

        </div>

        {/* GAME CHARACTER */}
        <img
          src={gameCharacter}
          alt="HIVe game character"
          className="pointer-events-none absolute bottom-0 right-0 hidden h-[280px] w-auto max-w-[25%] object-contain object-bottom opacity-20 lg:block"
        />

      </section>

      {/* DECORATIVE DIVIDER */}
      <div className="bg-[#EFD8A5] py-4">
        <CircleRow count={17} />
      </div>

      {/* FOOTER */}
      <footer className="w-full bg-[#2D1005] text-[#EFD8A5]">

        <div className="mx-auto max-w-7xl px-6 py-14 sm:px-10">

          <div className="grid grid-cols-1 gap-12 lg:grid-cols-4">

            {/* BRAND */}
            <div className="lg:col-span-1">

              <div className="flex items-center gap-3">

                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFD8A5]">
                  <img
                    src={newLogo}
                    alt="HIVe logo"
                    className="h-11 w-11 object-contain"
                  />
                </div>

                <div>
                  <h3 className="text-2xl font-extrabold text-white">
                    HIVe
                  </h3>

                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#F7CA60]">
                    Learn. Understand. Support.
                  </p>
                </div>

              </div>

              <p className="mt-6 max-w-sm text-sm leading-7 text-[#EFD8A5]/70">
                An HIV awareness and behavioral analytics platform powered by
                a mobile game and AI, promoting education without stigma.
              </p>

            </div>

            {/* PLATFORM */}
            <div>

              <h4 className="mb-5 text-sm font-extrabold uppercase tracking-wider text-[#F7CA60]">
                Platform
              </h4>

              <ul className="space-y-3 text-sm text-[#EFD8A5]/75">

                <li>
                  <Link to="/" className="transition hover:text-white">
                    Home
                  </Link>
                </li>

                <li>
                  <Link to={FEED_PATH} className="transition hover:text-white">
                    Community
                  </Link>
                </li>

                <li>
                  <Link to="/play" className="transition hover:text-white">
                    Play Game
                  </Link>
                </li>

                <li>
                  <Link to={LEARN_PATH} className="transition hover:text-white">
                    Learn HIV
                  </Link>
                </li>

                <li>
                  <Link to={CLINICS_PATH} className="transition hover:text-white">
                    Clinic Directory
                  </Link>
                </li>

              </ul>
            </div>

            {/* RESOURCES */}
            <div>

              <h4 className="mb-5 text-sm font-extrabold uppercase tracking-wider text-[#F7CA60]">
                Resources
              </h4>

              <ul className="space-y-3 text-sm text-[#EFD8A5]/50">
                <li>FAQ</li>
                <li>Data Transparency</li>
                <li>Accessibility</li>
              </ul>

            </div>

            {/* LEGAL */}
            <div>

              <h4 className="mb-5 text-sm font-extrabold uppercase tracking-wider text-[#F7CA60]">
                Legal
              </h4>

              <ul className="space-y-3 text-sm text-[#EFD8A5]/50">
                <li>Privacy Policy</li>
                <li>Terms of Service</li>
                <li>Contact</li>
              </ul>

            </div>

          </div>

          {/* COPYRIGHT */}
          <div className="mt-14 flex flex-col gap-3 border-t border-[#EFD8A5]/15 pt-6 text-xs text-[#EFD8A5]/50 sm:flex-row sm:items-center sm:justify-between">

            <p>© 2026 HIVe. All rights reserved.</p>

            <p className="font-semibold tracking-wide text-[#F7CA60]/70">
              Education • Awareness • Prevention
            </p>

          </div>

        </div>
      </footer>

    </main>
  );
}

export default CommunityHome;
