import { useState } from "react";
import { X } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem.js";
import submissionService from "../../../services/admin/submissionService.js";

// ── Status badge ──────────────────────────────────────────────────────────────

const STATUS_BADGE = {
    pending:   "bg-[#9d5d1a] text-white px-3 py-1 rounded-full text-xs font-semibold",
    completed: "bg-[#317C40] text-white px-3 py-1 rounded-full text-xs font-semibold",
};

// ── Component ─────────────────────────────────────────────────────────────────

function SubmissionViewModal({ isOpen, item, onClose, onSaved }) {
    const [selectedStatus, setSelectedStatus] = useState(item?.status || "pending");
    const [isSaving, setIsSaving]             = useState(false);
    const [error, setError]                   = useState("");

    if (!isOpen || !item) return null;

    const isFeedback = item.type === "feedback";
    const isRequest  = item.type === "request";
    const isFlagged  = item.type === "flagged";

    const title = isFeedback ? "Feedback"
                : isRequest  ? "Request"
                :              "Flagged Content";

    const dateSubmitted  = item.fd_created_at   || item.req_created_at  || item.flag_created_at;
    const dateCompleted  = item.fd_completed_at  || item.req_completed_at || item.flag_completed_at;
    const respondedBy    = item.fd_responded_by  || item.req_responded_by || item.flag_responded_by;
    const currentStatus  = item.fd_status        || item.req_status       || item.flag_status;

    const handleSave = async () => {
        setIsSaving(true);
        setError("");
        try {
            if (isFeedback) {
                await submissionService.updateFeedbackStatus(item.fd_id, selectedStatus);
            } else if (isRequest) {
                await submissionService.updateDataRequestStatus(item.req_id, selectedStatus);
            } else {
                await submissionService.updateFlaggedContentStatus(item.flag_id, selectedStatus);
            }
            onSaved();
            onClose();
        } catch (err) {
            setError(err.response?.data?.error || "Failed to update status.");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/40 z-[60] flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg border border-[#ead8d8]">

                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-[#ead8d8]">
                    <h3 className="text-xl font-bold text-[#8A1B1B]">{title}</h3>
                    <button onClick={onClose} className="p-1 hover:bg-[#f3d3d3] rounded transition">
                        <X className="w-5 h-5 text-[#8A1B1B]" />
                    </button>
                </div>

                {/* Body */}
                <div className="px-6 py-5 space-y-4">

                    {/* Dates row */}
                    <div className="flex justify-between text-sm">
                        <p>
                            <span className="font-bold">Date Submitted:</span>{" "}
                            {formatDate(dateSubmitted)}
                        </p>
                        <p className={dateCompleted ? "text-[#333]" : "text-[#8A1B1B] font-semibold"}>
                            <span className="font-bold">Date Completed:</span>{" "}
                            {dateCompleted ? formatDate(dateCompleted) : "- - -"}
                        </p>
                    </div>

                    {/* ── Feedback fields ───────────────────────────────────── */}
                    {isFeedback && (
                        <>
                            <p className="text-sm">
                                <span className="font-bold">From:</span>{" "}
                                {item.fd_email || "anonymous"}
                            </p>
                            <p className="text-sm">
                                <span className="font-bold">Message:</span>{" "}
                                <span className="text-[#555]">"{item.fd_message}"</span>
                            </p>
                        </>
                    )}

                    {/* ── Request fields ────────────────────────────────────── */}
                    {isRequest && (
                        <>
                            <p className="text-sm">
                                <span className="font-bold">From:</span>{" "}
                                {item.req_email}
                            </p>
                            <p className="text-sm">
                                <span className="font-bold">Requested Data:</span>{" "}
                                {item.req_type_desc || "—"}
                            </p>
                            <p className="text-sm">
                                <span className="font-bold">Purpose:</span>{" "}
                                <span className="text-[#555]">"{item.req_purpose}"</span>
                            </p>
                        </>
                    )}

                    {/* ── Flagged Content fields ────────────────────────────── */}
                    {isFlagged && (
                        <>
                            <p className="text-sm">
                                <span className="font-bold">Content By:</span>{" "}
                                {item.flag_content_by || "—"}
                            </p>
                            <p className="text-sm">
                                <span className="font-bold">Name:</span>{" "}
                                {item.flag_display_name || "—"}
                            </p>
                            <p className="text-sm">
                                <span className="font-bold">Flag Count:</span>{" "}
                                {item.flag_count}
                            </p>
                            <p className="text-sm">
                                <span className="font-bold">Content Type:</span>{" "}
                                <span className="capitalize">{item.flag_content_type}</span>
                            </p>
                            <button className="text-sm text-[#8A1B1B] underline hover:text-[#6d1515] transition font-semibold">
                                View Content
                            </button>
                        </>
                    )}

                    <div className="border-t border-[#ead8d8] pt-4 space-y-3">

                        {/* Status dropdown */}
                        <div className="flex items-center gap-3">
                            <span className="text-sm font-bold text-[#8A1B1B] w-28 flex-shrink-0">
                                Status:
                            </span>
                            <select
                                value={selectedStatus}
                                onChange={(e) => setSelectedStatus(e.target.value)}
                                className={DS.selectInput}
                            >
                                <option value="pending">Pending</option>
                                <option value="completed">Completed</option>
                            </select>
                        </div>

                        {/* Responded by */}
                        <div className="flex items-center gap-3">
                            <span className="text-sm font-bold text-[#8A1B1B] w-28 flex-shrink-0">
                                Responded by:
                            </span>
                            <span className="text-sm text-[#555] border border-[#ead8d8] rounded-lg px-3 py-1.5 bg-[#FFF9F9]">
                                {respondedBy || "this admin"}
                            </span>
                        </div>

                        {/* Remove Content button (flagged only) */}
                        {isFlagged && (
                            <button className="text-sm border border-[#ead8d8] text-[#333] hover:bg-[#f3d3d3] hover:border-[#8A1B1B] hover:text-[#8A1B1B] px-4 py-1.5 rounded-lg transition font-semibold">
                                Remove Content
                            </button>
                        )}

                        {error && (
                            <p className="text-xs text-red-500">{error}</p>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-[#ead8d8] flex justify-end">
                    <button
                        onClick={handleSave}
                        disabled={isSaving || selectedStatus === currentStatus}
                        className={DS.btnPrimary}
                    >
                        {isSaving ? "Saving..." : "Save"}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default SubmissionViewModal;