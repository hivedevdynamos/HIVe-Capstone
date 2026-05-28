import React from "react";
import { AlertCircle } from "lucide-react";

function DeactivateConfirmModal({ isOpen, onClose, onConfirm, isLoading, itemName, itemType = "Clinic" }) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
            <div className="bg-[#2a2a2a] rounded-lg shadow-2xl max-w-md w-full border border-[#444]">
                {/* Content */}
                <div className="p-6 space-y-4">
                    {/* Icon */}
                    <div className="flex justify-center">
                        <AlertCircle className="w-12 h-12 text-[#dc3545]" />
                    </div>

                    {/* Title */}
                    <h3 className="text-xl font-bold text-center text-white">
                        Deactivate this {itemType.toLowerCase()}?
                    </h3>

                    {/* Message */}
                    <div className="space-y-2 text-center">
                        <p className="text-[#b0b0b0]">
                            This action will deactivate the {itemType.toLowerCase()}.
                        </p>
                        <p className="text-[#b0b0b0]">
                            Users will no longer be able to access it.
                        </p>
                        <p className="text-[#9acd32] text-sm">
                            This action is permanent and cannot be undone.
                        </p>
                    </div>

                    {/* Item Name Display */}
                    {itemName && (
                        <div className="bg-[#1a1a1a] rounded px-4 py-2 text-center">
                            <p className="text-xs text-[#888]">{itemType}</p>
                            <p className="text-white font-semibold">{itemName}</p>
                        </div>
                    )}
                </div>

                {/* Buttons */}
                <div className="bg-[#222] px-6 py-4 border-t border-[#444] flex gap-3 justify-end">
                    <button
                        onClick={onClose}
                        disabled={isLoading}
                        className="px-4 py-2 rounded-lg border border-[#666] text-[#b0b0b0] hover:bg-[#333] transition disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={isLoading}
                        className="px-6 py-2 bg-[#dc3545] text-white rounded-lg hover:bg-[#c82333] transition disabled:opacity-50 font-semibold"
                    >
                        {isLoading ? "Deactivating..." : "Deactivate"}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default DeactivateConfirmModal;
