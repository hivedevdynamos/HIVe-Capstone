import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import axios from "axios";

import communityHero from "../../assets/pub-com 1st.png";
import logoBg from "../../assets/logo-x bg.png";
import doctorImage from "../../assets/Com-doc char.png";

const dohEmail = "contactus@doh.gov.ph";

const requestDataHref = `mailto:${dohEmail}?subject=${encodeURIComponent(
  "Request Data from DOH (email only)"
)}&body=${encodeURIComponent(
  "Hello DOH,\n\nPlease provide the latest HIV/AIDS data for the community dashboard.\n\nThank you."
)}`;

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
const COMMUNITY_POSTS_URL = `${API_BASE}/public_hive/community-posts/`;

const graphBars = [
  { label: "Unknown", female: 8, male: 18 },
  { label: "<15", female: 12, male: 14 },
  { label: "15-24", female: 140, male: 1020 },
  { label: "25-34", female: 220, male: 2240 },
  { label: "35-49", female: 140, male: 860 },
  { label: "50 & older", female: 34, male: 86 },
];

const postCategories = [
  "Awareness",
  "Prevention",
  "Support",
  "Testing",
  "General",
  "Others",
];

// Card / badge / avatar colors per category (matches the design).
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

const filterOptions = ["All", ...postCategories];

