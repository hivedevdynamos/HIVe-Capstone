import { useEffect } from "react";
import { X, Download, ExternalLink, FileText, Landmark } from "lucide-react";

const SUPABASE_STORAGE_URL = import.meta.env.VITE_SUPABASE_STORAGE_URL;

function getProofUrl(proofPath) {
    if (!proofPath) return null;
    if (proofPath.startsWith("http")) return proofPath;
    return `${SUPABASE_STORAGE_URL}/${proofPath}`;
}

function DOHProofModal({ isOpen, onClose, proofPath, title }) {
    // Lock page scroll while open
    useEffect(() => {
        if (isOpen) document.body.style.overflow = "hidden";
        else document.body.style.overflow = "";
        return () => { document.body.style.overflow = ""; };
    }, [isOpen]);

    // Close on Esc
    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [isOpen, onClose]);

    if (!isOpen || !proofPath) return null;

    const url      = getProofUrl(proofPath);
    const fileName = proofPath.split("/").pop();

    const handleDownload = async () => {
        if (!url) return;
        try {
            const response = await fetch(url);
            const blob     = await response.blob();
            const blobUrl  = window.URL.createObjectURL(blob);
            const link     = document.createElement("a");
            link.href      = blobUrl;
            link.download  = fileName || "doh_proof";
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
                    alt="Source Document"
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
            onClick={onClose}
        >
            {/* <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white w-full sm:max-w-2xl max-h-[92vh] sm:max-h-[90vh]
                    flex flex-col rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden"
            > */}
            <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white w-full sm:max-w-2xl h-[92dvh] sm:h-auto
                    max-h-[92dvh] sm:max-h-[90vh] flex flex-col
                    rounded-2xl sm:rounded-2xl shadow-2xl overflow-hidden"
            >
                {/* Header (fixed) */}
                <div className="relative overflow-hidden bg-linear-to-br from-[#A82222] via-brand to-[#5c1010]
                    text-white px-6 py-5 shrink-0">
                    {/* <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-white/10 blur-2xl" /> */}
                    {/* <button
                        onClick={onClose}
                        aria-label="Close"
                        className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/15
                            hover:bg-white/25 flex items-center justify-center transition"
                    >
                        <X className="w-4 h-4" />
                    </button> */}
                    <div className="relative flex items-center gap-3 pr-8">
                        <span className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5" />
                        </span>
                        <div className="min-w-0">
                            <h2 className="text-lg font-bold leading-tight">Source Document</h2>
                            {fileName && (
                                <p className="text-xs text-white/75 truncate mt-0.5">{fileName}</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Content (scrolls) */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">

                    {/* Dataset info */}
                    {title && (
                        <div>
                            <p className="text-[11px] font-bold text-brand uppercase tracking-widest mb-1">
                                Public Dataset
                            </p>
                            <p className="text-sm font-semibold text-ink leading-snug">{title}</p>
                        </div>
                    )}

                    {/* Source attribution */}
                    <div className="flex items-start gap-3 rounded-xl border border-line bg-tint/40 p-4">
                        <Landmark className="w-5 h-5 text-brand shrink-0 mt-0.5" />
                        <div>
                            <p className="text-[11px] font-bold text-brand uppercase tracking-widest">
                                Source Attribution
                            </p>
                            <p className="text-sm text-ink mt-0.5">
                                From DOH Regional Epidemiology &amp; Surveillance Unit
                            </p>
                        </div>
                    </div>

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
                    flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="h-10 px-5 rounded-lg border border-line bg-white text-ink-muted text-sm
                            font-semibold hover:bg-tint hover:text-brand hover:border-brand transition"
                    >
                        Close
                    </button>
                    <button
                        onClick={handleDownload}
                        className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg
                            bg-brand text-white text-sm font-semibold hover:bg-brand-dark transition"
                    >
                        <Download className="w-4 h-4" />
                        Download
                    </button>
                </div>
            </div>
        </div>
    );
}

export default DOHProofModal;
