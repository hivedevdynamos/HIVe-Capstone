import { Link } from "react-router-dom";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import dohPublicService from "../../services/public/dohPublicService.js";
import submissionService from "../../services/admin/submissionService.js";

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

const communityCommentsUrl = (postId) =>
  `${COMMUNITY_POSTS_URL}${postId}/comments/`;

const communityReactionsUrl = (postId) =>
  `${COMMUNITY_POSTS_URL}${postId}/reactions/`;

const communityReportsUrl = (postId) =>
  `${COMMUNITY_POSTS_URL}${postId}/reports/`;

const postCategories = [
  "Awareness",
  "Prevention",
  "Support",
  "Testing",
  "General",
  "Others",
];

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

// Keep the graph scale identical to the Admin graph.
const GRAPH_MAX_VALUE = 2600;
const GRAPH_TICKS = [2600, 1950, 1300, 650, 0];

// Admin graph colors.
const FEMALE_COLOR = "#a78bfa";
const MALE_COLOR = "#4f86c6";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function formatPublicDate(value) {
  if (!value) return "";

  const dateString = String(value);
  const date = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(dateString)
      ? `${dateString}T00:00:00`
      : dateString
  );

  if (Number.isNaN(date.getTime())) return dateString;

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function normalizeAgeGroupResponse(response) {
  let payload = response?.dataset ?? response?.data?.dataset ?? response;

  if (payload?.data?.dataset) {
    payload = payload.data.dataset;
  } else if (
    payload?.data &&
    !Array.isArray(payload.data) &&
    !payload.rows
  ) {
    payload = payload.data;
  }

  const rows = Array.isArray(payload?.rows)
    ? payload.rows
    : Array.isArray(payload?.data?.rows)
      ? payload.data.rows
      : Array.isArray(payload)
        ? payload
        : [];

  return {
    ...(Array.isArray(payload) ? {} : payload),
    rows,
  };
}

