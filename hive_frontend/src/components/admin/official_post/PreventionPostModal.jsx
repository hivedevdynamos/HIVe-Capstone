import { useState, useEffect } from "react";
import { Plus, Layers } from "lucide-react";

import preventionPostService from "../../../services/admin/preventionPostService.js";
import ImageUploadField from "./ImageUploadFeild.jsx";
import PreventionPostSectionNewModal from "./PreventionPostSectionNewModal.jsx";
import getErrorMessage from "../../../services/admin/getErrorMessage.js";
import ModalShell from "../shared/ModalShell.jsx";
import FilterSelect from "../shared/FilterSelect.jsx";
import {
    FIELD_INPUT, BTN_SAVE, BTN_CANCEL, FormField, Hint, ErrorBox, LineEditor,
} from "./PostFormParts.jsx";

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

    const limitPercent = limit > 0 ? Math.min((publicCount / limit) * 100, 100) : 0;

    return (
        <>
            <ModalShell
                icon={Layers}
                title={isEditing ? "Edit Prevention Post" : "New Prevention Post"}
                subtitle="Manage prevention information for the Public Learn HIV page."
                busy={saving}
                onClose={onClose}
                footer={
                    <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                        <button type="button" onClick={onClose} disabled={saving} className={BTN_CANCEL}>
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={saving || (!isEditing && activeSections.length === 0)}
                            className={BTN_SAVE}
                        >
                            {saving ? "Saving..." : isEditing ? "Save Changes" : "Save New Post"}
                        </button>
                    </div>
                }
            >
                {/* PUBLIC LIMIT NOTICE */}
                <div
                    className={`rounded-xl border px-4 py-3 ${
                        limitReached ? "border-red-200 bg-red-50" : "border-green-200 bg-green-50"
                    }`}
                >
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <p className="text-xs font-semibold text-brand">
                                Public Publishing Limit
                            </p>
                            <p className="mt-1 text-xs text-ink-muted">
                                {publicCount} of {limit} active public posts
                            </p>
                        </div>
                        <p className="text-xl font-extrabold text-brand">
                            {publicCount}/{limit}
                        </p>
                    </div>

                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-tint">
                        <div
                            className="h-full rounded-full bg-brand transition-all duration-300"
                            style={{ width: `${limitPercent}%` }}
                        />
                    </div>

                    {limitReached ? (
                        <p className="mt-2 text-xs font-semibold text-red-700">
                            The public limit is full. You can still save inactive posts, but cannot
                            publish another post until an existing active post is deactivated.
                        </p>
                    ) : (
                        <p className="mt-2 text-xs font-semibold text-green-700">
                            {Math.max(limit - publicCount, 0)} public publishing slot(s) available.
                        </p>
                    )}
                </div>

                {/* SECTION */}
                <FormField
                    label="Prevention Section"
                    right={
                        <button
                            type="button"
                            onClick={() => setSectionModalOpen(true)}
                            disabled={saving}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand
                                hover:text-brand-dark transition disabled:opacity-50"
                        >
                            <Plus className="w-4 h-4" />
                            Add New Section
                        </button>
                    }
                    hint={
                        <>
                            {activeSections.length === 0 && (
                                <Hint tone="error">
                                    No active prevention sections are available. Create or activate a
                                    section first.
                                </Hint>
                            )}
                            {activeSections.length > 0 && (
                                <Hint>Choose the section where this prevention post belongs.</Hint>
                            )}
                        </>
                    }
                >
                    <FilterSelect
                        value={sectionId}
                        onChange={setSectionId}
                        disabled={saving}
                        ariaLabel="Prevention section"
                        options={[
                            { value: "", label: "Select a prevention section" },
                            ...sectionOptions.map((section) => ({
                                value: String(section.prevsection_id),
                                label:
                                    section.prevsection_name +
                                    (section.prevsection_status !== "active" ? " (inactive)" : ""),
                            })),
                        ]}
                    />
                </FormField>

                {/* TITLE */}
                <FormField
                    label="Post Title"
                    right={<span className="text-[10px] text-ink-faint">{title.length}/255</span>}
                >
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Enter post title..."
                        maxLength={255}
                        disabled={saving}
                        className={FIELD_INPUT}
                    />
                </FormField>

                {/* IMAGE */}
                <ImageUploadField value={image} onChange={setImage} disabled={saving} />

                {/* CONTENT LINES */}
                <LineEditor
                    values={lines}
                    onChange={handleLineChange}
                    onAdd={handleAddLine}
                    onDelete={handleDeleteLine}
                    disabled={saving}
                />

                {/* STATUS */}
                <FormField
                    label="Post Status"
                    hint={
                        <Hint>
                            Active posts can appear on the public page. Inactive posts are only
                            visible in Admin.
                        </Hint>
                    }
                >
                    <FilterSelect
                        value={postStatus}
                        onChange={setPostStatus}
                        disabled={saving}
                        menuUp
                        ariaLabel="Post status"
                        options={[
                            {
                                value: "active",
                                label: `Active${!canPublish ? " (Public limit reached)" : ""}`,
                                disabled: !canPublish,
                            },
                            { value: "inactive", label: "Inactive" },
                        ]}
                    />
                </FormField>

                <ErrorBox message={error} />
            </ModalShell>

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