import React from "react";
import { AlertCircle } from "lucide-react";

function DisableConfirmModal({ isOpen, onClose, onConfirm, isLoading, userName }) {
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
                        Disable this user?
                    </h3>

                    {/* Message */}
                    <div className="space-y-2 text-center">
                        <p className="text-[#b0b0b0]">
                            This action will disable the user's account.
                        </p>
                        <p className="text-[#b0b0b0]">
                            They will lose access to the system immediately.
                        </p>
                        <p className="text-[#9acd32] text-sm">
                            You can enable the account at any time.
                        </p>
                    </div>

                    {/* User Name Display */}
                    {userName && (
                        <div className="bg-[#1a1a1a] rounded px-4 py-2 text-center">
                            <p className="text-xs text-[#888]">User</p>
                            <p className="text-white font-semibold">{userName}</p>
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
                        {isLoading ? "Disabling..." : "Disable"}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default DisableConfirmModal;
