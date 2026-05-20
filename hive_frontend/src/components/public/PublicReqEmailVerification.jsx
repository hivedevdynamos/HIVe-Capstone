import { useEffect, useState } from "react";
import { getCookie, API_BASE } from "../../UserContext.jsx";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";

function PublicReqEmailVerification() {
  useEffect(() => {
    document.title = "Request Email Verification | HIVe";
  }, []);

  const { executeRecaptcha } = useGoogleReCaptcha();
  const [email, setEmail] = useState("");

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isResending, setIsResending] = useState(false);
  const queryClient = useQueryClient();

  // Cooldown timer effect
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => {
        setResendCooldown(resendCooldown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  // resending verification email
  const resendMutation = useMutation({
    mutationFn: async () => {
      if (!executeRecaptcha) {
        throw new Error("reCAPTCHA not loaded. Please refresh the page.");
      }

      const recaptchaToken = await executeRecaptcha("resend_verification");

      const r = await axios.post(
        `${API_BASE}/auth_system/resend_verification/`,
        { email, recaptcha_token: recaptchaToken },
        {
          headers: { "X-CSRFToken": getCookie("csrftoken") },
          withCredentials: true,
        },
      );
      return r;
    },
    onSuccess: (r) => {
      if (r.data && r.data.success) {
        setSuccessMessage(r.data.message);
        setResendCooldown(60);
        setError("");
        queryClient.invalidateQueries(["user"]);
      } else {
        setError("Failed to resend verification.");
      }
    },
    onError: (e) => {
      console.error(e);
      if (e.response) {
        const data = e.response.data;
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
      } else if (e.request && !e.response) {
        setError("Please check your internet connection.");
      } else {
        setError("Server error. Please try again.");
      }
    },
    onSettled: () => {
      setIsResending(false);
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (!email) return setError("Email is required");

    setLoading(true);

    resendMutation.mutate();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6 backdrop-blur-sm"
      onClick={() => {}}
    >
      <div
        className="relative w-full max-w-[420px] overflow-hidden rounded-[30px] border border-[#ff7f86] bg-[#fffafa] px-6 py-6 shadow-[0_24px_60px_rgba(229,36,36,0.16)]"
        style={{ fontFamily: "Poppins, sans-serif" }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="pointer-events-none absolute left-4 right-4 md:left-6 md:right-6 top-4 h-1 bg-[#ff6f7d]" />
        <div className="pointer-events-none absolute left-4 right-4 md:left-6 md:right-6 bottom-4 h-1 bg-[#ff6f7d]" />

        <div className="px-1 pt-8 text-center">
          <h2 className="text-[2rem] font-semibold leading-none text-[#AE2A3B] md:text-[2.35rem]">
            Request Verification
          </h2>
          <p className="mt-1 text-[0.9rem] font-semibold text-[#444040]">
            Let's verify your email address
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
            <div className="mt-4 text-red-600 text-sm text-center p-3 rounded-lg">
              {error}
            </div>
          )}

          {/* Success Message */}
          {successMessage && (
            <div
              className="mt-4 text-green-700 text-sm text-center p-3 rounded-lg"
              role="status"
              aria-live="polite"
            >
              {successMessage}
            </div>
          )}

          {/* Resend Verification Info */}
          {successMessage && (
            <div className="mt-4 text-center text-sm font-semibold text-[#6F5D5F]">
              <p>Verification email has been sent!</p>
              {resendCooldown > 0 && (
                <p className="mt-2 text-[#AE2A3B]">
                  Wait {resendCooldown}s before resending
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || isResending}
            onClick={handleSubmit}
            className="mt-6 w-full rounded-full bg-[#FF667A] py-2.5 text-[0.9rem] font-semibold uppercase tracking-wide text-white shadow-[0_10px_0_rgba(0,0,0,0.15),0_12px_28px_rgba(255,91,112,0.35)] transition-transform hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading || isResending ? "Sending..." : "Request Verification"}
          </button>

          <p className="pb-1 pt-4 text-center text-sm font-semibold text-[#6F5D5F]">
            Already verified?{" "}
            <a
              href="/"
              className="font-semibold text-[#6F5D5F] hover:text-[#AE2A3B] hover:underline"
            >
              Go back
            </a>
          </p>
        </form>
      </div>
    </div>
  );
}

export default PublicReqEmailVerification;
