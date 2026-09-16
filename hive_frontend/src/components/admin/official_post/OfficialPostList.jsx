import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem.js";
import officialPostService from "../../../services/admin/officialPostService.js";
import OfficialPostEditModal from "./OfficialPostEditModal.jsx";

// ── Constants ─────────────────────────────────────────────────────────────────

const STATUS_BADGE = {
    active:   "bg-[#317C40] text-white px-3 py-0.5 rounded-full text-xs font-semibold",
    inactive: "bg-[#555555] text-white px-3 py-0.5 rounded-full text-xs font-semibold",
};

const PUBLIC_PAGE_URL = import.meta.env.VITE_PUBLIC_URL || "http://localhost:5173/learn-hiv";

// ── Component ─────────────────────────────────────────────────────────────────

function OfficialPostList() {
    const [selectedPost, setSelectedPost] = useState(null);
    const [modalOpen, setModalOpen]       = useState(false);

    const { data: response, isLoading, isError, refetch } = useQuery({
        queryKey: ["officialPostList"],
        queryFn:  officialPostService.getList,
        retry: 1,
    });

    const posts = response?.data || [];

    // ── Handlers ──────────────────────────────────────────────────────────────

    const handleEdit = (post) => {
        setSelectedPost(post);
        setModalOpen(true);
    };

    const handleClose = () => {
        setModalOpen(false);
        setSelectedPost(null);
    };

    // ── Render ────────────────────────────────────────────────────────────────

    return (
        <div className={DS.pageWrapper}>
            <div className={DS.innerWrapper}>

                {/* Top action */}
                <div className="flex justify-end">
                    <a
                        href={PUBLIC_PAGE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 bg-[#333] hover:bg-[#222] text-white px-4 py-2 rounded-lg text-sm font-semibold transition"
                    >
                        <ExternalLink className="w-4 h-4" />
                        View Public Page
                    </a>
                </div>

                {/* Section cards */}
                {isLoading ? (
                    <p className={DS.tableLoading}>Loading official posts...</p>
                ) : isError ? (
                    <p className={DS.tableError}>Error loading official posts.</p>
                ) : posts.length === 0 ? (
                    <p className={DS.tableEmpty}>No official posts found.</p>
                ) : (
                    <div className="space-y-4">
                        {posts.map((post) => (
                            <div
                                key={post.offpost_id}
                                className="bg-white rounded-xl border border-[#ead8d8] shadow-sm overflow-hidden"
                            >
                                {/* Section header */}
                                <div className="flex items-center justify-between px-5 py-4 border-b border-[#ead8d8]">
                                    <div className="flex items-center gap-3">
                                        {/* Red left accent */}
                                        <div className="w-1 h-5 bg-[#8A1B1B] rounded-full flex-shrink-0" />
                                        <h2 className="text-base font-bold text-[#333]">
                                            {post.offpost_title}
                                        </h2>
                                        <span className={STATUS_BADGE[post.offpost_status] || STATUS_BADGE.inactive}>
                                            {post.offpost_status === "active" ? "Active" : "Inactive"}
                                        </span>
                                    </div>
                                    <button
                                        onClick={() => handleEdit(post)}
                                        className={DS.btnOutline}
                                    >
                                        UPDATE
                                    </button>
                                </div>

                                {/* Lines preview */}
                                <div className="px-5 py-4 space-y-2">
                                    {post.lines.length === 0 ? (
                                        <p className="text-sm text-[#999] italic">
                                            No content yet. Click UPDATE to add lines.
                                        </p>
                                    ) : (
                                        post.lines.map((line) => (
                                            <p
                                                key={line.line_id}
                                                className="text-sm text-[#333] leading-relaxed"
                                            >
                                                {line.line_content}
                                            </p>
                                        ))
                                    )}
                                </div>

                                {/* Footer meta */}
                                {post.offpost_updated_by && (
                                    <div className="px-5 py-2 border-t border-[#ead8d8] bg-[#FFF9F9]">
                                        <p className="text-xs text-[#999]">
                                            Last updated by{" "}
                                            <span className="font-semibold text-[#666]">
                                                {post.offpost_updated_by}
                                            </span>
                                            {post.offpost_updated_at && (
                                                <> &bull; {formatDate(post.offpost_updated_at)}</>
                                            )}
                                        </p>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Edit Modal */}
            <OfficialPostEditModal
                isOpen={modalOpen}
                post={selectedPost}
                onClose={handleClose}
                onSaved={refetch}
            />
        </div>
    );
}

export default OfficialPostList;