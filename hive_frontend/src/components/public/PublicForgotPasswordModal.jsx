import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import axios from "axios";
import { getCookie, API_BASE } from "../../UserContext.jsx";
import { useMutation } from "@tanstack/react-query";

function PublicForgotPasswordModal({ open, onClose }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const { executeRecaptcha } = useGoogleReCaptcha();

  const mutation = useMutation({
    mutationFn: async () => {
      // Get reCAPTCHA token
      if (!executeRecaptcha) {
        throw new Error("reCAPTCHA not loaded. Please refresh the page.");
      }

      const recaptchaToken = await executeRecaptcha("forgot_password");

      const resp = await axios.post(
        `${API_BASE}/auth_system/forgot_password/`,
        { email, recaptcha_token: recaptchaToken },
        {
          headers: { "X-CSRFToken": getCookie("csrftoken") },
          withCredentials: true,
        },
      );
      return resp;
    },
    onSuccess: (resp) => {
      if (resp.data && resp.data.success) {
        // Backend returned success
        setSuccessMessage(resp.data.message);
        setError("");
      }
    },
    onError: (err) => {
      // Backend returned an error response
      console.error(err);
      if (err.response) {
        const data = err.response.data;
        if (data.errors) {
          const errorMessages = [];
          for (const [field, messages] of Object.entries(data.errors)) {
            if (Array.isArray(messages)) {
              errorMessages.push(`${field}: ${messages.join(" ")}`);
            } else {
              errorMessages.push(`${field}: ${messages}`);
            }
          }
          setError(errorMessages.join(" | "));
        } else if (data.detail) {
          setError(String(data.detail));
        }
      } else if (err.request && !err.response) {
        setError("Please check your internet connection.");
      } else {
        setError("Server error. Please try again.");
      }
    },
    onSettled: () => {
      setLoading(false);
    },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");
    if (!email) return setError("Email is required");

    setLoading(true);

    mutation.mutate();
  };

  useEffect(() => {
    if (!open) {
      setEmail("");
      setError("");
      setSuccessMessage("");
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[420px] overflow-hidden rounded-[30px] border border-[#ff7f86] bg-[#fffafa] px-6 py-6 pb-8 shadow-[0_24px_60px_rgba(229,36,36,0.16)]"
        style={{ fontFamily: "Poppins, sans-serif" }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="pointer-events-none absolute left-4 right-4 md:left-6 md:right-6 top-4 h-1 bg-[#ff6f7d]" />
        <div className="pointer-events-none absolute left-4 right-4 md:left-6 md:right-6 bottom-4 h-1 bg-[#ff6f7d]" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close forgot password modal"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-[#f3c9cc] bg-white text-xl leading-none text-[#8a3b40] transition-colors hover:bg-[#fff0f1]"
        >
          ×
        </button>

        <div className="px-1 pt-8 text-center">
          <h2 className="text-[2rem] font-semibold leading-none text-[#AE2A3B] md:text-[2.35rem]">
            Forgot Password?
          </h2>
          <p className="mt-1 text-[0.9rem] font-semibold text-[#444040]">
            No worries! Enter your email and we'll send you an email to reset
            your password.
          </p>
        </div>

        <form className="mt-6 px-1">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                Email
              </label>
              <div className="flex h-11 items-center gap-3 rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                <input
                  type="email"
                  placeholder="Enter your email"
                  className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                />
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="text-red-600 text-sm text-center p-3 rounded-lg">
              {error}
            </div>
          )}

          {/* Success Message */}
          {successMessage && (
            <div
              className="text-green-700 text-sm text-center p-3 rounded-lg"
              role="status"
              aria-live="polite"
            >
              {successMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            onClick={handleSubmit}
            className="mt-6 w-full rounded-full bg-[#FF667A] py-2.5 text-[0.9rem] font-semibold uppercase tracking-wide text-white shadow-[0_10px_0_rgba(0,0,0,0.15),0_12px_28px_rgba(255,91,112,0.35)] transition-transform hover:-translate-y-0.5"
          >
            {loading
              ? "Verifying email..."
              : successMessage
                ? "Didn't get your reset email? Tap here to resend it"
                : "Verify email"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default PublicForgotPasswordModal;
