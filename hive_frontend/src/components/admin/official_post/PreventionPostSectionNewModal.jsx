import { useState } from "react";
import { X, Plus } from "lucide-react";

import preventionPostService from "../../../services/admin/preventionPostService.js";
import getErrorMessage from "../../../services/admin/getErrorMessage.js";

function PreventionPostSectionNewModal({
    isOpen,
    onClose,
    onCreated,
}) {
    const [sectionName, setSectionName] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const handleClose = () => {
        if (saving) return;

        setSectionName("");
        setError("");
        onClose();
    };

    const handleSave = async (event) => {
        event.preventDefault();
        setError("");

        const trimmedName = sectionName.trim();

        if (!trimmedName) {
            setError("Please enter a prevention section name.");
            return;
        }

        setSaving(true);

        try {
            const response =
                await preventionPostService.createSection(trimmedName);

            // The API normally returns:
            // { success: true, message: "...", data: { ...section } }
            const possibleSections = [
                response?.data?.data,
                response?.data,
                response?.section,
                response,
            ];

            const createdSection = possibleSections.find(
                (item) =>
                    item &&
                    item.prevsection_id !== undefined &&
                    item.prevsection_id !== null
            );

            if (!createdSection) {
                throw new Error(
                    "The section was created, but its details could not be retrieved. Please refresh the sections list."
                );
            }

            onCreated?.(createdSection);

            setSectionName("");
            setError("");
            onClose();
        } catch (err) {
            console.error("Error creating prevention section:", err);

            setError(
                getErrorMessage(err, "Failed to create prevention section.")
            );
        } finally {
            setSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md overflow-hidden rounded-xl border border-[#EAD8D8] bg-white shadow-2xl">

                {/* Header */}
                <div className="flex items-center justify-between border-b border-[#EAD8D8] bg-[#FDF1F1] px-5 py-4">
                    <div>
                        <h3 className="text-base font-extrabold uppercase tracking-wide text-[#8A1B1B]">
                            Add Prevention Section
                        </h3>

                        <p className="mt-1 text-xs text-[#a05a5a]">
                            Create a new category for prevention posts.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={saving}
                        className="rounded p-1 transition hover:bg-[#F8D7D7] disabled:opacity-50"
                    >
                        <X className="h-5 w-5 text-[#8A1B1B]" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSave}>
                    <div className="space-y-3 px-5 py-5">
                        <label className="block text-xs font-bold uppercase tracking-wide text-[#8A1B1B]">
                            Section Name
                        </label>

                        <input
                            type="text"
                            value={sectionName}
                            onChange={(e) => setSectionName(e.target.value)}
                            placeholder="Enter prevention section name..."
                            maxLength={150}
                            autoFocus
                            disabled={saving}
                            className="w-full rounded-lg border border-[#EAD8D8] bg-white px-3 py-2.5 text-sm text-[#333] outline-none placeholder:text-[#aaa] focus:ring-2 focus:ring-[#8A1B1B] disabled:opacity-50"
                        />

                        <div className="flex justify-end">
                            <span className="text-[10px] text-[#999]">
                                {sectionName.length}/150
                            </span>
                        </div>

                        {error && (
                            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2">
                                <p className="text-xs text-red-700">{error}</p>
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="flex justify-end gap-3 border-t border-[#EAD8D8] bg-[#FFF9F9] px-5 py-4">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={saving}
                            className="rounded-lg border border-[#EAD8D8] bg-white px-4 py-2 text-sm font-semibold text-[#555] transition hover:bg-[#FFF5F5] disabled:opacity-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={saving || !sectionName.trim()}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#8A1B1B] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#6d1515] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <Plus className="h-4 w-4" />
                            {saving ? "Creating..." : "Create Section"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default PreventionPostSectionNewModal;
