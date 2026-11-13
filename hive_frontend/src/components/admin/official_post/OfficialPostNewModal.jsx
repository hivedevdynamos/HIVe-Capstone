import { useState, useEffect } from "react";
import { X, Trash2, Plus } from "lucide-react";

import officialPostService from "../../../services/admin/officialPostService.js";
import ImageUploadField from "./ImageUploadFeild.jsx";
import OfficialPostSectionNewModal from "./OfficialPostSectionNewModal.jsx";
import getErrorMessage from "../../../services/admin/getErrorMessage.js";

const EMPTY_LINES = () => [
    {
        line_order: 1,
        line_content: "",
    },
];

const LABEL = "block text-xs font-bold text-[#8A1B1B] uppercase tracking-wide";
const INPUT =
    "w-full bg-white text-[#333] text-sm rounded-lg px-3 py-2.5 border border-[#EAD8D8] focus:outline-none focus:ring-2 focus:ring-[#8A1B1B] placeholder-[#aaa] disabled:opacity-60";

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
            <div className="fixed inset-0 bg-black/40 z-[70] flex items-center justify-center p-4">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl border border-[#EAD8D8] flex flex-col max-h-[90vh]">

                    {/* HEADER */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAD8D8] bg-[#FDF1F1] rounded-t-xl flex-shrink-0">
                        <div>
                            <h3 className="text-lg font-extrabold text-[#8A1B1B] uppercase tracking-wide">
                                New Official Post
                            </h3>

                            <p className="text-xs text-[#a05a5a] mt-1">
                                Create a new post for the Public Learn HIV page.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSaving}
                            className="p-1 hover:bg-[#F8D7D7] rounded transition disabled:opacity-50"
                        >
                            <X className="w-5 h-5 text-[#8A1B1B]" />
                        </button>
                    </div>

                    {/* FORM CONTENT */}
                    <div className="overflow-y-auto flex-1 px-6 py-4 space-y-5">

                        {/* 1. OFFICIAL SECTION */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <label className={LABEL}>Official Section</label>

                                <button
                                    type="button"
                                    onClick={() => setIsSectionModalOpen(true)}
                                    disabled={busy}
                                    className="flex items-center gap-1.5 text-xs font-semibold text-[#8A1B1B] hover:text-[#6d1515] transition disabled:opacity-50"
                                >
                                    <Plus className="w-4 h-4" />
                                    Add New Section
                                </button>
                            </div>

                            <select
                                value={sectionId}
                                onChange={(e) => setSectionId(e.target.value)}
                                disabled={busy || activeSections.length === 0}
                                className={INPUT}
                            >
                                <option value="">Select an official section</option>

                                {activeSections.map((section) => (
                                    <option
                                        key={section.offsection_id}
                                        value={section.offsection_id}
                                    >
                                        {section.offsection_name}
                                    </option>
                                ))}
                            </select>

                            {isLoadingSections && (
                                <p className="text-xs text-[#a05a5a]">
                                    Loading official sections...
                                </p>
                            )}

                            {!isLoadingSections && activeSections.length === 0 && (
                                <p className="text-xs text-red-600">
                                    No active official sections are available.
                                    You can create a new section using the
                                    Add New Section button.
                                </p>
                            )}

                            {activeSections.length > 0 && (
                                <p className="text-xs text-[#a05a5a]">
                                    Choose the section where this official post belongs.
                                </p>
                            )}
                        </div>

                        {/* 2. TITLE */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <label className={LABEL}>Post Title</label>

                                <span className="text-[10px] text-[#999]">
                                    {title.length}/255
                                </span>
                            </div>

                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Enter post title..."
                                maxLength={255}
                                disabled={isSaving}
                                className={INPUT}
                            />
                        </div>

                        {/* 3. OPTIONAL IMAGE */}
                        <ImageUploadField
                            value={image}
                            onChange={setImage}
                            disabled={isSaving}
                        />

                        {/* 4. CONTENT LINES */}
                        <div className="space-y-3">
                            <label className={LABEL}>Post Content</label>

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
                                        type="button"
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
                                type="button"
                                onClick={handleAddLine}
                                disabled={isSaving}
                                className="flex items-center gap-2 mt-2 border border-[#8A1B1B] text-[#8A1B1B] hover:bg-[#8A1B1B] hover:text-white px-4 py-1.5 rounded-lg text-sm font-semibold transition disabled:opacity-50"
                            >
                                <Plus className="w-4 h-4" />
                                Another Line
                            </button>
                        </div>

                        {/* 5. POST STATUS */}
                        <div className="space-y-2">
                            <label className={LABEL}>Post Status</label>

                            <select
                                value={postStatus}
                                onChange={(e) => setPostStatus(e.target.value)}
                                disabled={isSaving}
                                className={INPUT}
                            >
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>

                            <p className="text-xs text-[#a05a5a]">
                                Active posts will be visible on the public page.
                                Inactive posts will only be visible in Admin.
                            </p>
                        </div>

                        {/* ERROR */}
                        {error && (
                            <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                                <p className="text-xs text-red-700">{error}</p>
                            </div>
                        )}
                    </div>

                    {/* FOOTER */}
                    <div className="px-6 py-4 border-t border-[#EAD8D8] bg-[#FFF9F9] rounded-b-xl flex justify-end items-center gap-3 flex-shrink-0">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSaving}
                            className="bg-white border border-[#EAD8D8] hover:bg-[#FFF5F5] text-[#555] px-4 py-2 rounded-lg text-sm font-semibold transition disabled:opacity-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={busy || activeSections.length === 0}
                            className="bg-[#8A1B1B] hover:bg-[#6d1515] text-white px-6 py-2 rounded-lg text-sm font-semibold transition disabled:opacity-50"
                        >
                            {isSaving ? "Saving..." : "Save New Post"}
                        </button>
                    </div>
                </div>
            </div>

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
