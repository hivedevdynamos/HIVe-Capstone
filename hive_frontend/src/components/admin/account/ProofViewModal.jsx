import React, { useState } from "react";
import { X, Download, ExternalLink, Check, XCircle } from "lucide-react";

function ProofViewModal({ isOpen, onClose, proof, onApprove, onDisapprove, isLoading }) {
    if (!isOpen || !proof) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="sticky top-0 bg-[#8A1B1B] text-white px-6 py-4 flex items-center justify-between border-b border-[#6d1515]">
                    <h2 className="text-lg font-semibold">Sign-up Proof Document</h2>
                    <button
                        onClick={onClose}
                        className="p-1 hover:bg-[#6d1515] rounded transition"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">
                    {/* Proof Information */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-sm font-semibold text-[#8A1B1B]">Proof Type</label>
                            <p className="text-[#333] mt-1">{proof.proof_type || "Document"}</p>
                        </div>
                        <div>
                            <label className="text-sm font-semibold text-[#8A1B1B]">Uploaded Date</label>
                            <p className="text-[#333] mt-1">
                                {proof.created_at
                                    ? new Date(proof.created_at).toLocaleDateString("en-US", {
                                        year: "numeric",
                                        month: "long",
                                        day: "numeric",
                                    })
                                    : "N/A"}
                            </p>
                        </div>
                    </div>

                    {/* Proof File Display */}
                    <div>
                        <label className="text-sm font-semibold text-[#8A1B1B] block mb-3">
                            Document Preview
                        </label>
                        <div className="border border-[#dae8dd] rounded-lg p-4 bg-[#f9f9f9] min-h-[400px] flex flex-col items-center justify-center">
                            {proof.proof_file ? (
                                <>
                                    {/* Check file type and render accordingly */}
                                    {proof.proof_file.toLowerCase().endsWith(".pdf") ? (
                                        <div className="w-full h-full flex flex-col items-center justify-center">
                                            <embed
                                                src={proof.proof_file}
                                                type="application/pdf"
                                                width="100%"
                                                height="500px"
                                                className="rounded"
                                            />
                                        </div>
                                    ) : proof.proof_file.toLowerCase().match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                                        <img
                                            src={proof.proof_file}
                                            alt="Proof Document"
                                            className="max-w-full max-h-[500px] rounded-lg object-contain"
                                        />
                                    ) : (
                                        <div className="text-center">
                                            <p className="text-[#666] mb-4">
                                                Document type not directly previewable
                                            </p>
                                            <a
                                                href={proof.proof_file}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-2 px-4 py-2 bg-[#8A1B1B] text-white rounded-lg hover:bg-[#6d1515] transition"
                                            >
                                                <ExternalLink className="w-4 h-4" />
                                                Open Document
                                            </a>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div className="text-center text-[#999]">
                                    <p>No proof document available</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Additional Information */}
                    {proof.notes && (
                        <div>
                            <label className="text-sm font-semibold text-[#8A1B1B] block mb-2">
                                Notes
                            </label>
                            <p className="text-[#333] bg-[#f9f9f9] p-3 rounded-lg border border-[#dae8dd]">
                                {proof.notes}
                            </p>
                        </div>
                    )}

                    {/* Status Info */}
                    {proof.clinic_updates && proof.clinic_updates.length > 0 && (
                        <div className="bg-[#f0f8f7] border border-[#8BEB9E] rounded-lg p-4">
                            <p className="text-sm font-semibold text-[#317C40] mb-2">
                                Approval Status
                            </p>
                            <p className="text-[#333]">
                                {proof.clinic_updates[0].update_status === "approved"
                                    ? `✓ Approved by ${proof.clinic_updates[0].reviewed_by_username || "Admin"}`
                                    : "Pending Review"}
                            </p>
                            {proof.clinic_updates[0].update_reviewed_at && (
                                <p className="text-xs text-[#666] mt-2">
                                    {new Date(proof.clinic_updates[0].update_reviewed_at).toLocaleDateString(
                                        "en-US",
                                        { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }
                                    )}
                                </p>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="bg-gray-50 border-t border-[#dae8dd] px-6 py-4 flex justify-between gap-3 flex-wrap">
                    <div className="flex gap-2">
                        <button
                            onClick={() => onApprove && onApprove(proof.proof_id)}
                            disabled={isLoading || proof.status === 'approved'}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-[#317C40] text-white rounded-lg hover:bg-[#265a32] transition disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                        >
                            <Check className="w-4 h-4" />
                            {isLoading ? "Approving..." : "Approve"}
                        </button>
                        <button
                            onClick={() => onDisapprove && onDisapprove(proof.proof_id)}
                            disabled={isLoading || proof.status === 'approved'}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-[#FF6B6B] text-white rounded-lg hover:bg-[#ff5252] transition disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                        >
                            <XCircle className="w-4 h-4" />
                            {isLoading ? "Disapproving..." : "Disapprove"}
                        </button>
                    </div>
                    <div className="flex gap-2">
                        {proof.proof_file && (
                            <a
                                href={proof.proof_file}
                                download
                                className="inline-flex items-center gap-2 px-4 py-2 bg-[#8A1B1B] text-white rounded-lg hover:bg-[#6d1515] transition font-semibold"
                            >
                                <Download className="w-4 h-4" />
                                Download
                            </a>
                        )}
                        <button
                            onClick={onClose}
                            disabled={isLoading}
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
