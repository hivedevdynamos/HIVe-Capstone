
import { useState, useEffect } from "react";
import { X, Trash2, Plus } from "lucide-react";

import preventionPostService from "../../../services/admin/preventionPostService.js";
import ImageUploadField from "./ImageUploadFeild.jsx";
import PreventionPostSectionNewModal from "./PreventionPostSectionNewModal.jsx";
import getErrorMessage from "../../../services/admin/getErrorMessage.js";

const LABEL =
    "block text-xs font-bold uppercase tracking-wide text-[#8A1B1B]";

const INPUT =
    "w-full rounded-lg border border-[#EAD8D8] bg-white px-3 py-2.5 text-sm text-[#333] placeholder-[#aaa] focus:outline-none focus:ring-2 focus:ring-[#8A1B1B] disabled:opacity-60";

function PreventionPostModal({
    isOpen,
    post,
    sections = [],
    activePublicCount = 0,
    publicLimit = 4,
    onClose,
    onSaved,
    onSectionCreated,
}) {
    const isEditing = Boolean(post);

    const publicCount = Number(activePublicCount);
    const limit = Number(publicLimit);

    const limitReached = publicCount >= limit;

    // An already active post can still be edited.
    const editingAlreadyActive =
        isEditing && post.prevpost_status === "active";

    const canPublish =
        !limitReached || editingAlreadyActive;

    const [sectionId, setSectionId] = useState("");
    const [title, setTitle] = useState("");
    const [lines, setLines] = useState([""]);
    const [image, setImage] = useState(null);
    const [postStatus, setPostStatus] = useState("active");

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [sectionModalOpen, setSectionModalOpen] = useState(false);

    const activeSections = sections.filter(
        (section) => section.prevsection_status === "active"
    );

    /*
     * INITIALIZE FORM
     *
     * Important:
     * Do not include activePublicCount or publicLimit
     * in the dependency array.
     *
     * Otherwise, changing the public count while the
     * modal is open could reset the Admin's unsaved form.
     */
    useEffect(() => {
        if (!isOpen) return;

        if (post) {
            setSectionId(String(post.prevpost_section));
            setTitle(post.prevpost_title || "");
            setImage(post.prevpost_image || null);
            setPostStatus(post.prevpost_status || "active");

            setLines(
                post.lines?.length
                    ? post.lines.map(
                          (line) => line.prevline_content || ""
                      )
                    : [""]
            );
        } else {
            setSectionId(
                activeSections.length > 0
                    ? String(activeSections[0].prevsection_id)
                    : ""
            );

            setTitle("");
            setImage(null);

            // When all public slots are occupied,
            // new posts should default to inactive.
            setPostStatus(
                Number(activePublicCount) >= Number(publicLimit)
                    ? "inactive"
                    : "active"
            );

            setLines([""]);
        }

        setError("");
        setSaving(false);
        setSectionModalOpen(false);

        // Intentionally initialize only when opening
        // the modal or changing the selected post.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, post]);

    if (!isOpen) return null;

    const currentSection = sections.find(
        (section) => String(section.prevsection_id) === sectionId
    );

    const sectionOptions =
        currentSection &&
        currentSection.prevsection_status !== "active"
            ? [currentSection, ...activeSections]
            : activeSections;

    /* --------------------------------------------------
       SECTION HANDLERS
    -------------------------------------------------- */

    const handleSectionCreated = (newSection) => {
        if (newSection?.prevsection_id) {
            setSectionId(String(newSection.prevsection_id));
        }

        onSectionCreated?.(newSection);
    };

    /* --------------------------------------------------
       CONTENT LINE HANDLERS
    -------------------------------------------------- */

    const handleLineChange = (index, value) => {
        setLines((prev) =>
            prev.map((line, i) =>
                i === index ? value : line
            )
        );
    };

    const handleAddLine = () => {
        setLines((prev) => [...prev, ""]);
    };

    const handleDeleteLine = (index) => {
        if (lines.length === 1) return;

        setLines((prev) =>
            prev.filter((_, i) => i !== index)
        );
    };

    /* --------------------------------------------------
       SAVE POST
    -------------------------------------------------- */

    const handleSave = async () => {
        setError("");

        const trimmedTitle = title.trim();
        const cleanedLines = lines.map((line) => line.trim());

        if (!sectionId) {
            setError("Please select a prevention section.");
            return;
        }

        const selectedSection = sectionOptions.find(
            (section) =>
                String(section.prevsection_id) === sectionId
        );

        if (!selectedSection) {
            setError("Please select a valid prevention section.");
            return;
        }

        if (
            selectedSection.prevsection_status !== "active" &&
            Number(sectionId) !== Number(post?.prevpost_section)
        ) {
            setError("Please select an active prevention section.");
            return;
        }

        if (!trimmedTitle) {
            setError("Please enter a post title.");
            return;
        }

        if (cleanedLines.some((line) => !line)) {
            setError("All lines must have content before saving.");
            return;
        }

        /*
         * PUBLIC LIMIT VALIDATION
         *
         * Existing active posts may still be edited.
         * New active posts and inactive-to-active changes
         * are blocked when the public limit is reached.
         *
         * Django independently enforces this restriction.
         */
        if (
            postStatus === "active" &&
            limitReached &&
            !editingAlreadyActive
        ) {
            setError(
                `The public Prevention post limit of ${limit} has been reached. Deactivate an existing active post before publishing another. You can still save this post as inactive.`
            );
            return;
        }

        setSaving(true);

        try {
            const text = cleanedLines.join("\n");

            const lineObjects = cleanedLines.map(
                (line, index) => ({
                    prevline_order: index + 1,
                    prevline_content: line,
                })
            );

            if (isEditing) {
                const postData = {
                    prevpost_title: trimmedTitle,
                    prevpost_text: text,
                    prevpost_image: image || null,
                    prevpost_status: postStatus,
                };

                if (
                    Number(sectionId) !==
                    Number(post.prevpost_section)
                ) {
                    postData.prevpost_section = Number(sectionId);
                }

                await preventionPostService.updatePost(
                    post.prevpost_id,
                    postData
                );

                await preventionPostService.updateLines(
                    post.prevpost_id,
                    lineObjects
                );
            } else {
                await preventionPostService.createPost({
                    prevpost_section: Number(sectionId),
                    prevpost_title: trimmedTitle,
                    prevpost_text: text,
                    prevpost_image: image || null,
                    prevpost_status: postStatus,
                    lines: lineObjects,
                });
            }

            onSaved();
        } catch (err) {
            console.error(
                "Error saving prevention post:",
                err
            );

            setError(
                getErrorMessage(
                    err,
                    "Failed to save prevention post."
                )
            );
        } finally {
            setSaving(false);
        }
    };

    /* --------------------------------------------------
       RENDER
    -------------------------------------------------- */

    return (
        <>
            <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4">
                <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-[#EAD8D8] bg-white shadow-2xl">

                    {/* HEADER */}
                    <div className="flex flex-shrink-0 items-center justify-between rounded-t-xl border-b border-[#EAD8D8] bg-[#FDF1F1] px-6 py-4">
                        <div>
                            <h3 className="text-lg font-extrabold uppercase tracking-wide text-[#8A1B1B]">
                                {isEditing
                                    ? "Edit Prevention Post"
                                    : "New Prevention Post"}
                            </h3>

                            <p className="mt-1 text-xs text-[#a05a5a]">
                                Manage prevention information for the Public Learn HIV page.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            disabled={saving}
                            className="rounded p-1 transition hover:bg-[#F8D7D7] disabled:opacity-50"
                        >
                            <X className="h-5 w-5 text-[#8A1B1B]" />
                        </button>
                    </div>

                    {/* BODY */}
                    <div className="flex-1 space-y-5 overflow-y-auto px-6 py-4">

                        {/* PUBLIC LIMIT NOTICE */}
                        <div
                            className={`rounded-lg border px-4 py-3 ${
                                limitReached
                                    ? "border-red-200 bg-red-50"
                                    : "border-green-200 bg-green-50"
                            }`}
                        >
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wide text-[#8A1B1B]">
                                        Public Publishing Limit
                                    </p>

                                    <p className="mt-1 text-xs text-[#666]">
                                        {publicCount} of {limit} active public posts
                                    </p>
                                </div>

                                <p className="text-xl font-extrabold text-[#8A1B1B]">
                                    {publicCount}/{limit}
                                </p>
                            </div>

                            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#F8D7D7]">
                                <div
                                    className="h-full rounded-full bg-[#8A1B1B] transition-all duration-300"
                                    style={{
                                        width: `${
                                            limit > 0
                                                ? Math.min(
                                                      (publicCount / limit) * 100,
                                                      100
                                                  )
                                                : 0
                                        }%`,
                                    }}
                                />
                            </div>

                            {limitReached ? (
                                <p className="mt-2 text-xs font-semibold text-red-700">
                                    The public limit is full. You can still save inactive posts, but cannot publish another post until an existing active post is deactivated.
                                </p>
                            ) : (
                                <p className="mt-2 text-xs font-semibold text-green-700">
                                    {Math.max(limit - publicCount, 0)} public publishing slot(s) available.
                                </p>
                            )}
                        </div>

                        {/* SECTION */}
                        <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <label className={LABEL}>
                                    Prevention Section
                                </label>

                                <button
                                    type="button"
                                    onClick={() => setSectionModalOpen(true)}
                                    disabled={saving}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#8A1B1B] px-3 py-1.5 text-xs font-semibold text-[#8A1B1B] transition hover:bg-[#8A1B1B] hover:text-white disabled:opacity-50"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Add New Section
                                </button>
                            </div>

                            <select
                                value={sectionId}
                                onChange={(e) =>
                                    setSectionId(e.target.value)
                                }
                                disabled={saving}
                                className={INPUT}
                            >
                                <option value="">
                                    Select a prevention section
                                </option>

                                {sectionOptions.map((section) => (
                                    <option
                                        key={section.prevsection_id}
                                        value={section.prevsection_id}
                                    >
                                        {section.prevsection_name}
                                        {section.prevsection_status !== "active"
                                            ? " (inactive)"
                                            : ""}
                                    </option>
                                ))}
                            </select>

                            {activeSections.length === 0 && (
                                <p className="text-xs text-red-600">
                                    No active prevention sections are available.
                                    Create or activate a section first.
                                </p>
                            )}

                            {activeSections.length > 0 && (
                                <p className="text-xs text-[#a05a5a]">
                                    Choose the section where this prevention post belongs.
                                </p>
                            )}
                        </div>

                        {/* TITLE */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <label className={LABEL}>
                                    Post Title
                                </label>

                                <span className="text-[10px] text-[#999]">
                                    {title.length}/255
                                </span>
                            </div>

                            <input
                                type="text"
                                value={title}
                                onChange={(e) =>
                                    setTitle(e.target.value)
                                }
                                placeholder="Enter post title..."
                                maxLength={255}
                                disabled={saving}
                                className={INPUT}
                            />
                        </div>

                        {/* IMAGE */}
                        <ImageUploadField
                            value={image}
                            onChange={setImage}
                            disabled={saving}
                        />

                        {/* CONTENT LINES */}
                        <div className="space-y-3">
                            <label className={LABEL}>
                                Post Content
                            </label>

                            {lines.map((line, index) => (
                                <div
                                    key={index}
                                    className="flex items-start gap-3"
                                >
                                    <span className="mt-1 min-w-[52px] flex-shrink-0 rounded-lg border border-[#EAD8D8] bg-[#F8D7D7] px-2 py-1.5 text-center text-xs font-bold text-[#8A1B1B]">
                                        LINE {index + 1}
                                    </span>

                                    <textarea
                                        value={line}
                                        onChange={(e) =>
                                            handleLineChange(
                                                index,
                                                e.target.value
                                            )
                                        }
                                        placeholder="Write text here..."
                                        rows={3}
                                        disabled={saving}
                                        className="min-w-0 flex-1 resize-none rounded-lg border border-[#EAD8D8] bg-white px-3 py-2 text-sm text-[#333] placeholder-[#aaa] focus:outline-none focus:ring-2 focus:ring-[#8A1B1B]"
                                    />

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleDeleteLine(index)
                                        }
                                        disabled={
                                            lines.length === 1 || saving
                                        }
                                        className="mt-1 flex-shrink-0 rounded-lg p-1.5 transition hover:bg-[#F8D7D7] disabled:cursor-not-allowed disabled:opacity-30"
                                        title="Delete line"
                                    >
                                        <Trash2 className="h-4 w-4 text-[#999] hover:text-[#dc3545]" />
                                    </button>
                                </div>
                            ))}

                            <button
                                type="button"
                                onClick={handleAddLine}
                                disabled={saving}
                                className="mt-2 flex items-center gap-2 rounded-lg border border-[#8A1B1B] px-4 py-1.5 text-sm font-semibold text-[#8A1B1B] transition hover:bg-[#8A1B1B] hover:text-white disabled:opacity-50"
                            >
                                <Plus className="h-4 w-4" />
                                Another Line
                            </button>
                        </div>

                        {/* STATUS */}
                        <div className="space-y-2">
                            <label className={LABEL}>
                                Post Status
                            </label>

                            <select
                                value={postStatus}
                                onChange={(e) =>
                                    setPostStatus(e.target.value)
                                }
                                disabled={saving}
                                className={INPUT}
                            >
                                <option
                                    value="active"
                                    disabled={!canPublish}
                                >
                                    Active
                                    {!canPublish
                                        ? " (Public limit reached)"
                                        : ""}
                                </option>

                                <option value="inactive">
                                    Inactive
                                </option>
                            </select>

                            <p className="text-xs text-[#a05a5a]">
                                Active posts can appear on the public page.
                                Inactive posts are only visible in Admin.
                            </p>
                        </div>

                        {/* ERROR */}
                        {error && (
                            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2">
                                <p className="text-xs text-red-700">
                                    {error}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* FOOTER */}
                    <div className="flex flex-shrink-0 items-center justify-end gap-3 rounded-b-xl border-t border-[#EAD8D8] bg-[#FFF9F9] px-6 py-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={saving}
                            className="rounded-lg border border-[#EAD8D8] bg-white px-4 py-2 text-sm font-semibold text-[#555] transition hover:bg-[#FFF5F5] disabled:opacity-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={
                                saving ||
                                (!isEditing && activeSections.length === 0)
                            }
                            className="rounded-lg bg-[#8A1B1B] px-6 py-2 text-sm font-semibold text-white transition hover:bg-[#6d1515] disabled:opacity-50"
                        >
                            {saving
                                ? "Saving..."
                                : isEditing
                                  ? "Save Changes"
                                  : "Save New Post"}
                        </button>
                    </div>
                </div>
            </div>

            {/* NEW SECTION MODAL */}
            <PreventionPostSectionNewModal
                isOpen={sectionModalOpen}
                onClose={() => setSectionModalOpen(false)}
                onCreated={handleSectionCreated}
            />
        </>
    );
}

export default PreventionPostModal;
