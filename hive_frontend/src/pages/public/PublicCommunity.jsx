
import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import axios from "axios";

import communityHero from "../../assets/pub-com 1st.png";
import logoBg from "../../assets/logo-x bg.png";
import doctorImage from "../../assets/Com-doc char.png";
import dohPublicService from "../../services/public/dohPublicService.js";

const dohEmail = "contactus@doh.gov.ph";

const requestDataHref = `mailto:${dohEmail}?subject=${encodeURIComponent(
  "Request Data from DOH (email only)"
)}&body=${encodeURIComponent(
  "Hello DOH,\n\nPlease provide the latest HIV/AIDS data for the community dashboard.\n\nThank you."
)}`;

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
const COMMUNITY_POSTS_URL = `${API_BASE}/public_hive/community-posts/`;

const postCategories = [
  "Awareness",
  "Prevention",
  "Support",
  "Testing",
  "General",
  "Others",
];

const filterOptions = ["All", ...postCategories];

const categoryStyles = {
  Awareness: {
    card: "bg-[#fff1f1]",
    badge: "bg-[#fca5a5] text-[#9f1d1d]",
    avatar: "bg-[#c81e1e]",
  },
  Prevention: {
    card: "bg-[#dcfce7]",
    badge: "bg-[#2f6b3a] text-white",
    avatar: "bg-[#22c55e]",
  },
  Support: {
    card: "bg-[#c7d7fe]",
    badge: "bg-[#1d4ed8] text-white",
    avatar: "bg-[#6b8cf5]",
  },
  Testing: {
    card: "bg-[#fde3cc]",
    badge: "bg-[#fb923c] text-white",
    avatar: "bg-[#fb923c]",
  },
  General: {
    card: "bg-[#fef3c7]",
    badge: "bg-[#d97706] text-white",
    avatar: "bg-[#f5b942]",
  },
  Others: {
    card: "bg-[#ede9fe]",
    badge: "bg-[#7c3aed] text-white",
    avatar: "bg-[#a78bfa]",
  },
};

const newsItems = [
  {
    id: 1,
    emoji: "🧪",
    gradient: "from-sky-300 to-sky-500",
    title: "DOH - HIV is an 'evolving' PH epidemic",
    date: "Dec 9, 2025",
    snippet:
      "Learn more about HIV awareness, public health information, and prevention.",
    to: "/learn",
  },
  {
    id: 2,
    emoji: "📰",
    gradient: "from-rose-300 to-rose-500",
    title: "Important things you need to know about HIV",
    date: "HIV Education",
    snippet:
      "Understand HIV transmission, prevention, and the importance of testing.",
    to: "/learn",
  },
];

const defaultPreventionNote = {
  title: "HIV PREVENTION NOTE",
  message: "Knowledge protects. Make informed decisions about your health.",
  tips: [
    "Use condoms correctly and consistently to reduce HIV transmission risk.",
    "PrEP can help prevent HIV when taken as prescribed.",
    "HIV testing helps you know your status.",
    "HIV is not transmitted through hugging or sharing food.",
  ],
  footer: "Learn more from qualified healthcare professionals.",
};

const formatDateLabel = (dateValue) => {
  if (!dateValue) return "";

  const parsedDate = new Date(dateValue);
  if (Number.isNaN(parsedDate.getTime())) return dateValue;

  return parsedDate.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const buildTicks = (maxValue) => {
  const scaledMax = Math.max(500, Math.ceil(maxValue / 500) * 500);
  const step = scaledMax / 5;

  return [5, 4, 3, 2, 1, 0].map((multiplier) => step * multiplier);
};

function timeAgo(dateString) {
  if (!dateString) return "";

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) return "";

  const diff = Math.max(0, Date.now() - date.getTime());
  const minutes = Math.floor(diff / 60000);

  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);

  if (days < 30) {
    return days === 1 ? "a day ago" : `${days} days ago`;
  }

  return date.toLocaleDateString();
}

