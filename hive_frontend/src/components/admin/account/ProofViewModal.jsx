import { useState, useEffect } from "react";
import { Download, ExternalLink, FileText, ChevronLeft, ChevronRight } from "lucide-react";

const SUPABASE_STORAGE_URL = import.meta.env.VITE_SUPABASE_STORAGE_URL;

function getMediaUrl(path) {
    if (!path) return null;
    if (path.startsWith("http")) return path;
    return `${SUPABASE_STORAGE_URL}/${path}`;
}

function formatDate(dateString) {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
    });
}

function ProofViewModal({
    isOpen,
    onClose,
    proofs,
    onApprove,
    onDisapprove,
    isApproving,
    isDisapproving,
    userStatus,
    title = "Sign-up Proof Document",
    showAccountStatus = true,
}) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const busy = Boolean(isApproving || isDisapproving);

    // Reset index when modal opens
    useEffect(() => {
        if (isOpen) setCurrentIndex(0);
    }, [isOpen]);

    // Lock page scroll while open
    useEffect(() => {
        document.body.style.overflow = isOpen ? "hidden" : "";
        return () => { document.body.style.overflow = ""; };
    }, [isOpen]);

    // Close on Esc (not while an approve/disapprove is running)
    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e) => e.key === "Escape" && !busy && onClose();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [isOpen, busy, onClose]);

    if (!isOpen || !proofs || proofs.length === 0) return null;

    const proof = proofs[currentIndex];
    const total = proofs.length;
    const url = getMediaUrl(proof.proof_document);
    const isPending = userStatus === "pending";
    const isAlreadyActioned = ["approved", "active", "disabled", "deactivated", "disapproved"].includes(userStatus);
    const hasActions = Boolean(onApprove || onDisapprove);

    const handleDownload = async () => {
        if (!url) return;
        try {
            const response = await fetch(url);
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = blobUrl;
            link.download = proof.proof_name || "proof_document";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(blobUrl);
        } catch (err) {
            console.error("Download failed:", err);
        }
    };

    const renderPreview = () => {
        if (!url) {
            return (
                <div className="text-center text-ink-faint">
                    <p>No proof document available.</p>
                </div>
            );
        }

        if (url.toLowerCase().endsWith(".pdf")) {
            return (
                <embed
                    src={url}
                    type="application/pdf"
                    className="w-full h-[55vh] sm:h-[500px] rounded-lg"
                />
            );
        }

        if (url.toLowerCase().match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
            return (
                <img
                    src={url}
                    alt="Proof Document"
                    className="max-w-full max-h-[55vh] sm:max-h-[500px] rounded-lg object-contain"
                />
            );
        }

        return (
            <div className="text-center">
                <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-tint text-brand
                    flex items-center justify-center">
                    <FileText className="w-7 h-7" />
                </div>
                <p className="text-sm text-ink-muted mb-4">
                    This document type can't be previewed here.
                </p>
                <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-brand text-white
                        text-sm font-semibold hover:bg-brand-dark transition"
                >
                    <ExternalLink className="w-4 h-4" />
                    Open Document
                </a>
            </div>
        );
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center
                bg-black/50 backdrop-blur-sm px-3 pt-3 pb-6 sm:p-4"
            onClick={busy ? undefined : onClose}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white w-full sm:max-w-2xl h-[92dvh] sm:h-auto
                    max-h-[92dvh] sm:max-h-[90vh] flex flex-col
                    rounded-2xl shadow-2xl overflow-hidden"
            >
                {/* Header (fixed) */}
                <div className="bg-linear-to-br from-[#A82222] via-brand to-[#5c1010] text-white px-6 py-5 shrink-0">
                    <div className="flex items-center gap-3">
                        <span className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                            <h2 className="text-lg font-bold leading-tight">{title}</h2>
                            {proof.proof_name && (
                                <p className="text-xs text-white/75 truncate mt-0.5">{proof.proof_name}</p>
                            )}
                        </div>

                        {/* Proof navigator */}
                        {total > 1 && (
                            <div className="flex items-center gap-1 rounded-full bg-white/15 px-1.5 py-1 text-xs font-semibold shrink-0">
                                <button
                                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                                    disabled={currentIndex === 0}
                                    aria-label="Previous proof"
                                    className="p-1 rounded-full hover:bg-white/20 transition disabled:opacity-30"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </button>
                                <span className="px-1">{currentIndex + 1} / {total}</span>
                                <button
                                    onClick={() => setCurrentIndex((i) => Math.min(total - 1, i + 1))}
                                    disabled={currentIndex === total - 1}
                                    aria-label="Next proof"
                                    className="p-1 rounded-full hover:bg-white/20 transition disabled:opacity-30"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Content (scrolls) */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">

                    {/* Proof information */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <p className="text-[11px] font-bold text-brand uppercase tracking-widest mb-1">
                                Proof Name
                            </p>
                            <p className="text-sm font-semibold text-ink leading-snug break-words">
                                {proof.proof_name || "—"}
                            </p>
                        </div>
                        <div>
                            <p className="text-[11px] font-bold text-brand uppercase tracking-widest mb-1">
                                Uploaded Date
                            </p>
                            <p className="text-sm font-semibold text-ink leading-snug">
                                {formatDate(proof.proof_created_at)}
                            </p>
                        </div>
                    </div>

                    {/* Account status */}
                    {showAccountStatus && (
                        <div className={`rounded-xl border p-4 ${
                            isPending
                                ? "bg-[#fffbf5] border-[#f0d5a0]"
                                : "bg-[#f0f8f7] border-[#8BEB9E]"
                        }`}>
                            <p className={`text-[11px] font-bold uppercase tracking-widest ${
                                isPending ? "text-[#9d5d1a]" : "text-[#317C40]"
                            }`}>
                                Account Status
                            </p>
                            <p className="text-sm text-ink mt-0.5">
                                {userStatus === "pending" && "Pending — review the proof to approve or disapprove this account."}
                                {userStatus === "approved" && "Approved — waiting for clinic user to verify their email."}
                                {isAlreadyActioned && userStatus !== "approved" && `Account has already been actioned (${userStatus}).`}
                            </p>
                        </div>
                    )}

                    {/* Document preview */}
                    <div>
                        <p className="text-[11px] font-bold text-brand uppercase tracking-widest mb-2">
                            Document Preview
                        </p>
                        <div className="border border-line rounded-xl p-3 bg-[#faf6f6]
                            min-h-[240px] sm:min-h-[400px] flex flex-col items-center justify-center">
                            {renderPreview()}
                        </div>
                        {url && (
                            <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand
                                    hover:underline underline-offset-4 mt-2"
                            >
                                <ExternalLink className="w-3.5 h-3.5" />
                                Open in new tab
                            </a>
                        )}
                    </div>
                </div>

                {/* Footer (fixed) */}
                <div className="shrink-0 border-t border-line bg-surface px-5 sm:px-6 py-4
                    flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                    {hasActions ? (
                        <div className="grid grid-cols-2 gap-2 sm:flex">
                            <button
                                onClick={() => onApprove && onApprove(proof.proof_id)}
                                disabled={busy || !isPending}
                                className="h-10 px-5 rounded-lg bg-[#317C40] text-white text-sm font-semibold
                                    hover:bg-[#265a32] transition disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isApproving ? "Approving..." : "Approve"}
                            </button>
                            <button
                                onClick={() => onDisapprove && onDisapprove(proof.proof_id)}
                                disabled={busy || !isPending}
                                className="h-10 px-5 rounded-lg bg-brand text-white text-sm font-semibold
                                    hover:bg-brand-dark transition disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isDisapproving ? "Disapproving..." : "Disapprove"}
                            </button>
                        </div>
                    ) : <span />}

                    <div className="grid grid-cols-2 gap-2 sm:flex">
                        {url && (
                            <button
                                onClick={handleDownload}
                                className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg
                                    border border-brand text-brand text-sm font-semibold hover:bg-tint transition"
                            >
                                <Download className="w-4 h-4" />
                                Download
                            </button>
                        )}
                        <button
                            onClick={onClose}
                            disabled={busy}
                            className="h-10 px-5 rounded-lg border border-line bg-white text-ink-muted text-sm
                                font-semibold hover:bg-tint hover:text-brand hover:border-brand transition
                                disabled:opacity-50"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ProofViewModal;