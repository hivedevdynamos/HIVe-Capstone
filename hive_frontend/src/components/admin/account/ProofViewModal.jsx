import React, { useState, useEffect } from "react";
import { X, Download, ExternalLink, Check, XCircle, ChevronLeft, ChevronRight } from "lucide-react";

function ProofViewModal({ isOpen, onClose, proofs, onApprove, onDisapprove, isApproving, isDisapproving, userStatus, title = "Sign-up Proof Document", showAccountStatus = true }) {
    const [currentIndex, setCurrentIndex] = useState(0);

    // Reset index when modal opens
    useEffect(() => {
        if (isOpen) setCurrentIndex(0);
    }, [isOpen]);

    if (!isOpen || !proofs || proofs.length === 0) return null;

    const proof = proofs[currentIndex];
    const total = proofs.length;
    const isPending = userStatus === 'pending';
    const isAlreadyActioned = ['approved', 'active', 'disabled', 'deactivated', 'disapproved'].includes(userStatus);

    const getMediaUrl = (path) => {
        if (!path) return null;
        if (path.startsWith('http')) return path;
        return `${import.meta.env.VITE_SUPABASE_STORAGE_URL}/${path}`;
    };

    const formatDate = (dateString) => {
        if (!dateString) return "N/A";
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
        });
    };

    const handleDownload = async (path) => {
        const url = getMediaUrl(path);
        if (!url) return;

        try {
            const response = await fetch(url);
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);

            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = proof.proof_name || 'proof_document';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(blobUrl);
        } catch (err) {
            console.error('Download failed:', err);
        }
    };

    const renderPreview = () => {
        const url = getMediaUrl(proof.proof_document);  

        if (!url) {
            return (
                <div className="text-center text-[#999]">
                    <p>No proof document available</p>
                </div>
            );
        }

        if (url.toLowerCase().endsWith(".pdf")) {
            return (
                <embed
                    src={url}              // was: proof.proof_document
                    type="application/pdf"
                    width="100%"
                    height="500px"
                    className="rounded"
                />
            );
        }

        if (url.toLowerCase().match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
            return (
                <img
                    src={url}              // was: proof.proof_document
                    alt="Proof Document"
                    className="max-w-full max-h-[500px] rounded-lg object-contain"
                />
            );
        }

        return (
            <div className="text-center">
                <p className="text-[#666] mb-4">Document type not directly previewable</p>
                <a
                    href={proof.proof_document}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#8A1B1B] text-white rounded-lg hover:bg-[#6d1515] transition"
                >
                    <ExternalLink className="w-4 h-4" />
                    Open Document
                </a>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 backdrop-blur-sm bg-white/20 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">

                {/* Header */}
                <div className="sticky top-0 bg-[#8A1B1B] text-white px-6 py-4 flex items-center justify-between border-b border-[#6d1515]">
                    <h2 className="text-lg font-semibold">{title}</h2>
                    <div className="flex items-center gap-4">
                        {/* Proof Navigator */}
                        {total > 1 && (
                            <div className="flex items-center gap-2 text-sm">
                                <button
                                    onClick={() => setCurrentIndex(i => Math.max(0, i - 1))}
                                    disabled={currentIndex === 0}
                                    className="p-1 hover:bg-[#6d1515] rounded transition disabled:opacity-30"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </button>
                                <span>{currentIndex + 1} / {total}</span>
                                <button
                                    onClick={() => setCurrentIndex(i => Math.min(total - 1, i + 1))}
                                    disabled={currentIndex === total - 1}
                                    className="p-1 hover:bg-[#6d1515] rounded transition disabled:opacity-30"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        )}
                        <button onClick={onClose} className="p-1 hover:bg-[#6d1515] rounded transition">
                            <X className="w-6 h-6" />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">

                    {/* Proof Information */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-sm font-semibold text-[#8A1B1B]">Proof Name</label>
                            <p className="text-[#333] mt-1">{proof.proof_name || "—"}</p>
                        </div>
                        <div>
                            <label className="text-sm font-semibold text-[#8A1B1B]">Uploaded Date</label>
                            <p className="text-[#333] mt-1">{formatDate(proof.proof_created_at)}</p>
                        </div>
                    </div>

                    {showAccountStatus && (
                    <div className={`rounded-lg p-4 border ${
                        isPending
                            ? "bg-[#fff8f0] border-[#9d5d1a]"
                            : "bg-[#f0f8f7] border-[#8BEB9E]"
                    }`}>
                        <p className={`text-sm font-semibold mb-1 ${
                            isPending ? "text-[#9d5d1a]" : "text-[#317C40]"
                        }`}>
                            Account Status
                        </p>
                        <p className="text-[#333] text-sm">
                            {userStatus === 'pending' && "Pending — review the proof to approve or disapprove this account."}
                            {userStatus === 'approved' && "Approved — waiting for clinic user to verify their email."}
                            {isAlreadyActioned && userStatus !== 'approved' && `Account has already been actioned (${userStatus}).`}
                        </p>
                    </div>
                )}

                    {/* Document Preview */}
                    <div>
                        <label className="text-sm font-semibold text-[#8A1B1B] block mb-3">
                            Document Preview
                        </label>
                        <div className="border border-[#dae8dd] rounded-lg p-4 bg-[#f9f9f9] min-h-[400px] flex flex-col items-center justify-center">
                            {renderPreview()}
                        </div>
                    </div>

                </div>

                {/* Footer */}
                <div className="bg-gray-50 border-t border-[#dae8dd] px-6 py-4 flex justify-between gap-3 flex-wrap">
                    <div className="flex gap-2">
                        <button
                            onClick={() => onApprove && onApprove(proof.proof_id)}
                            disabled={isApproving || isDisapproving || !isPending}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-[#317C40] text-white rounded-lg hover:bg-[#265a32] transition disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                        >
                            {/* <Check className="w-4 h-4" /> */}
                            {isApproving ? "Approving..." : "Approve"}
                        </button>
                        <button
                            onClick={() => onDisapprove && onDisapprove(proof.proof_id)}
                            disabled={isApproving || isDisapproving || !isPending}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-[#8A1B1B] text-white rounded-lg hover:bg-[#6d1515] transition disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                        >
                            {/* <XCircle className="w-4 h-4" /> */}
                            {isDisapproving ? "Disapproving..." : "Disapprove"}
                        </button>
                    </div>
                    <div className="flex gap-2">
                        {proof.proof_document && (
                            <button
                                onClick={() => handleDownload(proof.proof_document)}
                                className="inline-flex items-center gap-2 px-4 py-2 bg-[#FF6B6B] text-white rounded-lg hover:bg-[#ff5252] transition font-semibold"
                            >
                                <Download className="w-4 h-4" />
                                Download
                            </button>
                        )}
                        <button
                            onClick={onClose}
                            disabled={isApproving || isDisapproving}
                            className="px-4 py-2 bg-gray-300 text-[#333] rounded-lg hover:bg-gray-400 transition font-semibold disabled:opacity-50"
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