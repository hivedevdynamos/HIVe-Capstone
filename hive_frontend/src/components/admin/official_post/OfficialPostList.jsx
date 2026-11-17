import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
    ExternalLink,
    Plus,
    Pencil,
    Layers,
    Info,
    X,
} from "lucide-react";

import { DS, formatDate } from "../../../styles/adminDesignSystem.js";
import officialPostService from "../../../services/admin/officialPostService.js";
import preventionPostService from "../../../services/admin/preventionPostService.js";

import OfficialPostEditModal from "./OfficialPostEditModal.jsx";
import OfficialPostNewModal from "./OfficialPostNewModal.jsx";
import PreventionPostModal from "./PreventionPostModal.jsx";
import ConfirmModal from "../shared/ConfirmModal.jsx";
import Breadcrumb from "../shared/Breadcrumb.jsx";
import PageBanner from "../shared/PageBanner.jsx";
import getErrorMessage from "../../../services/admin/getErrorMessage.js";
import useNotifDeepLink from "../../../utils/useNotifDeepLink.js";

/* -------------------------------------------------------------------------- */
/* CONSTANTS                                                                  */
/* -------------------------------------------------------------------------- */

const PUBLIC_PAGE_URL =
    import.meta.env.VITE_PUBLIC_URL || "/learn";

const BTN_PRIMARY =
    "inline-flex items-center justify-center gap-2 h-10 rounded-lg bg-white px-4 text-sm font-semibold text-brand transition hover:bg-tint disabled:cursor-not-allowed disabled:opacity-50";

const BTN_SOFT =
    "inline-flex items-center justify-center gap-2 h-10 rounded-lg border border-white/30 bg-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/20";

const PILL_BASE =
    "inline-flex items-center justify-center gap-1.5 h-8 rounded-full px-4 text-xs font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50";

const PILL_CORAL = `${PILL_BASE} bg-[#FF6B6B] hover:bg-[#ff5252]`;
const PILL_GREEN = `${PILL_BASE} bg-[#317C40] hover:bg-[#265a32]`;
const PILL_GREY  = `${PILL_BASE} bg-[#777777] hover:bg-[#5f5f5f]`;

const CARD = "overflow-hidden rounded-xl border border-line bg-white shadow-sm";

const CARD_HEADER =
    "flex flex-wrap items-center justify-between gap-3 border-b border-line bg-tint/40 px-4 sm:px-5 py-3";

const HIGHLIGHT = "ring-2 ring-brand ring-offset-2";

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
                className="h-40 w-full sm:h-28 sm:w-44 shrink-0 rounded-lg bg-black object-cover"
            />
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            className="h-40 w-full sm:h-28 sm:w-28 shrink-0 rounded-lg border border-line bg-white object-cover"
        />
    );
}

function EmptyBox({ title, text }) {
    return (
        <div className="rounded-2xl border border-line bg-white px-5 py-10 text-center">
            <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-tint text-brand flex items-center justify-center">
                <Layers className="w-7 h-7" />
            </div>
            <p className="text-sm font-semibold text-brand">{title}</p>
            {text && <p className="mt-1 text-xs text-ink-faint">{text}</p>}
        </div>
    );
}

function SectionTitle({ eyebrow, watermark, title, subtitle, count, countLabel, children }) {
    return (
        <PageBanner eyebrow={eyebrow} title={title} subtitle={subtitle} watermark={watermark}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                {typeof count === "number" ? (
                    <div className="rounded-lg border border-white/20 bg-white/15 px-4 py-2 text-sm font-semibold">
                        {countLabel}: <span className="font-bold">{count}</span>
                    </div>
                ) : <span />}
                {children}
            </div>
        </PageBanner>
    );
}

/**
 * One post card, used for both Prevention and Educational posts.
 *  lines   - [{ key, text }]
 *  actions - buttons shown in the header
 */
