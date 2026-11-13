import { useState, useEffect } from "react";
import { X, Trash2, Plus } from "lucide-react";
import officialPostService from "../../../services/admin/officialPostService.js";
import ConfirmModal from "../shared/ConfirmModal.jsx";
import ImageUploadField from "./ImageUploadFeild.jsx";
import getErrorMessage from "../../../services/admin/getErrorMessage.js";

function OfficialPostEditModal({ isOpen, post, onClose, onSaved }) {
    const [title, setTitle] = useState("");
    const [lines, setLines] = useState([]);
    const [image, setImage] = useState(null);

    const [isSaving, setIsSaving] = useState(false);
    const [isTogglingStatus, setIsTogglingStatus] = useState(false);
    const [showDeactivateModal, setShowDeactivateModal] = useState(false);
    const [error, setError] = useState("");

    // Sync form when the selected post changes
    useEffect(() => {
        if (post) {
            setTitle(post.offpost_title || "");
            setImage(post.offpost_image || null);
            setLines(
                post.lines?.length > 0
                    ? post.lines.map((l) => ({ ...l }))
                    : [{ line_id: null, line_order: 1, line_content: "" }]
            );
            setError("");
        }
    }, [post]);

    if (!isOpen || !post) return null;

    const isActive = post.offpost_status === "active";
    // Videos can't be edited from this modal, so we leave them untouched
    const hasVideo = post.offpost_media_type === "video";

    // ── Line handlers ─────────────────────────────────────────────────────────

    const handleLineChange = (index, value) => {
        setLines((prev) =>
            prev.map((l, i) => (i === index ? { ...l, line_content: value } : l))
        );
    };

    const handleAddLine = () => {
        setLines((prev) => [
            ...prev,
            { line_id: null, line_order: prev.length + 1, line_content: "" },
        ]);
    };

    const handleDeleteLine = (index) => {
        if (lines.length === 1) return;
        setLines((prev) => prev.filter((_, i) => i !== index));
    };

    // ── Save ──────────────────────────────────────────────────────────────────

    const handleSave = async () => {
        setError("");

        const trimmedTitle = title.trim();

        const payload = lines.map((l, i) => ({
            line_order: i + 1,
            line_content: l.line_content.trim(),
        }));

        if (!trimmedTitle) {
            setError("Please enter a post title.");
            return;
        }

        if (payload.some((l) => !l.line_content)) {
            setError("All lines must have content before saving.");
            return;
        }

        setIsSaving(true);
        try {
            const postData = {
                offpost_title: trimmedTitle,
                offpost_text: payload.map((l) => l.line_content).join("\n"),
            };

            if (!hasVideo) {
                postData.offpost_image = image || null;
                postData.offpost_media_type = image ? "image" : null;
            }

            await officialPostService.updatePost(post.offpost_id, postData);
            await officialPostService.updateLines(post.offpost_id, payload);

            onSaved();
            onClose();
        } catch (err) {
            setError(getErrorMessage(err, "Failed to save changes."));
        } finally {
            setIsSaving(false);
        }
    };

    // ── Toggle status ─────────────────────────────────────────────────────────

    const handleToggleStatus = async () => {
        setIsTogglingStatus(true);
        try {
            await officialPostService.toggleStatus(post.offpost_id);
            onSaved();
            onClose();
        } catch (err) {
            setError(getErrorMessage(err, "Failed to update status."));
        } finally {
            setIsTogglingStatus(false);
            setShowDeactivateModal(false);
        }
    };

    // ── Render ────────────────────────────────────────────────────────────────

    return (
        <>
            <div className="fixed inset-0 bg-black/40 z-[60] flex items-center justify-center p-4">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl border border-[#EAD8D8] flex flex-col max-h-[90vh]">

                    {/* Header */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAD8D8] bg-[#FDF1F1] rounded-t-xl flex-shrink-0">
                        <div>
                            <div className="flex items-center gap-3">
                                <h3 className="text-lg font-extrabold text-[#8A1B1B] uppercase tracking-wide">
                                    Edit Official Post
                                </h3>
                                <span
                                    className={
                                        isActive
                                            ? "bg-[#2E7D3A] text-white px-3 py-0.5 rounded-full text-xs font-semibold"
                                            : "bg-[#777] text-white px-3 py-0.5 rounded-full text-xs font-semibold"
                                    }
                                >
                                    {isActive ? "Active" : "Inactive"}
                                </span>
                            </div>

                            {post.offpost_section_name && (
                                <p className="text-xs text-[#a05a5a] mt-1">
                                    Section: {post.offpost_section_name}
                                </p>
                            )}
                        </div>

                        <button
                            onClick={onClose}
                            disabled={isSaving}
                            className="p-1 hover:bg-[#F8D7D7] rounded transition disabled:opacity-50"
                        >
                            <X className="w-5 h-5 text-[#8A1B1B]" />
                        </button>
                    </div>

                    {/* Body */}
                    <div className="overflow-y-auto flex-1 px-6 py-4 space-y-5">

                        {/* Title */}
                        <div className="space-y-2">
                            <label className="block text-xs font-bold text-[#8A1B1B] uppercase tracking-wide">
                                Post Title
                            </label>

                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                maxLength={255}
                                disabled={isSaving}
                                placeholder="Enter post title..."
                                className="w-full bg-white text-[#333] text-sm rounded-lg px-3 py-2.5 border border-[#EAD8D8] focus:outline-none focus:ring-2 focus:ring-[#8A1B1B] placeholder-[#aaa]"
                            />
                        </div>

                        {/* Image */}
                        {hasVideo ? (
                            <p className="text-xs text-[#a05a5a] bg-[#FFF5F5] border border-[#EAD8D8] rounded-lg px-3 py-2">
                                This post uses a video. Video media is kept as-is when you save.
                            </p>
                        ) : (
                            <ImageUploadField
                                value={image}
                                onChange={setImage}
                                disabled={isSaving}
                            />
                        )}

                        {/* Lines */}
                        <div className="space-y-3">
                            <label className="block text-xs font-bold text-[#8A1B1B] uppercase tracking-wide">
                                Post Content
                            </label>

                            {lines.map((line, index) => (
                                <div key={index} className="flex items-start gap-3">
                                    <span className="text-xs font-bold text-[#8A1B1B] bg-[#F8D7D7] border border-[#EAD8D8] px-2 py-1.5 rounded-lg flex-shrink-0 mt-1 min-w-[52px] text-center">
                                        LINE {index + 1}
                                    </span>

                                    <textarea
                                        value={line.line_content}
                                        onChange={(e) =>
                                            handleLineChange(index, e.target.value)
                                        }
                                        placeholder="Write text here..."
                                        rows={3}
                                        disabled={isSaving}
                                        className="flex-1 min-w-0 bg-white text-[#333] text-sm rounded-lg px-3 py-2 border border-[#EAD8D8] focus:outline-none focus:ring-2 focus:ring-[#8A1B1B] resize-none placeholder-[#aaa]"
                                    />

                                    <button
                                        onClick={() => handleDeleteLine(index)}
                                        disabled={lines.length === 1 || isSaving}
                                        className="p-1.5 mt-1 hover:bg-[#F8D7D7] rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0"
                                        title="Delete line"
                                    >
                                        <Trash2 className="w-4 h-4 text-[#999] hover:text-[#dc3545]" />
                                    </button>
                                </div>
                            ))}

                            <button
                                onClick={handleAddLine}
                                disabled={isSaving}
                                className="flex items-center gap-2 mt-2 border border-[#8A1B1B] text-[#8A1B1B] hover:bg-[#8A1B1B] hover:text-white px-4 py-1.5 rounded-lg text-sm font-semibold transition disabled:opacity-50"
                            >
                                <Plus className="w-4 h-4" />
                                Another Line
                            </button>
                        </div>

                        {error && (
                            <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                                <p className="text-xs text-red-700">{error}</p>
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="px-6 py-4 border-t border-[#EAD8D8] bg-[#FFF9F9] rounded-b-xl flex justify-between items-center flex-shrink-0">
                        <button
                            onClick={() => setShowDeactivateModal(true)}
                            disabled={isSaving}
                            className={`${
                                isActive
                                    ? "bg-[#777] hover:bg-[#5f5f5f]"
                                    : "bg-[#2E7D3A] hover:bg-[#256331]"
                            } text-white px-4 py-2 rounded-lg text-sm font-semibold transition disabled:opacity-50`}
                        >
                            {isActive ? "Deactivate" : "Activate"}
                        </button>

                        <div className="flex items-center gap-3">
                            <button
                                onClick={onClose}
                                disabled={isSaving}
                                className="bg-white border border-[#EAD8D8] hover:bg-[#FFF5F5] text-[#555] px-4 py-2 rounded-lg text-sm font-semibold transition disabled:opacity-50"
                            >
                                Cancel
                            </button>

                            <button
                                onClick={handleSave}
                                disabled={isSaving}
                                className="bg-[#8A1B1B] hover:bg-[#6d1515] text-white px-6 py-2 rounded-lg text-sm font-semibold transition disabled:opacity-50"
                            >
                                {isSaving ? "Saving..." : "Save"}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <ConfirmModal
                isOpen={showDeactivateModal}
                onClose={() => setShowDeactivateModal(false)}
                onConfirm={handleToggleStatus}
                isLoading={isTogglingStatus}
                title={isActive ? "Deactivate this post?" : "Activate this post?"}
                description={
                    isActive
                        ? [
                              "This action will deactivate this post.",
                              "It will no longer be visible on the public page.",
                          ]
                        : [
                              "This action will activate this post.",
                              "It will become visible on the public page.",
                          ]
                }
                note="You can change this at any time."
                itemLabel="Post"
                itemName={post.offpost_title}
                confirmLabel={isActive ? "Deactivate" : "Activate"}
                loadingLabel={isActive ? "Deactivating..." : "Activating..."}
            />
        </>
    );
}

export default OfficialPostEditModal;
