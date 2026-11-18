import { useEffect, useState } from "react";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import axios from "axios";
import { getCookie, API_BASE } from "../../UserContext.jsx";
import { useMutation } from "@tanstack/react-query";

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
      if (err.response) {
        const data = err.response.data;
        setError(
          data.message || "Forgot password request failed. Please try again.",
        );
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
      className="f-body hive-fade fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#2D1005]/80 px-4 py-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <style>{FONT_IMPORT}</style>
      <style>{PAGE_CSS}</style>

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="forgot-title"
        className="hive-pop relative my-auto w-full max-w-[440px] overflow-hidden rounded-[28px] border-4 border-white bg-[#FFF9EE] shadow-[0_14px_0_rgba(72,23,6,0.4)]"
        onClick={(event) => event.stopPropagation()}
      >
        {/* HEADER */}
        <div className="relative bg-gradient-to-r from-[#481706] via-[#5F2609] to-[#B2200F] px-6 pb-5 pt-5 text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close forgot password modal"
            className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-xl leading-none hover:bg-white/25 ${POP}`}
          >
            ×
          </button>

          <span className="f-head inline-flex rounded-full bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-4 py-1 text-xs uppercase tracking-wide text-[#481706] sm:text-sm">
            Account help
          </span>

          <h2
            id="forgot-title"
            className="f-head mt-3 text-3xl leading-tight text-[#FFF3E2] sm:text-4xl"
          >
            Forgot Password?
          </h2>

          <p className="mt-1 text-sm font-medium text-[#EFD8A5]">
            No worries! Enter your email and we'll send you a link to reset your
            password.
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
            <p
              className="mt-4 rounded-2xl bg-[#d9f5e3] px-4 py-3 text-center text-sm font-semibold text-[#1b7f46]"
              role="status"
              aria-live="polite"
            >
              {successMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`${BTN} mt-5 ${POP} ${
              successMessage ? "!text-base !normal-case" : ""
            }`}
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
