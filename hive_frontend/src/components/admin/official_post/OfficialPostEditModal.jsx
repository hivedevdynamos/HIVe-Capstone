import { useState, useEffect } from "react";
import { X, Trash2 } from "lucide-react";
import officialPostService from "../../../services/admin/officialPostService.js";
import ConfirmModal from "../shared/ConfirmModal.jsx";

function OfficialPostEditModal({ isOpen, post, onClose, onSaved }) {
    const [lines, setLines]                     = useState([]);
    const [isSaving, setIsSaving]               = useState(false);
    const [isTogglingStatus, setIsTogglingStatus] = useState(false);
    const [showDeactivateModal, setShowDeactivateModal] = useState(false);
    const [error, setError]                     = useState("");

    // Sync lines when post changes
    useEffect(() => {
        if (post) {
            setLines(
                post.lines.length > 0
                    ? post.lines.map((l) => ({ ...l }))
                    : [{ line_id: null, line_order: 1, line_content: "" }]
            );
            setError("");
        }
    }, [post]);

    if (!isOpen || !post) return null;

    const isActive = post.offpost_status === "active";

    // ── Line handlers ─────────────────────────────────────────────────────────

    const handleLineChange = (index, value) => {
        setLines((prev) =>
            prev.map((l, i) => i === index ? { ...l, line_content: value } : l)
        );
    };

    const handleAddLine = () => {
        setLines((prev) => [
            ...prev,
            { line_id: null, line_order: prev.length + 1, line_content: "" },
        ]);
    };

    const handleDeleteLine = (index) => {
        if (lines.length === 1) return; // keep at least one line
        setLines((prev) => prev.filter((_, i) => i !== index));
    };

    // ── Save ──────────────────────────────────────────────────────────────────

    const handleSave = async () => {
        setError("");

        const payload = lines.map((l, i) => ({
            line_order:   i + 1,
            line_content: l.line_content.trim(),
        }));

        if (payload.some((l) => !l.line_content)) {
            setError("All lines must have content before saving.");
            return;
        }

        setIsSaving(true);
        try {
            await officialPostService.updateLines(post.offpost_id, payload);
            onSaved();
            onClose();
        } catch (err) {
            setError(err.response?.data?.error || "Failed to save changes.");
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
            setError(err.response?.data?.error || "Failed to update status.");
        } finally {
            setIsTogglingStatus(false);
            setShowDeactivateModal(false);
        }
    };

    // ── Render ────────────────────────────────────────────────────────────────

    return (
        <>
            <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
                <div className="bg-[#1a1a1a] rounded-xl shadow-2xl w-full max-w-2xl border border-[#444] flex flex-col max-h-[90vh]">

                    {/* Header */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-[#444] flex-shrink-0">
                        <div className="flex items-center gap-3">
                            <h3 className="text-lg font-extrabold text-[#8A1B1B] uppercase tracking-wide">
                                Section: {post.offpost_title}
                            </h3>
                            <span className={
                                isActive
                                    ? "bg-[#317C40] text-white px-3 py-0.5 rounded-full text-xs font-semibold"
                                    : "bg-[#555] text-white px-3 py-0.5 rounded-full text-xs font-semibold"
                            }>
                                {isActive ? "Active" : "Inactive"}
                            </span>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-1 hover:bg-[#333] rounded transition"
                        >
                            <X className="w-5 h-5 text-[#999]" />
                        </button>
                    </div>

                    {/* Lines */}
                    <div className="overflow-y-auto flex-1 px-6 py-4 space-y-3">
                        {lines.map((line, index) => (
                            <div key={index} className="flex items-start gap-3">

                                {/* Line label */}
                                <span className="text-xs font-bold text-[#8A1B1B] bg-[#2a2a2a] border border-[#444] px-2 py-1.5 rounded-lg flex-shrink-0 mt-1 min-w-[52px] text-center">
                                    LINE {index + 1}
                                </span>

                                {/* Textarea */}
                                <textarea
                                    value={line.line_content}
                                    onChange={(e) => handleLineChange(index, e.target.value)}
                                    placeholder="Write text here..."
                                    rows={3}
                                    className="flex-1 bg-white text-[#333] text-sm rounded-lg px-3 py-2 border border-[#555] focus:outline-none focus:ring-2 focus:ring-[#8A1B1B] resize-none placeholder-[#999]"
                                />

                                {/* Delete line */}
                                <button
                                    onClick={() => handleDeleteLine(index)}
                                    disabled={lines.length === 1}
                                    className="p-1.5 mt-1 hover:bg-[#333] rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0"
                                    title="Delete line"
                                >
                                    <Trash2 className="w-4 h-4 text-[#999] hover:text-[#dc3545]" />
                                </button>
                            </div>
                        ))}

                        {/* Add line */}
                        <button
                            onClick={handleAddLine}
                            className="mt-2 border border-[#8A1B1B] text-[#8A1B1B] hover:bg-[#8A1B1B] hover:text-white px-4 py-1.5 rounded-lg text-sm font-semibold transition"
                        >
                            + Another Line
                        </button>

                        {error && (
                            <p className="text-xs text-red-400 pt-1">{error}</p>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="px-6 py-4 border-t border-[#444] flex justify-between items-center flex-shrink-0">
                        <button
                            onClick={() => setShowDeactivateModal(true)}
                            disabled={isSaving}
                            className="bg-[#8A1B1B] hover:bg-[#6d1515] text-white px-4 py-2 rounded-lg text-sm font-semibold transition disabled:opacity-50"
                        >
                            {isActive ? "Deactivate" : "Activate"}
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={isSaving}
                            className="bg-white hover:bg-[#f3f3f3] text-[#333] px-6 py-2 rounded-lg text-sm font-semibold transition disabled:opacity-50"
                        >
                            {isSaving ? "Saving..." : "Save"}
                        </button>
                    </div>
                </div>
            </div>

            {/* Deactivate / Activate confirm */}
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
                itemLabel="Section"
                itemName={post.offpost_title}
                confirmLabel={isActive ? "Deactivate" : "Activate"}
                loadingLabel={isActive ? "Deactivating..." : "Activating..."}
            />
        </>
    );
}

export default OfficialPostEditModal;