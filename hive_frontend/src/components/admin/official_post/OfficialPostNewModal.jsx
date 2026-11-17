import { useState, useEffect } from "react";
import { Plus, FilePlus } from "lucide-react";

import officialPostService from "../../../services/admin/officialPostService.js";
import ImageUploadField from "./ImageUploadFeild.jsx";
import OfficialPostSectionNewModal from "./OfficialPostSectionNewModal.jsx";
import getErrorMessage from "../../../services/admin/getErrorMessage.js";
import ModalShell from "../shared/ModalShell.jsx";
import FilterSelect from "../shared/FilterSelect.jsx";
import {
    FIELD_INPUT, BTN_SAVE, BTN_CANCEL, FormField, Hint, ErrorBox, LineEditor,
} from "./PostFormParts.jsx";

const EMPTY_LINES = () => [
    {
        line_order: 1,
        line_content: "",
    },
];

function OfficialPostNewModal({
    isOpen,
    onClose,
    onSaved,
}) {
    const [sections, setSections] = useState([]);
    const [sectionId, setSectionId] = useState("");

    const [title, setTitle] = useState("");
    const [lines, setLines] = useState(EMPTY_LINES());
    const [image, setImage] = useState(null);
    const [postStatus, setPostStatus] = useState("active");

    const [isLoadingSections, setIsLoadingSections] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);

    const [error, setError] = useState("");

    const activeSections = sections.filter(
        (section) => section.offsection_status === "active"
    );

    // ========================================================
    // LOAD OFFICIAL SECTIONS
    // ========================================================

    const fetchSections = async (selectedId = "") => {
        setIsLoadingSections(true);

        try {
            const response = await officialPostService.getSections();

            const fetchedSections = response?.data || [];

            setSections(fetchedSections);

            const availableSections = fetchedSections.filter(
                (section) => section.offsection_status === "active"
            );

            if (selectedId) {
                const selectedExists = availableSections.some(
                    (section) =>
                        String(section.offsection_id) === String(selectedId)
                );

                if (selectedExists) {
                    setSectionId(String(selectedId));
                } else {
                    setSectionId(
                        availableSections.length > 0
                            ? String(availableSections[0].offsection_id)
                            : ""
                    );
                }
            } else if (availableSections.length > 0) {
                setSectionId(String(availableSections[0].offsection_id));
            } else {
                setSectionId("");
            }

            return availableSections;
        } catch (err) {
            console.error("Failed to load official sections:", err);

            setError(
                getErrorMessage(
                    err,
                    "Failed to load official post sections. Please try again."
                )
            );

            return [];
        } finally {
            setIsLoadingSections(false);
        }
    };

    // ========================================================
    // RESET FORM WHEN OPENED
    // ========================================================

    useEffect(() => {
        if (!isOpen) return;

        setTitle("");
        setLines(EMPTY_LINES());
        setImage(null);
        setPostStatus("active");

        setError("");
        setIsSaving(false);
        setIsSectionModalOpen(false);

        setSectionId("");
        setSections([]);

        fetchSections();
    }, [isOpen]);

    // ========================================================
    // HANDLE NEW SECTION CREATED
    // ========================================================

    const handleSectionCreated = async (newSection) => {
        setError("");

        // Refresh the official sections from Django.
        await fetchSections(newSection.offsection_id);
    };

    // ========================================================
    // LINE HANDLERS
    // ========================================================

    const handleLineChange = (index, value) => {
        setLines((prev) =>
            prev.map((line, i) =>
                i === index ? { ...line, line_content: value } : line
            )
        );
    };

    const handleAddLine = () => {
        setLines((prev) => [
            ...prev,
            {
                line_order: prev.length + 1,
                line_content: "",
            },
        ]);
    };

    const handleDeleteLine = (index) => {
        if (lines.length === 1) return;

        setLines((prev) =>
            prev
                .filter((_, i) => i !== index)
                .map((line, i) => ({
                    ...line,
                    line_order: i + 1,
                }))
        );
    };

    // ========================================================
    // SAVE OFFICIAL POST
    // ========================================================

    const handleSave = async () => {
        setError("");

        const trimmedTitle = title.trim();

        const payloadLines = lines.map((line, index) => ({
            line_order: index + 1,
            line_content: line.line_content.trim(),
        }));

        if (!sectionId) {
            setError("Please select an official post section.");
            return;
        }

        const selectedSection = activeSections.find(
            (section) => String(section.offsection_id) === sectionId
        );

        if (!selectedSection) {
            setError("Please select a valid active official post section.");
            return;
        }

        if (!trimmedTitle) {
            setError("Please enter a post title.");
            return;
        }

        if (payloadLines.some((line) => !line.line_content)) {
            setError("All lines must have content before saving.");
            return;
        }

        setIsSaving(true);

        try {
            await officialPostService.createPost({
                offpost_section: Number(sectionId),
                offpost_title: trimmedTitle,
                offpost_text: payloadLines
                    .map((line) => line.line_content)
                    .join("\n"),
                offpost_image: image || null,
                offpost_media_type: image ? "image" : null,
                offpost_status: postStatus,
                lines: payloadLines,
            });

            onSaved();
            onClose();
        } catch (err) {
            console.error("Failed to create official post:", err);

            setError(
                getErrorMessage(err, "Failed to create new official post.")
            );
        } finally {
            setIsSaving(false);
        }
    };

    if (!isOpen) return null;

    const busy = isSaving || isLoadingSections;

    return (
        <>
            <ModalShell
                icon={FilePlus}
                title="New Official Post"
                subtitle="Create a new post for the Public Learn HIV page."
                busy={isSaving}
                onClose={onClose}
                footer={
                    <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                        <button type="button" onClick={onClose} disabled={isSaving} className={BTN_CANCEL}>
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={busy || activeSections.length === 0}
                            className={BTN_SAVE}
                        >
                            {isSaving ? "Saving..." : "Save New Post"}
                        </button>
                    </div>
                }
            >
                {/* 1. OFFICIAL SECTION */}
                <FormField
                    label="Official Section"
                    right={
                        <button
                            type="button"
                            onClick={() => setIsSectionModalOpen(true)}
                            disabled={busy}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand
                                hover:text-brand-dark transition disabled:opacity-50"
                        >
                            <Plus className="w-4 h-4" />
                            Add New Section
                        </button>
                    }
                    hint={
                        <>
                            {isLoadingSections && <Hint>Loading official sections...</Hint>}
                            {!isLoadingSections && activeSections.length === 0 && (
                                <Hint tone="error">
                                    No active official sections are available. You can create a new
                                    section using the Add New Section button.
                                </Hint>
                            )}
                            {activeSections.length > 0 && (
                                <Hint>Choose the section where this official post belongs.</Hint>
                            )}
                        </>
                    }
                >
                    <FilterSelect
                        value={sectionId}
                        onChange={setSectionId}
                        disabled={busy || activeSections.length === 0}
                        ariaLabel="Official section"
                        options={[
                            { value: "", label: "Select an official section" },
                            ...activeSections.map((section) => ({
                                value: String(section.offsection_id),
                                label: section.offsection_name,
                            })),
                        ]}
                    />
                </FormField>

                {/* 2. TITLE */}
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
                        disabled={isSaving}
                        className={FIELD_INPUT}
                    />
                </FormField>

                {/* 3. OPTIONAL IMAGE */}
                <ImageUploadField value={image} onChange={setImage} disabled={isSaving} />

                {/* 4. CONTENT LINES */}
                <LineEditor
                    values={lines.map((l) => l.line_content)}
                    onChange={handleLineChange}
                    onAdd={handleAddLine}
                    onDelete={handleDeleteLine}
                    disabled={isSaving}
                />

                {/* 5. POST STATUS */}
                <FormField
                    label="Post Status"
                    hint={
                        <Hint>
                            Active posts will be visible on the public page. Inactive posts will only
                            be visible in Admin.
                        </Hint>
                    }
                >
                    <FilterSelect
                        value={postStatus}
                        onChange={setPostStatus}
                        disabled={isSaving}
                        menuUp
                        ariaLabel="Post status"
                        options={[
                            { value: "active", label: "Active" },
                            { value: "inactive", label: "Inactive" },
                        ]}
                    />
                </FormField>

                <ErrorBox message={error} />
            </ModalShell>

            {/* ADD OFFICIAL SECTION MODAL */}
            <OfficialPostSectionNewModal
                isOpen={isSectionModalOpen}
                onClose={() => setIsSectionModalOpen(false)}
                onCreated={handleSectionCreated}
            />
        </>
    );
}

export default OfficialPostNewModal;