function timeAgo(dateString) {
  if (!dateString) return "";

  const timestamp = new Date(dateString).getTime();

  if (Number.isNaN(timestamp)) return "";

  const diff = Date.now() - timestamp;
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
  const [selectedMedia, setSelectedMedia] = useState([]);
  const [mediaPreviews, setMediaPreviews] = useState([]);

  const [replyToCommentId, setReplyToCommentId] = useState(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  const [posts, setPosts] = useState([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Live DOH age-group statistics.
  const [dohDataset, setDohDataset] = useState(null);
  const [isLoadingDohData, setIsLoadingDohData] = useState(true);
  const [dohDataError, setDohDataError] = useState("");

  // Search + category filter.
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");

  
  // Database-backed likes, comments, and reports.
  const [openCommentId, setOpenCommentId] = useState(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [commentsByPost, setCommentsByPost] = useState({});
  const [loadingComments, setLoadingComments] = useState({});
  const [sendingComment, setSendingComment] = useState(false);
  const commentsRequestedRef = useRef(new Set());


  const [reportingPost, setReportingPost] = useState(null);
  const [reportReason, setReportReason] = useState("inappropriate");
  const [reportDetails, setReportDetails] = useState("");
  const [sendingReport, setSendingReport] = useState(false);
  const [reportMessage, setReportMessage] = useState("");
  

  // Game feedback panel 
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackItems, setFeedbackItems] = useState([]);
  const [feedbackLoading, setFeedbackLoading] = useState(true);
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");
  const [selectedRating, setSelectedRating] = useState(0);

  const loadFeedback = async () => {
    try {
      setFeedbackLoading(true);
      setFeedbackError("");

      const response = await submissionService.getPublicFeedback();

    const items = (response.results || []).map((item) => ({
      id: item.id,
      author: "Anonymous",
      text: item.message || "",
      stars: item.rating,
    }));

    setFeedbackItems(items);
    } catch (error) {
      console.error("Unable to load game feedback:", error);
      setFeedbackError("Unable to load feedback. Please try again.");
    } finally {
      setFeedbackLoading(false);
    }
  };

  useEffect(() => {
    loadFeedback();
  }, []);

  const submitFeedback = async () => {
    const message = feedbackText.trim();

    if (!message || selectedRating < 1 || feedbackSubmitting) {
      setFeedbackError("Please enter feedback and select a star rating.");
      return;
    }

    try {
      setFeedbackSubmitting(true);
      setFeedbackError("");

      await submissionService.submitFeedback({
        message,
        rating: selectedRating,
      });

      setFeedbackText("");
      setSelectedRating(0);
      await loadFeedback();
    } catch (error) {
      console.error("Unable to submit game feedback:", error);

      setFeedbackError(
        error.response?.data?.error ||
          "Unable to submit feedback. Please try again."
      );
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  // Load community posts.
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

// Automatically load comments for all posts when the feed loads.
useEffect(() => {
  if (isLoadingPosts || posts.length === 0) return;

  posts.forEach((post) => {
    if (!commentsRequestedRef.current.has(post.id)) {
      commentsRequestedRef.current.add(post.id);
      fetchComments(post.id);
    }
  });
}, [isLoadingPosts, posts]);

  // Fetch the latest published DOH age-group dataset.
  // Refresh every 30 seconds and when the visitor returns to this tab.
  useEffect(() => {
    let isMounted = true;
    let isFetching = false;

    const fetchDohData = async (showInitialLoading = false) => {
      if (isFetching) return;

      isFetching = true;

      if (showInitialLoading && isMounted) {
        setIsLoadingDohData(true);
      }

      try {
        const response = await dohPublicService.getLatestAgeGroupData();
        const dataset = normalizeAgeGroupResponse(response);

        if (!isMounted) return;

        setDohDataset(dataset);
        setDohDataError("");
      } catch (error) {
        console.error("Failed to load public DOH age-group data:", error);

        if (!isMounted) return;

        setDohDataError(
          "Unable to load the latest DOH statistics. Please try again later."
        );
      } finally {
        isFetching = false;

        if (isMounted) {
          setIsLoadingDohData(false);
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchDohData(false);
      }
    };

    fetchDohData(true);

    const intervalId = window.setInterval(() => {
      fetchDohData(false);
    }, 30000);

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, []);

  // Build the graph from the same fields used by the Admin DOH dataset.
  const graphBars = useMemo(() => {
    const rows = Array.isArray(dohDataset?.rows) ? dohDataset.rows : [];

    return rows.map((row, index) => ({
      label: String(
        row.per_ag_age_group ??
          row.age_group ??
          row.ageGroup ??
          `Age group ${index + 1}`
      ),
      female: toNumber(row.per_ag_female ?? row.Female ?? row.female),
      male: toNumber(row.per_ag_male ?? row.Male ?? row.male),
      total: toNumber(row.per_ag_total ?? row.Total ?? row.total),
    }));
  }, [dohDataset]);

  const dohTotal = useMemo(() => {
    const publishedTotal = Number(
      dohDataset?.case_ag_total ?? dohDataset?.total
    );

    if (
      (dohDataset?.case_ag_total != null || dohDataset?.total != null) &&
      Number.isFinite(publishedTotal) &&
      publishedTotal >= 0
    ) {
      return publishedTotal;
    }

    return graphBars.reduce(
      (sum, bar) => sum + (bar.total || bar.female + bar.male),
      0
    );
  }, [dohDataset, graphBars]);

  const dohTitle =
    dohDataset?.case_ag_title ||
    dohDataset?.title ||
    "Age Group and Sex Distribution of HIV/AIDS cases";

  const dohStartDate =
    dohDataset?.case_ag_start_date || dohDataset?.start_date;

  const dohEndDate =
    dohDataset?.case_ag_end_date || dohDataset?.end_date;

  const dohDateRange =
    dohStartDate || dohEndDate
      ? `${dohStartDate ? formatPublicDate(dohStartDate) : "Start date unavailable"} - ${
          dohEndDate ? formatPublicDate(dohEndDate) : "End date unavailable"
        }`
      : "Reporting period unavailable";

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

  const toggleLike = async (postId) => {
  try {
    const response = await axios.post(
      communityReactionsUrl(postId),
      { reaction_type: "like" },
      { withCredentials: true }
    );

    const data = response.data;

    setPosts((currentPosts) =>
      currentPosts.map((post) =>
        post.id === postId
          ? {
              ...post,
              likes_count: data.reaction_count ?? post.likes_count ?? 0,
              user_reacted: data.user_reacted ?? false,
            }
          : post
      )
    );
  } catch (error) {
    console.error("Failed to update reaction:", error);

    if (
      error.response?.status === 401 ||
      error.response?.status === 403
    ) {
      setErrorMessage("Please log in to like or unlike a community post.");
    } else {
      setErrorMessage("Unable to update your reaction. Please try again.");
    }
  }
};

const toggleComments = (postId) => {
  const willOpen = openCommentId !== postId;

  setCommentDraft("");
  setOpenCommentId(willOpen ? postId : null);

  if (willOpen && !commentsRequestedRef.current.has(postId)) {
    commentsRequestedRef.current.add(postId);
    fetchComments(postId);
  }
};

const fetchComments = async (postId) => {
  try {
    setLoadingComments((current) => ({
      ...current,
      [postId]: true,
    }));

    const response = await axios.get(
      communityCommentsUrl(postId),
      { withCredentials: true }
    );

    console.log(
      `Comments response for post ${postId}:`,
      response.data
    );

    const data = Array.isArray(response.data?.comments)
      ? response.data.comments
      : Array.isArray(response.data)
        ? response.data
        : [];

    setCommentsByPost((current) => ({
      ...current,
      [postId]: data,
    }));
  } catch (error) {
    commentsRequestedRef.current.delete(postId);

    console.error(
      `Failed to load comments for post ${postId}:`,
      error.response?.status,
      error.response?.data || error.message
    );

    setErrorMessage(
      error.response?.data?.detail ||
      "Unable to load comments. Please try again."
    );
  } finally {
    // IMPORTANT: Always stop displaying "Loading comments..."
    setLoadingComments((current) => ({
      ...current,
      [postId]: false,
    }));
  }
};

const submitComment = async (postId) => {
  const text = commentDraft.trim();

  if (!text) {
    return;
  }

  try {
    setSendingComment(true);
    setErrorMessage("");

    const url = communityCommentsUrl(postId);

    console.log("Submitting comment to:", url);
    console.log("Comment data:", {
      text,
      is_anonymous: true,
    });

    const response = await axios.post(
      url,
      {
        text,
        is_anonymous: true,
      },
      {
        withCredentials: true,
      }
    );

    console.log("Comment save response:", response.status);
    console.log("Saved comment data:", response.data);

    const savedComment = response.data.comment || response.data;

    if (!savedComment?.id) {
      throw new Error(
        "The server response did not contain a saved comment ID."
      );
    }

    setCommentsByPost((current) => ({
      ...current,
      [postId]: [
        ...(current[postId] || []),
        savedComment,
      ],
    }));

    setCommentDraft("");
  } catch (error) {
    console.error(
      "Comment submission failed:",
      error.response?.status,
      error.response?.data || error.message
    );

    setErrorMessage(
      error.response?.data?.detail ||
        error.response?.data?.message ||
        "Unable to save your comment. Please try again."
    );
  } finally {
    setSendingComment(false);
  }
};

const submitReply = async (postId, parentCommentId) => {
  const text = replyDraft.trim();

  if (!text || sendingReply) return;

  try {
    setSendingReply(true);
    setErrorMessage("");

    const response = await axios.post(
      communityCommentsUrl(postId),
      {
        text,
        is_anonymous: true,
        parent_comment: parentCommentId,
      },
      {
        withCredentials: true,
      }
    );

    const savedReply = response.data.comment || response.data;

    setCommentsByPost((current) => ({
      ...current,
      [postId]: (current[postId] || []).map((comment) =>
        comment.id === parentCommentId
          ? {
              ...comment,
              replies: [
                ...(comment.replies || []),
                savedReply,
              ],
            }
          : comment
      ),
    }));

    setReplyDraft("");
    setReplyToCommentId(null);
  } catch (error) {
    console.error(
      "Failed to submit reply:",
      error.response?.data || error.message
    );

    setErrorMessage(
      error.response?.data?.detail ||
        "Unable to submit your reply. Please try again."
    );
  } finally {
    setSendingReply(false);
  }
};



const submitPostReport = async () => {
  if (!reportingPost || sendingReport) return;

  try {
    setSendingReport(true);
    setReportMessage("");

    const response = await axios.post(
      communityReportsUrl(reportingPost.id),
      {
        reason: reportReason,
        details: reportDetails.trim(),
      },
      { withCredentials: true }
    );

    const newFlaggedCount = response.data.flagged_count;

    setPosts((currentPosts) =>
      currentPosts.map((post) =>
        post.id === reportingPost.id
          ? {
              ...post,
              flagged_count:
                newFlaggedCount ?? (post.flagged_count || 0) + 1,
            }
          : post
      )
    );

    setReportMessage("Thank you. Your report has been submitted.");
    setReportingPost(null);
    setReportDetails("");
    setReportReason("inappropriate");
  } catch (error) {
    console.error("Failed to report post:", error);

    if (error.response?.status === 409) {
      setReportMessage("You have already reported this post.");
    } else if (
      error.response?.status === 401 ||
      error.response?.status === 403
    ) {
      setReportMessage("Please log in to report a post.");
    } else {
      setReportMessage(
        error.response?.data?.detail ||
          "Unable to submit your report. Please try again."
      );
    }
  } finally {
    setSendingReport(false);
  }
};


  const openNewPost = () => {
    setErrorMessage("");
    setSuccessMessage("");
    setIsNewPostOpen(true);
  };

  const handleMediaChange = (event) => {
  const files = Array.from(event.target.files || []);

  if (files.length === 0) return;

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "video/mp4",
    "video/webm",
    "video/quicktime",
  ];

  const validFiles = [];
  let error = "";

  for (const file of files) {
    if (!allowedTypes.includes(file.type)) {
      error = "Please select JPG, PNG, WebP, MP4, WebM, or MOV files.";
      break;
    }

    const isVideo = file.type.startsWith("video/");
    const maxSize = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;

    if (file.size > maxSize) {
      error = isVideo
        ? "Each video must be 50 MB or smaller."
        : "Each image must be 10 MB or smaller.";
      break;
    }

    validFiles.push(file);
  }

  if (error) {
    setErrorMessage(error);
    event.target.value = "";
    return;
  }

  const combinedFiles = [...selectedMedia, ...validFiles];

  if (combinedFiles.length > 4) {
    setErrorMessage("You can attach up to 4 photos or videos per post.");
    event.target.value = "";
    return;
  }

  setErrorMessage("");

  setSelectedMedia(combinedFiles);

  setMediaPreviews(
    combinedFiles.map((file) => ({
      name: file.name,
      type: file.type,
      url: URL.createObjectURL(file),
    }))
  );

  event.target.value = "";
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

      const formData = new FormData();
      formData.append("title", postTitle.trim());
      formData.append("content", postContent.trim());
      formData.append("category", selectedCategory);
      formData.append("is_anonymous", isAnonymous ? "true" : "false");
      selectedMedia.forEach((file) => formData.append("media", file));

      // Do not set Content-Type: the browser adds the multipart boundary.
      const response = await axios.post(COMMUNITY_POSTS_URL, formData, {
        withCredentials: true,
      });

      const newPost = response.data.post;

      if (!newPost) {
        throw new Error("The server did not return the created post.");
      }

      mediaPreviews.forEach((media) => URL.revokeObjectURL(media.url));
      setSelectedMedia([]);
      setMediaPreviews([]);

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

  const retryDohData = async () => {
    setIsLoadingDohData(true);
    setDohDataError("");

    try {
      const response = await dohPublicService.getLatestAgeGroupData();
      setDohDataset(normalizeAgeGroupResponse(response));
    } catch (error) {
      console.error("Failed to reload DOH statistics:", error);
      setDohDataError(
        "Unable to load the latest DOH statistics. Please try again later."
      );
    } finally {
      setIsLoadingDohData(false);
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
                <li
                  key={index}
                  className="flex items-start gap-2 text-sm text-[#704747]"
                >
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
          <div className="absolute bottom-6 left-1/2 z-50 w-[94%] max-w-[1700px] -translate-x-1/2 px-4 sm:bottom-8 lg:bottom-10">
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
                  {dohTitle}
                </h3>

                <p className="mt-1 text-sm font-medium text-[#9d5656] sm:text-base">
                  {dohDateRange}
                </p>

                <div className="mt-6 overflow-hidden rounded-[18px] bg-white px-3 py-4 sm:px-5 sm:py-5">
                  {isLoadingDohData ? (
                    <div className="flex h-[320px] items-center justify-center text-sm font-medium text-[#9d5656] sm:h-[360px]">
                      Loading latest DOH statistics...
                    </div>
                  ) : dohDataError && graphBars.length === 0 ? (
                    <div className="flex h-[320px] flex-col items-center justify-center gap-3 px-4 text-center sm:h-[360px]">
                      <p className="text-sm font-semibold text-red-700">
                        {dohDataError}
                      </p>
                      <button
                        type="button"
                        onClick={retryDohData}
                        className="rounded-full bg-[#a31919] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#831414]"
                      >
                        Try Again
                      </button>
                    </div>
                  ) : graphBars.length === 0 ? (
                    <div className="flex h-[320px] items-center justify-center text-sm text-[#9d5656] sm:h-[360px]">
                      No published age-group statistics are available.
                    </div>
                  ) : (
                    <div className="w-full">
                      {/* TOTAL ABOVE THE GRAPH */}
                      <div className="mb-3 flex justify-end px-1">
                        <div className="rounded-full bg-black px-3 py-1 text-[10px] font-semibold text-white shadow sm:text-xs">
                          N={dohTotal.toLocaleString()}
                        </div>
                      </div>

                      {/* GRAPH: fixed Admin Y-axis scale */}
                      <div className="relative h-[320px] w-full sm:h-[360px]">
                        {/* Y-axis labels and grid lines */}
                        <div className="absolute inset-x-0 bottom-10 top-2 flex flex-col justify-between">
                          {GRAPH_TICKS.map((tick) => (
                            <div
                              key={tick}
                              className="flex min-h-0 w-full items-center gap-2"
                            >
                              <span className="w-10 shrink-0 text-right text-[10px] font-medium tabular-nums text-[#666] sm:w-12 sm:text-xs">
                                {tick.toLocaleString()}
                              </span>

                              <div className="h-px min-w-0 flex-1 bg-[#e5e5e5]" />
                            </div>
                          ))}
                        </div>

                        {/* Female and Male bars */}
                        <div className="absolute bottom-6 left-12 right-1 top-2 flex items-stretch justify-between gap-1 sm:left-14 sm:right-2 sm:gap-3">
                          {graphBars.map((bar, index) => (
                            <div
                              key={`${bar.label}-${index}`}
                              className="flex h-full min-w-0 flex-1 flex-col items-center"
                            >
                              {/* Plot area */}
                              <div className="flex min-h-0 w-full flex-1 items-end justify-center gap-1 sm:gap-2">
                                <div
                                  className="w-full max-w-[34px] rounded-t-[3px] transition-all duration-500"
                                  style={{
                                    height:
                                      bar.female > 0
                                        ? `${Math.min(
                                            100,
                                            (bar.female / GRAPH_MAX_VALUE) *
                                              100
                                          )}%`
                                        : "0%",
                                    backgroundColor: FEMALE_COLOR,
                                  }}
                                  title={`Female ${bar.label}: ${bar.female.toLocaleString()}`}
                                  aria-label={`Female ${bar.label}: ${bar.female.toLocaleString()}`}
                                />

                                <div
                                  className="w-full max-w-[34px] rounded-t-[3px] transition-all duration-500"
                                  style={{
                                    height:
                                      bar.male > 0
                                        ? `${Math.min(
                                            100,
                                            (bar.male / GRAPH_MAX_VALUE) *
                                              100
                                          )}%`
                                        : "0%",
                                    backgroundColor: MALE_COLOR,
                                  }}
                                  title={`Male ${bar.label}: ${bar.male.toLocaleString()}`}
                                  aria-label={`Male ${bar.label}: ${bar.male.toLocaleString()}`}
                                />
                              </div>

                              {/* Age-group labels */}
                              <span
                                className="mt-2 w-full shrink-0 overflow-hidden text-ellipsis whitespace-nowrap text-center text-[9px] font-medium text-[#555] sm:text-[11px]"
                                title={bar.label}
                              >
                                {bar.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* LEGEND BELOW THE GRAPH */}
                      <div className="mt-4 flex w-full items-center justify-center gap-8 border-t border-[#eeeeee] pt-3 text-xs font-semibold text-[#444] sm:gap-10 sm:text-sm">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="h-3 w-3 shrink-0 rounded-sm"
                            style={{ backgroundColor: FEMALE_COLOR }}
                          />
                          Female
                        </span>

                        <span className="inline-flex items-center gap-2">
                          <span
                            className="h-3 w-3 shrink-0 rounded-sm"
                            style={{ backgroundColor: MALE_COLOR }}
                          />
                          Male
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {dohDataError && graphBars.length > 0 && (
                  <p className="mt-3 text-left text-xs text-amber-700">
                    {dohDataError} Displaying the last successfully loaded
                    dataset.
                  </p>
                )}

                {dohDataset?.case_ag_updated_at && (
                  <p className="mt-3 text-right text-[10px] text-[#9d7777]">
                    Last updated:{" "}
                    {formatPublicDate(dohDataset.case_ag_updated_at)}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* COMMUNITY POSTS SECTION */}
      <section className="border-t-[8px] border-[#c8c8c8] bg-[#f6dfdf] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <div className="mx-auto grid w-full max-w-[1600px] gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* LEFT: POSTS FEED */}
          <div className="rounded-[26px] border-2 border-[#f3b4b4] bg-[#fff5f5] p-4 shadow-[0_10px_24px_rgba(0,0,0,0.08)] sm:p-5">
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

            {successMessage && (
              <p
                role="status"
                className="mt-3 text-center text-sm font-semibold text-green-700"
              >
                {successMessage}
              </p>
            )}

            {errorMessage && !isNewPostOpen && (
              <p
                role="alert"
                className="mt-3 text-center text-sm font-semibold text-red-700"
              >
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
                  const style =
                    categoryStyles[post.category] || categoryStyles.Others;
                  const isLiked = Boolean(post.user_reacted);
                  const likeCount = post.likes_count || 0;
                  const comments = commentsByPost[post.id] || [];
                  const isCommentOpen = openCommentId === post.id;
                  const authorName =
                    post.author_display || "Community Member";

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
                        {Array.isArray(post.media_items) &&
                          post.media_items.length > 0 && (
                            <div
                              className={`mt-3 grid gap-2 ${
                                post.media_items.length === 1
                                  ? "grid-cols-1"
                                  : "grid-cols-2"
                              }`}
                            >
                              {post.media_items.map((media) =>
                                media.media_type === "video" ? (
                                  <video
                                    key={media.id}
                                    src={media.media_link}
                                    controls
                                    preload="metadata"
                                    className="h-48 w-full rounded-xl bg-black object-cover"
                                  />
                                ) : (
                                  <img
                                    key={media.id}
                                    src={media.media_link}
                                    alt="Post attachment"
                                    loading="lazy"
                                    className="h-48 w-full rounded-xl object-cover"
                                  />
                                )
                              )}
                            </div>
                          )}
                      </div>

                      <div className="flex items-center gap-4 border-t border-black/20 px-4 py-1.5 text-xs text-[#444]">
                        <button
                          type="button"
                          onClick={() => toggleLike(post.id)}
                          aria-pressed={isLiked}
                          aria-label="Like post"
                          className={`flex items-center gap-1 transition ${
                            isLiked
                              ? "text-[#c81e1e]"
                              : "hover:text-[#c81e1e]"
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
                              ? `${comments.length} comment${
                                  comments.length > 1 ? "s" : ""
                                }`
                              : "comment"}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setReportingPost(post);
                            setReportReason("inappropriate");
                            setReportDetails("");
                            setReportMessage("");
                          }}
                          className="ml-auto text-xs font-semibold text-[#8b3131] hover:text-red-700"
                        >
                          Report
                        </button>
                      </div>

                                           {isCommentOpen && (
                        <div className="border-t border-black/10 bg-white px-4 py-4 sm:px-6">
                          {loadingComments[post.id] ? (
                            <p className="py-3 text-sm text-gray-500">
                              Loading comments...
                            </p>
                          ) : comments.length === 0 ? (
                            <p className="py-3 text-sm text-gray-500">
                              No comments yet. Be the first to comment!
                            </p>
                          ) : (
                            <div className="space-y-5">
                              {comments.map((comment) => {
                                const replies = Array.isArray(comment.replies)
                                  ? comment.replies
                                  : [];

                                return (
                                  <div key={comment.id} className="flex gap-4">
                                    {/* COMMENT AVATAR */}
                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#f8d1d1] text-[#9f3535]">
                                      <svg
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.7"
                                        className="h-7 w-7"
                                      >
                                        <circle cx="12" cy="8" r="4" />
                                        <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
                                      </svg>
                                    </div>

                                    {/* COMMENT CONTENT */}
                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-3">
                                        <span className="text-base font-bold text-[#222]">
                                          {comment.author_display ||
                                            comment.author_name ||
                                            "Anonymous"}
                                        </span>

                                        <span className="text-sm text-gray-500">
                                          {timeAgo(comment.created_at)}
                                        </span>
                                      </div>

                                      <p className="mt-2 whitespace-pre-wrap break-words text-base leading-relaxed text-[#292929]">
                                        {comment.text ||
                                          comment.content ||
                                          comment.comment ||
                                          ""}
                                      </p>

                                      {/* REPLY BUTTON ONLY */}
<div className="mt-3 flex items-center gap-6">
  <button
    type="button"
    onClick={() => {
      setReplyToCommentId(
        replyToCommentId === comment.id
          ? null
          : comment.id
      );
      setReplyDraft("");
    }}
    className="flex items-center gap-1.5 text-sm font-medium text-[#a62e2e] transition hover:text-[#791d1d]"
  >
    <CommentIcon />
    Reply
  </button>
</div>

                                      {/* REPLY INPUT */}
                                      {replyToCommentId === comment.id && (
                                        <div className="mt-3 border-l-2 border-[#e6a0a0] pl-4">
                                          <p className="mb-2 text-sm font-semibold text-[#a62e2e]">
                                            Reply to{" "}
                                            {comment.author_display ||
                                              comment.author_name ||
                                              "Anonymous"}
                                          </p>

                                          <div className="flex items-center gap-2">
                                            <input
                                              type="text"
                                              value={replyDraft}
                                              onChange={(event) =>
                                                setReplyDraft(event.target.value)
                                              }
                                              onKeyDown={(event) => {
                                                if (
                                                  event.key === "Enter" &&
                                                  !sendingReply
                                                ) {
                                                  submitReply(
                                                    post.id,
                                                    comment.id
                                                  );
                                                }
                                              }}
                                              placeholder="Write a reply..."
                                              aria-label="Write a reply"
                                              className="h-12 min-w-0 flex-1 rounded-full border border-gray-200 bg-white px-4 text-sm text-gray-700 outline-none transition focus:border-[#d96b6b] focus:ring-2 focus:ring-[#f9d4d4]"
                                            />

                                            <button
                                              type="button"
                                              onClick={() =>
                                                submitReply(
                                                  post.id,
                                                  comment.id
                                                )
                                              }
                                              disabled={
                                                sendingReply ||
                                                !replyDraft.trim()
                                              }
                                              aria-label="Send reply"
                                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#c72727] text-white transition hover:bg-[#a31f1f] disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                              <SendIcon />
                                            </button>
                                          </div>

                                          <p className="mt-3 text-sm text-gray-500">
                                            Replies will appear underneath the
                                            original comment.
                                          </p>
                                        </div>
                                      )}

                                      {/* EXISTING REPLIES */}
                                      {replies.length > 0 && (
                                        <div className="mt-4 space-y-4 border-l-2 border-[#e6a0a0] pl-4">
                                          {replies.map((reply) => (
                                            <div
                                              key={reply.id}
                                              className="flex gap-3"
                                            >
                                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f8d1d1] text-[#9f3535]">
                                                <svg
                                                  viewBox="0 0 24 24"
                                                  fill="none"
                                                  stroke="currentColor"
                                                  strokeWidth="1.7"
                                                  className="h-5 w-5"
                                                >
                                                  <circle
                                                    cx="12"
                                                    cy="8"
                                                    r="4"
                                                  />
                                                  <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
                                                </svg>
                                              </div>

                                              <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                  <span className="text-sm font-bold text-[#222]">
                                                    {reply.author_display ||
                                                      reply.author_name ||
                                                      "Anonymous"}
                                                  </span>

                                                  <span className="text-xs text-gray-500">
                                                    {timeAgo(reply.created_at)}
                                                  </span>
                                                </div>

                                                <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-700">
                                                  {reply.text ||
                                                    reply.content ||
                                                    reply.comment ||
                                                    ""}
                                                </p>

                                                
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* NEW COMMENT INPUT */}
                          <div className="mt-5 flex items-center gap-3 border-t border-gray-100 pt-4">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f8d1d1] text-[#9f3535]">
                              <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                className="h-5 w-5"
                              >
                                <circle cx="12" cy="8" r="4" />
                                <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
                              </svg>
                            </div>

                            <input
                              type="text"
                              value={commentDraft}
                              onChange={(event) =>
                                setCommentDraft(event.target.value)
                              }
                              onKeyDown={(event) => {
                                if (
                                  event.key === "Enter" &&
                                  !sendingComment
                                ) {
                                  submitComment(post.id);
                                }
                              }}
                              placeholder="Write a comment..."
                              aria-label="Write a comment"
                              className="h-12 min-w-0 flex-1 rounded-full border border-gray-200 bg-white px-4 text-sm text-gray-700 outline-none transition focus:border-[#d96b6b] focus:ring-2 focus:ring-[#f9d4d4]"
                            />

                            <button
                              type="button"
                              onClick={() => submitComment(post.id)}
                              disabled={
                                sendingComment || !commentDraft.trim()
                              }
                              aria-label="Send comment"
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#c72727] text-white transition hover:bg-[#a31f1f] disabled:cursor-not-allowed disabled:opacity-50"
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

            {/* NEW POST BUTTON */}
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

          {/* RIGHT: FEEDBACK + NEWS */}
          <aside className="space-y-5">
           {/* Game feedback */}
<div className="rounded-sm border-2 border-[#d96b6b] bg-[#fff1f1] p-3">
  <div className="flex justify-center">
    <span className="rounded-full bg-[#c24545] px-10 py-1 text-sm font-extrabold text-white shadow">
      Game Feedback
    </span>
  </div>

  {/* EXISTING FEEDBACK LIST */}
  <div className="mt-3 max-h-[180px] space-y-2 overflow-y-auto pr-1">
    {feedbackLoading && (
      <p className="py-2 text-center text-[10px] text-[#7b2d2d]">
        Loading feedback...
      </p>
    )}

    {!feedbackLoading && feedbackItems.length === 0 && (
      <p className="py-2 text-center text-[10px] text-[#7b2d2d]">
        No feedback yet. Be the first to share!
      </p>
    )}

    {feedbackItems.map((item) => (
      <div
        key={item.id}
        className="flex items-start justify-between gap-2 border-b border-[#f1cccc] pb-2"
      >
        <p className="min-w-0 flex-1 break-words text-[10px] leading-relaxed text-[#5f4545]">
          {item.text}
        </p>

        {/* SAVED RATING BESIDE THE COMMENT */}
        <div
          className="flex shrink-0 items-center gap-0.5 whitespace-nowrap"
          aria-label={`${item.stars || 0} out of 5 stars`}
        >
          {[1, 2, 3, 4, 5].map((star) => (
            <span
              key={star}
              className={`text-xs ${
                item.stars != null && star <= item.stars
                  ? "text-yellow-500"
                  : "text-gray-300"
              }`}
            >
              ★
            </span>
          ))}
        </div>
      </div>
    ))}

    {feedbackError && (
      <p className="py-2 text-center text-[10px] text-red-700">
        {feedbackError}
      </p>
    )}
  </div>

  {/* GIVE FEEDBACK + CLICKABLE RATING */}
  <div className="mt-3 rounded-2xl bg-white px-3 py-2 shadow-sm">
    <div className="flex items-center justify-between gap-2">
      <span className="shrink-0 text-[10px] font-bold text-[#7b2d2d]">
        Give Feedback
      </span>

      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => setSelectedRating(star)}
            aria-label={`Rate ${star} out of 5 stars`}
            aria-pressed={selectedRating === star}
            className="text-sm leading-none transition hover:scale-110"
          >
            <span
              className={
                star <= selectedRating
                  ? "text-yellow-500"
                  : "text-gray-300"
              }
            >
              ★
            </span>
          </button>
        ))}
      </div>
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
        className="h-6 min-w-0 flex-1 rounded-full bg-[#fff1f1] px-3 text-[10px] text-[#444] outline-none placeholder:text-[#9a7a7a]"
      />

      <button
        type="button"
        onClick={submitFeedback}
        disabled={
          feedbackSubmitting ||
          !feedbackText.trim() ||
          selectedRating === 0
        }
        aria-label="Send feedback"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#fff1f1] text-[#c81e1e] transition hover:bg-[#fbd0d0] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <SendIcon />
      </button>
    </div>

    {feedbackError && (
      <p className="mt-2 text-[10px] text-red-700">
        {feedbackError}
      </p>
    )}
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
                  <span className="font-bold">{item.date}</span> ...{" "}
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

                  <input
                    id="community-post-media"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
                    multiple
                    onChange={handleMediaChange}
                    className="hidden"
                  />

                  <label
                    htmlFor="community-post-media"
                    className="flex h-12 w-full cursor-pointer items-center gap-3 rounded-[14px] border-2 border-dashed border-[#f0a8a8] bg-[#fff7f7] px-4 text-sm font-semibold text-[#8a6a6a] transition hover:bg-[#ffe8e8]"
                  >
                    <span className="text-lg">🖼️</span>
                    <span>Add a Photo / Video</span>
                  </label>

                  {mediaPreviews.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      {mediaPreviews.map((media, index) => (
                        <div
                          key={`${media.name}-${index}`}
                          className="overflow-hidden rounded-xl border border-[#f0a8a8] bg-white"
                        >
                          {media.type.startsWith("video/") ? (
                            <video
                              src={media.url}
                              controls
                              className="h-32 w-full object-cover"
                            />
                          ) : (
                            <img
                              src={media.url}
                              alt={media.name}
                              className="h-32 w-full object-cover"
                            />
                          )}

                          <p className="truncate px-2 py-1 text-xs text-[#8a6a6a]">
                            {media.name}
                          </p>

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedMedia((current) =>
                                current.filter((_, i) => i !== index)
                              );

                              setMediaPreviews((current) => {
                                URL.revokeObjectURL(current[index].url);
                                return current.filter((_, i) => i !== index);
                              });
                            }}
                            className="w-full border-t border-[#f0a8a8] py-1 text-xs font-bold text-red-600 hover:bg-red-50"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <p className="mt-2 text-xs text-[#a37979]">
                    Up to 4 files. Images: 10 MB max each. Videos: 50 MB max each.
                  </p>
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
                          {["Testing", "General", "Others"].map(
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
      {/* REPORT POST MODAL */}
{reportingPost && (
  <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 px-4 py-6 backdrop-blur-sm">
    <div className="w-full max-w-[480px] rounded-2xl border-2 border-[#f0a8a8] bg-white p-6 shadow-xl">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xl font-extrabold text-[#9f2f2f]">
          Report Post
        </h3>

        <button
          type="button"
          onClick={() => setReportingPost(null)}
          aria-label="Close report modal"
          className="text-2xl text-gray-500 hover:text-red-700"
        >
          ×
        </button>
      </div>

      <p className="mt-3 text-sm text-gray-600">
        Report "{reportingPost.title}" if it violates the community guidelines.
      </p>

      <label className="mt-5 block text-sm font-bold text-[#9f2f2f]">
        Reason for reporting
      </label>

      <select
        value={reportReason}
        onChange={(event) => setReportReason(event.target.value)}
        className="mt-2 w-full rounded-lg border border-[#e5b5b5] bg-white p-3 text-sm text-gray-700 outline-none focus:border-red-500"
      >
        <option value="inappropriate">Inappropriate content</option>
        <option value="spam">Spam</option>
        <option value="harassment">Harassment or bullying</option>
        <option value="misinformation">Misinformation</option>
        <option value="privacy">Privacy concern</option>
        <option value="other">Others:</option>
      </select>

      <label className="mt-4 block text-sm font-bold text-[#9f2f2f]">
        Additional details (optional)
      </label>

      <textarea
        value={reportDetails}
        onChange={(event) => setReportDetails(event.target.value)}
        maxLength={2000}
        rows={4}
        placeholder="Tell us more about your concern..."
        className="mt-2 w-full rounded-lg border border-[#e5b5b5] p-3 text-sm text-gray-700 outline-none focus:border-red-500"
      />

      {reportMessage && (
        <p role="status" className="mt-3 text-sm font-semibold text-red-700">
          {reportMessage}
        </p>
      )}

      <div className="mt-5 flex justify-end gap-3">
        <button
          type="button"
          onClick={() => setReportingPost(null)}
          className="rounded-full border border-gray-300 px-5 py-2 text-sm font-bold text-gray-600 hover:bg-gray-100"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={submitPostReport}
          disabled={sendingReport}
          className="rounded-full bg-[#c81e1e] px-5 py-2 text-sm font-bold text-white hover:bg-[#a31919] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {sendingReport ? "Submitting..." : "Submit Report"}
        </button>
      </div>
    </div>
  </div>
)}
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
                      <Link
                        to="/"
                        className="transition-opacity hover:opacity-100 hover:underline"
                      >
                        HOME
                      </Link>
                    </li>

                    <li>
                      <Link
                        to="/public-community"
                        className="transition-opacity hover:opacity-100 hover:underline"
                      >
                        COMMUNITY
                      </Link>
                    </li>

                    <li>
                      <Link
                        to="/play"
                        className="transition-opacity hover:opacity-100 hover:underline"
                      >
                        PLAY GAME
                      </Link>
                    </li>

                    <li>
                      <Link
                        to="/learn"
                        className="transition-opacity hover:opacity-100 hover:underline"
                      >
                        LEARN HIV
                      </Link>
                    </li>

                    <li>
                      <Link
                        to="/clinics"
                        className="transition-opacity hover:opacity-100 hover:underline"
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
