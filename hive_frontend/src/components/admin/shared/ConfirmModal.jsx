import { AlertCircle } from "lucide-react";
import { DS } from "../../../styles/adminDesignSystem.js";

/**
 * Generic confirm modal for destructive actions.
 * Replaces DisableConfirmModal and DeactivateConfirmModal.
 *
 * Props:
 *  isOpen       — boolean
 *  onClose      — fn
 *  onConfirm    — fn
 *  isLoading    — boolean
 *  title        — e.g. "Disable this user?"
 *  description  — e.g. "They will lose access immediately."
 *  note         — small green note e.g. "You can re-enable at any time."
 *  itemLabel    — e.g. "User"
 *  itemName     — e.g. "Juan Dela Cruz"
 *  confirmLabel — e.g. "Disable"
 *  loadingLabel — e.g. "Disabling..."
 */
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
}) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
            <div className="bg-[#2a2a2a] rounded-xl shadow-2xl max-w-md w-full border border-[#444]">

                {/* Content */}
                <div className="p-6 space-y-4">
                    <div className="flex justify-center">
                        <AlertCircle className="w-12 h-12 text-[#dc3545]" />
                    </div>

                    <h3 className="text-xl font-bold text-center text-white">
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
                        <div className="bg-[#1a1a1a] rounded-lg px-4 py-3 text-center">
                            {itemLabel && (
                                <p className="text-xs text-[#888] mb-0.5">{itemLabel}</p>
                            )}
                            <p className="text-sm text-white font-semibold">{itemName}</p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="bg-[#222] px-6 py-4 border-t border-[#444] flex gap-3 justify-end rounded-b-xl">
                    <button
                        onClick={onClose}
                        disabled={isLoading}
                        className="px-4 py-2 rounded-lg border border-[#666] text-sm text-[#b0b0b0] hover:bg-[#333] transition disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={isLoading}
                        className="px-6 py-2 bg-[#dc3545] text-white text-sm rounded-lg hover:bg-[#c82333] transition disabled:opacity-50 font-semibold"
                    >
                        {isLoading ? loadingLabel : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default ConfirmModal;