// Placeholder news cards. Replace with real data / images when ready.
const newsItems = [
  {
    id: 1,
    emoji: "🧪",
    gradient: "from-sky-300 to-sky-500",
    title: "DOH - HIV is an 'evolving' PH epidemic",
    date: "Dec 9, 2025",
    snippet:
      "DOH: HIV is an 'evolving' PH epidemic ... Make this your preferred source to get more updates from this publisher on Google. ... The Department of ...",
    to: "/learn",
  },
  {
    id: 2,
    emoji: "📰",
    gradient: "from-rose-300 to-rose-500",
    title: "4 important things you need to know about HIV",
    date: "Nov 6, 2019",
    snippet:
      "1. You can't get HIV just anywhere, especially from a dentist. Contrary to popular belief, you can't get HIV from visiting a dentist, who treats patients ...",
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

function timeAgo(dateString) {
  if (!dateString) return "";
  const diff = Date.now() - new Date(dateString).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return days === 1 ? "a day ago" : `${days} days ago`;
  return new Date(dateString).toLocaleDateString();
}

const HeartIcon = ({ filled }) => (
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
  >
    <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
  </svg>
);

const SendIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="14"
    height="14"
    fill="currentColor"
  >
    <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" />
  </svg>
);

function Community() {
  const [isNewPostOpen, setIsNewPostOpen] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("Category");
  const [isAnonymous, setIsAnonymous] = useState(true);

  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [posts, setPosts] = useState([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Search + category filter
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");

  // Likes / comments (local UI state only, not saved to the backend yet)
  const [likedIds, setLikedIds] = useState([]);
  const [openCommentId, setOpenCommentId] = useState(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [commentsByPost, setCommentsByPost] = useState({});

  // Game feedback panel (local UI state only)
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackItems, setFeedbackItems] = useState([
    { id: 1, author: "Anonymous", text: "The game is fun and very engaging.", stars: 5 },
  ]);

  useEffect(() => {
    document.title = "Community | HIVe";

    const fetchPosts = async () => {
      if (!API_BASE) {
        setErrorMessage(
          "The backend URL is not configured. Please check VITE_API_BASE_URL."
        );
        setIsLoadingPosts(false);
        return;
      }

      try {
        setIsLoadingPosts(true);

        const response = await axios.get(COMMUNITY_POSTS_URL, {
          withCredentials: true,
        });

        setPosts(response.data.posts || []);
        setErrorMessage("");
      } catch (error) {
        console.error("Failed to load community posts:", error);

        if (
          error.response?.status === 401 ||
          error.response?.status === 403
        ) {
          setErrorMessage(
            "Please log in with an authorized account to view community posts."
          );
        } else {
          setErrorMessage(
            "Unable to load community posts. Please check your connection and try again."
          );
        }
      } finally {
        setIsLoadingPosts(false);
      }
    };

    fetchPosts();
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

  const toggleLike = (postId) => {
    setLikedIds((current) =>
      current.includes(postId)
        ? current.filter((id) => id !== postId)
        : [...current, postId]
    );
  };

  const toggleComments = (postId) => {
    setCommentDraft("");
    setOpenCommentId((current) => (current === postId ? null : postId));
  };

  const submitComment = (postId) => {
    const text = commentDraft.trim();
    if (!text) return;

    setCommentsByPost((current) => ({
      ...current,
      [postId]: [
        ...(current[postId] || []),
        { id: Date.now(), author: "You", text },
      ],
    }));
    setCommentDraft("");
  };

  const submitFeedback = () => {
    const text = feedbackText.trim();
    if (!text) return;

    setFeedbackItems((current) => [
      { id: Date.now(), author: "Anonymous", text, stars: 5 },
      ...current,
    ]);
    setFeedbackText("");
  };

  const openNewPost = () => {
    setErrorMessage("");
    setSuccessMessage("");
    setIsNewPostOpen(true);
  };

  const handlePublishPost = async () => {
    setErrorMessage("");
    setSuccessMessage("");

    if (!postTitle.trim()) {
      setErrorMessage("Please enter a post title.");
      return;
    }

    if (!postContent.trim()) {
      setErrorMessage("Please enter your post content.");
      return;
    }

    if (!postCategories.includes(selectedCategory)) {
      setErrorMessage("Please select a category.");
      return;
    }

    if (!API_BASE) {
      setErrorMessage(
        "The backend URL is not configured. Please check VITE_API_BASE_URL."
      );
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await axios.post(
        COMMUNITY_POSTS_URL,
        {
          title: postTitle.trim(),
          content: postContent.trim(),
          category: selectedCategory,
          is_anonymous: isAnonymous,
        },
        {
          withCredentials: true,
        }
      );

      const newPost = response.data.post;

      if (!newPost) {
        throw new Error("The server did not return the created post.");
      }

      setPosts((currentPosts) => [newPost, ...currentPosts]);
      setPostTitle("");
      setPostContent("");
      setSelectedCategory("Category");
      setIsAnonymous(true);
      setIsNewPostOpen(false);
      setIsCategoryOpen(false);
      setSuccessMessage("Your post was published successfully!");
    } catch (error) {
      console.error("Failed to publish community post:", error);

      if (
        error.response?.status === 401 ||
        error.response?.status === 403
      ) {
        setErrorMessage(
          "You must be logged in with an authorized account to publish a post. If you are already logged in, check your authentication and CSRF settings."
        );
      } else if (error.response?.data) {
        const data = error.response.data;
        const detail =
          data.detail ||
          data.title?.[0] ||
          data.content?.[0] ||
          data.category?.[0] ||
          data.message;

        setErrorMessage(
          typeof detail === "string"
            ? detail
            : "Unable to publish your post. Please check your entries."
        );
      } else {
        setErrorMessage(
          "Unable to connect to the server. Please check your connection and try again."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full -mt-5">
      {/* HERO SECTION */}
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

        <div className="relative z-10 flex min-h-screen flex-col justify-between px-4 py-6 sm:px-8 lg:px-12">
          <div className="flex items-start justify-between gap-4">
            <div />
          </div>

          <div className="flex flex-1 items-center">
            <div className="max-w-2xl">
              <h1
                className="text-6xl leading-none text-white sm:text-7xl lg:text-8xl"
                style={{
                  fontFamily: "Allerta Stencil, sans-serif",
                  WebkitTextStroke: "2px #8A1B1B",
                  textShadow:
                    "-2px -2px 0 #8A1B1B, 2px -2px 0 #8A1B1B, -2px 2px 0 #8A1B1B, 2px 2px 0 #8A1B1B, 0 -2px 0 #8A1B1B, 0 2px 0 #8A1B1B, -2px 0 0 #8A1B1B, 2px 0 0 #8A1B1B",
                }}
              >
                <span className="block">CONNECT.</span>
                <span className="block mt-8 ml-24 sm:ml-32 lg:ml-80">
                  LEARN.
                </span>
                <span className="block mt-8 ml-40 sm:ml-52 lg:ml-120">
                  SUPPORT.
                </span>
              </h1>
            </div>
          </div>

          {/* PUBLIC HIV PREVENTION NOTE */}
          <aside className="absolute right-5 top-[43%] z-20 hidden w-[310px] -translate-y-1/2 rounded-[22px] border-2 border-[#d96b6b] bg-[#fff8f8]/95 p-5 shadow-xl backdrop-blur-sm lg:block xl:right-10 xl:w-[350px]">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f9d4d4] text-2xl">
                🛡️
              </div>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-widest text-[#b23a3a]">
                  Community Reminder
                </p>
                <h2 className="mt-1 text-lg font-black leading-tight text-[#8b3131]">
                  {defaultPreventionNote.title}
                </h2>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#805959]">
              {defaultPreventionNote.message}
            </p>

            <ul className="mt-3 space-y-3">
              {defaultPreventionNote.tips.map((tip, index) => (
                <li key={index} className="flex items-start gap-2 text-sm text-[#704747]">
                  <span className="mt-0.5 font-black text-[#bd3333]">✓</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 border-t border-[#f0caca] pt-3 text-xs leading-relaxed text-[#9a6262]">
              {defaultPreventionNote.footer}
            </div>
          </aside>

          {/* BOTTOM BANNER */}
          <div className="absolute left-1/2 bottom-6 z-50 w-[94%] max-w-[1700px] -translate-x-1/2 px-4 sm:bottom-8 lg:bottom-10">
            <div className="rounded-[28px] border-2 border-[#d96b6b] bg-[#f9d4d4] px-5 py-4 shadow-xl">
              <div className="flex items-center gap-4">
                <img
                  src={logoBg}
                  alt="HIVe logo"
                  className="h-14 w-auto shrink-0"
                />

                <div className="flex h-14 flex-1 items-center rounded-full bg-white px-6 text-sm text-[#8b6f6f]">
                  What's on your mind? Share your experiences. You have the
                  choice to anonymize, or publicly display your post.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HIV STATISTICS SECTION */}
      <section className="border-t-[8px] border-[#c8c8c8] bg-[#f6dfdf] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <div className="mx-auto max-w-[1600px] rounded-[28px] border-2 border-[#f3a3a3] bg-[#f9e8e8] p-4 shadow-[0_10px_24px_rgba(0,0,0,0.08)] sm:p-5 lg:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4 px-2 sm:px-4">
            <div className="flex gap-3 sm:gap-4">
              {Array.from({ length: 10 }).map((_, index) => (
                <div
                  key={index}
                  className="h-7 w-7 rounded-full border-2 border-[#ff7f7f] bg-[#f8cfcf] shadow-[0_8px_12px_rgba(0,0,0,0.22)] sm:h-8 sm:w-8"
                />
              ))}
            </div>

            <a
              href={requestDataHref}
              className="inline-flex items-center gap-3 border border-[#e39b9b] bg-[#f9dedc] px-5 py-3 text-sm font-bold text-[#444] shadow-[0_6px_14px_rgba(0,0,0,0.12)] transition-transform hover:scale-[1.02] sm:px-6 sm:text-base"
            >
              <span className="text-lg">📩</span>
              <span>Request Data from DOH (email only)</span>
            </a>
          </div>

          <div className="grid gap-4 lg:grid-cols-[34%_66%] lg:gap-5">
            <div className="relative min-h-[360px] overflow-hidden rounded-[18px] border-[3px] border-[#be5a5a] bg-[#f6dada] p-4 sm:min-h-[430px] sm:p-6">
              <div className="absolute right-4 top-1/2 z-20 -translate-y-1/2 rounded-[14px] border border-[#b76b6b] bg-[#fbefef] px-4 py-5 text-center shadow-[0_8px_18px_rgba(0,0,0,0.08)] sm:right-5 sm:px-6">
                <div className="mb-3 mx-auto h-4 w-4 rounded-full bg-[#a85b5b]" />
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
                className="absolute bottom-0 left-0 z-10 h-[92%] w-auto object-contain object-left"
              />
            </div>

            <div className="rounded-[20px] border-[3px] border-[#be5a5a] bg-white px-4 py-4 sm:px-5 sm:py-5">
              <div className="mb-5 text-right text-xs italic text-[#c18787] sm:mb-6 sm:text-sm">
                From DOH Regional Epidemiology &amp; Surveillance Unit
              </div>

              <div className="mx-auto max-w-[900px] text-center">
                <h3 className="text-[1.05rem] font-extrabold text-[#8b3131] sm:text-[1.25rem] lg:text-[1.4rem]">
                  Age Group and Sex Distribution of HIV/AIDS cases
                </h3>
                <p className="mt-1 text-sm font-medium text-[#9d5656] sm:text-base">
                  January 1, 2021 - November 30, 2025
                </p>

                <div className="mt-6 overflow-hidden rounded-[18px] bg-white px-3 py-4 sm:px-5 sm:py-5">
                  <div className="relative h-[320px] sm:h-[360px]">
                    <div className="absolute inset-x-0 bottom-10 top-2 flex flex-col justify-between text-left text-[11px] text-[#666] sm:text-xs">
                      {[2500, 2000, 1500, 1000, 500, 0].map((tick) => (
                        <div key={tick} className="flex items-center gap-2">
                          <span className="w-9 text-right">
                            {tick.toLocaleString()}
                          </span>
                          <div className="h-px flex-1 bg-[#ececec]" />
                        </div>
                      ))}
                    </div>

                    <div className="absolute inset-x-0 bottom-10 left-12 right-3 flex items-end justify-between gap-2 sm:left-14 sm:gap-3">
                      {graphBars.map((bar) => (
                        <div
                          key={bar.label}
                          className="flex flex-1 flex-col items-center gap-2"
                        >
                          <div className="flex h-[250px] w-full items-end justify-center gap-1 sm:h-[285px] sm:gap-2">
                            <div
                              className="w-full max-w-[34px] rounded-t-md bg-[#ae6cf8]"
                              style={{
                                height: `${Math.max(6, (bar.female / 2400) * 100)}%`,
                              }}
                              title={`Female ${bar.label}: ${bar.female}`}
                            />
                            <div
                              className="w-full max-w-[34px] rounded-t-md bg-[#1f8ef1]"
                              style={{
                                height: `${Math.max(6, (bar.male / 2400) * 100)}%`,
                              }}
                              title={`Male ${bar.label}: ${bar.male}`}
                            />
                          </div>
                          <span className="text-[10px] font-medium text-[#5d5d5d] sm:text-xs">
                            {bar.label}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="absolute left-1/2 top-12 -translate-x-1/2 text-[11px] font-semibold text-[#444] sm:text-xs">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#ae6cf8]" />
                        Female
                      </span>
                      <span className="ml-4 inline-flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#1f8ef1]" />
                        Male
                      </span>
                    </div>

                    <div className="absolute right-6 top-8 rounded-full bg-black px-3 py-1 text-[10px] font-semibold text-white shadow-lg">
                      N=5,347
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* COMMUNITY POSTS SECTION (new UI) */}
      <section className="border-t-[8px] border-[#c8c8c8] bg-[#f6dfdf] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <div className="mx-auto grid w-full max-w-[1600px] gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* LEFT: posts feed */}
          <div className="rounded-[26px] border-2 border-[#f3b4b4] bg-[#fff5f5] p-4 shadow-[0_10px_24px_rgba(0,0,0,0.08)] sm:p-5">
            {/* Category pills */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {filterOptions.map((option) => {
                const isActive = filterCategory === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setFilterCategory(option)}
                    className={`rounded-full px-7 py-1 text-sm font-bold shadow-sm transition ${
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

            {/* Search */}
            <div className="relative mt-4">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm">
                🔎
              </span>
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search anything in community posts..."
                aria-label="Search community posts"
                className="w-full rounded-full border border-[#f0c3c3] bg-white py-2 pl-10 pr-4 text-xs text-[#6d5353] outline-none transition focus:border-[#cc2c2c] focus:ring-2 focus:ring-[#cc2c2c]/10"
              />
            </div>

            {successMessage && (
              <p role="status" className="mt-3 text-center text-sm font-semibold text-green-700">
                {successMessage}
              </p>
            )}

            {errorMessage && !isNewPostOpen && (
              <p role="alert" className="mt-3 text-center text-sm font-semibold text-red-700">
                {errorMessage}
              </p>
            )}

            {/* Posts */}
            <div className="mt-5 space-y-4">
              {isLoadingPosts ? (
                <p className="py-8 text-center text-sm text-[#8e6464]">
                  Loading community posts...
                </p>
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
                      ? "Be the first to share something with the community."
                      : "Try another keyword or select a different category."}
                  </p>
                  {(searchTerm || filterCategory !== "All") && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm("");
                        setFilterCategory("All");
                      }}
                      className="mt-4 rounded-full bg-[#cc2c2c] px-5 py-2 text-sm font-bold text-white hover:bg-[#ad2222]"
                    >
                      Show all posts
                    </button>
                  )}
                </div>
              ) : (
                filteredPosts.map((post) => {
                  const style = categoryStyles[post.category] || categoryStyles.Others;
                  const isLiked = likedIds.includes(post.id);
                  const likeCount = (post.likes_count || 0) + (isLiked ? 1 : 0);
                  const comments = commentsByPost[post.id] || [];
                  const isCommentOpen = openCommentId === post.id;
                  const authorName = post.author_display || "Community Member";

                  return (
                    <article
                      key={post.id}
                      className={`overflow-hidden rounded-[20px] border border-black/5 shadow-[0_4px_0_rgba(0,0,0,0.25)] ${style.card}`}
                    >
                      <div className="px-4 pb-2 pt-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span
                              className={`h-4 w-4 shrink-0 rounded-full ${style.avatar}`}
                              aria-hidden="true"
                            />
                            <div className="flex items-baseline gap-2">
                              <span className="text-sm font-bold text-[#2d2d2d]">
                                {authorName}
                              </span>
                              <span className="text-[15px] text-[#6b6b6b]">
                                {timeAgo(post.created_at)}
                              </span>
                            </div>
                          </div>

                          <span
                            className={`shrink-0 rounded-full px-4 py-0.5 text-xs font-bold ${style.badge}`}
                          >
                            {post.category}
                          </span>
                        </div>

                        <h4 className="mt-1 break-words text-base font-bold text-[#2d2d2d] sm:pl-7">
                          {post.title}
                        </h4>

                        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-snug text-[#3a3a3a] sm:pl-0">
                          {post.content}
                        </p>
                      </div>

                      <div className="flex items-center gap-4 border-t border-black/20 px-4 py-1.5 text-xs text-[#444]">
                        <button
                          type="button"
                          onClick={() => toggleLike(post.id)}
                          aria-pressed={isLiked}
                          aria-label="Like post"
                          className={`flex items-center gap-1 transition ${
                            isLiked ? "text-[#c81e1e]" : "hover:text-[#c81e1e]"
                          }`}
                        >
                          <HeartIcon filled={isLiked} />
                          <span>{likeCount}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleComments(post.id)}
                          aria-expanded={isCommentOpen}
                          className="flex items-center gap-1 transition hover:text-[#1d4ed8]"
                        >
                          <CommentIcon />
                          <span>
                            {comments.length > 0
                              ? `${comments.length} comment${comments.length > 1 ? "s" : ""}`
                              : "comment"}
                          </span>
                        </button>
                      </div>

                      {isCommentOpen && (
                        <div className="border-t border-black/20 px-4 pb-3 pt-2">
                          {comments.length === 0 ? (
                            <p className="text-[10px] text-[#666]">No comment yet.</p>
                          ) : (
                            <ul className="space-y-1">
                              {comments.map((comment) => (
                                <li key={comment.id} className="text-[10px] text-[#333]">
                                  <span className="font-bold">{comment.author}: </span>
                                  {comment.text}
                                </li>
                              ))}
                            </ul>
                          )}

                          <div className="mt-2 flex items-center gap-2">
                            <span className="h-5 w-5 shrink-0 rounded-full bg-white/80" />
                            <input
                              type="text"
                              value={commentDraft}
                              onChange={(event) => setCommentDraft(event.target.value)}
                              onKeyDown={(event) => {
                                if (event.key === "Enter") submitComment(post.id);
                              }}
                              placeholder="Comment as you..."
                              aria-label="Write a comment"
                              className="h-6 flex-1 rounded-full bg-white/70 px-3 text-[10px] text-[#444] outline-none placeholder:text-[#8a8a8a]"
                            />
                            <button
                              type="button"
                              onClick={() => submitComment(post.id)}
                              aria-label="Send comment"
                              className="flex h-6 w-6 items-center justify-center rounded-md bg-white/80 text-[#c81e1e] transition hover:bg-white"
                            >
                              <SendIcon />
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>

            {/* NEW POST button */}
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={openNewPost}
                className="w-full max-w-[260px] rounded-full bg-[#c81e1e] py-2 text-sm font-black uppercase tracking-wide text-white shadow-[0_5px_0_#7f1212] transition hover:translate-y-[1px] hover:shadow-[0_4px_0_#7f1212]"
                style={{ textShadow: "0 1px 0 rgba(0,0,0,0.35)" }}
              >
                New Post
              </button>
            </div>
          </div>

          {/* RIGHT: feedback + news */}
          <aside className="space-y-5">
            {/* Game feedback */}
            <div className="rounded-sm border-2 border-[#d96b6b] bg-[#fff1f1] p-3">
              <div className="flex justify-center">
                <span className="rounded-full bg-[#c24545] px-10 py-1 text-sm font-extrabold text-white shadow">
                  Game Feedback
                </span>
              </div>

              <div className="mt-3 max-h-[180px] space-y-2 overflow-y-auto pr-1">
                {feedbackItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-[#fbd0d0] px-3 py-2 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-[#7b2d2d]">
                        {item.author}
                      </span>
                      <span className="text-[10px] tracking-widest text-[#f5b301]">
                        {"★".repeat(item.stars)}
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] text-[#5b3a3a]">{item.text}</p>
                  </div>
                ))}
              </div>

              <div className="mt-3 rounded-2xl bg-white px-3 py-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-[#7b2d2d]">
                    Give Feedback
                  </span>
                  <span className="text-[10px] tracking-widest text-[#b0b0b0]">
                    ★★★★★
                  </span>
                </div>

                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="text"
                    value={feedbackText}
                    onChange={(event) => setFeedbackText(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") submitFeedback();
                    }}
                    placeholder="Send feedback..."
                    aria-label="Send game feedback"
                    className="h-6 flex-1 rounded-full bg-[#fff1f1] px-3 text-[10px] text-[#444] outline-none placeholder:text-[#9a7a7a]"
                  />
                  <button
                    type="button"
                    onClick={submitFeedback}
                    aria-label="Send feedback"
                    className="flex h-6 w-6 items-center justify-center rounded-md bg-[#fff1f1] text-[#c81e1e] transition hover:bg-[#fbd0d0]"
                  >
                    <SendIcon />
                  </button>
                </div>
              </div>
            </div>

            {/* News cards */}
            {newsItems.map((item) => (
              <div
                key={item.id}
                className="border border-[#e4d6d6] bg-white p-4 text-center shadow-sm"
              >
                <div
                  className={`mx-auto flex h-[130px] w-full items-center justify-center rounded-sm bg-gradient-to-br text-5xl shadow-md ${item.gradient}`}
                  role="img"
                  aria-label="News thumbnail"
                >
                  {item.emoji}
                </div>

                <h4 className="mt-4 text-[11px] font-extrabold text-[#2d2d2d]">
                  {item.title}
                </h4>

                <p className="mt-3 text-[10px] leading-snug text-[#555]">
                  <span className="font-bold">{item.date}</span> ... {item.snippet}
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

        {/* NEW POST MODAL */}
        {isNewPostOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/55 px-4 py-6 backdrop-blur-sm">
            <div className="relative my-auto max-h-[90vh] w-full max-w-[560px] overflow-y-auto rounded-[28px] border-2 border-[#f14d4d] bg-[#fffdfd] px-5 py-6 shadow-[0_24px_60px_rgba(0,0,0,0.25)] sm:px-7 sm:py-7">
              <button
                type="button"
                onClick={() => {
                  setIsNewPostOpen(false);
                  setIsCategoryOpen(false);
                  setErrorMessage("");
                }}
                aria-label="Close new post modal"
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-[#f14d4d] text-2xl leading-none text-white shadow-md transition-transform hover:scale-105"
              >
                ×
              </button>

              <div className="text-center">
                <h3 className="text-3xl font-black uppercase tracking-wide text-[#f12727] sm:text-[2.2rem]">
                  New Post
                </h3>
              </div>

              <div className="mt-7 space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-extrabold uppercase tracking-[0.12em] text-[#c34242]">
                    Title
                  </label>
                  <input
                    type="text"
                    value={postTitle}
                    onChange={(event) => setPostTitle(event.target.value)}
                    maxLength={200}
                    placeholder="Enter your post title"
                    className="h-11 w-full rounded-[14px] border-2 border-[#f0a8a8] bg-white px-4 text-sm font-medium text-[#6d5353] outline-none shadow-[0_4px_10px_rgba(0,0,0,0.08)]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-extrabold uppercase tracking-[0.12em] text-[#c34242]">
                    Content
                  </label>
                  <textarea
                    rows={4}
                    value={postContent}
                    onChange={(event) => setPostContent(event.target.value)}
                    placeholder="Share your thoughts..."
                    className="w-full rounded-[14px] border-2 border-[#f0a8a8] bg-white px-4 py-3 text-sm font-medium text-[#6d5353] outline-none shadow-[0_4px_10px_rgba(0,0,0,0.08)]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-extrabold uppercase tracking-[0.12em] text-[#c34242]">
                    Photo / Video
                  </label>
                  <button
                    type="button"
                    disabled
                    className="flex h-12 w-full items-center gap-3 rounded-[14px] border-2 border-dashed border-[#f0a8a8] bg-[#fff7f7] px-4 text-left text-sm font-semibold text-[#8a6a6a] disabled:cursor-not-allowed"
                  >
                    <span className="text-lg">🖼️</span>
                    <span>Media attachments will be available later</span>
                  </button>
                </div>

                <div className="relative">
                  <label className="mb-2 block text-sm font-extrabold uppercase tracking-[0.12em] text-[#c34242]">
                    Category
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsCategoryOpen((value) => !value)}
                    className="flex h-12 w-full items-center justify-between rounded-[14px] border-2 border-[#f0a8a8] bg-[#f7a9a9] px-4 text-sm font-bold text-[#7b3b3b] shadow-[0_8px_16px_rgba(0,0,0,0.14)]"
                  >
                    <span>
                      {selectedCategory === "Category"
                        ? "Select category"
                        : selectedCategory}
                    </span>
                    <span className="text-xl leading-none">▼</span>
                  </button>

                  {isCategoryOpen && (
                    <div className="absolute left-0 right-0 top-[78px] z-10 overflow-hidden rounded-[14px] border border-[#f0a8a8] bg-white shadow-[0_16px_28px_rgba(0,0,0,0.16)]">
                      <div className="grid grid-cols-2 divide-x divide-[#f1d0d0]">
                        <div className="p-3">
                          {["Awareness", "Prevention", "Support"].map(
                            (category) => (
                              <button
                                key={category}
                                type="button"
                                onClick={() => {
                                  setSelectedCategory(category);
                                  setIsCategoryOpen(false);
                                }}
                                className="block w-full rounded-lg px-3 py-2 text-left text-sm font-bold text-[#7b3b3b] hover:bg-[#fff0f0]"
                              >
                                {category}
                              </button>
                            )
                          )}
                        </div>
                        <div className="p-3">
                          {["Testing", "General", "Others"].map((category) => (
                            <button
                              key={category}
                              type="button"
                              onClick={() => {
                                setSelectedCategory(category);
                                setIsCategoryOpen(false);
                              }}
                              className="block w-full rounded-lg px-3 py-2 text-left text-sm font-bold text-[#7b3b3b] hover:bg-[#fff0f0]"
                            >
                              {category}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between rounded-[18px] bg-[#fff1f1] px-4 py-3">
                  <div>
                    <p className="text-sm font-bold text-[#9f2f2f]">
                      Post Anonymously
                    </p>
                    <p className="text-xs text-[#a37979]">
                      Your name won't be shown publicly.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsAnonymous((value) => !value)}
                    className={`relative h-7 w-12 rounded-full transition-colors ${
                      isAnonymous ? "bg-[#f12727]" : "bg-[#d9b4b4]"
                    }`}
                    aria-pressed={isAnonymous}
                    aria-label="Toggle anonymous mode"
                  >
                    <span
                      className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        isAnonymous ? "left-6" : "left-1"
                      }`}
                    />
                  </button>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-extrabold uppercase tracking-[0.12em] text-[#c34242]">
                    Your Name
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={isAnonymous ? "Anonymous" : "Your account name"}
                    className="h-11 w-full rounded-[14px] border-2 border-[#f0a8a8] bg-white px-4 text-sm font-medium text-[#6d5353] outline-none shadow-[0_4px_10px_rgba(0,0,0,0.08)]"
                  />
                </div>

                {errorMessage && (
                  <p
                    role="alert"
                    className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700"
                  >
                    {errorMessage}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handlePublishPost}
                  disabled={isSubmitting}
                  className="mx-auto flex h-11 min-w-[180px] items-center justify-center rounded-[10px] bg-[#f12727] px-6 text-sm font-black uppercase tracking-wide text-white shadow-[0_8px_14px_rgba(0,0,0,0.18)] transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? "Publishing..." : "Public Post"}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* FOOTER */}
      <footer className="w-full bg-[#0f0f0f] text-[#d9d9d9]">
        <div className="mx-auto w-full max-w-[1600px] px-6 py-12 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-4">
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
                <label className="mb-2 block text-sm font-semibold text-[#bfbfbf]">
                  Send your feedback here
                </label>
                <div className="flex items-center gap-3">
                  <input
                    placeholder="feedback modal"
                    className="w-full rounded-full bg-[#222] px-4 py-3 text-sm text-[#ddd] placeholder:text-[#8a8a8a] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Send feedback"
                    className="h-10 w-10 rounded-full bg-[#8a1b1b] shadow-md"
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
                      <Link to="/" className="transition-opacity hover:opacity-100 hover:underline">
                        HOME
                      </Link>
                    </li>
                    <li>
                      <Link to="/public-community" className="transition-opacity hover:opacity-100 hover:underline">
                        COMMUNITY
                      </Link>
                    </li>
                    <li>
                      <Link to="/play" className="transition-opacity hover:opacity-100 hover:underline">
                        PLAY GAME
                      </Link>
                    </li>
                    <li>
                      <Link to="/learn" className="transition-opacity hover:opacity-100 hover:underline">
                        LEARN HIV
                      </Link>
                    </li>
                    <li>
                      <Link to="/clinics" className="transition-opacity hover:opacity-100 hover:underline">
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

export default Community;
