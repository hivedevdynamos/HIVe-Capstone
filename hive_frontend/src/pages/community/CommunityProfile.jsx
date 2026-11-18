import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";

import userIcon from "../../assets/user.png";
import { API_BASE, UserContext } from "../../UserContext";
import {
  COMMUNITY_ROUTES,
  CommunityPageShell,
  HeroBanner,
  POP,
  POP_SOFT,
  Reveal,
  SectionHeader,
} from "./CommunityShared";

/* ------------------------------------------------------------------
   Uses the SAME endpoint as the Community feed (it already works):
   GET /public_hive/community-posts/  ->  { posts: [...] }
   Then keeps only the posts that belong to the logged-in user.
------------------------------------------------------------------- */
const BASE = (import.meta.env.VITE_API_BASE_URL || API_BASE || "").replace(
  /\/+$/,
  ""
);
const COMMUNITY_POSTS_URL = `${BASE}/public_hive/community-posts/`;

const FEED_PATH = COMMUNITY_ROUTES.feed;
const ACCOUNT_PATH = COMMUNITY_ROUTES.account;

const POSTS_PER_PAGE = 5;

/* ---------- my-post ids remembered on this device ----------
   The Community feed can call rememberMyPostId(newPost.id) right after
   the user publishes a post. That way even ANONYMOUS posts show up in
   My Posts History. */
const MY_POST_IDS_KEY = "hive_my_post_ids";

export function getStoredPostIds() {
  try {
    const raw = window.localStorage.getItem(MY_POST_IDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function rememberMyPostId(id) {
  if (id === null || id === undefined || id === "") return;
  try {
    const ids = new Set(getStoredPostIds());
    ids.add(String(id));
    window.localStorage.setItem(MY_POST_IDS_KEY, JSON.stringify([...ids]));
  } catch {
    /* storage unavailable: ignore */
  }
}

/* ---------- data helpers ---------- */

const asText = (value) => {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  return value.name || value.title || "";
};

function formatDateTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  })} · ${d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
}

const lower = (v) => String(v ?? "").trim().toLowerCase();

/*
  Decide if a post belongs to the logged-in user.
  It checks (in this order):
   1. an "is mine" flag from the backend  (is_mine / is_owner / mine / is_author)
   2. an author id (plain or nested object) that matches the user's id
   3. an author username / email that matches the user
   4. a post id saved on this device when the user published it
   5. the author name (only when the post is not anonymous)
*/
function isMyPost(post, user) {
  if (!user || !post) return false;

  // 1. backend flags
  if (
    post.is_mine === true ||
    post.is_owner === true ||
    post.mine === true ||
    post.is_author === true ||
    post.is_own === true ||
    post.owned_by_me === true
  ) {
    return true;
  }

  // 4. ids remembered on this device
  const postOwnId = post.id ?? post.post_id;
  if (
    postOwnId !== undefined &&
    postOwnId !== null &&
    getStoredPostIds().includes(String(postOwnId))
  ) {
    return true;
  }

  // 2. author id (plain value or nested object)
  const userIds = [user.id, user.pk, user.user_id]
    .filter((v) => v !== undefined && v !== null && v !== "")
    .map(String);

  const authorFields = [
    post.author_id,
    post.user_id,
    post.owner_id,
    post.created_by,
    post.created_by_id,
    post.account_id,
    post.author,
    post.user,
    post.owner,
  ];

  const postIds = [];
  const postHandles = [];

  authorFields.forEach((v) => {
    if (v === null || v === undefined || v === "") return;
    if (typeof v === "object") {
      [v.id, v.pk, v.user_id].forEach((x) => {
        if (x !== undefined && x !== null && x !== "") postIds.push(String(x));
      });
      [v.username, v.email].forEach((x) => {
        if (x) postHandles.push(lower(x));
      });
    } else {
      postIds.push(String(v));
    }
  });

  if (userIds.length && postIds.some((id) => userIds.includes(id))) return true;

  // 3. username / email
  const myHandles = [lower(user.username), lower(user.email)].filter(Boolean);
  const flatHandles = [
    post.author_username,
    post.author_email,
    post.username,
    post.email,
  ]
    .map(lower)
    .filter(Boolean)
    .concat(postHandles);

  if (flatHandles.some((h) => myHandles.includes(h))) return true;

  // 5. author display name (not anonymous)
  const myNames = [
    [user.first_name, user.last_name],
    [user.first_name, user.middle_name, user.last_name],
  ]
    .map((parts) => lower(parts.filter(Boolean).join(" ")))
    .concat(myHandles)
    .filter(Boolean);

  const authorNames = [post.author_display, post.author_name]
    .map(lower)
    .filter((n) => n && n !== "anonymous" && n !== "community member");

  return authorNames.some((n) => myNames.includes(n));
}

