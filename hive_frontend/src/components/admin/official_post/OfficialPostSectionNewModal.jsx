import { useState, useEffect } from "react";
import { X, Plus } from "lucide-react";

import officialPostService from "../../../services/admin/officialPostService.js";
import getErrorMessage from "../../../services/admin/getErrorMessage.js";

function OfficialPostSectionNewModal({
    isOpen,
    onClose,
    onCreated,
}) {
    const [sectionName, setSectionName] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (isOpen) {
            setSectionName("");
            setError("");
            setIsSaving(false);
        }
    }, [isOpen]);

    const handleSave = async () => {
        setError("");

        const trimmedName = sectionName.trim();

        if (!trimmedName) {
            setError("Please enter an official section name.");
            return;
        }

        if (trimmedName.length > 150) {
            setError("Section name cannot exceed 150 characters.");
            return;
        }

        setIsSaving(true);

        try {
            const response =
                await officialPostService.createSection(trimmedName);

            const newSection = response?.data;

            if (!newSection?.offsection_id) {
                throw new Error(
                    "The section was created, but its details could not be retrieved."
                );
            }

            onCreated(newSection);
            onClose();
        } catch (err) {
            console.error("Failed to create official section:", err);

            setError(
                getErrorMessage(
                    err,
                    "Failed to create official section. Please try again."
                )
            );
        } finally {
            setIsSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md overflow-hidden rounded-xl border border-[#EAD8D8] bg-white shadow-2xl">

                {/* HEADER */}
                <div className="flex items-center justify-between border-b border-[#EAD8D8] bg-[#FDF1F1] px-5 py-4">
                    <div>
                        <h3 className="text-lg font-extrabold uppercase tracking-wide text-[#8A1B1B]">
                            Add Official Section
                        </h3>

                        <p className="mt-1 text-xs text-[#a05a5a]">
                            Create a new section for Official Posts.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSaving}
                        className="rounded p-1 transition hover:bg-[#F8D7D7] disabled:opacity-50"
                    >
                        <X className="h-5 w-5 text-[#8A1B1B]" />
                    </button>
                </div>

                {/* FORM */}
                <div className="space-y-4 px-5 py-5">
                    <div className="space-y-2">
                        <label className="block text-xs font-bold uppercase tracking-wide text-[#8A1B1B]">
                            Section Name
                        </label>

                        <input
                            type="text"
                            value={sectionName}
                            onChange={(e) => setSectionName(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && !isSaving) {
                                    handleSave();
                                }
                            }}
                            placeholder="Enter section name..."
                            maxLength={150}
                            disabled={isSaving}
                            autoFocus
                            className="w-full rounded-lg border border-[#EAD8D8] bg-white px-3 py-2.5 text-sm text-[#333] placeholder-[#aaa] focus:outline-none focus:ring-2 focus:ring-[#8A1B1B] disabled:opacity-60"
                        />

                        <p className="text-right text-[10px] text-[#999]">
                            {sectionName.length}/150
                        </p>
                    </div>

                    {error && (
                        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2">
                            <p className="text-xs text-red-700">{error}</p>
                        </div>
                    )}
                </div>

                {/* FOOTER */}
                <div className="flex items-center justify-end gap-3 border-t border-[#EAD8D8] bg-[#FFF9F9] px-5 py-4">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSaving}
                        className="rounded-lg border border-[#EAD8D8] bg-white px-4 py-2 text-sm font-semibold text-[#555] transition hover:bg-[#FFF5F5] disabled:opacity-50"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={isSaving || !sectionName.trim()}
                        className="flex items-center gap-2 rounded-lg bg-[#8A1B1B] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#6d1515] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Plus className="h-4 w-4" />
                        {isSaving ? "Creating..." : "Create Section"}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default OfficialPostSectionNewModal;
