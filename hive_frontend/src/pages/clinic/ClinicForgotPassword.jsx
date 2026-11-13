import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCookie, API_BASE } from "../../UserContext.jsx";
import axios from "axios";
import { useMutation } from "@tanstack/react-query";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import logo from "../../assets/new_logo.png";
import emailIcon from "../../assets/email.png";
import learnVirus from "../../assets/learn-virus.png";

/*
  CLINIC PALETTE
  #FF3D3D bright red   #1A1A1A near black   #FFE4E1 soft pink
  #B22222 dark red     #E0E0E0 light grey
  FONT: Poppins
*/

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');";

const PAGE_CSS = `
.f-body{font-family:'Poppins',system-ui,sans-serif}
.f-head{font-family:'Poppins',system-ui,sans-serif;font-weight:700;letter-spacing:-.01em}
.f-label{font-family:'Poppins',system-ui,sans-serif;font-weight:600}
@keyframes hive-pop{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}
.hive-pop{animation:hive-pop .6s both cubic-bezier(.22,1,.36,1)}
@keyframes hive-drift{0%,100%{transform:translate(0,0) rotate(var(--r,0deg))}50%{transform:translate(8px,-16px) rotate(calc(var(--r,0deg) + 8deg))}}
.hive-drift{animation:hive-drift 7s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.hive-pop,.hive-drift{animation:none}}
`;

const INPUT_WRAP =
  "flex h-12 items-center gap-3 rounded-full border-2 border-[#E0E0E0] bg-white px-4 transition-all duration-200 hover:border-[#FF3D3D]/60 focus-within:border-[#B22222] focus-within:shadow-[0_0_0_4px_rgba(255,61,61,0.2)]";

const INPUT_TEXT =
  "min-w-0 flex-1 bg-transparent text-sm font-medium text-[#1A1A1A] outline-none placeholder:font-normal placeholder:text-[#1A1A1A]/40";

const virusDecorations = [
  { top: "8%", left: "5%", size: "3.5rem", rotate: "-8deg", opacity: 0.5 },
  { top: "40%", left: "3%", size: "4rem", rotate: "-4deg", opacity: 0.45 },
  { top: "82%", left: "8%", size: "3rem", rotate: "-14deg", opacity: 0.45 },
  { top: "10%", right: "5%", size: "3.5rem", rotate: "10deg", opacity: 0.5 },
  { top: "48%", right: "4%", size: "3rem", rotate: "-14deg", opacity: 0.45 },
  { top: "84%", right: "7%", size: "3.25rem", rotate: "12deg", opacity: 0.45 },
];

function ClinicForgotPassword() {
  useEffect(() => {
    document.title = "Clinic Forgot Password | HIVe";
  }, []);

  const navigate = useNavigate();
  const { executeRecaptcha } = useGoogleReCaptcha();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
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
        setSuccessMessage(resp.data.message);
        setError("");
      }
    },
    onError: (err) => {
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

  return (
    <div className="f-body relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#1A1A1A] via-[#3a0d0d] to-[#B22222] px-4 py-10 text-[#1A1A1A]">
      <style>{FONT_IMPORT}</style>
      <style>{PAGE_CSS}</style>

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/40" />

      {virusDecorations.map((v, i) => (
        <img
          key={i}
          src={learnVirus}
          alt=""
          aria-hidden="true"
          className="hive-drift pointer-events-none absolute hidden select-none drop-shadow-lg sm:block"
          style={{
            top: v.top,
            left: v.left,
            right: v.right,
            width: v.size,
            height: v.size,
            opacity: v.opacity,
            "--r": v.rotate,
            animationDelay: `${i * 300}ms`,
          }}
        />
      ))}

      <div className="hive-pop relative z-10 w-full max-w-[480px]">
        <div className="relative overflow-hidden rounded-[28px] border-4 border-white bg-gradient-to-br from-white via-[#FFF5F3] to-[#FFE4E1] px-6 pb-8 pt-14 shadow-[0_10px_0_rgba(0,0,0,0.55)] sm:px-9">
          <span className="absolute inset-x-0 top-0 h-2.5 bg-gradient-to-r from-[#1A1A1A] via-[#B22222] to-[#FF3D3D]" />

          <button
            type="button"
            onClick={() => navigate("/clinic")}
            className="absolute left-5 top-6 inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm font-semibold text-[#1A1A1A]/70 transition hover:bg-[#FFE4E1] hover:text-[#B22222] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3D3D]/30"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Back to login
          </button>

          <div className="mb-7 text-center">
            <div className="mb-4 flex justify-center">
              <img
                src={logo}
                alt="HIVe Logo"
                className="h-16 w-auto object-contain"
              />
            </div>

            <span className="f-label inline-block rounded-full border-2 border-white bg-gradient-to-r from-[#FF3D3D] to-[#B22222] px-4 py-1 text-xs tracking-wide text-white shadow-md">
              Clinic Portal
            </span>

            <h1 className="f-head mt-3 text-3xl text-[#1A1A1A] sm:text-4xl">
              Forgot password?
            </h1>
            <p className="mx-auto mt-2 max-w-sm text-sm font-medium text-[#1A1A1A]/70 sm:text-base">
              Enter your clinic email and we'll send you a link to reset your
              password.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit} noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="clinic-forgot-email"
                className="f-label block text-sm text-[#B22222]"
              >
                Email
              </label>
              <div className={INPUT_WRAP}>
                <img src={emailIcon} alt="" className="h-5 w-5 shrink-0" />
                <input
                  id="clinic-forgot-email"
                  type="email"
                  autoComplete="email"
                  placeholder="hive@example.com"
                  className={INPUT_TEXT}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                    setSuccessMessage("");
                  }}
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-2xl border-2 border-[#B22222]/40 bg-[#FFE4E1] px-4 py-3 text-center text-sm font-semibold text-[#B22222]"
              >
                {error}
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-2xl border-2 border-[#1A1A1A]/15 bg-white px-4 py-3 text-center text-sm font-semibold text-[#1A1A1A]"
              >
                {successMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="f-head w-full rounded-full border-2 border-white bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-4 py-3 text-base tracking-wide text-white shadow-[0_6px_0_rgba(0,0,0,0.5)] transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_3px_0_rgba(0,0,0,0.5)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3D3D]/40 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
            >
              {loading
                ? "Sending link..."
                : successMessage
                  ? "Didn't get it? Resend email"
                  : "Send reset link"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ClinicForgotPassword;
