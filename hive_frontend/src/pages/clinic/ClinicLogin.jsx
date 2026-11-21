import { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { getCookie, UserContext, API_BASE } from "../../UserContext.jsx";
import axios from "axios";
import { useMutation } from "@tanstack/react-query";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import logo from "../../assets/new_logo.png";
import emailIcon from "../../assets/email.png";
import passwordIcon from "../../assets/password.png";
import learnVirus from "../../assets/learn-virus.png";
import hivLogo from "../../assets/real_HIV_logo.png";
import DisabledAccountNotice from "../../components/admin/auth/DisabledAccountNotice.jsx";

/*
  CLINIC PALETTE
  #FF3D3D bright red   #1A1A1A near black   #FFE4E1 soft pink
  #B22222 dark red     #E0E0E0 light grey

  FONT: Poppins (professional)
*/

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');";

const PAGE_CSS = `
.f-body{font-family:'Poppins',system-ui,sans-serif}
.f-head{font-family:'Poppins',system-ui,sans-serif;font-weight:700;letter-spacing:-.01em}
.f-label{font-family:'Poppins',system-ui,sans-serif;font-weight:600}
@keyframes hive-rise{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:none}}
.hive-rise{animation:hive-rise .8s both cubic-bezier(.22,1,.36,1)}
@keyframes hive-pop{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:none}}
.hive-pop{animation:hive-pop .7s both cubic-bezier(.34,1.56,.64,1)}
@keyframes hive-drift{0%,100%{transform:translate(0,0) rotate(var(--r,0deg))}50%{transform:translate(8px,-16px) rotate(calc(var(--r,0deg) + 8deg))}}
.hive-drift{animation:hive-drift 7s ease-in-out infinite}
@keyframes hive-shine{0%{background-position:0% 50%}100%{background-position:200% 50%}}
.hive-shine{background-size:200% 100%;animation:hive-shine 6s linear infinite}
@media (prefers-reduced-motion:reduce){
  .hive-rise,.hive-pop,.hive-drift,.hive-shine{animation:none}
}
`;

const POP =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95";

const INPUT_WRAP =
  "flex h-12 items-center gap-3 rounded-full border-2 border-[#E0E0E0] bg-white px-4 transition-all duration-300 hover:border-[#FF3D3D]/60 focus-within:border-[#B22222] focus-within:shadow-[0_0_0_4px_rgba(255,61,61,0.2)]";

const INPUT_TEXT =
  "min-w-0 flex-1 bg-transparent text-sm font-medium text-[#1A1A1A] outline-none placeholder:font-normal placeholder:text-[#1A1A1A]/40";

// Floating decorations: a mix of the virus icon and the real HIV logo.
// `type` picks which image each one uses ("virus" or "hiv").
const virusDecorations = [
  { type: "virus", top: "6%", left: "4%", size: "3.5rem", rotate: "-8deg", opacity: 0.5 },
  { type: "hiv", top: "24%", left: "2%", size: "2.5rem", rotate: "12deg", opacity: 0.55 },
  { type: "virus", top: "46%", left: "6%", size: "4rem", rotate: "-4deg", opacity: 0.55 },
  { type: "hiv", top: "68%", left: "3%", size: "2.75rem", rotate: "16deg", opacity: 0.6 },
  { type: "virus", top: "86%", left: "9%", size: "3.25rem", rotate: "-14deg", opacity: 0.5 },
  { type: "hiv", top: "12%", left: "20%", size: "2rem", rotate: "10deg", opacity: 0.45 },
  { type: "virus", top: "82%", left: "26%", size: "2.25rem", rotate: "-10deg", opacity: 0.35 },
  { type: "hiv", top: "4%", left: "46%", size: "2rem", rotate: "14deg", opacity: 0.4 },
  { type: "virus", top: "92%", left: "52%", size: "2.25rem", rotate: "-16deg", opacity: 0.3 },
  { type: "hiv", top: "8%", right: "22%", size: "2.25rem", rotate: "-8deg", opacity: 0.45 },
  { type: "hiv", top: "86%", right: "24%", size: "2.5rem", rotate: "12deg", opacity: 0.45 },
  { type: "virus", top: "8%", right: "4%", size: "3.5rem", rotate: "10deg", opacity: 0.5 },
  { type: "hiv", top: "28%", right: "2%", size: "2.75rem", rotate: "-6deg", opacity: 0.55 },
  { type: "virus", top: "50%", right: "5%", size: "4rem", rotate: "-14deg", opacity: 0.55 },
  { type: "hiv", top: "70%", right: "2%", size: "3rem", rotate: "18deg", opacity: 0.6 },
  { type: "virus", top: "88%", right: "8%", size: "3.25rem", rotate: "-10deg", opacity: 0.5 },
];

const EyeIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    className="h-5 w-5"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    aria-hidden="true"
  >
    <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    className="h-5 w-5"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    aria-hidden="true"
  >
    <path d="M3 3l18 18" />
    <path d="M9.88 9.88A3 3 0 0114.12 14.12" />
    <path d="M10.66 6.28A9 9 0 0121 12c-2.5 4-7 6-9 6-1.06 0-2.06-.18-3-.5" />
  </svg>
);

