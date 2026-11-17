import { useState, useEffect } from "react";
import { Pencil } from "lucide-react";
import officialPostService from "../../../services/admin/officialPostService.js";
import ConfirmModal from "../shared/ConfirmModal.jsx";
import ImageUploadField from "./ImageUploadFeild.jsx";
import getErrorMessage from "../../../services/admin/getErrorMessage.js";
import ModalShell from "../shared/ModalShell.jsx";
import {
    FIELD_INPUT, BTN_SAVE, BTN_CANCEL, FormField, ErrorBox, LineEditor,
} from "./PostFormParts.jsx";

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
            <ModalShell
                icon={Pencil}
                title="Edit Official Post"
                subtitle={post.offpost_section_name ? `Section: ${post.offpost_section_name}` : undefined}
                badge={
                    <span className="shrink-0 rounded-full bg-white/20 px-3 py-0.5 text-xs font-semibold">
                        {isActive ? "Active" : "Inactive"}
                    </span>
                }
                busy={isSaving}
                z="z-[60]"
                onClose={onClose}
                footer={
                    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <button
                            type="button"
                            onClick={() => setShowDeactivateModal(true)}
                            disabled={isSaving}
                            className={`${
                                isActive
                                    ? "bg-[#777] hover:bg-[#5f5f5f]"
                                    : "bg-[#317C40] hover:bg-[#265a32]"
                            } h-10 px-5 rounded-lg text-white text-sm font-semibold transition disabled:opacity-50`}
                        >
                            {isActive ? "Deactivate" : "Activate"}
                        </button>

                        <div className="grid grid-cols-2 gap-2 sm:flex">
                            <button type="button" onClick={onClose} disabled={isSaving} className={BTN_CANCEL}>
                                Cancel
                            </button>
                            <button type="button" onClick={handleSave} disabled={isSaving} className={BTN_SAVE}>
                                {isSaving ? "Saving..." : "Save"}
                            </button>
                        </div>
                    </div>
                }
            >
                <FormField
                    label="Post Title"
                    right={<span className="text-[10px] text-ink-faint">{title.length}/255</span>}
                >
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        maxLength={255}
                        disabled={isSaving}
                        placeholder="Enter post title..."
                        className={FIELD_INPUT}
                    />
                </FormField>

                {hasVideo ? (
                    <p className="text-xs text-ink-muted bg-tint/40 border border-line rounded-lg px-3 py-2">
                        This post uses a video. Video media is kept as-is when you save.
                    </p>
                ) : (
                    <ImageUploadField value={image} onChange={setImage} disabled={isSaving} />
                )}

                <LineEditor
                    values={lines.map((l) => l.line_content)}
                    onChange={handleLineChange}
                    onAdd={handleAddLine}
                    onDelete={handleDeleteLine}
                    disabled={isSaving}
                />

                <ErrorBox message={error} />
            </ModalShell>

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