/* Map whatever field names the backend uses into one shape. */
function normalizePost(p, index) {
  return {
    id: p.id ?? p.post_id ?? index,
    title: asText(p.title ?? p.post_title) || "Untitled post",
    preview: asText(p.content ?? p.text ?? p.post_content ?? p.body),
    category: asText(p.category ?? p.tag ?? p.topic),
    meta: formatDateTime(p.created_at ?? p.post_created_at ?? p.date),
    time: new Date(p.created_at ?? p.post_created_at ?? p.date ?? 0).getTime() || 0,
    likes: Number(p.likes_count ?? 0) || 0,
  };
}

async function fetchCommunityPosts() {
  const res = await axios.get(COMMUNITY_POSTS_URL, { withCredentials: true });
  const body = res.data;
  if (Array.isArray(body?.posts)) return body.posts;
  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.data)) return body.data;
  if (Array.isArray(body?.results)) return body.results;
  return [];
}

/* ---------- icons ---------- */

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

const EditIcon = () => (
  <svg {...iconProps} width="20" height="20">
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
  </svg>
);

const ArrowIcon = () => (
  <svg {...iconProps} width="17" height="17">
    <path d="M5 12h14M12 5l7 7-7 7" />
  </svg>
);

const PostIcon = () => (
  <svg {...iconProps} width="22" height="22">
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
    <path d="M14 3v5h5M9 13h6M9 17h6" />
  </svg>
);

const HeartIcon = () => (
  <svg {...iconProps} width="16" height="16">
    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
  </svg>
);

/* ---------- small pieces ---------- */

function EmptyState({ title, text }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-[#CA571F]/40 bg-white/70 px-6 py-10 text-center">
      <h3 className="f-head text-2xl text-[#481706]">{title}</h3>
      <p className="mt-1 text-base font-medium text-[#5F2609]">{text}</p>
      <Link
        to={FEED_PATH}
        className={`f-head mt-5 inline-flex items-center gap-2 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-7 py-2.5 text-lg text-white shadow-[0_5px_0_rgba(72,23,6,0.4)] ${POP}`}
      >
        Go to Community
        <ArrowIcon />
      </Link>
    </div>
  );
}