function PostCard({
    id, highlighted, section, title, active, actions,
    media, lines, updatedBy, updatedAt,
}) {
    return (
        <article id={id} className={`${CARD} ${highlighted ? HIGHLIGHT : ""}`}>
            <div className={CARD_HEADER}>
                <div className="flex min-w-0 items-center gap-3">
                    <div className="h-10 w-1 shrink-0 rounded-full bg-brand" />

                    <div className="min-w-0">
                        {section && (
                            <p className="mb-0.5 text-xs font-semibold text-brand">
                                {section}
                            </p>
                        )}
                        <h3 className="break-words text-base font-bold text-ink">{title}</h3>
                    </div>

                    <span className={`shrink-0 ${active ? DS.userStatus.active : DS.userStatus.disabled}`}>
                        {active ? "Active" : "Inactive"}
                    </span>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
            </div>

            <div className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-start sm:px-5">
                {media}
                <div className="min-w-0 flex-1 space-y-2">
                    {lines.length === 0 ? (
                        <p className="text-sm text-ink-faint">
                            No content yet. Click Update to add lines.
                        </p>
                    ) : (
                        lines.map((line) => (
                            <p key={line.key} className="text-sm leading-relaxed text-ink">
                                {line.text}
                            </p>
                        ))
                    )}
                </div>
            </div>

            {updatedBy && (
                <div className="border-t border-line bg-surface px-4 sm:px-5 py-2">
                    <p className="text-xs text-ink-faint">
                        Last updated by{" "}
                        <span className="font-semibold text-brand">{updatedBy}</span>
                        {updatedAt && <> &bull; {formatDate(updatedAt)}</>}
                    </p>
                </div>
            )}
        </article>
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

                <Breadcrumb crumbs={[{ label: "Official Posts" }]} />

                {actionError && (
                    <div className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        <span>{actionError}</span>
                        <button
                            type="button"
                            onClick={() => setActionError("")}
                            aria-label="Dismiss"
                            className="shrink-0 text-red-500 hover:text-red-700"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )}

                {linkError && (
                    <div className="flex items-start justify-between gap-3 rounded-lg border border-[#fde68a] bg-[#fef9c3] px-4 py-3 text-sm text-[#854d0e]">
                        <span>{linkError}</span>
                        <button type="button" onClick={() => setLinkError("")} aria-label="Dismiss">
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )}

                {/* ==========================================================
                    OFFICIAL POSTS
                ========================================================== */}

                <section className="space-y-5">

                    <SectionTitle
                        eyebrow="Section 1"
                        watermark="01"
                        title="Educational Posts"
                        subtitle="Manage official HIV information and educational content."
                        count={officialLoading ? undefined : officialPosts.length}
                        countLabel="Total Educational Posts"
                    >
                        <div className="flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                onClick={() => setNewPostModalOpen(true)}
                                className={BTN_PRIMARY}
                            >
                                <Plus className="h-4 w-4" />
                                New Post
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
                        <p className={DS.tableLoading}>Loading official posts...</p>
                    ) : officialError ? (
                        <p className={DS.tableError}>Error loading official posts.</p>
                    ) : officialPosts.length === 0 ? (
                        <EmptyBox
                            title="No official posts found"
                            text="Create a post to get started."
                        />
                    ) : (
                        <div className="space-y-4">
                            {officialPosts.map((post) => (
                                <PostCard
                                    key={post.offpost_id}
                                    id={`official-post-${post.offpost_id}`}
                                    highlighted={isHighlighted("official", post.offpost_id)}
                                    section={post.offpost_section_name}
                                    title={post.offpost_title}
                                    active={post.offpost_status === "active"}
                                    media={
                                        <PostMedia
                                            src={post.offpost_image}
                                            type={post.offpost_media_type}
                                            alt={post.offpost_title}
                                        />
                                    }
                                    lines={(post.lines || []).map((line) => ({
                                        key: line.line_id,
                                        text: line.line_content,
                                    }))}
                                    updatedBy={post.offpost_updated_by}
                                    updatedAt={post.offpost_updated_at}
                                    actions={
                                        <button
                                            type="button"
                                            onClick={() => handleEdit(post)}
                                            className={PILL_CORAL}
                                        >
                                            <Pencil className="h-3.5 w-3.5" />
                                            Update
                                        </button>
                                    }
                                />
                            ))}
                        </div>
                    )}

                </section>

                {/* DIVIDER */}
                <div className="my-8 border-t-2 border-dashed border-line" />

                {/* ==========================================================
                    PREVENTION POSTS
                ========================================================== */}

                <section className="space-y-5">

                    <SectionTitle
                        eyebrow="Section 2"
                        watermark="02"
                        title="Prevention Posts"
                        subtitle="Manage prevention information by section."
                        count={preventionLoading ? undefined : preventionPosts.length}
                        countLabel="Total Prevention Posts"
                    >
                        <button type="button" onClick={handleNewPreventionPost} className={BTN_PRIMARY}>
                            <Plus className="h-4 w-4" />
                            New Prevention Post
                        </button>
                    </SectionTitle>

                    {/* PUBLIC SLOT TRACKER */}
                    <div className="rounded-2xl border border-dashed border-brand/40 bg-tint/50 p-4 sm:p-5">
                        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">

                            {/* Ring gauge */}
                            <div className="relative h-24 w-24 shrink-0 self-center sm:self-auto">
                                <svg viewBox="0 0 72 72" className="h-full w-full -rotate-90" aria-hidden="true">
                                    <circle cx="36" cy="36" r="30" fill="none" strokeWidth="8" className="stroke-white" />
                                    <circle
                                        cx="36"
                                        cy="36"
                                        r="30"
                                        fill="none"
                                        strokeWidth="8"
                                        strokeLinecap="round"
                                        className="stroke-brand transition-all duration-500"
                                        strokeDasharray={`${(preventionProgress / 100) * 188.5} 188.5`}
                                    />
                                </svg>
                                <div className="absolute inset-0 flex flex-col items-center justify-center">
                                    <span className="text-xl font-extrabold leading-none text-brand">
                                        {activePublicCount}/{preventionPublicLimit}
                                    </span>
                                    <span className="mt-1 text-[10px] font-semibold text-ink-muted">Active</span>
                                </div>
                            </div>

                            <div className="min-w-0 flex-1 space-y-3">
                                <div>
                                    <p className="text-sm font-bold text-brand">Public Prevention Posts</p>
                                    <p className="mt-0.5 text-xs text-ink-muted">
                                        Only the four newest active Prevention posts can appear
                                        on the public Community page.
                                    </p>
                                </div>

                                {/* Slots */}
                                <div className="flex flex-wrap gap-2" aria-label="Public publishing slots">
                                    {Array.from({ length: Math.min(preventionPublicLimit, 12) }).map((_, i) => {
                                        const filled = i < activePublicCount;
                                        return (
                                            <span
                                                key={i}
                                                className={`flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold ${
                                                    filled
                                                        ? "bg-brand text-white"
                                                        : "border border-dashed border-brand/40 bg-white text-brand/50"
                                                }`}
                                            >
                                                {i + 1}
                                            </span>
                                        );
                                    })}
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2">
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
                                    <p className="text-xs text-ink-faint">
                                        Inactive posts do not occupy public slots.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Admin reminder */}
                        <div className="mt-4 flex items-start gap-2.5 border-t border-brand/15 pt-4">
                            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                            <p className="text-xs leading-relaxed text-ink-muted">
                                <span className="font-semibold text-brand">Admin reminder: </span>
                                Maintain a maximum of four active Prevention posts.
                                Prioritize accurate, relevant, and essential HIV
                                prevention information. This limit helps keep the
                                public Community page organized, readable, and easy
                                for users to understand.
                            </p>
                        </div>
                    </div>

                    {/* PREVENTION POST LIST */}
                    {preventionLoading ? (
                        <p className={DS.tableLoading}>Loading prevention posts...</p>
                    ) : preventionError ? (
                        <p className={DS.tableError}>Error loading prevention posts.</p>
                    ) : preventionPosts.length === 0 ? (
                        <EmptyBox
                            title="No prevention posts found"
                            text="Create a prevention post to get started."
                        />
                    ) : (
                        <div className="space-y-4">
                            {preventionPosts.map((post) => {
                                const active = post.prevpost_status === "active";
                                return (
                                    <PostCard
                                        key={post.prevpost_id}
                                        id={`prevention-post-${post.prevpost_id}`}
                                        highlighted={isHighlighted("prevention", post.prevpost_id)}
                                        section={post.prevpost_section_name || "Unassigned Section"}
                                        title={post.prevpost_title}
                                        active={active}
                                        media={
                                            <PostMedia
                                                src={post.prevpost_image}
                                                type="image"
                                                alt={post.prevpost_title}
                                            />
                                        }
                                        lines={(post.lines || []).map((line, index) => ({
                                            key: line.prevline_id || `${post.prevpost_id}-${index}`,
                                            text: line.prevline_content,
                                        }))}
                                        updatedBy={post.prevpost_updated_by}
                                        updatedAt={post.prevpost_updated_at}
                                        actions={
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => handleEditPreventionPost(post)}
                                                    className={PILL_CORAL}
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                    Update
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setConfirmTarget({ kind: "post", item: post })
                                                    }
                                                    className={active ? PILL_GREY : PILL_GREEN}
                                                >
                                                    {active ? "Deactivate" : "Activate"}
                                                </button>
                                            </>
                                        }
                                    />
                                );
                            })}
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