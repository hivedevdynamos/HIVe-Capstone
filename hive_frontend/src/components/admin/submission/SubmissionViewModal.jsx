import { useEffect, useState } from "react";
import { X, Mail, Star } from "lucide-react";
import { formatDate } from "../../../styles/adminDesignSystem.js";
import submissionService from "../../../services/admin/submissionService.js";
import ConfirmModal from "../shared/ConfirmModal.jsx";

// ── Small building blocks ─────────────────────────────────────────────────────

const STATUS_BADGE = {
    pending:   "bg-[#9d5d1a] text-white",
    completed: "bg-[#317C40] text-white",
};

// Compact badge for the account's own status (Active, Disabled, ...)
const ACCOUNT_STATUS_BADGE = {
    active:      "bg-[#317C40]",
    pending:     "bg-[#9d5d1a]",
    approved:    "bg-[#0891B2]",
    disabled:    "bg-[#555555]",
    deactivated: "bg-[#333333]",
    disapproved: "bg-[#8A1B1B]",
};

const labelCls = "text-[10px] font-semibold uppercase tracking-wide text-ink-faint";

// Card that groups short label/value pairs (1 column on phones, 2 on sm+)
function FieldGrid({ children }) {
    return (
        <div className="rounded-xl border border-line bg-surface p-3 sm:p-4
            grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
            {children}
        </div>
    );
}

function Field({ label, children, full }) {
    return (
        <div className={`min-w-0 ${full ? "sm:col-span-2" : ""}`}>
            <p className={labelCls}>{label}</p>
            <div className="mt-0.5 text-sm font-medium text-ink break-words">
                {children || "—"}
            </div>
        </div>
    );
}

// Long free text (messages, descriptions)
function TextBlock({ label, children }) {
    return (
        <div>
            <p className={`${labelCls} mb-1`}>{label}</p>
            <div className="rounded-lg border border-line bg-white p-3 text-sm leading-relaxed
                text-ink-muted whitespace-pre-wrap break-words">
                {children || "—"}
            </div>
        </div>
    );
}

function Pill({ className, children }) {
    return (
        <span className={`inline-block px-3 py-0.5 rounded-full text-xs font-semibold ${className}`}>
            {children}
        </span>
    );
}

// ── Flagged content preview ───────────────────────────────────────────────────