function ClinicLogin() {
  const navigate = useNavigate();
  const { executeRecaptcha } = useGoogleReCaptcha();
  const { setUser } = useContext(UserContext);

  useEffect(() => {
    document.title = "Clinic Log-in | HIVe";
  }, []);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [disabledEmail, setDisabledEmail] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      if (!executeRecaptcha) {
        throw new Error("reCAPTCHA not loaded. Please refresh the page.");
      }

      const recaptchaToken = await executeRecaptcha("login");

      const res = await axios.post(
        `${API_BASE}/auth_system/signin/`,
        { email, password, recaptcha_token: recaptchaToken },
        {
          headers: { "X-CSRFToken": getCookie("csrftoken") },
          withCredentials: true,
        },
      );
      return res;
    },
    onSuccess: (res) => {
      if (res.data && res.data.success) {
        const loggedInUser = res.data.user;

        const isClinic =
          Boolean(loggedInUser?.is_superuser) ||
          (Array.isArray(loggedInUser?.roles)
            ? loggedInUser.roles.some((role) =>
                String(role).toLowerCase().includes("clinic"),
              )
            : false);

        const isCommunity = Array.isArray(loggedInUser?.roles)
          ? loggedInUser.roles.some((role) =>
              String(role).toLowerCase().includes("community"),
            )
          : false;

        const isAdmin = Array.isArray(loggedInUser?.roles)
          ? loggedInUser.roles.some((role) =>
              String(role).toLowerCase().includes("admin"),
            )
          : false;

        if (isCommunity) {
          setError(
            "This account is registered as a Community account. Please use the Community Portal to sign in.",
          );
          return;
        }

        if (isAdmin) {
          setError(
            "This account is registered as an Admin account. Please use the Admin Portal to sign in.",
          );
          return;
        }

        if (!isClinic) {
          setError(
            "This account is not authorized to access the Clinic Portal.",
          );
          return;
        }

        setUser?.(loggedInUser);
        navigate("/clinic/dashboard");
      } else {
        setError(res?.data?.message || "Unexpected response from server.");
      }
    },
    onError: (err) => {
      if (err.response?.data?.code === "account_disabled") {
        setDisabledEmail(err.response.data.email || email);
        return;
      }
      if (err.response) {
        const data = err.response.data;
        setError(
          data?.message || "Login failed. Please check your credentials.",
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

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setDisabledEmail("");
    setLoading(true);

    if (!email) {
      setError("Email is required");
      setLoading(false);
      return;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      setLoading(false);
      return;
    }
    if (!password) {
      setError("Password is required");
      setLoading(false);
      return;
    }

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
          src={v.type === "hiv" ? hivLogo : learnVirus}
          alt=""
          aria-hidden="true"
          className="hive-drift pointer-events-none absolute hidden select-none object-contain drop-shadow-lg sm:block"
          style={{
            top: v.top,
            left: v.left,
            right: v.right,
            width: v.size,
            height: v.size,
            opacity: v.opacity,
            "--r": v.rotate,
            animationDelay: `${i * 300}ms`,
            animationDuration: `${6 + (i % 4)}s`,
          }}
        />
      ))}

      <div className="hive-pop relative z-10 w-full max-w-[500px]">
        <div className="relative overflow-hidden rounded-[28px] border-4 border-white bg-gradient-to-br from-white via-[#FFF3F1] to-[#FFE4E1] px-6 pb-8 pt-12 shadow-[0_10px_0_rgba(0,0,0,0.55)] sm:px-9">
          <span className="hive-shine absolute inset-x-0 top-0 h-2.5 bg-gradient-to-r from-[#1A1A1A] via-[#B22222] to-[#FF3D3D]" />

          {/* Logo and heading */}
          <div className="mb-7 text-center">
            <div className="mb-4 flex justify-center">
              <img
                src={logo}
                alt="HIVe Logo"
                className="h-16 w-auto object-contain"
              />
            </div>

            <span className="f-label inline-block rounded-full border-2 border-white bg-gradient-to-r from-[#FF3D3D] to-[#B22222] px-4 py-1 text-xs uppercase tracking-wider text-white shadow-md">
              Clinic Portal
            </span>

            <h1 className="f-head mt-3 text-3xl text-[#1A1A1A] sm:text-4xl">
              Login to <span className="text-[#B22222]">HIVe Clinic</span>
            </h1>
            <p className="mt-2 text-sm font-medium text-[#1A1A1A]/70 sm:text-base">
              Expert support for a happier, healthier you.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleLogin} noValidate>
            {/* Email */}
            <div className="space-y-1.5">
              <label
                htmlFor="clinic-login-email"
                className="f-label block text-sm text-[#B22222]"
              >
                Email
              </label>
              <div className={INPUT_WRAP}>
                <img src={emailIcon} alt="" className="h-5 w-5 shrink-0" />
                <input
                  id="clinic-login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="hive@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setDisabledEmail("");
                  }}
                  className={INPUT_TEXT}
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label
                htmlFor="clinic-login-password"
                className="f-label block text-sm text-[#B22222]"
              >
                Password
              </label>
              <div className={INPUT_WRAP}>
                <img src={passwordIcon} alt="" className="h-5 w-5 shrink-0" />
                <input
                  id="clinic-login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setDisabledEmail("");
                  }}
                  className={INPUT_TEXT}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="flex items-center justify-center rounded-full p-1 text-[#1A1A1A]/60 transition-all duration-300 hover:scale-110 hover:text-[#B22222]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeIcon /> : <EyeOffIcon />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end px-1">
              <button
                type="button"
                onClick={() => navigate("/clinic/forgot-password")}
                className="text-sm font-semibold text-[#1A1A1A]/70 transition-colors duration-300 hover:text-[#B22222] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            {disabledEmail && (
              <DisabledAccountNotice
                email={disabledEmail}
                className="hive-rise rounded-2xl border-2 border-[#B22222]/40 bg-[#FFE4E1] px-4 py-3 text-center text-sm font-semibold text-[#B22222]"
              />
            )}

            {error && (
              <div
                role="alert"
                className="hive-rise rounded-2xl border-2 border-[#B22222]/40 bg-[#FFE4E1] px-4 py-3 text-center text-sm font-semibold text-[#B22222]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`f-head w-full rounded-full border-2 border-white bg-gradient-to-b from-[#FF3D3D] to-[#B22222] py-3 text-base uppercase tracking-wider text-white shadow-[0_6px_0_rgba(0,0,0,0.5)] disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:scale-100 ${POP}`}
            >
              {loading ? "Signing in..." : "Login"}
            </button>

            <p className="pt-2 text-center text-sm font-medium text-[#1A1A1A]/70">
              Own a clinic?{" "}
              <button
                type="button"
                onClick={() => navigate("/clinic/signup")}
                className="f-label text-sm text-[#B22222] transition-colors duration-300 hover:text-[#FF3D3D] hover:underline"
              >
                Register here
              </button>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ClinicLogin;