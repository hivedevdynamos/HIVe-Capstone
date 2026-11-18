import { useEffect, useState, useCallback } from "react";
import { X, Download, ExternalLink, RotateCcw, FileText } from "lucide-react";
import analyticsService from "../../../services/admin/analyticsReportsService";

/**
 * Full-screen (phone) / large (desktop) PDF preview.
 * Fetches the report PDF as a blob (so the auth header is sent), shows it in
 * an iframe, and only downloads when the admin presses Download.
 *
 * Props:
 *  isOpen      - boolean
 *  reportId    - number
 *  onClose     - () => void
 *  onDownload  - () => Promise|void   (the real export, which is logged)
 *  downloading - boolean
 */
function ReportPdfPreviewModal({ isOpen, reportId, onClose, onDownload, downloading }) {
    const [url, setUrl]         = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError]     = useState("");
    const [attempt, setAttempt] = useState(0);

    const load = useCallback(() => setAttempt((n) => n + 1), []);

    // Fetch the PDF when opened (and on retry)
    useEffect(() => {
        if (!isOpen) return;
        let cancelled = false;
        let objectUrl = null;

        setLoading(true);
        setError("");
        setUrl(null);

        analyticsService.previewReportPdf(reportId)
            .then((blob) => {
                if (cancelled) return;
                objectUrl = URL.createObjectURL(blob);
                setUrl(objectUrl);
            })
            .catch((err) => {
                if (cancelled) return;
                setError(err.response?.data?.error || "Could not generate the preview.");
            })
            .finally(() => { if (!cancelled) setLoading(false); });

        return () => {
            cancelled = true;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [isOpen, reportId, attempt]);

    // Esc to close + lock page scroll while open
    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e) => { if (e.key === "Escape" && !downloading) onClose(); };
        document.addEventListener("keydown", onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = prev;
        };
    }, [isOpen, downloading, onClose]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 bg-black/50 sm:p-6 flex items-stretch sm:items-center justify-center"
            onMouseDown={(e) => { if (e.target === e.currentTarget && !downloading) onClose(); }}
            role="dialog"
            aria-modal="true"
            aria-label="PDF preview"
        >
            <div className="bg-white w-full sm:max-w-5xl h-full sm:h-[90vh] sm:rounded-2xl shadow-2xl
                flex flex-col overflow-hidden">

                {/* Header */}
                <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-line">
                    <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">
                            PDF Preview
                        </p>
                        <h3 className="text-sm sm:text-base font-bold text-brand truncate">
                            Report #{reportId}
                        </h3>
                    </div>
                    <button
                        onClick={onClose}
                        disabled={downloading}
                        aria-label="Close preview"
                        className="w-9 h-9 shrink-0 rounded-lg text-ink-muted hover:bg-tint hover:text-brand
                            transition flex items-center justify-center disabled:opacity-50"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 min-h-0 bg-surface relative">
                    {loading && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-brand">
                            <div className="w-9 h-9 rounded-full border-4 border-tint border-t-brand animate-spin" />
                            <p className="text-sm font-semibold">Generating preview...</p>
                        </div>
                    )}

                    {!loading && error && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                            <div className="w-14 h-14 rounded-full bg-tint text-brand flex items-center justify-center">
                                <FileText className="w-7 h-7" />
                            </div>
                            <p className="text-sm font-semibold text-brand">{error}</p>
                            <button
                                onClick={load}
                                className="h-10 px-4 rounded-lg border border-brand text-brand text-sm
                                    font-semibold hover:bg-tint transition inline-flex items-center gap-1.5"
                            >
                                <RotateCcw className="w-4 h-4" /> Try again
                            </button>
                        </div>
                    )}

                    {!loading && !error && url && (
                        <iframe
                            src={`${url}#view=FitH`}
                            title={`Report #${reportId} PDF preview`}
                            className="w-full h-full border-0"
                        />
                    )}
                </div>

                {/* Footer */}
                <div className="px-4 sm:px-5 py-3 border-t border-line bg-white
                    flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2">
                    {/* Phones often can't show PDFs inside a page, so offer the browser viewer */}
                    <a
                        href={url || undefined}
                        target="_blank"
                        rel="noreferrer"
                        aria-disabled={!url}
                        className={`h-10 px-3 inline-flex items-center justify-center gap-1.5 rounded-lg text-sm
                            font-semibold text-ink-muted hover:text-brand transition
                            ${url ? "" : "pointer-events-none opacity-50"}`}
                    >
                        <ExternalLink className="w-4 h-4" /> Open in new tab
                    </a>

                    <div className="flex gap-2">
                        <button
                            onClick={onClose}
                            disabled={downloading}
                            className="flex-1 sm:flex-none h-10 px-5 rounded-lg border border-brand text-brand
                                text-sm font-semibold hover:bg-tint transition disabled:opacity-50"
                        >
                            Close
                        </button>
                        <button
                            onClick={onDownload}
                            disabled={downloading || loading || !!error}
                            className="flex-1 sm:flex-none h-10 px-5 rounded-lg bg-brand text-white text-sm
                                font-semibold hover:bg-brand-dark transition inline-flex items-center
                                justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Download className="w-4 h-4" />
                            {downloading ? "Downloading..." : "Download PDF"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ReportPdfPreviewModal;