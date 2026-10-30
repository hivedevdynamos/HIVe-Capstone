
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem.js";
import submissionService from "../../../services/admin/submissionService.js";

function SubmissionViewModal({ isOpen, item, onClose, onSaved }) {
    const [selectedStatus, setSelectedStatus] = useState("pending");
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (item) {
            setSelectedStatus(
                item.status ||
                item.flag_status ||
                item.fd_status ||
                item.req_status ||
                "pending"
            );
            setError("");
        }
    }, [item]);

    if (!isOpen || !item) return null;

    const isFeedback = item.type === "feedback";
    const isRequest = item.type === "request";
    const isFlagged = item.type === "flagged";

    const title = isFeedback
        ? "Feedback"
        : isRequest
        ? "Request"
        : "Flagged Community Content";

    const dateSubmitted =
        item.flag_created_at ||
        item.submitted_at ||
        item.created_at ||
        item.fd_created_at ||
        item.req_created_at;

    const dateCompleted =
        item.flag_completed_at ||
        item.completed_at ||
        item.reviewed_at ||
        item.fd_completed_at ||
        item.req_completed_at;

    const respondedBy =
        item.flag_responded_by ||
        item.reviewed_by ||
        item.fd_responded_by ||
        item.req_responded_by;

    const currentStatus =
        item.flag_status ||
        item.fd_status ||
        item.req_status ||
        item.status ||
        "pending";

    const handleSave = async () => {
        setIsSaving(true);
        setError("");

        try {
            if (isFeedback) {
                await submissionService.updateFeedbackStatus(
                    item.fd_id,
                    selectedStatus
                );
            } else if (isRequest) {
                await submissionService.updateDataRequestStatus(
                    item.req_id,
                    selectedStatus
                );
            } else if (isFlagged) {
                await submissionService.updateCommunityReportStatus(
                    item.flag_id || item.id,
                    selectedStatus
                );
            }

            await onSaved?.();
            onClose();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                "Failed to update status. Please try again."
            );
        } finally {
            setIsSaving(false);
        }
    };

    const contentType =
        item.content_type ||
        item.flag_content_type ||
        "Community content";

    const reportedContent =
        item.post_content ||
        item.comment_content ||
        item.content ||
        "";

    return (
        <div className="fixed inset-0 bg-black/40 z-[60] flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto border border-[#ead8d8]">
                {/* Header */}
                <div className="sticky top-0 bg-white flex items-center justify-between px-6 py-4 border-b border-[#ead8d8]">
                    <h3 className="text-xl font-bold text-[#8A1B1B]">
                        {title}
                    </h3>

                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1 hover:bg-[#f3d3d3] rounded transition"
                        aria-label="Close modal"
                    >
                        <X className="w-5 h-5 text-[#8A1B1B]" />
                    </button>
                </div>

                {/* Body */}
                <div className="px-6 py-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                        <p>
                            <span className="font-bold">
                                Date Submitted:
                            </span>{" "}
                            {dateSubmitted ? formatDate(dateSubmitted) : "—"}
                        </p>

                        <p>
                            <span className="font-bold">
                                Date Completed:
                            </span>{" "}
                            {dateCompleted
                                ? formatDate(dateCompleted)
                                : "—"}
                        </p>
                    </div>

                    {/* Feedback */}
                    {isFeedback && (
                        <>
                            <p className="text-sm">
                                <span className="font-bold">From:</span>{" "}
                                {item.fd_email || "Anonymous"}
                            </p>

                            <div className="text-sm">
                                <span className="font-bold">Message:</span>
                                <p className="mt-1 text-[#555] whitespace-pre-wrap break-words">
                                    {item.fd_message || "—"}
                                </p>
                            </div>
                        </>
                    )}

                    {/* Data Request */}
                    {isRequest && (
                        <>
                            <p className="text-sm">
                                <span className="font-bold">From:</span>{" "}
                                {item.req_email || "—"}
                            </p>

                            <p className="text-sm">
                                <span className="font-bold">
                                    Requested Data:
                                </span>{" "}
                                {item.req_type_desc || "—"}
                            </p>

                            <div className="text-sm">
                                <span className="font-bold">Purpose:</span>
                                <p className="mt-1 text-[#555] whitespace-pre-wrap break-words">
                                    {item.req_purpose || "—"}
                                </p>
                            </div>
                        </>
                    )}

                    {/* Community Flagged Content */}
                    {isFlagged && (
                        <div className="space-y-3">
                            <p className="text-sm">
                                <span className="font-bold">
                                    Report ID:
                                </span>{" "}
                                {item.flag_id || item.id || "—"}
                            </p>

                            <p className="text-sm">
                                <span className="font-bold">
                                    Reported By:
                                </span>{" "}
                                {item.flag_content_by ||
                                    item.submitted_by ||
                                    "—"}
                            </p>

                            <p className="text-sm">
                                <span className="font-bold">
                                    Content Type:
                                </span>{" "}
                                <span className="capitalize">
                                    {contentType}
                                </span>
                            </p>

                            <div className="text-sm">
                                <span className="font-bold">
                                    Report Reason:
                                </span>
                                <p className="mt-1 text-[#555]">
                                    {item.reason || "—"}
                                </p>
                            </div>

                            <div className="text-sm">
                                <span className="font-bold">
                                    Report Details:
                                </span>
                                <p className="mt-1 text-[#555] whitespace-pre-wrap break-words">
                                    {item.details || "No additional details provided."}
                                </p>
                            </div>

                            <div className="text-sm">
                                <span className="font-bold">
                                    Reported Content:
                                </span>
                                <div className="mt-1 rounded-lg border border-[#ead8d8] bg-[#FFF9F9] p-3 text-[#555] whitespace-pre-wrap break-words">
                                    {reportedContent || "Content preview unavailable."}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Review Controls */}
                    <div className="border-t border-[#ead8d8] pt-4 space-y-3">
                        <div className="flex items-center gap-3">
                            <label
                                htmlFor="submission-status"
                                className="text-sm font-bold text-[#8A1B1B] w-28 flex-shrink-0"
                            >
                                Status:
                            </label>

                           <select
                                id="submission-status"
                                value={selectedStatus}
                                onChange={(e) => setSelectedStatus(e.target.value)}
                                className={DS.selectInput}
                            >
                                {isFlagged ? (
                                    <>
                                        <option value="pending">Pending</option>
                                        <option value="reviewed">Reviewed</option>
                                        <option value="dismissed">Dismissed</option>
                                    </>
                                ) : (
                                    <>
                                        <option value="pending">Pending</option>
                                        <option value="completed">Completed</option>
                                    </>
                                )}
                            </select>
                        </div>

                        <div className="flex items-start gap-3">
                            <span className="text-sm font-bold text-[#8A1B1B] w-28 flex-shrink-0">
                                Reviewed by:
                            </span>

                            <span className="text-sm text-[#555]">
                                {respondedBy || "Not yet reviewed"}
                            </span>
                        </div>

                        {error && (
                            <p className="text-sm text-red-600">
                                {error}
                            </p>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-[#ead8d8] flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSaving}
                        className="px-4 py-2 rounded-lg border border-[#ead8d8] text-[#555] hover:bg-[#FFF9F9]"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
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
