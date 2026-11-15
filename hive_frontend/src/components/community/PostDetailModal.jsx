import { useEffect, useState } from "react";

const POP =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95";

const chatInputCls =
  "h-11 min-w-0 flex-1 rounded-full border border-[#EFAD32] bg-white px-4 text-sm text-[#481706] outline-none transition placeholder:text-[#5F2609]/50 focus:border-[#B2200F] focus:ring-2 focus:ring-[#F7CA60]";
const sendBtnCls =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#CA571F] to-[#B2200F] text-white shadow-md transition hover:scale-110 active:scale-90 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100";

const HeartIcon = ({ filled }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
  </svg>
);

const CommentIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
  </svg>
);

const SendIcon = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
    <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" />
  </svg>
);

const Avatar = ({ size = "h-10 w-10", icon = "h-6 w-6" }) => (
  <div className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#F7CA60] to-[#EFAD32] text-[#5F2609] ${size}`}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={icon}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
    </svg>
  </div>
);

function PostDetailModal({
  post,
  style,
  authorName,
  timeAgo,
  isPublic,
  isLiked,
  likeCount,
  onLike,
  onReport,
  onClose,
  comments,
  loadingComments,
  commentDraft,
  setCommentDraft,
  sendingComment,
  onSubmitComment,
  replyToCommentId,
  setReplyToCommentId,
  replyDraft,
  setReplyDraft,
  sendingReply,
  onSubmitReply,
}) {
  const media = Array.isArray(post.media_items) ? post.media_items : [];
  const [index, setIndex] = useState(0);
  const current = media[index];
  const hasMedia = media.length > 0;

  useEffect(() => {
    setIndex(0);
  }, [post.id]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (media.length > 1 && e.target.tagName !== "INPUT") {
        if (e.key === "ArrowRight") setIndex((i) => (i + 1) % media.length);
        if (e.key === "ArrowLeft")
          setIndex((i) => (i - 1 + media.length) % media.length);
      }
    };

    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, media.length]);

  const openLogin = () =>
    window.dispatchEvent(new Event("hive:open-public-login"));

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-[#2a0d04]/80 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={post.title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`hive-screen relative w-full max-h-[92vh] overflow-y-auto rounded-[26px] border-4 border-white bg-[#FFF8E6] text-[#481706] shadow-[0_12px_0_rgba(0,0,0,0.3)] lg:h-[88vh] lg:overflow-hidden ${
          hasMedia ? "max-w-[1100px]" : "max-w-[640px] lg:h-auto lg:max-h-[88vh]"
        }`}
      >
        {/* close */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close post"
          className={`absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-[#B2200F] text-xl font-bold text-white shadow-lg ${POP}`}
        >
          ×
        </button>

        <div
          className={`grid h-full ${
            hasMedia ? "lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]" : ""
          }`}
        >
          {/* ============ MEDIA (square, never cropped) ============ */}
          {hasMedia && (
            <div className="relative aspect-square w-full bg-[#1a0803] lg:aspect-auto lg:h-full lg:min-h-[480px]">
              {current.media_type === "video" ? (
                <video
                  key={current.id}
                  src={current.media_link}
                  controls
                  preload="metadata"
                  className="absolute inset-0 h-full w-full object-contain"
                />
              ) : (
                <img
                  key={current.id}
                  src={current.media_link}
                  alt="Post attachment"
                  className="absolute inset-0 h-full w-full object-contain"
                />
              )}

              {media.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setIndex((i) => (i - 1 + media.length) % media.length)
                    }
                    aria-label="Previous photo"
                    className={`absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#481706]/80 text-2xl leading-none text-white ${POP}`}
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => setIndex((i) => (i + 1) % media.length)}
                    aria-label="Next photo"
                    className={`absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#481706]/80 text-2xl leading-none text-white ${POP}`}
                  >
                    ›
                  </button>

                  <div className="absolute inset-x-0 bottom-3 z-10 flex items-center justify-center gap-2">
                    {media.map((m, i) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setIndex(i)}
                        aria-label={`Show item ${i + 1}`}
                        aria-current={i === index}
                        className={`h-2.5 rounded-full transition-all duration-300 ${
                          i === index
                            ? "w-8 bg-[#F7CA60]"
                            : "w-2.5 bg-white/60 hover:bg-white"
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* ============ DETAILS ============ */}
          <div className="flex min-h-0 min-w-0 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 pt-5 sm:px-6">
              <div className="flex items-center justify-between gap-3 pr-12">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-bold text-white shadow-md ${style.avatar}`}
                    aria-hidden="true"
                  >
                    {authorName.charAt(0).toUpperCase()}
                  </span>
                  <div className="flex min-w-0 flex-col leading-tight">
                    <span className="truncate text-sm font-bold text-[#481706]">
                      {authorName}
                    </span>
                    <span className="text-xs text-[#5F2609]/70">
                      {timeAgo(post.created_at)}
                    </span>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-full px-4 py-1 text-xs font-bold shadow-sm ${style.badge}`}
                >
                  {post.category}
                </span>
              </div>

              <h3 className="f-head mt-4 break-words text-2xl text-[#481706] sm:text-3xl">
                {post.title}
              </h3>

              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#5F2609] sm:text-base">
                {post.content}
              </p>

              {/* COMMENTS */}
              <div className="mt-6 border-t-2 border-dashed border-[#EFAD32]/60 pt-4">
                <h4 className="f-head text-xl text-[#B2200F]">
                  Comments ({comments.length})
                </h4>

                {loadingComments ? (
                  <p className="py-3 text-sm text-[#5F2609]">Loading comments...</p>
                ) : comments.length === 0 ? (
                  <p className="py-3 text-sm text-[#5F2609]">
                    No comments yet. Be the first to comment!
                  </p>
                ) : (
                  <div className="mt-3 space-y-5">
                    {comments.map((comment) => {
                      const replies = Array.isArray(comment.replies)
                        ? comment.replies
                        : [];
                      const name =
                        comment.author_display ||
                        comment.author_name ||
                        "Anonymous";

                      return (
                        <div key={comment.id} className="flex gap-3">
                          <Avatar size="h-10 w-10" icon="h-6 w-6" />

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-[#481706]">
                                {name}
                              </span>
                              <span className="text-xs text-[#5F2609]/60">
                                {timeAgo(comment.created_at)}
                              </span>
                            </div>

                            <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#481706]">
                              {comment.text || comment.content || comment.comment || ""}
                            </p>

                            {!isPublic && (
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyToCommentId(
                                    replyToCommentId === comment.id ? null : comment.id
                                  );
                                  setReplyDraft("");
                                }}
                                className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#CA571F] transition hover:translate-x-1 hover:text-[#B2200F]"
                              >
                                <CommentIcon />
                                Reply
                              </button>
                            )}

                            {!isPublic && replyToCommentId === comment.id && (
                              <div className="mt-3 border-l-2 border-[#EFAD32] pl-3">
                                <p className="mb-2 text-xs font-semibold text-[#CA571F]">
                                  Reply to {name}
                                </p>
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={replyDraft}
                                    onChange={(e) => setReplyDraft(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter" && !sendingReply) {
                                        onSubmitReply(post.id, comment.id);
                                      }
                                    }}
                                    placeholder="Write a reply..."
                                    aria-label="Write a reply"
                                    className={chatInputCls}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => onSubmitReply(post.id, comment.id)}
                                    disabled={sendingReply || !replyDraft.trim()}
                                    aria-label="Send reply"
                                    className={sendBtnCls}
                                  >
                                    <SendIcon />
                                  </button>
                                </div>
                              </div>
                            )}

                            {replies.length > 0 && (
                              <div className="mt-3 space-y-3 border-l-2 border-[#EFAD32] pl-3">
                                {replies.map((reply) => (
                                  <div key={reply.id} className="flex gap-2.5">
                                    <Avatar size="h-8 w-8" icon="h-5 w-5" />
                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-xs font-bold text-[#481706]">
                                          {reply.author_display || reply.author_name || "Anonymous"}
                                        </span>
                                        <span className="text-[11px] text-[#5F2609]/60">
                                          {timeAgo(reply.created_at)}
                                        </span>
                                      </div>
                                      <p className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#5F2609]">
                                        {reply.text || reply.content || reply.comment || ""}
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
              </div>
            </div>

            {/* ACTION BAR + COMMENT INPUT (always visible) */}
            <div className="border-t-2 border-[#CA571F]/25 bg-white/70 px-4 py-3 sm:px-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#5F2609]">
                <button
                  type="button"
                  onClick={() => {
                    if (!isPublic) onLike(post.id);
                  }}
                  disabled={isPublic}
                  aria-pressed={isLiked}
                  aria-label="Like post"
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                    isLiked
                      ? "bg-[#B2200F] text-white"
                      : "bg-white hover:text-[#B2200F]"
                  } ${
                    isPublic
                      ? "cursor-default"
                      : "cursor-pointer hover:scale-110 active:scale-90"
                  }`}
                >
                  <HeartIcon filled={isLiked} />
                  <span>{likeCount}</span>
                </button>

                <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5">
                  <CommentIcon />
                  {comments.length}
                </span>

                <button
                  type="button"
                  onClick={onReport}
                  className="ml-auto rounded-full px-3 py-1.5 text-xs font-bold text-[#5F2609] transition hover:bg-[#B2200F]/10 hover:text-[#B2200F]"
                >
                  Report
                </button>
              </div>

              {isPublic ? (
                <button
                  type="button"
                  onClick={openLogin}
                  className={`f-head mt-3 h-11 w-full rounded-full border-2 border-white bg-gradient-to-b from-[#EFAD32] to-[#CA571F] text-base uppercase tracking-wide text-white shadow-[0_4px_0_#481706] ${POP}`}
                >
                  Join Community to comment
                </button>
              ) : (
                <div className="mt-3 flex items-center gap-2">
                  <Avatar size="h-9 w-9" icon="h-5 w-5" />
                  <input
                    type="text"
                    value={commentDraft}
                    onChange={(e) => setCommentDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !sendingComment) {
                        onSubmitComment(post.id);
                      }
                    }}
                    placeholder="Write a comment..."
                    aria-label="Write a comment"
                    className={chatInputCls}
                  />
                  <button
                    type="button"
                    onClick={() => onSubmitComment(post.id)}
                    disabled={sendingComment || !commentDraft.trim()}
                    aria-label="Send comment"
                    className={sendBtnCls}
                  >
                    <SendIcon />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PostDetailModal;