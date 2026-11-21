/* ------------------------------------------------------------------
   Shared helpers for Community.jsx and CommunityProfile.jsx
   (put this file in the SAME folder as those two pages)

   - my-post ids remembered on this device (so anonymous posts are still "mine")
   - hidden-post ids remembered on this device
   - isMyPost(): decides if a post belongs to the logged-in user
------------------------------------------------------------------- */

const MY_POST_IDS_KEY = "hive_my_post_ids";
const HIDDEN_POST_IDS_KEY = "hive_hidden_post_ids";

function readIds(key) {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function writeIds(key, ids) {
  try {
    window.localStorage.setItem(key, JSON.stringify([...new Set(ids)]));
  } catch {
    /* storage unavailable: ignore */
  }
}

/* ---------- my posts (published on this device) ---------- */

export function getStoredPostIds() {
  return readIds(MY_POST_IDS_KEY);
}

export function rememberMyPostId(id) {
  if (id === null || id === undefined || id === "") return;
  writeIds(MY_POST_IDS_KEY, [...getStoredPostIds(), String(id)]);
}

/* ---------- hidden posts ---------- */

export function getHiddenPostIds() {
  return readIds(HIDDEN_POST_IDS_KEY);
}

export function hidePostId(id) {
  if (id === null || id === undefined || id === "") return getHiddenPostIds();
  const next = [...getHiddenPostIds(), String(id)];
  writeIds(HIDDEN_POST_IDS_KEY, next);
  return [...new Set(next)];
}

export function unhidePostId(id) {
  const next = getHiddenPostIds().filter((x) => x !== String(id));
  writeIds(HIDDEN_POST_IDS_KEY, next);
  return next;
}

/* ---------- ownership ---------- */

const lower = (v) => String(v ?? "").trim().toLowerCase();

/*
  Decide if a post belongs to the logged-in user.
  It checks (in this order):
   1. an "is mine" flag from the backend  (is_mine / is_owner / mine / is_author)
   2. a post id saved on this device when the user published it
   3. an author id (plain or nested object) that matches the user's id
   4. an author username / email that matches the user
   5. the author name (only when the post is not anonymous)
*/
export function isMyPost(post, user) {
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

  // 2. ids remembered on this device
  const postOwnId = post.id ?? post.post_id;
  if (
    postOwnId !== undefined &&
    postOwnId !== null &&
    getStoredPostIds().includes(String(postOwnId))
  ) {
    return true;
  }

  // 3. author id (plain value or nested object)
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

  // 4. username / email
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