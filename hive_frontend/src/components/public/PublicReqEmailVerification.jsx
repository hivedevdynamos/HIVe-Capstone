import { useEffect, useState } from "react";
import { getCookie, API_BASE } from "../../UserContext.jsx";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";

/*
  HIVe PALETTE
  #481706 dark maroon brown   #5F2609 deep reddish brown
  #B2200F crimson red         #CA571F burnt orange
  #E28D26 amber orange        #EFAD32 golden yellow
  #F7CA60 soft pastel yellow  #EFD8A5 light cream

  GAME FONTS: Lilita One -> headings (f-head), Fredoka -> body (f-body)
*/

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Lilita+One&display=swap');";

const PAGE_CSS = `
.f-head{font-family:'Lilita One','Fredoka',cursive;letter-spacing:.02em}
.f-body{font-family:'Fredoka',system-ui,sans-serif}
@keyframes hive-pop{from{opacity:0;transform:scale(.92) translateY(16px)}to{opacity:1;transform:none}}
.hive-pop{animation:hive-pop .35s both cubic-bezier(.34,1.56,.64,1)}
@keyframes hive-fade{from{opacity:0}to{opacity:1}}
.hive-fade{animation:hive-fade .25s both ease}
@media (prefers-reduced-motion:reduce){.hive-pop,.hive-fade{animation:none}}
`;

const POP =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] [@media(hover:hover)]:hover:scale-105 active:scale-95";

const FIELD_WRAP =
  "flex h-12 items-center gap-3 rounded-2xl border-2 border-[#E28D26]/40 bg-white px-4 text-[#481706] transition focus-within:border-[#B2200F] focus-within:ring-4 focus-within:ring-[#E28D26]/20";

const INPUT =
  "w-full min-w-0 bg-transparent text-base font-medium text-[#481706] outline-none placeholder:text-[#5F2609]/45";

const BTN =
  "f-head w-full rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-6 py-3 text-lg uppercase tracking-wide text-white shadow-[0_5px_0_rgba(72,23,6,0.4)] disabled:cursor-not-allowed disabled:opacity-60";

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
      if (e.response) {
        const data = e.response.data;
        setError(
          data.message || "Failed to resend verification. Please try again.",
        );
      } else if (e.request && !e.response) {
        setError("Please check your internet connection.");
      } else {
        setError("Server error. Please try again.");
      }
    },
    onSettled: () => {
      setIsResending(false);
      setLoading(false);
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (!email) return setError("Email is required");

    setLoading(true);

    resendMutation.mutate();
  };

  const busy = loading || isResending;

  return (
    <div className="f-body hive-fade fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#2D1005]/80 px-4 py-6 backdrop-blur-sm">
      <style>{FONT_IMPORT}</style>
      <style>{PAGE_CSS}</style>

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="verify-title"
        className="hive-pop relative my-auto w-full max-w-[440px] overflow-hidden rounded-[28px] border-4 border-white bg-[#FFF9EE] shadow-[0_14px_0_rgba(72,23,6,0.4)]"
        onClick={(event) => event.stopPropagation()}
      >
        {/* HEADER */}
        <div className="bg-gradient-to-r from-[#481706] via-[#5F2609] to-[#B2200F] px-6 pb-5 pt-5 text-white">
          <span className="f-head inline-flex rounded-full bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-4 py-1 text-xs uppercase tracking-wide text-[#481706] sm:text-sm">
            Email verification
          </span>

          <h2
            id="verify-title"
            className="f-head mt-3 text-3xl leading-tight text-[#FFF3E2] sm:text-4xl"
          >
            Request Verification
          </h2>

          <p className="mt-1 text-sm font-medium text-[#EFD8A5]">
            Let's verify your email address.
          </p>
        </div>

        {/* BODY */}
        <form onSubmit={handleSubmit} noValidate className="p-6">
          <label className="block">
            <span className="f-head mb-1 block text-lg text-[#481706]">
              Email
            </span>
            <div className={FIELD_WRAP}>
              <input
                type="email"
                placeholder="hive@example.com"
                autoComplete="email"
                className={INPUT}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
              />
            </div>
          </label>

          {/* Error Message */}
          {error && (
            <p
              role="alert"
              className="mt-4 rounded-2xl border-2 border-[#B2200F]/40 bg-white px-4 py-3 text-center text-sm font-semibold text-[#B2200F]"
            >
              {error}
            </p>
          )}

          {/* Success Message */}
          {successMessage && (
            <div
              className="mt-4 rounded-2xl bg-[#d9f5e3] px-4 py-3 text-center text-sm font-semibold text-[#1b7f46]"
              role="status"
              aria-live="polite"
            >
              <p>{successMessage}</p>
              <p className="mt-1">Verification email has been sent!</p>
              {resendCooldown > 0 && (
                <p className="mt-1 text-[#B2200F]">
                  Wait {resendCooldown}s before resending
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={busy || resendCooldown > 0}
            className={`${BTN} mt-5 ${POP}`}
          >
            {busy ? "Sending..." : "Request Verification"}
          </button>

          <p className="pb-1 pt-4 text-center text-sm font-semibold text-[#5F2609]">
            Already verified?{" "}
            <a
              href="/"
              className="font-bold text-[#B2200F] hover:underline"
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