const HeartIcon = ({ filled = false }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="14"
    height="14"
    fill={filled ? "currentColor" : "none"}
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
    width="14"
    height="14"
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

function PublicCommunity() {
  const [ageGroupData, setAgeGroupData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Community feed states
  const [posts, setPosts] = useState([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [postsError, setPostsError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");

  useEffect(() => {
    document.title = "Public Community | HIVe";
  }, []);

  // Load the latest approved DOH age-group dataset.
  useEffect(() => {
    let isMounted = true;

    const loadAgeGroupData = async () => {
      setIsLoading(true);
      setLoadError("");

      try {
        const response = await dohPublicService.getLatestAgeGroupData();

        if (!isMounted) return;

        setAgeGroupData(response.data);
      } catch (error) {
        if (!isMounted) return;

        setAgeGroupData(null);
        setLoadError(
          error.response?.status === 404
            ? "No published DOH dataset is available yet."
            : "Unable to load the latest approved DOH dataset."
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadAgeGroupData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch community posts and automatically refresh the public feed.
  useEffect(() => {
    let isMounted = true;
    let isFirstLoad = true;
    let requestInProgress = false;

    const fetchPosts = async () => {
      if (!API_BASE) {
        if (isMounted) {
          setPostsError(
            "The backend URL is not configured. Please check VITE_API_BASE_URL."
          );
          setIsLoadingPosts(false);
        }

        return;
      }

      if (requestInProgress) return;

      requestInProgress = true;

      if (isFirstLoad && isMounted) {
        setIsLoadingPosts(true);
      }

      try {
        const response = await axios.get(COMMUNITY_POSTS_URL, {
          withCredentials: true,
        });

        if (!isMounted) return;

        const receivedPosts = Array.isArray(response.data?.posts)
          ? response.data.posts
          : [];

        setPosts(receivedPosts);
        setPostsError("");
      } catch (error) {
        if (!isMounted) return;

        console.error("Failed to load public community posts:", error);

        if (
          error.response?.status === 401 ||
          error.response?.status === 403
        ) {
          setPostsError(
            "The community feed is not publicly accessible yet. Please check the backend permissions for viewing posts."
          );
        } else {
          setPostsError(
            "Unable to load community posts. Please check your connection and try again."
          );
        }
      } finally {
        requestInProgress = false;

        if (isMounted) {
          setIsLoadingPosts(false);
        }

        isFirstLoad = false;
      }
    };

    fetchPosts();

    // Refresh every 15 seconds so new posts appear without a page reload.
    const refreshInterval = window.setInterval(fetchPosts, 15000);

    return () => {
      isMounted = false;
      window.clearInterval(refreshInterval);
    };
  }, []);

  const filteredPosts = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return posts.filter((post) => {
      const matchesSearch =
        !search ||
        [
          post.title,
          post.content,
          post.category,
          post.author_display,
          post.author_name,
        ].some((value) =>
          String(value || "").toLowerCase().includes(search)
        );

      const matchesCategory =
        filterCategory === "All" || post.category === filterCategory;

      return matchesSearch && matchesCategory;
    });
  }, [posts, searchTerm, filterCategory]);

  // Opens the existing login modal managed by PublicNavbar.jsx.
  const handleJoinCommunity = () => {
    window.dispatchEvent(new Event("hive:open-public-login"));
  };

  const graphBars = ageGroupData?.rows ?? [];

  const chartMax = Math.max(
    500,
    ...graphBars.map((bar) =>
      Math.max(bar.per_ag_female || 0, bar.per_ag_male || 0)
    )
  );

  const tickValues = buildTicks(chartMax);

  const chartTitle =
    ageGroupData?.case_ag_title ??
    "Age Group and Sex Distribution of HIV/AIDS cases";

  const chartDateRange =
    ageGroupData?.case_ag_start_date && ageGroupData?.case_ag_end_date
      ? `${formatDateLabel(
          ageGroupData.case_ag_start_date
        )} - ${formatDateLabel(ageGroupData.case_ag_end_date)}`
      : "";

  const chartSource =
    ageGroupData?.case_ag_source ??
    "DOH Regional Epidemiology & Surveillance Unit";

  const totalCases =
    ageGroupData?.case_ag_total?.toLocaleString() ?? "0";

  return (
    <div className="public-community-page -mt-5 w-full overflow-hidden">
      <style>{`
        .public-community-page {
          --hive-red: #8A1B1B;
          --hive-pink: #f9d4d4;
        }

        @keyframes hiveFadeUp {
          from {
            opacity: 0;
            transform: translateY(35px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes hiveFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes hiveTitleEnter {
          0% {
            opacity: 0;
            transform: translateY(45px) scale(0.96);
            filter: blur(7px);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: blur(0);
          }
        }

        @keyframes hiveFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-9px); }
        }

        @keyframes hiveGlow {
          0%, 100% {
            box-shadow: 0 8px 24px rgba(190, 90, 90, 0.12);
          }
          50% {
            box-shadow: 0 14px 34px rgba(190, 90, 90, 0.25);
          }
        }

        @keyframes hiveBarGrow {
          from {
            transform: scaleY(0);
            opacity: 0.3;
          }
          to {
            transform: scaleY(1);
            opacity: 1;
          }
        }

        @keyframes hiveDotFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }

        .hive-hero-title {
          animation: hiveTitleEnter 1s cubic-bezier(.2,.75,.25,1) both;
        }

        .hive-title-line-2 { animation-delay: 0.22s; }
        .hive-title-line-3 { animation-delay: 0.44s; }

        .hive-message-card {
          animation:
            hiveFadeUp 0.9s 0.55s ease-out both,
            hiveGlow 5s 1.5s ease-in-out infinite;
        }

        .hive-doctor {
          animation: hiveFloat 4.5s ease-in-out infinite;
          transform-origin: bottom center;
        }

        .hive-dashboard {
          animation: hiveFadeUp 0.9s 0.15s ease-out both;
        }

        .hive-chart-bar {
          transform-box: fill-box;
          transform-origin: bottom;
          animation: hiveBarGrow 1s cubic-bezier(.2,.7,.2,1) both;
          transition: filter 0.25s ease;
        }

        .hive-chart-bar:hover { filter: brightness(1.12); }

        .hive-decorative-dot {
          animation: hiveDotFloat 3s ease-in-out infinite;
        }

        .hive-decorative-dot:nth-child(2) { animation-delay: 0.2s; }
        .hive-decorative-dot:nth-child(3) { animation-delay: 0.4s; }
        .hive-decorative-dot:nth-child(4) { animation-delay: 0.6s; }
        .hive-decorative-dot:nth-child(5) { animation-delay: 0.8s; }
        .hive-decorative-dot:nth-child(6) { animation-delay: 1s; }
        .hive-decorative-dot:nth-child(7) { animation-delay: 1.2s; }
        .hive-decorative-dot:nth-child(8) { animation-delay: 1.4s; }
        .hive-decorative-dot:nth-child(9) { animation-delay: 1.6s; }
        .hive-decorative-dot:nth-child(10) { animation-delay: 1.8s; }

        .hive-interactive {
          transition:
            transform 0.3s ease,
            box-shadow 0.3s ease,
            background-color 0.3s ease;
        }

        .hive-interactive:hover {
          transform: translateY(-3px);
          box-shadow: 0 10px 24px rgba(120, 35, 35, 0.18);
        }

        .hive-footer-link {
          display: inline-block;
          transition: color 0.25s ease, transform 0.25s ease;
        }

        .hive-footer-link:hover {
          color: white;
          transform: translateX(4px);
        }

        .hive-public-post {
          animation: hiveFadeUp 0.45s ease-out both;
        }

        .hive-prevention-card {
          animation: hiveFadeUp 0.8s 0.35s ease-out both;
          backdrop-filter: blur(12px);
        }

        .hive-prevention-tip {
          transition: transform 0.25s ease, background-color 0.25s ease;
        }

        .hive-prevention-tip:hover {
          transform: translateX(3px);
          background-color: rgba(255, 255, 255, 0.8);
        }

        @media (prefers-reduced-motion: reduce) {
          .public-community-page *,
          .public-community-page *::before,
          .public-community-page *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      {/* HERO SECTION WITH PREVENTION REMINDER */}
      <section
        className="relative min-h-screen overflow-hidden"
        style={{
          backgroundImage: `url(${communityHero})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="absolute inset-0 bg-white/10" />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-red-200/20 blur-3xl"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 right-0 h-80 w-80 rounded-full bg-pink-200/25 blur-3xl"
        />

        <div className="relative z-10 flex min-h-screen flex-col justify-between px-4 py-6 sm:px-8 lg:px-12">
          <div className="flex items-start justify-between gap-4">
            <div />
          </div>

          {/* HERO TITLE */}
          <div className="flex flex-1 items-center py-12 lg:py-0">
            <div className="max-w-2xl">
              <h1
                className="text-5xl leading-none text-white sm:text-7xl lg:text-8xl"
                style={{
                  fontFamily: "Allerta Stencil, sans-serif",
                  WebkitTextStroke: "2px #8A1B1B",
                  paintOrder: "stroke fill",
                  textShadow:
                    "-2px -2px 0 #8A1B1B, 2px -2px 0 #8A1B1B, -2px 2px 0 #8A1B1B, 2px 2px 0 #8A1B1B, 0 -2px 0 #8A1B1B, 0 2px 0 #8A1B1B, -2px 0 0 #8A1B1B, 2px 0 0 #8A1B1B",
                }}
              >
                <span className="hive-hero-title block">CONNECT.</span>

                <span className="hive-hero-title hive-title-line-2 mt-5 ml-12 block opacity-0 sm:mt-8 sm:ml-32 lg:ml-80">
                  LEARN.
                </span>

                <span className="hive-hero-title hive-title-line-3 mt-5 ml-20 block opacity-0 sm:mt-8 sm:ml-52 lg:ml-120">
                  SUPPORT.
                </span>
              </h1>
            </div>
          </div>

          {/* PREVENTION REMINDER ON HERO — DESKTOP */}
          <aside className="hive-prevention-card absolute right-5 top-[15%] z-20 hidden w-[310px] rounded-[24px] border-2 border-[#d96b6b] bg-[#fff7f2]/95 p-5 shadow-[0_16px_45px_rgba(95,30,30,0.25)] md:block lg:right-8 lg:top-[12%] lg:w-[350px] lg:p-6">
            <div className="flex items-center justify-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#c24545] text-lg text-white shadow">
                ♥
              </span>
              <span className="rounded-full bg-[#c24545] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-white shadow">
                Community Reminder
              </span>
            </div>

            <h3 className="mt-4 text-center text-lg font-black leading-tight text-[#8b3131] lg:text-xl">
              {defaultPreventionNote.title}
            </h3>

            <p className="mt-3 text-sm leading-relaxed text-[#805959]">
              {defaultPreventionNote.message}
            </p>

            <ul className="mt-4 space-y-2">
              {defaultPreventionNote.tips.map((tip, index) => (
                <li
                  key={index}
                  className="hive-prevention-tip flex items-start gap-2 rounded-xl px-2 py-1 text-xs leading-relaxed text-[#704747] lg:text-sm"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#c24545] text-[10px] font-black text-white">
                    ✓
                  </span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>

            <p className="mt-3 border-t border-[#f0caca] pt-3 text-xs leading-relaxed text-[#9a6262]">
              {defaultPreventionNote.footer}
            </p>

            <Link
              to="/learn"
              className="hive-interactive mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#c24545] px-4 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_#8b3131]"
            >
              Learn More About HIV <span aria-hidden="true">→</span>
            </Link>
          </aside>

          {/* PREVENTION REMINDER — MOBILE */}
          <div className="relative z-20 mb-36 md:hidden">
            <div className="hive-prevention-card mx-auto max-w-xl rounded-[22px] border-2 border-[#d96b6b] bg-[#fff7f2]/95 p-4 shadow-[0_12px_35px_rgba(95,30,30,0.2)] backdrop-blur-md sm:p-5">
              <div className="flex items-center justify-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#c24545] text-white">
                  ♥
                </span>
                <span className="rounded-full bg-[#c24545] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-white">
                  Community Reminder
                </span>
              </div>

              <h3 className="mt-3 text-center text-lg font-black text-[#8b3131]">
                {defaultPreventionNote.title}
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-[#805959]">
                {defaultPreventionNote.message}
              </p>

              <ul className="mt-3 space-y-2">
                {defaultPreventionNote.tips.map((tip, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2 text-xs leading-relaxed text-[#704747] sm:text-sm"
                  >
                    <span className="font-black text-[#bd3333]">✓</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>

              <p className="mt-3 border-t border-[#f0caca] pt-3 text-xs text-[#9a6262]">
                {defaultPreventionNote.footer}
              </p>

              <Link
                to="/learn"
                className="mt-3 flex items-center justify-center gap-2 rounded-full bg-[#c24545] px-4 py-3 text-sm font-extrabold text-white shadow-[0_4px_0_#8b3131]"
              >
                Learn More About HIV <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          {/* FLOATING COMMUNITY MESSAGE CARD — preserved */}
          <div className="absolute bottom-6 left-1/2 z-30 w-[94%] max-w-[1700px] -translate-x-1/2 px-2 sm:bottom-8 sm:px-4 lg:bottom-10">
            <div className="hive-message-card rounded-[28px] border-2 border-[#d96b6b] bg-[#f9d4d4]/95 px-4 py-4 shadow-xl backdrop-blur-md sm:px-5">
              <div className="flex items-center gap-3 sm:gap-4">
                <img
                  src={logoBg}
                  alt="HIVe logo"
                  className="h-11 w-auto shrink-0 transition-transform duration-500 hover:rotate-6 hover:scale-110 sm:h-14"
                />

                <div className="flex min-h-12 flex-1 items-center rounded-full bg-white px-4 py-3 text-xs leading-relaxed text-[#8b6f6f] sm:min-h-14 sm:px-6 sm:text-base">
                  Explore community posts, learn from shared experiences, and
                  discover a supportive space for HIV awareness.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PUBLIC HEALTH DATA DASHBOARD — preserved */}
      <section className="border-t-[8px] border-[#c8c8c8] bg-white px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <div className="hive-dashboard mx-auto max-w-[1600px] rounded-[28px] border-2 border-[#f3a3a3] bg-[#f9e8e8] p-4 shadow-[0_10px_24px_rgba(0,0,0,0.08)] sm:p-5 lg:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4 px-2 sm:px-4">
            <div className="flex flex-wrap gap-3 sm:gap-4">
              {Array.from({ length: 10 }).map((_, index) => (
                <div
                  key={index}
                  className="hive-decorative-dot h-7 w-7 rounded-full border-2 border-[#ff7f7f] bg-[#f8cfcf] shadow-[0_8px_12px_rgba(0,0,0,0.18)] sm:h-8 sm:w-8"
                />
              ))}
            </div>

            <a
              href={requestDataHref}
              className="hive-interactive inline-flex items-center gap-3 border border-[#e39b9b] bg-[#f9dedc] px-5 py-3 text-sm font-bold text-[#444] shadow-[0_6px_14px_rgba(0,0,0,0.12)] sm:px-6 sm:text-base"
            >
              <span className="text-lg">📩</span>
              <span>Request Data from DOH (email only)</span>
            </a>
          </div>

          <div className="grid gap-4 lg:grid-cols-[34%_66%] lg:gap-5">
            {/* DOCTOR ILLUSTRATION */}
            <div className="relative min-h-[360px] overflow-hidden rounded-[18px] border-[3px] border-[#be5a5a] bg-[#f6dada] p-4 sm:min-h-[430px] sm:p-6">
              <div className="absolute right-4 top-1/2 z-20 -translate-y-1/2 rounded-[14px] border border-[#b76b6b] bg-[#fbefef] px-4 py-5 text-center shadow-[0_8px_18px_rgba(0,0,0,0.08)] transition-transform duration-300 hover:scale-105 sm:right-5 sm:px-6">
                <div className="mx-auto mb-3 h-4 w-4 rounded-full bg-[#a85b5b]" />

                <p className="max-w-[150px] text-[1.05rem] font-extrabold leading-tight text-[#b23a3a] sm:text-[1.15rem]">
                  HIV
                  <br />
                  CASES IN THE
                  <br />
                  PHILIPPINES
                </p>
              </div>

              <img
                src={doctorImage}
                alt="Doctor illustration"
                className="hive-doctor absolute bottom-0 left-0 z-10 h-[92%] w-auto object-contain object-left"
              />
            </div>

            {/* CHART */}
            <div className="rounded-[20px] border-[3px] border-[#be5a5a] bg-white px-4 py-4 sm:px-5 sm:py-5">
              <div className="mb-5 text-right text-xs italic text-[#c18787] sm:mb-6 sm:text-sm">
                {chartSource}
              </div>

              <div className="mx-auto max-w-[900px] text-center">
                <h3 className="text-[1.05rem] font-extrabold text-[#8b3131] sm:text-[1.25rem] lg:text-[1.4rem]">
                  {chartTitle}
                </h3>

                <p className="mt-1 text-sm font-medium text-[#9d5656] sm:text-base">
                  {chartDateRange}
                </p>

                <div className="mt-6 overflow-hidden rounded-[18px] bg-white px-3 py-4 sm:px-5 sm:py-5">
                  <div className="relative h-[320px] sm:h-[360px]">
                    <div className="absolute inset-x-0 bottom-10 top-2 flex flex-col justify-between text-left text-[11px] text-[#666] sm:text-xs">
                      {tickValues.map((tick) => (
                        <div
                          key={tick}
                          className="flex items-center gap-2"
                        >
                          <span className="w-9 text-right">
                            {tick.toLocaleString()}
                          </span>
                          <div className="h-px flex-1 bg-[#ececec]" />
                        </div>
                      ))}
                    </div>

                    {isLoading ? (
                      <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm font-medium text-[#8b6f6f]">
                        <span className="mr-3 inline-block h-5 w-5 animate-spin rounded-full border-2 border-[#e5b4b4] border-t-[#8b3131]" />
                        Loading approved data from the admin side...
                      </div>
                    ) : loadError ? (
                      <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm font-medium text-[#a33b3b]">
                        {loadError}
                      </div>
                    ) : graphBars.length > 0 ? (
                      <div className="absolute inset-x-0 bottom-10 left-12 right-3 flex items-end justify-between gap-2 sm:left-14 sm:gap-3">
                        {graphBars.map((bar, index) => (
                          <div
                            key={bar.per_ag_id || bar.per_ag_age_group}
                            className="flex min-w-0 flex-1 flex-col items-center gap-2"
                          >
                            <div className="flex h-[250px] w-full items-end justify-center gap-1 sm:h-[285px] sm:gap-2">
                              <div
                                className="hive-chart-bar w-full max-w-[34px] rounded-t-md bg-[#ae6cf8]"
                                style={{
                                  height: `${Math.max(
                                    6,
                                    ((bar.per_ag_female || 0) / chartMax) * 100
                                  )}%`,
                                  animationDelay: `${index * 100}ms`,
                                }}
                                title={`Female ${bar.per_ag_age_group}: ${bar.per_ag_female}`}
                              />

                              <div
                                className="hive-chart-bar w-full max-w-[34px] rounded-t-md bg-[#1f8ef1]"
                                style={{
                                  height: `${Math.max(
                                    6,
                                    ((bar.per_ag_male || 0) / chartMax) * 100
                                  )}%`,
                                  animationDelay: `${index * 100 + 80}ms`,
                                }}
                                title={`Male ${bar.per_ag_age_group}: ${bar.per_ag_male}`}
                              />
                            </div>

                            <span className="text-center text-[10px] font-medium text-[#5d5d5d] sm:text-xs">
                              {bar.per_ag_age_group}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-[#8b6f6f]">
                        No published age-group data is available to display.
                      </div>
                    )}

                    <div className="absolute left-1/2 top-12 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold text-[#444] sm:text-xs">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#ae6cf8]" />
                        Female
                      </span>

                      <span className="ml-4 inline-flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#1f8ef1]" />
                        Male
                      </span>
                    </div>

                    <div className="absolute right-1 top-1 rounded-full bg-black px-3 py-1 text-[10px] font-semibold text-white shadow-lg sm:right-6 sm:top-8">
                      N={totalCases}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* COMMUNITY POSTS SECTION */}
      <section className="border-t-[8px] border-[#c8c8c8] bg-[#f6dfdf] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <div className="mx-auto w-full max-w-[1600px]">
          <div className="mb-7 text-center">

            <h2 className="mt-2 text-3xl font-black text-[#8b3131] sm:text-4xl">
              Community Feed
            </h2>
          </div>

          <div className="grid w-full gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            {/* LEFT: POSTS FEED */}
            <div className="rounded-[26px] border-2 border-[#f3b4b4] bg-[#fff5f5] p-4 shadow-[0_10px_24px_rgba(0,0,0,0.08)] sm:p-5">
              {/* Search */}
              <div className="mb-5">
                <label
                  htmlFor="public-community-search"
                  className="mb-2 block text-sm font-bold text-[#8b3131]"
                >
                  Search community posts
                </label>

                <input
                  id="public-community-search"
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search titles, content, authors..."
                  className="w-full rounded-full border border-[#efb0b0] bg-white px-5 py-3 text-sm text-[#444] outline-none transition focus:border-[#c81e1e] focus:ring-2 focus:ring-[#f9c1c1]"
                />
              </div>

              {/* Category filters */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                {filterOptions.map((option) => {
                  const isActive = filterCategory === option;

                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setFilterCategory(option)}
                      aria-pressed={isActive}
                      className={`rounded-full px-5 py-2 text-sm font-bold shadow-sm transition hover:-translate-y-0.5 ${
                        isActive
                          ? "bg-[#a31919] text-white"
                          : "bg-[#f9c1c1] text-[#b32525] hover:bg-[#f6aaaa]"
                      }`}
                    >
                      {option === "All" ? "ALL" : option}
                    </button>
                  );
                })}
              </div>

              {/* Automatic refresh notice */}
              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-[#9a6262]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
                Community posts refresh automatically.
              </div>

              {/* Loading, error, empty and post states */}
              <div className="mt-5 space-y-4">
                {isLoadingPosts ? (
                  <div className="rounded-2xl bg-white px-5 py-12 text-center">
                    <span className="mx-auto inline-block h-8 w-8 animate-spin rounded-full border-4 border-[#f5cccc] border-t-[#a31919]" />
                    <p className="mt-3 text-sm font-medium text-[#8e6464]">
                      Loading community posts...
                    </p>
                  </div>
                ) : postsError && posts.length === 0 ? (
                  <div
                    role="alert"
                    className="rounded-2xl border border-[#efb0b0] bg-white px-5 py-10 text-center"
                  >
                    <div className="text-3xl">📢</div>

                    <h3 className="mt-3 font-bold text-[#9f2f2f]">
                      Community feed unavailable
                    </h3>

                    <p className="mt-2 text-sm leading-relaxed text-[#a37979]">
                      {postsError}
                    </p>

                    <button
                      type="button"
                      onClick={() => window.location.reload()}
                      className="mt-4 rounded-full bg-[#c81e1e] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#a31919]"
                    >
                      Try Again
                    </button>
                  </div>
                ) : filteredPosts.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#efb0b0] bg-white px-5 py-10 text-center">
                    <div className="text-3xl">🔍</div>

                    <h4 className="mt-3 font-bold text-[#9f2f2f]">
                      {posts.length === 0
                        ? "No community posts yet"
                        : "No matching posts found"}
                    </h4>

                    <p className="mt-2 text-sm text-[#a37979]">
                      {posts.length === 0
                        ? "New community posts will appear here when they are published."
                        : "Try another keyword or select a different category."}
                    </p>

                    {(searchTerm || filterCategory !== "All") && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchTerm("");
                          setFilterCategory("All");
                        }}
                        className="mt-4 rounded-full bg-[#cc2c2c] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#ad2222]"
                      >
                        Show All Posts
                      </button>
                    )}
                  </div>
                ) : (
                  filteredPosts.map((post) => {
                    const style =
                      categoryStyles[post.category] || categoryStyles.Others;

                    const authorName =
                      post.author_display || "Community Member";

                    return (
                      <article
                        key={post.id}
                        className={`hive-public-post overflow-hidden rounded-[20px] border border-black/5 shadow-[0_4px_0_rgba(0,0,0,0.25)] ${style.card}`}
                      >
                        <div className="px-4 pb-3 pt-3 sm:px-5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className={`h-4 w-4 shrink-0 rounded-full ${style.avatar}`}
                                aria-hidden="true"
                              />

                              <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
                                <span className="break-words text-sm font-bold text-[#2d2d2d]">
                                  {authorName}
                                </span>

                                <span className="text-xs text-[#6b6b6b] sm:text-[15px]">
                                  {timeAgo(post.created_at)}
                                </span>
                              </div>
                            </div>

                            <span
                              className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-bold sm:px-4 sm:text-xs ${style.badge}`}
                            >
                              {post.category || "Others"}
                            </span>
                          </div>

                          <h4 className="mt-2 break-words text-base font-bold text-[#2d2d2d] sm:pl-7 sm:text-lg">
                            {post.title}
                          </h4>

                          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#3a3a3a] sm:pl-7">
                            {post.content}
                          </p>
                        </div>

                        {/* View-only engagement row */}
                        <div className="flex items-center gap-5 border-t border-black/20 px-4 py-2 text-xs text-[#444] sm:px-5">
                          <div
                            className="flex items-center gap-1"
                            title="Likes"
                          >
                            <HeartIcon />
                            <span>{post.likes_count || 0}</span>
                          </div>

                          <div
                            className="flex items-center gap-1"
                            title="Comments"
                          >
                            <CommentIcon />
                            <span>
                              {post.comments_count || 0}{" "}
                              {(post.comments_count || 0) === 1
                                ? "comment"
                                : "comments"}
                            </span>
                          </div>

                          <span className="ml-auto text-[10px] italic text-[#8e6464]">
                            Public view
                          </span>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>

              {/* JOIN COMMUNITY — replaces New Post */}
              <div className="mt-7 rounded-[22px] border border-[#f0b0b0] bg-white p-5 text-center shadow-sm sm:p-7">
                <div className="text-3xl">❤️</div>

                <h3 className="mt-2 text-xl font-black text-[#8b3131]">
                  Be Part of the Community
                </h3>

                <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#8e6464]">
                  Join HIVe to share your experiences, participate in
                  discussions, and connect with the community.
                </p>

                <button
                  type="button"
                  onClick={handleJoinCommunity}
                  className="mt-5 w-full max-w-[280px] rounded-full bg-[#c81e1e] py-3 text-sm font-black uppercase tracking-wide text-white shadow-[0_5px_0_#7f1212] transition hover:-translate-y-0.5 hover:bg-[#ad2222] hover:shadow-[0_6px_0_#7f1212] active:translate-y-0"
                >
                  Join Community
                </button>
              </div>
            </div>

            {/* RIGHT: NEWS CARDS ONLY — PREVENTION REMINDER REMOVED */}
            <aside className="space-y-5">
              {newsItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-sm border border-[#e4d6d6] bg-white p-4 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div
                    className={`mx-auto flex h-[130px] w-full items-center justify-center rounded-sm bg-gradient-to-br text-5xl shadow-md ${item.gradient}`}
                    role="img"
                    aria-label="News thumbnail"
                  >
                    {item.emoji}
                  </div>

                  <h4 className="mt-4 text-sm font-extrabold text-[#2d2d2d]">
                    {item.title}
                  </h4>

                  <p className="mt-3 text-xs leading-relaxed text-[#555]">
                    <span className="font-bold">{item.date}</span>
                    {" — "}
                    {item.snippet}
                  </p>

                  <Link
                    to={item.to}
                    className="mx-auto mt-4 inline-flex items-center gap-2 rounded-lg bg-[#c24545] px-8 py-2 text-sm font-black uppercase tracking-wide text-white shadow-[0_4px_0_rgba(0,0,0,0.25)] transition hover:bg-[#ad3a3a]"
                  >
                    Learn More
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              ))}
            </aside>
          </div>
        </div>
      </section>

      {/* FOOTER — preserved */}
      <footer className="w-full bg-[#0f0f0f] text-[#d9d9d9]">
        <div className="mx-auto w-full max-w-[1600px] px-6 py-12 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-4">
            {/* BRAND AND FEEDBACK */}
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-white shadow-sm transition-transform duration-300 hover:rotate-6 hover:scale-110">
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
                  htmlFor="public-community-feedback"
                  className="mb-2 block text-sm font-semibold text-[#bfbfbf]"
                >
                  Send your feedback here
                </label>

                <div className="flex items-center gap-3">
                  <input
                    id="public-community-feedback"
                    placeholder="Share your thoughts..."
                    className="w-full rounded-full bg-[#222] px-4 py-3 text-sm text-[#ddd] placeholder:text-[#8a8a8a] focus:outline-none focus:ring-2 focus:ring-[#c24545]"
                  />

                  <button
                    type="button"
                    aria-label="Send feedback"
                    title="Send feedback"
                    onClick={() =>
                      window.alert(
                        "Feedback submission is not connected yet."
                      )
                    }
                    className="hive-interactive flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#8a1b1b] text-white shadow-md"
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
              </div>
            </div>

            {/* FOOTER LINKS */}
            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-white">
                    Platform
                  </h4>

                  <ul className="space-y-2 text-[0.95rem] text-[#9f9f9f]">
                    <li>
                      <Link to="/" className="hive-footer-link">
                        HOME
                      </Link>
                    </li>

                    <li>
                      <Link
                        to="/public-community"
                        className="hive-footer-link"
                      >
                        COMMUNITY
                      </Link>
                    </li>

                    <li>
                      <Link to="/play" className="hive-footer-link">
                        PLAY GAME
                      </Link>
                    </li>

                    <li>
                      <Link to="/learn" className="hive-footer-link">
                        LEARN HIV
                      </Link>
                    </li>

                    <li>
                      <Link to="/clinics" className="hive-footer-link">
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

        <div className="border-t border-[#232323] bg-[#0b0b0b] py-4">
          <div className="mx-auto w-full max-w-[1600px] px-6 text-sm text-[#7f7f7f] sm:px-8 lg:px-12">
            © 2026 HIVe. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default PublicCommunity;