function LoadingState({ label }) {
  return (
    <div className="rounded-2xl border-2 border-white bg-white/80 px-6 py-10 text-center shadow-[0_6px_0_rgba(72,23,6,0.15)]">
      <div
        className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-[#EFD8A5] border-t-[#B2200F]"
        role="status"
        aria-label={label}
      />
      <p className="text-base font-medium text-[#5F2609]">{label}</p>
    </div>
  );
}

function ErrorState({ title, onRetry }) {
  return (
    <div className="rounded-2xl border-2 border-[#B2200F]/30 bg-[#FFE9E4] px-6 py-8 text-center">
      <h3 className="f-head text-2xl text-[#B2200F]">{title}</h3>
      <p className="mt-1 text-sm font-medium text-[#5F2609]">
        Please check your connection and try again.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className={`f-head mt-4 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-7 py-2 text-lg text-white shadow-[0_4px_0_rgba(72,23,6,0.35)] ${POP}`}
      >
        Try again
      </button>
    </div>
  );
}

/* ---------- page ---------- */

function CommunityProfile() {
  const { user } = useContext(UserContext);
  const [visibleCount, setVisibleCount] = useState(POSTS_PER_PAGE);

  useEffect(() => {
    document.title = "My Profile | HIVe";
  }, []);

  // All community posts (same source as the Community feed).
  const postsQuery = useQuery({
    queryKey: ["community_profile_posts"],
    queryFn: fetchCommunityPosts,
    enabled: Boolean(user),
    retry: false,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });

  // Only the logged-in user's posts, newest first = their history.
  const myPosts = (postsQuery.data || [])
    .filter((p) => isMyPost(p, user))
    .map(normalizePost)
    .sort((a, b) => b.time - a.time);

  const shownPosts = myPosts.slice(0, visibleCount);
  const hasMore = myPosts.length > visibleCount;

  /* ----- profile values from the logged-in user (same as Account) ----- */
  const fullName =
    [user?.first_name, user?.middle_name, user?.last_name]
      .filter(Boolean)
      .join(" ")
      .trim() || "Community Member";
  const shortName =
    [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim() ||
    "Community Member";
  const avatar = user?.profile_img || userIcon;

  return (
    <CommunityPageShell>
      <HeroBanner
        overlap
        pill="Your HIVe Space"
        title="My Profile"
        subtitle="See your details and the history of your community posts."
      />

      <div className="flow-root w-full flex-1 bg-gradient-to-b from-[#EFD8A5] via-[#F7CA60]/40 to-[#EFD8A5]">
        {/* PROFILE CARD (overlaps the hero) */}
        <section className="relative z-10 mx-auto -mt-16 w-full max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <Reveal variant="zoom">
            <div className="relative overflow-hidden rounded-[28px] border-4 border-white bg-gradient-to-br from-white via-[#FFF8E6] to-[#EFD8A5] p-5 pt-8 shadow-[0_10px_0_rgba(72,23,6,0.35)] sm:p-8 sm:pt-10">
              <span className="hive-shine absolute inset-x-0 top-0 h-2.5 bg-gradient-to-r from-[#481706] via-[#B2200F] to-[#EFAD32]" />

              <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
                {/* AVATAR */}
                <div className="relative shrink-0">
                  <div className="absolute inset-0 rounded-full bg-gradient-to-br from-[#F7CA60] to-[#E28D26] opacity-60 blur-xl" />
                  <div
                    className={`hive-float relative h-28 w-28 overflow-hidden rounded-full border-4 border-white bg-[#F7CA60] shadow-[0_8px_0_rgba(72,23,6,0.3)] sm:h-32 sm:w-32 ${POP_SOFT}`}
                  >
                    <img
                      src={avatar}
                      alt={`${shortName} profile`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>

                {/* DETAILS */}
                <div className="min-w-0 flex-1">
                  <p className="f-head text-lg uppercase tracking-wide text-[#CA571F]">
                    Community Member
                  </p>

                  <h2 className="f-head mt-1 break-words text-4xl text-[#B2200F] sm:text-5xl">
                    {fullName}
                  </h2>

                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    {user?.sex && (
                      <span className="rounded-full border-2 border-[#CA571F]/30 bg-[#FCE9D6] px-4 py-1 text-sm font-bold text-[#9B421A]">
                        {user.sex}
                      </span>
                    )}
                    <span className="rounded-full border-2 border-[#EFAD32]/60 bg-[#FDF4D9] px-4 py-1 text-sm font-bold text-[#81530B]">
                      HIVe Community
                    </span>
                  </div>
                </div>

                {/* ACTIONS */}
                <div className="flex flex-wrap justify-center gap-3 sm:justify-end">
                  <Link
                    to={FEED_PATH}
                    className={`f-head inline-flex items-center gap-2 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-6 py-2.5 text-lg text-white shadow-[0_5px_0_rgba(72,23,6,0.4)] ${POP}`}
                  >
                    Community Feed
                    <ArrowIcon />
                  </Link>

                  <Link
                    to={ACCOUNT_PATH}
                    className={`f-head inline-flex items-center gap-2 rounded-full border-2 border-[#EFAD32] bg-white px-6 py-2.5 text-lg text-[#5F2609] shadow-[0_5px_0_rgba(72,23,6,0.2)] ${POP}`}
                  >
                    <EditIcon />
                    Edit Profile
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        {/* CONTENT */}
        <div className="mx-auto w-full max-w-[1200px] space-y-14 px-4 pb-14 pt-12 sm:px-6 lg:px-8">
          {/* MY POSTS: history */}
          <section>
            <SectionHeader
              icon={<PostIcon />}
              description="Everything you've shared in the HIVe community, newest first."
            >
              My Posts History
            </SectionHeader>

            {postsQuery.isLoading ? (
              <LoadingState label="Loading your posts..." />
            ) : postsQuery.isError ? (
              <ErrorState
                title="Couldn't load your posts"
                onRetry={() => postsQuery.refetch()}
              />
            ) : myPosts.length === 0 ? (
              <EmptyState
                title="No posts yet"
                text="Share your story in the community feed and it will show up here."
              />
            ) : (
              <div className="relative">
                {/* timeline line */}
                <span className="pointer-events-none absolute bottom-6 left-[11px] top-6 w-1 rounded-full bg-gradient-to-b from-[#F7CA60] via-[#CA571F] to-[#B2200F]/40" />

                <div className="space-y-5">
                  {shownPosts.map((post, i) => (
                    <Reveal
                      key={post.id}
                      variant={i % 2 === 0 ? "left" : "right"}
                      delay={(i % POSTS_PER_PAGE) * 60}
                    >
                      <div className="relative pl-10 sm:pl-12">
                        {/* timeline dot */}
                        <span className="hive-pulse absolute left-0 top-7 h-6 w-6 rounded-full border-4 border-[#EFD8A5] bg-gradient-to-br from-[#F7CA60] to-[#CA571F] shadow-[0_0_0_3px_rgba(202,87,31,0.35)]" />

                        <article
                          className={`group flex flex-col gap-4 rounded-[24px] border-4 border-white bg-gradient-to-br from-white via-[#FFF8E6] to-[#EFD8A5] p-5 shadow-[0_8px_0_rgba(72,23,6,0.3)] hover:-rotate-[0.4deg] sm:flex-row sm:items-center sm:justify-between sm:p-6 ${POP_SOFT}`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="mb-2 flex flex-wrap items-center gap-3">
                              {post.category && (
                                <span className="f-head rounded-full bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-4 py-1 text-sm uppercase tracking-wide text-[#481706]">
                                  {post.category}
                                </span>
                              )}
                              {post.meta && (
                                <span className="text-sm font-semibold text-[#8C6A55]">
                                  {post.meta}
                                </span>
                              )}
                            </div>

                            <h3 className="f-head break-words text-2xl text-[#481706] transition-colors duration-300 group-hover:text-[#B2200F] sm:text-3xl">
                              {post.title}
                            </h3>

                            {post.preview && (
                              <p className="mt-2 line-clamp-2 text-base font-medium leading-relaxed text-[#5F2609]">
                                {post.preview}
                              </p>
                            )}

                            <div className="mt-3 flex items-center gap-5 text-sm font-bold text-[#5F2609]">
                              <span className="inline-flex items-center gap-1.5">
                                <span className="text-[#B2200F]">
                                  <HeartIcon />
                                </span>
                                {post.likes}
                              </span>
                            </div>
                          </div>

                          <Link
                            to={FEED_PATH}
                            className="f-head inline-flex shrink-0 items-center gap-2 self-start text-lg text-[#B2200F] transition-all duration-300 hover:gap-3 hover:text-[#CA571F] sm:self-center"
                          >
                            View Post
                            <ArrowIcon />
                          </Link>
                        </article>
                      </div>
                    </Reveal>
                  ))}
                </div>

                {/* show more / show less */}
                {(hasMore || visibleCount > POSTS_PER_PAGE) && (
                  <Reveal variant="zoom">
                    <div className="flex flex-wrap justify-center gap-3 pt-6">
                      {hasMore && (
                        <button
                          type="button"
                          onClick={() =>
                            setVisibleCount((c) => c + POSTS_PER_PAGE)
                          }
                          className={`f-head inline-flex items-center gap-2 rounded-full border-2 border-[#B2200F] bg-white px-8 py-2.5 text-lg text-[#B2200F] hover:bg-[#B2200F] hover:text-white ${POP}`}
                        >
                          Show more ({myPosts.length - visibleCount} left)
                        </button>
                      )}

                      {visibleCount > POSTS_PER_PAGE && (
                        <button
                          type="button"
                          onClick={() => setVisibleCount(POSTS_PER_PAGE)}
                          className={`f-head inline-flex items-center gap-2 rounded-full border-2 border-[#EFAD32] bg-white px-8 py-2.5 text-lg text-[#5F2609] ${POP}`}
                        >
                          Show less
                        </button>
                      )}
                    </div>
                  </Reveal>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </CommunityPageShell>
  );
}

export default CommunityProfile;