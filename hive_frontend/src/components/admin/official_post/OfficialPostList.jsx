import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
    ExternalLink,
    Plus,
    Pencil,
    Layers,
    X,
} from "lucide-react";

import { DS, formatDate } from "../../../styles/adminDesignSystem.js";
import officialPostService from "../../../services/admin/officialPostService.js";
import preventionPostService from "../../../services/admin/preventionPostService.js";

import OfficialPostEditModal from "./OfficialPostEditModal.jsx";
import OfficialPostNewModal from "./OfficialPostNewModal.jsx";
import PreventionPostModal from "./PreventionPostModal.jsx";
import ConfirmModal from "../shared/ConfirmModal.jsx";
import getErrorMessage from "../../../services/admin/getErrorMessage.js";
import useNotifDeepLink from "../../../utils/useNotifDeepLink.js";

/* -------------------------------------------------------------------------- */
/* CONSTANTS                                                                  */
/* -------------------------------------------------------------------------- */

const STATUS_BADGE = {
    active: "bg-[#2E7D3A] text-white px-3 py-0.5 rounded-full text-xs font-semibold",
    inactive: "bg-[#777777] text-white px-3 py-0.5 rounded-full text-xs font-semibold",
};

const PUBLIC_PAGE_URL =
    import.meta.env.VITE_PUBLIC_URL || "/learn";

const BTN_PRIMARY =
    "inline-flex items-center justify-center gap-2 rounded-lg bg-[#8A1B1B] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#6d1515] disabled:cursor-not-allowed disabled:opacity-50";

const BTN_SOFT =
    "inline-flex items-center justify-center gap-2 rounded-lg border border-[#EAD8D8] bg-[#F8D7D7] px-4 py-2 text-sm font-semibold text-[#8A1B1B] transition hover:bg-[#f2c4c4]";

const PILL_BASE =
    "inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-1 text-xs font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50";

const PILL_CORAL = `${PILL_BASE} bg-[#F26B6B] hover:bg-[#E25555]`;
const PILL_GREEN = `${PILL_BASE} bg-[#2E7D3A] hover:bg-[#256331]`;
const PILL_GREY = `${PILL_BASE} bg-[#777777] hover:bg-[#5f5f5f]`;

const CARD = "overflow-hidden rounded-xl border border-[#EAD8D8] bg-white shadow-sm";

const CARD_HEADER =
    "flex flex-wrap items-center justify-between gap-3 border-b border-[#EAD8D8] bg-[#FDF1F1] px-5 py-3";

const CARD_FOOTER = "border-t border-[#EAD8D8] bg-[#FFF9F9] px-5 py-2";
const HIGHLIGHT = "ring-2 ring-[#8A1B1B] ring-offset-2";

/* -------------------------------------------------------------------------- */
/* SMALL SHARED PIECES                                                        */
/* -------------------------------------------------------------------------- */

