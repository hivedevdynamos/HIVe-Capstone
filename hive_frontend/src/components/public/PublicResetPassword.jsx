import { useEffect, useState } from "react";
import { getCookie, API_BASE } from "../../UserContext.jsx";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import { useNavigate, useSearchParams } from "react-router-dom";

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
  "min-w-0 flex-1 bg-transparent text-base font-medium text-[#481706] outline-none placeholder:text-[#5F2609]/45";

const BTN =
  "f-head w-full rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-6 py-3 text-lg uppercase tracking-wide text-white shadow-[0_5px_0_rgba(72,23,6,0.4)] disabled:cursor-not-allowed disabled:opacity-60";

const EYE_BTN =
  "flex shrink-0 items-center justify-center rounded p-1 text-[#B2200F] transition-colors hover:text-[#481706]";

const EyeOpen = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    className="h-5 w-5"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOff = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    className="h-5 w-5"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 3l18 18" />
    <path d="M9.88 9.88A3 3 0 0114.12 14.12" />
    <path d="M10.66 6.28A9 9 0 0121 12c-2.5 4-7 6-9 6-1.06 0-2.06-.18-3-.5" />
  </svg>
);

function PublicResetPassword() {
  useEffect(() => {
    document.title = "Reset Password | HIVe";
  }, []);

  const { executeRecaptcha } = useGoogleReCaptcha();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isTokenExpired, setIsTokenExpired] = useState(false);

  const mutation = useMutation({
    mutationFn: async () => {
      // Get reCAPTCHA token
      if (!executeRecaptcha) {
        throw new Error("reCAPTCHA not loaded. Please refresh the page.");
      }

      const recaptchaToken = await executeRecaptcha("reset_password");

      const resp = await axios.post(
        `${API_BASE}/auth_system/reset_password/`,
        { token, password, recaptcha_token: recaptchaToken },
        {
          headers: { "X-CSRFToken": getCookie("csrftoken") },
          withCredentials: true,
        },
      );

      return resp;
    },

    // Success Handler
    onSuccess: (resp) => {
      if (resp.data && resp.data.success) {
        setSuccessMessage(resp.data.message);
        setPassword("");
        setConfirmPassword("");
      }
    },

    // Error Handler
    onError: (err) => {
      console.error(err);
      if (err.response) {
        const data = err.response.data;
        const errorMessage =
          data.message || "Password reset failed. Please try again.";
        setError(errorMessage);
        if (
          errorMessage.toLowerCase().includes("expired") ||
          errorMessage.toLowerCase().includes("invalid")
        ) {
          setIsTokenExpired(true);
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

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (!password) return setError("Password is required");
    if (!confirmPassword) return setError("Confirm password is required");
    if (password !== confirmPassword) {
      return setError("Passwords do not match");
    }

    setLoading(true);

    mutation.mutate();
  };

  return (
    <div className="f-body hive-fade fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#2D1005]/80 px-4 py-6 backdrop-blur-sm">
      <style>{FONT_IMPORT}</style>
      <style>{PAGE_CSS}</style>

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-title"
        className="hive-pop relative my-auto w-full max-w-[440px] overflow-hidden rounded-[28px] border-4 border-white bg-[#FFF9EE] shadow-[0_14px_0_rgba(72,23,6,0.4)]"
        onClick={(event) => event.stopPropagation()}
      >
        {/* HEADER */}
        <div className="bg-gradient-to-r from-[#481706] via-[#5F2609] to-[#B2200F] px-6 pb-5 pt-5 text-white">
          <span className="f-head inline-flex rounded-full bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-4 py-1 text-xs uppercase tracking-wide text-[#481706] sm:text-sm">
            Account security
          </span>

          <h2
            id="reset-title"
            className="f-head mt-3 text-3xl leading-tight text-[#FFF3E2] sm:text-4xl"
          >
            Change your password
          </h2>

          <p className="mt-1 text-sm font-medium text-[#EFD8A5]">
            Enter a new password for your account.
          </p>
        </div>

        {/* BODY */}
        <form onSubmit={handleSubmit} noValidate className="p-6">
          <div className="grid gap-4">
            <label className="block">
              <span className="f-head mb-1 block text-lg text-[#481706]">
                Password
              </span>
              <div className={FIELD_WRAP}>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  autoComplete="new-password"
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="Enter password"
                  className={INPUT}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className={EYE_BTN}
                >
                  {showPassword ? <EyeOpen /> : <EyeOff />}
                </button>
              </div>
            </label>

            <label className="block">
              <span className="f-head mb-1 block text-lg text-[#481706]">
                Confirm password
              </span>
              <div className={FIELD_WRAP}>
                <input
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  autoComplete="new-password"
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="Re-enter password"
                  className={INPUT}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((value) => !value)}
                  aria-label={
                    showConfirm
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  className={EYE_BTN}
                >
                  {showConfirm ? <EyeOpen /> : <EyeOff />}
                </button>
              </div>
            </label>
          </div>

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

          {/* Change Password Button */}
          <div className="pt-5">
            {successMessage || isTokenExpired ? (
              <button
                type="button"
                onClick={() => navigate("/")}
                className={`${BTN} ${POP}`}
              >
                Go to Login
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading}
                className={`${BTN} ${POP}`}
              >
                {loading ? "Resetting..." : "Reset Password"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

export default PublicResetPassword;