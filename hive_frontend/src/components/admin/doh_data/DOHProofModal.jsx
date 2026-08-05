import { useEffect } from "react";
import { X, Download, ExternalLink } from "lucide-react";

const SUPABASE_STORAGE_URL = import.meta.env.VITE_SUPABASE_STORAGE_URL;

function getProofUrl(proofPath) {
    if (!proofPath) return null;
    if (proofPath.startsWith("http")) return proofPath;
    return `${SUPABASE_STORAGE_URL}/${proofPath}`;
}

function DOHProofModal({ isOpen, onClose, proofPath, title }) {
    // Reset scroll when modal opens
    useEffect(() => {
        if (isOpen) document.body.style.overflow = "hidden";
        else document.body.style.overflow = "";
        return () => { document.body.style.overflow = ""; };
    }, [isOpen]);

    if (!isOpen || !proofPath) return null;

    const url = getProofUrl(proofPath);

    const handleDownload = async () => {
        if (!url) return;
        try {
            const response = await fetch(url);
            const blob     = await response.blob();
            const blobUrl  = window.URL.createObjectURL(blob);
            const link     = document.createElement("a");
            link.href      = blobUrl;
            link.download  = proofPath.split("/").pop() || "doh_proof";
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
                <div className="text-center text-[#999]">
                    <p>No proof document available.</p>
                </div>
            );
        }

        if (url.toLowerCase().endsWith(".pdf")) {
            return (
                <embed
                    src={url}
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
                    src={url}
                    alt="Source Document"
                    className="max-w-full max-h-[500px] rounded-lg object-contain"
                />
            );
        }

        return (
            <div className="text-center">
                <p className="text-[#666] mb-4">
                    Document type not directly previewable.
                </p>
                <a
                    href={url}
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
                    <h2 className="text-lg font-semibold">Source Document</h2>
                    <button
                        onClick={onClose}
                        className="p-1 hover:bg-[#6d1515] rounded transition"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">

                    {/* Dataset info */}
                    {title && (
                        <div>
                            <label className="text-sm font-semibold text-[#8A1B1B]">
                                Public Dataset
                            </label>
                            <p className="text-[#333] mt-1 text-sm">{title}</p>
                        </div>
                    )}

                    {/* Source notice */}
                    <div className="rounded-lg p-4 border bg-[#f0f8f7] border-[#8BEB9E]">
                        <p className="text-sm font-semibold mb-1 text-[#317C40]">
                            Source Attribution
                        </p>
                        <p className="text-[#333] text-sm">
                            From DOH Regional Epidemiology &amp; Surveillance Unit
                        </p>
                    </div>

                    {/* Document preview */}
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
                <div className="bg-gray-50 border-t border-[#dae8dd] px-6 py-4 flex justify-end gap-3">
                    <button
                        onClick={handleDownload}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-[#FF6B6B] text-white rounded-lg hover:bg-[#ff5252] transition font-semibold"
                    >
                        <Download className="w-4 h-4" />
                        Download
                    </button>
                    <button
                        onClick={onClose}
                        className="px-4 py-2 bg-gray-300 text-[#333] rounded-lg hover:bg-gray-400 transition font-semibold"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

export default DOHProofModal;