function PostMedia({ src, type, alt }) {
    if (!src) return null;

    if (type === "video") {
        return (
            <video
                src={src}
                controls
                className="h-28 w-44 flex-shrink-0 rounded-lg bg-black object-cover"
            />
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            className="h-28 w-28 flex-shrink-0 rounded-lg border border-[#EAD8D8] bg-[#fafafa] object-cover"
        />
    );
}

function PostBody({ media, children }) {
    return (
        <div className="flex items-start gap-4 px-5 py-4">
            {media}
            <div className="min-w-0 flex-1 space-y-2">{children}</div>
        </div>
    );
}

function PostFooter({ updatedBy, updatedAt }) {
    if (!updatedBy) return null;

    return (
        <div className={CARD_FOOTER}>
            <p className="text-xs text-[#999]">
                Last updated by{" "}
                <span className="font-semibold text-[#8A1B1B]">
                    {updatedBy}
                </span>
                {updatedAt && <> &bull; {formatDate(updatedAt)}</>}
            </p>
        </div>
    );
}

function SectionTitle({ title, subtitle, children }) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
                <h1 className="text-2xl font-bold text-[#8A1B1B]">
                    {title}
                </h1>
                <p className="mt-1 text-sm text-[#a05a5a]">
                    {subtitle}
                </p>
            </div>
            {children}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* MAIN COMPONENT                                                             */
/* -------------------------------------------------------------------------- */

function OfficialPostList() {

    /* ------------------------- OFFICIAL POST STATE ------------------------ */

    const [selectedPost, setSelectedPost] = useState(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [newPostModalOpen, setNewPostModalOpen] = useState(false);

    /* ----------------------- PREVENTION POST STATE ------------------------ */

    const [selectedPreventionPost, setSelectedPreventionPost] = useState(null);
    const [preventionModalOpen, setPreventionModalOpen] = useState(false);

    const [confirmTarget, setConfirmTarget] = useState(null);
    const [confirming, setConfirming] = useState(false);
    const [actionError, setActionError] = useState("");

    const [pendingTarget, setPendingTarget] = useState(null);   // { kind, id }
    const [highlight, setHighlight]         = useState(null);
    const [linkError, setLinkError]         = useState("");
    /* --------------------------- OFFICIAL QUERY -------------------------- */

    const {
        data: officialResponse,
        isLoading: officialLoading,
        isError: officialError,
        refetch: refetchOfficial,
    } = useQuery({
        queryKey: ["officialPostList"],
        queryFn: officialPostService.getList,
        retry: 1,
    });

    const officialPosts = officialResponse?.data || [];

    /* ------------------------- PREVENTION QUERIES ------------------------- */

    const {
        data: preventionResponse,
        isLoading: preventionLoading,
        isError: preventionError,
        refetch: refetchPrevention,
    } = useQuery({
        queryKey: ["preventionPostList"],
        queryFn: preventionPostService.getList,
        retry: 1,
    });

    const {
        data: sectionResponse,
        refetch: refetchSections,
    } = useQuery({
        queryKey: ["preventionPostSections"],
        queryFn: preventionPostService.getSections,
        retry: 1,
    });

    const preventionPosts = preventionResponse?.data || [];
    const preventionSections = sectionResponse?.data || [];

    /* ---------------------- PUBLIC PREVENTION LIMIT ----------------------- */

    const activePublicCount = Number(
        preventionResponse?.active_public_count ?? 0
    );

    const preventionPublicLimit = Number(
        preventionResponse?.public_limit ?? 4
    );

    const remainingPublicSlots = Math.max(
        preventionPublicLimit - activePublicCount,
        0
    );

    const preventionLimitReached =
        activePublicCount >= preventionPublicLimit;

    const preventionProgress = preventionPublicLimit > 0
        ? Math.min(
            (activePublicCount / preventionPublicLimit) * 100,
            100
        )
        : 0;

    /* ---------------------------------------------------------------------- */
    /* OFFICIAL POST HANDLERS                                                 */
    /* ---------------------------------------------------------------------- */

    // /admin/post?id=4&kind=official  |  /admin/post?id=2&kind=prevention
    useNotifDeepLink(({ id, kind }) => {
        if (!id || !["official", "prevention"].includes(kind)) return;
        setLinkError("");
        setPendingTarget({ kind, id: Number(id) });
    });

    // Resolve once the lists have loaded
    useEffect(() => {
        if (!pendingTarget) return;

        const isOfficial = pendingTarget.kind === "official";
        if (isOfficial ? officialLoading : preventionLoading) return;

        const list  = (isOfficial ? officialResponse : preventionResponse)?.data || [];
        const idKey = isOfficial ? "offpost_id" : "prevpost_id";

        if (list.some((p) => p[idKey] === pendingTarget.id)) {
            setHighlight(pendingTarget);
        } else {
            setLinkError("That post no longer exists.");
        }
        setPendingTarget(null);
    }, [pendingTarget, officialLoading, preventionLoading, officialResponse, preventionResponse]);

    // Scroll to the card, then clear the highlight
    useEffect(() => {
        if (!highlight) return;
        document
            .getElementById(`${highlight.kind}-post-${highlight.id}`)
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
        const timer = setTimeout(() => setHighlight(null), 4000);
        return () => clearTimeout(timer);
    }, [highlight]);

    const isHighlighted = (kind, id) =>
        highlight?.kind === kind && highlight?.id === id;

    const handleEdit = (post) => {
        setSelectedPost(post);
        setModalOpen(true);
    };

    const handleClose = () => {
        setModalOpen(false);
        setSelectedPost(null);
    };

    const handlePostCreated = () => {
        setNewPostModalOpen(false);
        refetchOfficial();
    };

    /* ---------------------------------------------------------------------- */
    /* PREVENTION POST HANDLERS                                               */
    /* ---------------------------------------------------------------------- */

    const handleNewPreventionPost = () => {
        setSelectedPreventionPost(null);
        setPreventionModalOpen(true);
    };

    const handleEditPreventionPost = (post) => {
        setSelectedPreventionPost(post);
        setPreventionModalOpen(true);
    };

    const handleClosePreventionModal = () => {
        setPreventionModalOpen(false);
        setSelectedPreventionPost(null);
    };

    const handlePreventionPostSaved = () => {
        setPreventionModalOpen(false);
        setSelectedPreventionPost(null);
        refetchPrevention();
    };

    const handlePreventionSectionCreated = async () => {
        try {
            await refetchSections();
        } catch (error) {
            console.error("Error refreshing prevention sections:", error);
        }
    };

    /* ---------------------------------------------------------------------- */
    /* CONFIRM ACTIVATE / DEACTIVATE                                          */
    /* ---------------------------------------------------------------------- */

    const handleConfirmToggle = async () => {
        if (!confirmTarget) return;

        setConfirming(true);
        setActionError("");

        try {
            if (confirmTarget.kind === "post") {
                await preventionPostService.toggleStatus(
                    confirmTarget.item.prevpost_id
                );
            } else {
                await preventionPostService.toggleSectionStatus(
                    confirmTarget.item.prevsection_id
                );
            }

            await Promise.all([
                refetchPrevention(),
                refetchSections(),
            ]);

            setConfirmTarget(null);
        } catch (error) {
            console.error("Error changing status:", error);
            setActionError(getErrorMessage(error));
            setConfirmTarget(null);
        } finally {
            setConfirming(false);
        }
    };

    const confirmProps = (() => {
        if (!confirmTarget) return null;

        const isPost = confirmTarget.kind === "post";
        const item = confirmTarget.item;

        const currentlyActive = isPost
            ? item.prevpost_status === "active"
            : item.prevsection_status === "active";

        const label = isPost ? "post" : "section";

        return {
            title: `${currentlyActive ? "Deactivate" : "Activate"} this ${label}?`,
            description: currentlyActive
                ? [
                    `This action will deactivate this ${label}.`,
                    isPost
                        ? "It will no longer be visible on the public page."
                        : "Its posts will no longer be visible on the public page.",
                ]
                : [
                    `This action will activate this ${label}.`,
                    isPost
                        ? "It will become visible on the public page."
                        : "Its active posts will become visible on the public page.",
                ],
            itemLabel: isPost ? "Post" : "Section",
            itemName: isPost
                ? item.prevpost_title
                : item.prevsection_name,
            confirmLabel: currentlyActive ? "Deactivate" : "Activate",
            loadingLabel: currentlyActive
                ? "Deactivating..."
                : "Activating...",
        };
    })();

    /* ---------------------------------------------------------------------- */
    /* RENDER                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <div className={DS.pageWrapper}>
            <div className={DS.innerWrapper}>

                {actionError && (
                    <div className="mb-5 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        <span>{actionError}</span>
                        <button
                            type="button"
                            onClick={() => setActionError("")}
                            className="flex-shrink-0 text-red-500 hover:text-red-700"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )}

                {linkError && (
                    <div className="mb-5 flex items-start justify-between gap-3 rounded-lg border border-[#fde68a] bg-[#fef9c3] px-4 py-3 text-sm text-[#854d0e]">
                        <span>{linkError}</span>
                        <button type="button" onClick={() => setLinkError("")}>
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )}

                                {/* ==========================================================
                    PREVENTION POSTS
                ========================================================== */}

                <section className="space-y-5">

                    <SectionTitle
                        title="Prevention Posts"
                        subtitle="Manage prevention information by section."
                    >
                        <button
                            type="button"
                            onClick={handleNewPreventionPost}
                            className={BTN_PRIMARY}
                        >
                            <Plus className="h-4 w-4" />
                            NEW PREVENTION POST
                        </button>
                    </SectionTitle>

                    {/* PUBLIC POST LIMIT */}
                    <div className="rounded-xl border border-[#EAD8D8] bg-white p-5 shadow-sm">

                        <div className="flex flex-wrap items-center justify-between gap-3">

                            {/* LEFT SIDE: TITLE AND ADMIN REMINDER */}
                            <div className="min-w-0 flex-1">

                                <p className="text-sm font-bold text-[#8A1B1B]">
                                    Public Prevention Posts
                                </p>

                                <p className="mt-1 text-xs text-[#777]">
                                    Only the four newest active Prevention posts can appear
                                    on the public Community page.
                                </p>

                                <div className="mt-3 rounded-lg border border-[#EAD8D8] bg-[#FFF9F9] px-4 py-3">
                                    <p className="text-xs font-bold text-[#8A1B1B]">
                                        ADMIN REMINDER
                                    </p>

                                    <p className="mt-1 text-xs leading-relaxed text-[#666]">
                                        Maintain a maximum of four active Prevention posts.
                                        Prioritize accurate, relevant, and essential HIV
                                        prevention information. This limit helps keep the
                                        public Community page organized, readable, and easy
                                        for users to understand.
                                    </p>
                                </div>

                            </div>

                            {/* RIGHT SIDE: POST COUNT */}
                            <div className="text-right">
                                <p className="text-2xl font-extrabold text-[#8A1B1B]">
                                    {activePublicCount}/{preventionPublicLimit}
                                </p>

                                <p className="text-xs font-semibold text-[#777]">
                                    Active public posts
                                </p>
                            </div>

                        </div>

                        {/* PROGRESS BAR */}
                        <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#F8D7D7]">
                            <div
                                className="h-full rounded-full bg-[#8A1B1B] transition-all duration-300"
                                style={{
                                    width: `${preventionProgress}%`,
                                }}
                            />
                        </div>

                        {/* REMAINING SLOTS / LIMIT WARNING */}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">

                            {preventionLimitReached ? (
                                <p className="text-xs font-bold text-red-600">
                                    Public limit reached. Deactivate an active post before
                                    publishing another.
                                </p>
                            ) : (
                                <p className="text-xs font-semibold text-green-700">
                                    {remainingPublicSlots} public publishing slot
                                    {remainingPublicSlots === 1 ? "" : "s"} remaining.
                                </p>
                            )}

                            <p className="text-xs text-[#999]">
                                Inactive posts do not occupy public slots.
                            </p>

                        </div>

                    </div>

                    {/* PREVENTION POST LIST */}
                    {preventionLoading ? (
                        <p className={DS.tableLoading}>
                            Loading prevention posts...
                        </p>
                    ) : preventionError ? (
                        <p className={DS.tableError}>
                            Error loading prevention posts.
                        </p>
                    ) : preventionPosts.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#d9baba] bg-white px-5 py-10 text-center">
                            <Layers className="mx-auto mb-3 h-8 w-8 text-[#c7a0a0]" />

                            <p className="font-semibold text-[#555]">
                                No prevention posts found.
                            </p>

                            <p className="mt-1 text-sm text-[#999]">
                                Create a prevention post to get started.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {preventionPosts.map((post) => (
                                <div
                                    key={post.prevpost_id}
                                    id={`prevention-post-${post.prevpost_id}`}
                                    className={`${CARD} ${isHighlighted("prevention", post.prevpost_id) ? HIGHLIGHT : ""}`}
                                >
                                    {/* HEADER */}
                                    <div className={CARD_HEADER}>
                                        <div className="flex min-w-0 items-center gap-3">

                                            <div className="h-8 w-1 flex-shrink-0 rounded-full bg-[#8A1B1B]" />

                                            <div className="min-w-0">
                                                <p className="mb-0.5 text-xs font-semibold uppercase tracking-wide text-[#8A1B1B]">
                                                    {post.prevpost_section_name || "Unassigned Section"}
                                                </p>

                                                <h3 className="break-words text-base font-bold text-[#333]">
                                                    {post.prevpost_title}
                                                </h3>
                                            </div>

                                            <span
                                                className={
                                                    STATUS_BADGE[post.prevpost_status] ||
                                                    STATUS_BADGE.inactive
                                                }
                                            >
                                                {post.prevpost_status === "active"
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>

                                        </div>

                                        <div className="flex flex-shrink-0 flex-wrap items-center gap-2">

                                            <button
                                                type="button"
                                                onClick={() => handleEditPreventionPost(post)}
                                                className={PILL_CORAL}
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                                UPDATE
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setConfirmTarget({
                                                        kind: "post",
                                                        item: post,
                                                    })
                                                }
                                                className={
                                                    post.prevpost_status === "active"
                                                        ? PILL_GREY
                                                        : PILL_GREEN
                                                }
                                            >
                                                {post.prevpost_status === "active"
                                                    ? "DEACTIVATE"
                                                    : "ACTIVATE"}
                                            </button>

                                        </div>
                                    </div>

                                    {/* IMAGE / TEXT */}
                                    <PostBody
                                        media={
                                            <PostMedia
                                                src={post.prevpost_image}
                                                type="image"
                                                alt={post.prevpost_title}
                                            />
                                        }
                                    >
                                        {!post.lines || post.lines.length === 0 ? (
                                            <p className="text-sm italic text-[#999]">
                                                No content yet. Click UPDATE to add lines.
                                            </p>
                                        ) : (
                                            post.lines.map((line, index) => (
                                                <p
                                                    key={
                                                        line.prevline_id ||
                                                        `${post.prevpost_id}-${index}`
                                                    }
                                                    className="text-sm leading-relaxed text-[#333]"
                                                >
                                                    {line.prevline_content}
                                                </p>
                                            ))
                                        )}
                                    </PostBody>

                                    <PostFooter
                                        updatedBy={post.prevpost_updated_by}
                                        updatedAt={post.prevpost_updated_at}
                                    />

                                </div>
                            ))}
                        </div>
                    )}

                </section>

                {/* DIVIDER */}
                <div className="my-10 border-t-2 border-dashed border-[#e5cccc]" />

                {/* ==========================================================
                    OFFICIAL POSTS
                ========================================================== */}

                <section className="space-y-5">

                    <SectionTitle
                        title="Educational Posts"
                        subtitle="Manage official HIV information and educational content."
                    >
                        <div className="flex flex-wrap items-center gap-3">

                            <button
                                type="button"
                                onClick={() => setNewPostModalOpen(true)}
                                className={BTN_PRIMARY}
                            >
                                <Plus className="h-4 w-4" />
                                NEW POST
                            </button>

                            <a
                                href={PUBLIC_PAGE_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={BTN_SOFT}
                            >
                                <ExternalLink className="h-4 w-4" />
                                View Public Page
                            </a>

                        </div>
                    </SectionTitle>

                    {officialLoading ? (
                        <p className={DS.tableLoading}>
                            Loading official posts...
                        </p>
                    ) : officialError ? (
                        <p className={DS.tableError}>
                            Error loading official posts.
                        </p>
                    ) : officialPosts.length === 0 ? (
                        <p className={DS.tableEmpty}>
                            No official posts found.
                        </p>
                    ) : (
                        <div className="space-y-4">
                            {officialPosts.map((post) => (
                                <div
                                    key={post.offpost_id}
                                    id={`official-post-${post.offpost_id}`}
                                    className={`${CARD} ${isHighlighted("official", post.offpost_id) ? HIGHLIGHT : ""}`}
                                >
                                    {/* HEADER */}
                                    <div className={CARD_HEADER}>
                                        <div className="flex min-w-0 items-center gap-3">

                                            <div className="h-8 w-1 flex-shrink-0 rounded-full bg-[#8A1B1B]" />

                                            <div className="min-w-0">
                                                {post.offpost_section_name && (
                                                    <p className="mb-0.5 text-xs font-semibold uppercase tracking-wide text-[#8A1B1B]">
                                                        {post.offpost_section_name}
                                                    </p>
                                                )}

                                                <h2 className="break-words text-base font-bold text-[#333]">
                                                    {post.offpost_title}
                                                </h2>
                                            </div>

                                            <span
                                                className={
                                                    STATUS_BADGE[post.offpost_status] ||
                                                    STATUS_BADGE.inactive
                                                }
                                            >
                                                {post.offpost_status === "active"
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>

                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => handleEdit(post)}
                                            className={`${PILL_CORAL} flex-shrink-0`}
                                        >
                                            UPDATE
                                        </button>

                                    </div>

                                    {/* IMAGE / TEXT */}
                                    <PostBody
                                        media={
                                            <PostMedia
                                                src={post.offpost_image}
                                                type={post.offpost_media_type}
                                                alt={post.offpost_title}
                                            />
                                        }
                                    >
                                        {!post.lines || post.lines.length === 0 ? (
                                            <p className="text-sm italic text-[#999]">
                                                No content yet. Click UPDATE to add lines.
                                            </p>
                                        ) : (
                                            post.lines.map((line) => (
                                                <p
                                                    key={line.line_id}
                                                    className="text-sm leading-relaxed text-[#333]"
                                                >
                                                    {line.line_content}
                                                </p>
                                            ))
                                        )}
                                    </PostBody>

                                    <PostFooter
                                        updatedBy={post.offpost_updated_by}
                                        updatedAt={post.offpost_updated_at}
                                    />

                                </div>
                            ))}
                        </div>
                    )}

                </section>

            </div>

            {/* MODALS */}

            <OfficialPostEditModal
                isOpen={modalOpen}
                post={selectedPost}
                onClose={handleClose}
                onSaved={refetchOfficial}
            />

            <OfficialPostNewModal
                isOpen={newPostModalOpen}
                onClose={() => setNewPostModalOpen(false)}
                onSaved={handlePostCreated}
            />

            <PreventionPostModal
                isOpen={preventionModalOpen}
                post={selectedPreventionPost}
                sections={preventionSections}
                activePublicCount={activePublicCount}
                publicLimit={preventionPublicLimit}
                onClose={handleClosePreventionModal}
                onSaved={handlePreventionPostSaved}
                onSectionCreated={handlePreventionSectionCreated}
            />

            {confirmProps && (
                <ConfirmModal
                    isOpen={Boolean(confirmTarget)}
                    onClose={() => setConfirmTarget(null)}
                    onConfirm={handleConfirmToggle}
                    isLoading={confirming}
                    title={confirmProps.title}
                    description={confirmProps.description}
                    note="You can change this at any time."
                    itemLabel={confirmProps.itemLabel}
                    itemName={confirmProps.itemName}
                    confirmLabel={confirmProps.confirmLabel}
                    loadingLabel={confirmProps.loadingLabel}
                />
            )}

        </div>
    );
}

export default OfficialPostList;
