import { useEffect, useState } from "react";
import { X, Mail } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem.js";
import submissionService from "../../../services/admin/submissionService.js";
import ConfirmModal from "../shared/ConfirmModal.jsx";

function MediaTile({ media, tall }) {
    const [failed, setFailed] = useState(false);
    const height = tall ? "h-56" : "h-36";

    if (failed) {
        return (
            <div className={`${height} flex items-center justify-center rounded-lg border border-dashed border-[#ead8d8] bg-white text-xs text-[#999]`}>
                Media unavailable
            </div>
        );
    }

    if (media.type === "video") {
        return (
            <video
                src={media.url}
                controls
                preload="metadata"
                onError={() => setFailed(true)}
                className={`${height} w-full rounded-lg bg-black object-cover`}
            />
        );
    }

    return (
        <a href={media.url} target="_blank" rel="noopener noreferrer">
            <img
                src={media.url}
                alt="Post attachment"
                loading="lazy"
                onError={() => setFailed(true)}
                className={`${height} w-full rounded-lg border border-[#ead8d8] object-cover transition hover:opacity-90`}
            />
        </a>
    );
}

function FlaggedContentPreview({ item }) {
    const media  = Array.isArray(item.content_media) ? item.content_media : [];
    const author = item.flag_display_name || item.flag_content_by || "Unknown";

    return (
        <article
            className={`overflow-hidden rounded-xl border border-[#ead8d8] bg-[#FFF9F9] ${
                item.content_removed ? "opacity-70" : ""
            }`}
        >
            <div className="px-4 pb-3 pt-3">
                {/* Author row */}
                <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f3d3d3] text-xs font-bold text-[#8A1B1B]">
                            {author.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#333]">{author}</p>
                            <p className="text-xs text-[#999]">
                                {item.content_created_at ? formatDate(item.content_created_at, true) : "—"}
                                {item.content_is_anonymous && " · Posted anonymously"}
                            </p>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        {item.content_category && (
                            <span className="rounded-full bg-[#f3d3d3] px-3 py-0.5 text-xs font-semibold text-[#8A1B1B]">
                                {item.content_category}
                            </span>
                        )}
                        {item.content_removed && (
                            <span className="rounded-full bg-[#555555] px-3 py-0.5 text-xs font-semibold text-white">
                                Removed
                            </span>
                        )}
                    </div>
                </div>

                {/* Title + text */}
                {item.content_title && (
                    <h4 className="mt-3 break-words text-base font-bold text-[#333]">
                        {item.content_title}
                    </h4>
                )}
                <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#444]">
                    {item.content_text || "Content preview unavailable."}
                </p>
            </div>

            {/* Media */}
            {media.length > 0 && (
                <div className={`grid gap-2 px-4 pb-4 ${media.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
                    {media.map((m) => (
                        <MediaTile key={m.id} media={m} tall={media.length === 1} />
                    ))}
                </div>
            )}
        </article>
    );
}

function ReportReasons({ reports }) {
    if (!Array.isArray(reports) || reports.length === 0) return null;

    const label = (reason) =>
        String(reason || "—").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

    return (
        <div className="text-sm">
            <span className="font-bold">Reasons Reported ({reports.length}):</span>
            <ul className="mt-2 space-y-2 max-h-60 overflow-y-auto">
                {reports.map((r) => (
                    <li key={r.id} className="rounded-lg border border-[#ead8d8] bg-white p-3">
                        <div className="flex items-center justify-between gap-2">
                            <span className="rounded-full bg-[#f3d3d3] px-3 py-0.5 text-xs font-semibold text-[#8A1B1B]">
                                {r.reason_label || label(r.reason)}
                            </span>
                            <span className="text-xs text-[#999]">
                                {r.created_at ? formatDate(r.created_at, true) : ""}
                            </span>
                        </div>
                        {r.details && (
                            <p className="mt-2 whitespace-pre-wrap break-words text-[#555]">
                                {r.details}
                            </p>
                        )}
                        <p className="mt-1 text-xs text-[#999]">Reported by {r.reported_by}</p>
                    </li>
                ))}
            </ul>
        </div>
    );
}

function SubmissionViewModal({ isOpen, item, onClose, onSaved }) {
    const [selectedStatus, setSelectedStatus]   = useState("pending");
    const [isSaving, setIsSaving]               = useState(false);
    const [isReactivating, setIsReactivating]           = useState(false);
    const [showReactivateModal, setShowReactivateModal] = useState(false);
    const [isRemoving, setIsRemoving]           = useState(false);
    const [showRemoveModal, setShowRemoveModal] = useState(false);
    const [error, setError]                     = useState("");

    useEffect(() => {
        if (item) {
            setSelectedStatus(item.status || "pending");
            setError("");
            setShowRemoveModal(false);
            setShowReactivateModal(false);
        }
    }, [item]);

    if (!isOpen || !item) return null;

    const isFeedback = item.type === "feedback";
    const isRequest  = item.type === "request";
    const isFlagged  = item.type === "flagged";
    const isAppeal = item.type === "appeal";

    const title = isFeedback ? "Feedback" : isRequest ? "Request" : isAppeal ? "Account Appeal" : "Flagged Content";

    const dateSubmitted = item.createdAt;
    const dateCompleted = item.completedAt;
    const respondedBy = item.flag_responded_by || item.fd_responded_by || item.req_responded_by || item.appeal_responded_by;
    const currentStatus = item.status || "pending";
    // Once a submission is completed it is final and can no longer be changed.
    const isLocked = currentStatus === "completed";

    const errorMessage = (err) =>
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Failed to update status. Please try again.";

    const handleSave = async () => {
        setIsSaving(true);
        setError("");
        try {
            if (isFeedback) {
                await submissionService.updateFeedbackStatus(item.fd_id, selectedStatus);
            } else if (isRequest) {
                await submissionService.updateDataRequestStatus(item.req_id, selectedStatus);
            } else if (isAppeal) {
                await submissionService.updateAppealStatus(item.appeal_id, selectedStatus);
            } else {
                await submissionService.updateFlaggedContentStatus(item.flag_id, selectedStatus);
            }
            await onSaved?.();
            onClose();
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setIsSaving(false);
        }
    };

    const handleRemove = async () => {
        setIsRemoving(true);
        setError("");
        try {
            await submissionService.updateFlaggedContentStatus(
                item.flag_id,
                "completed",
                { removeContent: true }
            );
            await onSaved?.();
            setShowRemoveModal(false);
            onClose();
        } catch (err) {
            setShowRemoveModal(false);
            setError(errorMessage(err));
        } finally {
            setIsRemoving(false);
        }
    };

    const handleReactivate = async () => {
        setIsReactivating(true);
        setError("");
        try {
            await submissionService.updateAppealStatus(item.appeal_id, "completed", { reactivate: true });
            await onSaved?.();
            setShowReactivateModal(false);
            onClose();
        } catch (err) {
            setShowReactivateModal(false);
            setError(errorMessage(err));
        } finally {
            setIsReactivating(false);
        }
    };

    return (
        <>
            <div className="fixed inset-0 bg-black/40 z-[60] flex items-center justify-center p-4">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-[#ead8d8]">

                    {/* Header */}
                    <div className="sticky top-0 bg-white flex items-center justify-between px-6 py-4 border-b border-[#ead8d8]">
                        <h3 className="text-xl font-bold text-[#8A1B1B]">{title}</h3>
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
                                <span className="font-bold">Date Submitted:</span>{" "}
                                {dateSubmitted ? formatDate(dateSubmitted) : "—"}
                            </p>
                            <p>
                                <span className="font-bold">Date Completed:</span>{" "}
                                {dateCompleted ? formatDate(dateCompleted) : "—"}
                            </p>
                        </div>

                        {/* Feedback */}
                        {isFeedback && (
                            <>
                                <p className="text-sm">
                                    <span className="font-bold">From:</span>{" "}
                                    {item.fd_email || "Anonymous"}
                                </p>
                                {item.fd_rating && (
                                    <p className="text-sm">
                                        <span className="font-bold">Rating:</span>{" "}
                                        <span className="text-[#F59E0B]">
                                            {"★".repeat(item.fd_rating)}{"☆".repeat(5 - item.fd_rating)}
                                        </span>
                                    </p>
                                )}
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
                                <span className="font-bold">From:</span> {item.req_email || "—"}
                            </p>
                            <p className="text-sm">
                                <span className="font-bold">Title:</span> {item.req_title || "—"}
                            </p>
                            <p className="text-sm">
                                <span className="font-bold">Request Type:</span> {item.req_type_desc || "—"}
                            </p>
                            <p className="text-sm">
                                <span className="font-bold">Location:</span> {item.req_location || "—"}
                            </p>
                            <p className="text-sm">
                                <span className="font-bold">Date Coverage:</span> {item.req_date_coverage || "—"}
                            </p>
                            {[
                                ["Requested Data", item.req_requested_data],
                                ["Purpose",        item.req_purpose],
                                ["Description",    item.req_description],
                            ].map(([label, value]) => (
                                <div key={label} className="text-sm">
                                    <span className="font-bold">{label}:</span>
                                    <p className="mt-1 text-[#555] whitespace-pre-wrap break-words">
                                        {value || "—"}
                                    </p>
                                </div>
                            ))}

                            {!isLocked && (
                                <div
                                    role="note"
                                    className="flex items-start gap-3 rounded-lg border border-[#8A1B1B]/30 border-l-4 border-l-[#8A1B1B] bg-[#f3d3d3]/50 px-4 py-3"
                                >
                                    <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#8A1B1B]" aria-hidden="true" />
                                    <p className="text-sm text-[#333]">
                                        <span className="font-bold text-[#8A1B1B]">Respond via Gmail.</span>{" "}
                                        Send your reply to the requester, then return here to mark this
                                        request as completed.
                                    </p>
                                </div>
                            )}
                        </>
                    )}

                        {/* Flagged Content */}
                        {isFlagged && (
                            <div className="space-y-3">
                                <p className="text-sm">
                                    <span className="font-bold">Content By:</span> {item.flag_content_by || "—"}
                                </p>
                                <p className="text-sm">
                                    <span className="font-bold">Name:</span> {item.flag_display_name || "—"}
                                </p>
                                <p className="text-sm">
                                    <span className="font-bold">Flag Count:</span> {item.flag_count}
                                </p>
                                <p className="text-sm">
                                    <span className="font-bold">Content Type:</span>{" "}
                                    <span className="capitalize">{item.flag_content_type}</span>
                                    {" "}#{item.flag_object_id}
                                </p>
                                <div className="text-sm">
                                    <span className="font-bold">Flagged Content:</span>
                                    <div className="mt-2">
                                        <FlaggedContentPreview item={item} />
                                    </div>
                                </div>
                            </div>
                        )}

                        <ReportReasons reports={item.content_reports} />

                        {/* Account Appeal */}
                        {isAppeal && (
                            <>
                                <p className="text-sm">
                                    <span className="font-bold">From:</span> {item.appeal_email || "—"}
                                </p>
                                <p className="text-sm">
                                    <span className="font-bold">Account Status:</span>{" "}
                                    <span className="capitalize">{item.appeal_account_status || "—"}</span>
                                </p>
                                <div className="text-sm">
                                    <span className="font-bold">Appeal Message:</span>
                                    <p className="mt-1 text-[#555] whitespace-pre-wrap break-words">
                                        {item.appeal_message || "—"}
                                    </p>
                                </div>
                            </>
                        )}

                        {/* Review Controls */}
                        <div className="border-t border-[#ead8d8] pt-4 space-y-3">
                                                        <div className="flex items-center gap-3">
                                <span className="text-sm font-bold text-[#8A1B1B] w-28 flex-shrink-0">
                                    Status:
                                </span>

                                {isLocked ? (
                                    <span className="bg-[#317C40] text-white px-3 py-1 rounded-full text-xs font-semibold">
                                        Completed
                                    </span>
                                ) : (
                                    <select
                                        id="submission-status"
                                        value={selectedStatus}
                                        onChange={(e) => setSelectedStatus(e.target.value)}
                                        className={DS.selectInput}
                                        aria-label="Status"
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="completed">Completed</option>
                                    </select>
                                )}
                            </div>

                            {isLocked && (
                                <p className="text-xs text-[#999] italic">
                                    This review is completed and can no longer be changed.
                                </p>
                            )}

                            <div className="flex items-start gap-3">
                                <span className="text-sm font-bold text-[#8A1B1B] w-28 flex-shrink-0">
                                    Responded by:
                                </span>
                                <span className="text-sm text-[#555]">
                                    {respondedBy || "Not yet responded"}
                                </span>
                            </div>

                            {isFlagged && !isLocked && !item.content_removed && (
                                <button
                                    type="button"
                                    onClick={() => setShowRemoveModal(true)}
                                    className="text-sm border border-[#ead8d8] text-[#333] hover:bg-[#f3d3d3] hover:border-[#8A1B1B] hover:text-[#8A1B1B] px-4 py-1.5 rounded-lg transition font-semibold"
                                >
                                    Remove Content
                                </button>
                            )}

                            {isAppeal && !isLocked && item.appeal_account_status === "disabled" && (
                                <button
                                    type="button"
                                    onClick={() => setShowReactivateModal(true)}
                                    className="text-sm border border-[#ead8d8] text-[#333] hover:bg-[#f3d3d3] hover:border-[#8A1B1B] hover:text-[#8A1B1B] px-4 py-1.5 rounded-lg transition font-semibold"
                                >
                                    Re-enable Account
                                </button>
                            )}

                            {error && <p className="text-sm text-red-600">{error}</p>}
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
                            {isLocked ? "Close" : "Cancel"}
                        </button>

                        {!isLocked && (
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={isSaving || selectedStatus === currentStatus}
                                className={DS.btnPrimary}
                            >
                                {isSaving ? "Saving..." : "Save"}
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <ConfirmModal
                isOpen={showRemoveModal}
                onClose={() => setShowRemoveModal(false)}
                onConfirm={handleRemove}
                isLoading={isRemoving}
                title="Remove this content?"
                description={[
                    "The content will be taken down from the community feed.",
                    "This review will be marked as completed.",
                ]}
                itemLabel="Content By"
                itemName={item.flag_display_name || item.flag_content_by}
                confirmLabel="Remove"
                loadingLabel="Removing..."
            />

            <ConfirmModal
                isOpen={showReactivateModal}
                onClose={() => setShowReactivateModal(false)}
                onConfirm={handleReactivate}
                isLoading={isReactivating}
                title="Re-enable this account?"
                description={[
                    "The user will be able to sign in again.",
                    "This appeal will be marked as completed.",
                ]}
                itemLabel="Account"
                itemName={item.appeal_email}
                confirmLabel="Re-enable"
                loadingLabel="Re-enabling..."
            />
        </>
    );
}

export default SubmissionViewModal;