function MediaTile({ media, tall }) {
    const [failed, setFailed] = useState(false);
    const height = tall ? "h-48 sm:h-56" : "h-32 sm:h-36";

    if (failed) {
        return (
            <div className={`${height} flex items-center justify-center rounded-lg border border-dashed border-line bg-white text-xs text-ink-faint`}>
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
                className={`${height} w-full rounded-lg border border-line object-cover transition hover:opacity-90`}
            />
        </a>
    );
}

function FlaggedContentPreview({ item }) {
    const media  = Array.isArray(item.content_media) ? item.content_media : [];
    const author = item.flag_display_name || item.flag_content_by || "Unknown";

    return (
        <article
            className={`overflow-hidden rounded-xl border border-line bg-surface ${
                item.content_removed ? "opacity-70" : ""
            }`}
        >
            <div className="px-3 sm:px-4 pb-3 pt-3">
                {/* Author row */}
                <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                    <div className="flex min-w-0 items-center gap-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-tint text-xs font-bold text-brand">
                            {author.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink">{author}</p>
                            <p className="text-xs text-ink-faint">
                                {item.content_created_at ? formatDate(item.content_created_at, true) : "—"}
                                {item.content_is_anonymous && " · Posted anonymously"}
                            </p>
                        </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {item.content_category && (
                            <Pill className="bg-tint text-brand">{item.content_category}</Pill>
                        )}
                        {item.content_removed && (
                            <Pill className="bg-[#555555] text-white">Removed</Pill>
                        )}
                    </div>
                </div>

                {/* Title + text */}
                {item.content_title && (
                    <h4 className="mt-3 break-words text-base font-bold text-ink">
                        {item.content_title}
                    </h4>
                )}
                <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#444]">
                    {item.content_text || "Content preview unavailable."}
                </p>
            </div>

            {/* Media */}
            {media.length > 0 && (
                <div className={`grid gap-2 px-3 sm:px-4 pb-4 ${media.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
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
        <div>
            <p className={`${labelCls} mb-1`}>Reasons Reported ({reports.length})</p>
            {/* Inner scroll only on larger screens so phones keep a single scroll */}
            <ul className="space-y-2 sm:max-h-60 sm:overflow-y-auto">
                {reports.map((r) => (
                    <li key={r.id} className="rounded-lg border border-line bg-white p-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                            <Pill className="bg-tint text-brand">
                                {r.reason_label || label(r.reason)}
                            </Pill>
                            <span className="text-xs text-ink-faint">
                                {r.created_at ? formatDate(r.created_at, true) : ""}
                            </span>
                        </div>
                        {r.details && (
                            <p className="mt-2 whitespace-pre-wrap break-words text-ink-muted">
                                {r.details}
                            </p>
                        )}
                        <p className="mt-1 text-xs text-ink-faint">Reported by {r.reported_by}</p>
                    </li>
                ))}
            </ul>
        </div>
    );
}

// Pending / Completed toggle (two options, so a segmented control beats a dropdown
// inside a scrolling modal: bigger tap targets and nothing to get clipped)
function StatusToggle({ value, onChange }) {
    const options = [
        { value: "pending",   label: "Pending",   active: "bg-[#9d5d1a] text-white border-[#9d5d1a]" },
        { value: "completed", label: "Completed", active: "bg-[#317C40] text-white border-[#317C40]" },
    ];
    return (
        <div role="radiogroup" aria-label="Status" className="grid grid-cols-2 gap-2 w-full sm:w-72">
            {options.map((o) => (
                <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={value === o.value}
                    onClick={() => onChange(o.value)}
                    className={`h-10 rounded-lg border text-sm font-semibold transition
                        ${value === o.value
                            ? o.active
                            : "bg-white border-line text-ink-muted hover:border-brand/40"}`}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}

const outlineAction =
    "w-full sm:w-auto h-10 px-4 rounded-lg border border-line bg-white text-sm font-semibold " +
    "text-ink hover:bg-tint hover:border-brand hover:text-brand transition";

// ── Modal ─────────────────────────────────────────────────────────────────────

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

    // Lock page scroll while the modal is open
    useEffect(() => {
        if (!isOpen) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = prev; };
    }, [isOpen]);

    if (!isOpen || !item) return null;

    const isFeedback = item.type === "feedback";
    const isRequest  = item.type === "request";
    const isFlagged  = item.type === "flagged";
    const isAppeal   = item.type === "appeal";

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
            {/* Floating card with a gap on every edge. dvh = the visible area, so the
                footer is never hidden behind the mobile browser's address bar. */}
            <div className="fixed inset-0 bg-black/40 z-[60] flex items-end sm:items-center justify-center
                p-3 sm:p-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <div className="bg-white w-full sm:max-w-2xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[90dvh]
                    rounded-2xl shadow-2xl border border-line
                    flex flex-col overflow-hidden">

                    {/* Header */}
                    <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 sm:py-4 border-b border-line">
                        <div className="min-w-0">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">
                                Submission
                            </p>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <h3 className="text-lg sm:text-xl font-bold text-brand leading-tight">{title}</h3>
                                <Pill className={STATUS_BADGE[currentStatus] || STATUS_BADGE.pending}>
                                    {isLocked ? "Completed" : "Pending"}
                                </Pill>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-9 h-9 shrink-0 rounded-lg text-brand hover:bg-tint transition
                                flex items-center justify-center"
                            aria-label="Close modal"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Body (scrolls) */}
                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 sm:py-5 space-y-4">

                        {/* Dates */}
                        <FieldGrid>
                            <Field label="Date Submitted">
                                {dateSubmitted ? formatDate(dateSubmitted) : "—"}
                            </Field>
                            <Field label="Date Completed">
                                {dateCompleted ? formatDate(dateCompleted) : "—"}
                            </Field>
                        </FieldGrid>

                        {/* Feedback */}
                        {isFeedback && (
                            <>
                                <FieldGrid>
                                    <Field label="From" full={!item.fd_rating}>
                                        {item.fd_email || "Anonymous"}
                                    </Field>
                                    {item.fd_rating && (
                                        <Field label="Rating">
                                            <span className="inline-flex items-center gap-1.5">
                                                <span className="inline-flex" aria-label={`${item.fd_rating} out of 5`}>
                                                    {[1, 2, 3, 4, 5].map((n) => (
                                                        <Star
                                                            key={n}
                                                            className={`w-4 h-4 ${n <= item.fd_rating
                                                                ? "fill-[#F59E0B] text-[#F59E0B]"
                                                                : "text-[#d6c7c7]"}`}
                                                        />
                                                    ))}
                                                </span>
                                                <span className="text-xs text-ink-muted">{item.fd_rating}/5</span>
                                            </span>
                                        </Field>
                                    )}
                                </FieldGrid>
                                <TextBlock label="Message">{item.fd_message}</TextBlock>
                            </>
                        )}

                        {/* Data Request */}
                        {isRequest && (
                            <>
                                <FieldGrid>
                                    <Field label="From" full>{item.req_email}</Field>
                                    <Field label="Title" full>{item.req_title}</Field>
                                    <Field label="Request Type">{item.req_type_desc}</Field>
                                    <Field label="Location">{item.req_location}</Field>
                                    <Field label="Date Coverage" full>{item.req_date_coverage}</Field>
                                </FieldGrid>

                                {[
                                    ["Requested Data", item.req_requested_data],
                                    ["Purpose",        item.req_purpose],
                                    ["Description",    item.req_description],
                                ].map(([label, value]) => (
                                    <TextBlock key={label} label={label}>{value}</TextBlock>
                                ))}

                                {!isLocked && (
                                    <div
                                        role="note"
                                        className="flex items-start gap-3 rounded-lg border border-brand/30 border-l-4 border-l-brand bg-tint/50 px-4 py-3"
                                    >
                                        <Mail className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                                        <p className="text-sm text-ink">
                                            <span className="font-bold text-brand">Respond via Gmail.</span>{" "}
                                            Send your reply to the requester, then return here to mark this
                                            request as completed.
                                        </p>
                                    </div>
                                )}
                            </>
                        )}

                        {/* Flagged Content */}
                        {isFlagged && (
                            <>
                                <FieldGrid>
                                    <Field label="Content By">{item.flag_content_by}</Field>
                                    <Field label="Name">{item.flag_display_name}</Field>
                                    <Field label="Flag Count">{item.flag_count}</Field>
                                    <Field label="Content Type">
                                        <span className="capitalize">{item.flag_content_type}</span>
                                        {" "}#{item.flag_object_id}
                                    </Field>
                                </FieldGrid>

                                <div>
                                    <p className={`${labelCls} mb-1`}>Flagged Content</p>
                                    <FlaggedContentPreview item={item} />
                                </div>
                            </>
                        )}

                        <ReportReasons reports={item.content_reports} />

                        {/* Account Appeal */}
                        {isAppeal && (
                            <>
                                <FieldGrid>
                                    <Field label="From">{item.appeal_email}</Field>
                                    <Field label="Account Status">
                                        {item.appeal_account_status ? (
                                            <span className={`inline-block px-2 py-px rounded-full text-[10px] font-semibold text-white capitalize
                                                ${ACCOUNT_STATUS_BADGE[item.appeal_account_status] || "bg-[#555555]"}`}>
                                                {item.appeal_account_status}
                                            </span>
                                        ) : null}
                                    </Field>
                                </FieldGrid>
                                <TextBlock label="Appeal Message">{item.appeal_message}</TextBlock>
                            </>
                        )}

                        {/* Review Controls */}
                        <div className="rounded-xl border border-line p-3 sm:p-4 space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3">
                                <span className="text-sm font-bold text-brand sm:w-28 shrink-0">Status</span>
                                {isLocked ? (
                                    <Pill className={`${STATUS_BADGE.completed} self-start`}>Completed</Pill>
                                ) : (
                                    <StatusToggle value={selectedStatus} onChange={setSelectedStatus} />
                                )}
                            </div>

                            {isLocked && (
                                <p className="text-xs text-ink-faint italic">
                                    This review is completed and can no longer be changed.
                                </p>
                            )}

                            <div className="flex flex-col sm:flex-row sm:items-start gap-0.5 sm:gap-3">
                                <span className="text-sm font-bold text-brand sm:w-28 shrink-0">
                                    Responded by
                                </span>
                                <span className="text-sm text-ink-muted break-words">
                                    {respondedBy || "Not yet responded"}
                                </span>
                            </div>

                            {isFlagged && !isLocked && !item.content_removed && (
                                <button
                                    type="button"
                                    onClick={() => setShowRemoveModal(true)}
                                    className={outlineAction}
                                >
                                    Remove Content
                                </button>
                            )}

                            {isAppeal && !isLocked && item.appeal_account_status === "disabled" && (
                                <button
                                    type="button"
                                    onClick={() => setShowReactivateModal(true)}
                                    className={outlineAction}
                                >
                                    Re-enable Account
                                </button>
                            )}

                            {error && (
                                <p className="text-sm text-red-600 rounded-lg bg-red-50 border border-red-200 px-3 py-2">
                                    {error}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Footer (always visible) */}
                    <div className="shrink-0 px-4 sm:px-6 py-3 sm:py-4 border-t border-line bg-white
                        flex gap-2 sm:justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSaving}
                            className="flex-1 sm:flex-none h-10 px-5 rounded-lg border border-brand text-brand
                                text-sm font-semibold hover:bg-tint transition disabled:opacity-50"
                        >
                            {isLocked ? "Close" : "Cancel"}
                        </button>

                        {!isLocked && (
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={isSaving || selectedStatus === currentStatus}
                                className="flex-1 sm:flex-none h-10 px-6 rounded-lg bg-brand text-white text-sm
                                    font-semibold hover:bg-brand-dark transition
                                    disabled:opacity-50 disabled:cursor-not-allowed"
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