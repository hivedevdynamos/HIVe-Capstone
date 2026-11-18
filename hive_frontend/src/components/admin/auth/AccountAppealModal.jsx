import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import { DS } from "../../../styles/adminDesignSystem.js";
import submissionService from "../../../services/admin/submissionService.js";
import getErrorMessage from "../../../services/admin/getErrorMessage.js";

function AccountAppealModal({ isOpen, onClose, initialEmail = "" }) {
    const { executeRecaptcha } = useGoogleReCaptcha();

    const [email, setEmail]       = useState(initialEmail);
    const [message, setMessage]   = useState("");
    const [isSending, setSending] = useState(false);
    const [error, setError]       = useState("");
    const [done, setDone]         = useState(false);

    // Reset the form each time the modal opens
    useEffect(() => {
        if (isOpen) {
            setEmail(initialEmail);
            setMessage("");
            setError("");
            setDone(false);
        }
    }, [isOpen, initialEmail]);

    // Close on Escape (hooks must stay above the early return below)
    useEffect(() => {
        if (!isOpen) return undefined;
        const onKey = (e) => { if (e.key === "Escape") onClose?.(); };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [isOpen, onClose]);

    useEffect(() => {
        if (!isOpen) return undefined;
        const onKey = (e) => { if (e.key === "Escape") onClose?.(); };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const handleSubmit = async () => {
        if (!email.trim() || !message.trim()) {
            setError("Please fill in your email and message.");
            return;
        }
        if (!executeRecaptcha) {
            setError("reCAPTCHA not loaded. Please refresh the page.");
            return;
        }

        setSending(true);
        setError("");
        try {
            const recaptchaToken = await executeRecaptcha("account_appeal");
            await submissionService.submitAccountAppeal({
                email: email.trim(),
                message: message.trim(),
                recaptcha_token: recaptchaToken,
            });
            setDone(true);
        } catch (err) {
            setError(getErrorMessage(err, "Failed to submit appeal. Please try again."));
        } finally {
            setSending(false);
        }
    };

    // createPortal renders the modal on document.body, outside the login <form>,
    // so pressing Enter here can't submit the login form behind it.
    return createPortal(
        <div className="fixed inset-0 bg-black/40 z-[60] flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg border border-[#ead8d8]">
                <div className="flex items-center justify-between px-6 py-4 border-b border-[#ead8d8]">
                    <h3 className="text-xl font-bold text-[#8A1B1B]">Appeal Account Disabling</h3>
                    <button type="button" onClick={onClose} aria-label="Close"
                            className="p-1 hover:bg-[#f3d3d3] rounded transition">
                        <X className="w-5 h-5 text-[#8A1B1B]" />
                    </button>
                </div>

                <div className="px-6 py-5 space-y-4">
                    {done ? (
                        <p className="text-sm text-[#555]">
                            Your appeal has been submitted. An administrator will review it
                            and get back to you by email.
                        </p>
                    ) : (
                        <>
                            <label className="block text-sm">
                                <span className="font-bold">Email</span>
                                <input type="email" value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className={`${DS.selectInput} w-full mt-1`} />
                            </label>
                            <label className="block text-sm">
                                <span className="font-bold">Why should your account be re-enabled?</span>
                                <textarea rows={5} value={message} maxLength={2000}
                                          onChange={(e) => setMessage(e.target.value)}
                                          className={`${DS.selectInput} w-full mt-1`} />
                            </label>
                            {error && <p className="text-sm text-red-600">{error}</p>}
                        </>
                    )}
                </div>

                <div className="px-6 py-4 border-t border-[#ead8d8] flex justify-end gap-3">
                    <button type="button" onClick={onClose}
                            className="px-4 py-2 rounded-lg border border-[#ead8d8] text-[#555] hover:bg-[#FFF9F9]">
                        {done ? "Close" : "Cancel"}
                    </button>
                    {!done && (
                        <button type="button" onClick={handleSubmit} disabled={isSending}
                                className={DS.btnPrimary}>
                            {isSending ? "Submitting..." : "Submit Appeal"}
                        </button>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
}

export default AccountAppealModal;