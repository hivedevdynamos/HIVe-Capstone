import { useEffect } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

/**
 * Generic confirm modal for destructive (or reversible) actions.
 * Replaces DisableConfirmModal and DeactivateConfirmModal.
 *
 * Props:
 *  isOpen       — boolean
 *  onClose      — fn
 *  onConfirm    — fn
 *  isLoading    — boolean
 *  title        — e.g. "Disable this user?"
 *  description  — string or string[]  e.g. "They will lose access immediately."
 *  note         — small green note e.g. "You can re-enable at any time."
 *  itemLabel    — e.g. "User"
 *  itemName     — e.g. "Juan Dela Cruz"
 *  confirmLabel — e.g. "Disable"
 *  loadingLabel — e.g. "Disabling..."
 *  variant      — "danger" (default, red) | "success" (green, e.g. Reactivate / Enable)
 */

const VARIANTS = {
    danger: {
        Icon:       AlertCircle,
        iconWrap:   "bg-[#dc3545]/15",
        iconColor:  "text-[#dc3545]",
        confirmBtn: "bg-[#dc3545] hover:bg-[#c82333]",
    },
    success: {
        Icon:       CheckCircle2,
        iconWrap:   "bg-[#317C40]/25",
        iconColor:  "text-[#5fbf74]",
        confirmBtn: "bg-[#317C40] hover:bg-[#265a32]",
    },
};

function ConfirmModal({
    isOpen,
    onClose,
    onConfirm,
    isLoading,
    title,
    description,
    note,
    itemLabel,
    itemName,
    confirmLabel = "Confirm",
    loadingLabel = "Processing...",
    variant = "danger",
}) {
    // Close on Esc (not while a request is running)
    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e) => e.key === "Escape" && !isLoading && onClose();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [isOpen, isLoading, onClose]);

    if (!isOpen) return null;

    const v = VARIANTS[variant] || VARIANTS.danger;
    const Icon = v.Icon;

    return (
        <div
            className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center
                bg-black/60 backdrop-blur-sm sm:p-4"
            onClick={() => !isLoading && onClose()}
        >
            <div
                role="alertdialog"
                aria-modal="true"
                aria-label={title}
                onClick={(e) => e.stopPropagation()}
                className="bg-[#2a2a2a] w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl
                    shadow-2xl border border-[#444] overflow-hidden"
            >
                {/* Content */}
                <div className="px-6 pt-7 pb-6 space-y-4">
                    <div className="flex justify-center">
                        <span className={`w-14 h-14 rounded-full flex items-center justify-center ${v.iconWrap}`}>
                            <Icon className={`w-8 h-8 ${v.iconColor}`} />
                        </span>
                    </div>

                    <h3 className="text-lg sm:text-xl font-bold text-center text-white leading-snug">
                        {title}
                    </h3>

                    <div className="space-y-1 text-center">
                        {Array.isArray(description) ? (
                            description.map((line, i) => (
                                <p key={i} className="text-sm text-[#b0b0b0]">{line}</p>
                            ))
                        ) : (
                            <p className="text-sm text-[#b0b0b0]">{description}</p>
                        )}
                        {note && (
                            <p className="text-sm text-[#9acd32] pt-1">{note}</p>
                        )}
                    </div>

                    {itemName && (
                        <div className="bg-[#1a1a1a] border border-[#3a3a3a] rounded-xl px-4 py-3 text-center">
                            {itemLabel && (
                                <p className="text-[11px] uppercase tracking-wide text-[#888] mb-0.5">
                                    {itemLabel}
                                </p>
                            )}
                            <p className="text-sm text-white font-semibold break-words">{itemName}</p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="bg-[#222] border-t border-[#444] px-6 pt-4
                    pb-[calc(1rem+env(safe-area-inset-bottom,0px))]
                    flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
                    <button
                        onClick={onClose}
                        disabled={isLoading}
                        className="h-11 sm:h-10 px-5 rounded-lg border border-[#666] text-sm font-semibold
                            text-[#b0b0b0] hover:bg-[#333] transition disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={isLoading}
                        className={`h-11 sm:h-10 px-6 rounded-lg text-white text-sm font-semibold transition
                            inline-flex items-center justify-center gap-2 disabled:opacity-60 ${v.confirmBtn}`}
                    >
                        {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                        {isLoading ? loadingLabel : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default ConfirmModal;
