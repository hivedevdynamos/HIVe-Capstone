
import { useEffect, useState, useContext, useRef } from "react";
import { getCookie, UserContext, API_BASE } from "../../UserContext.jsx";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { useMutation } from "@tanstack/react-query";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";

import emailIcon from "../../assets/email.png";
import passwordIcon from "../../assets/password.png";
import logo from "../../assets/new_logo.png";

function PublicLoginModal({
  open,
  onClose,
  onOpenSignup,
  onOpenForgotPassword,
  initialError = "",
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const { executeRecaptcha } = useGoogleReCaptcha();
  const { setUser } = useContext(UserContext);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const googlePopupRef = useRef(null);
  const googleChannelRef = useRef(null);

  // GOOGLE OAUTH MESSAGE LISTENER
  useEffect(() => {
    const handleGoogleOAuthMessage = (event, fromPopupWindow = true) => {
      if (fromPopupWindow && event.origin !== window.location.origin) {
        return;
      }

      if (fromPopupWindow && event.source !== googlePopupRef.current) {
        return;
      }

      if (event.data?.type === "google-oauth-error") {
        googlePopupRef.current = null;
        sessionStorage.removeItem("googleOAuthPopup");

        setError(
          event.data.message ||
            "Google login was not completed successfully."
        );
        return;
      }

      if (
        event.data?.type !== "google-oauth-success" ||
        !event.data.user
      ) {
        return;
      }

      const loggedInUser = event.data.user;

      const isCommunity =
        Boolean(loggedInUser?.is_superuser) ||
        (Array.isArray(loggedInUser?.roles)
          ? loggedInUser.roles.some((role) =>
              String(role).toLowerCase().includes("community")
            )
          : false);

      if (!isCommunity) {
        googlePopupRef.current = null;
        sessionStorage.removeItem("googleOAuthPopup");

        setError(
          "This account is not authorized to access the Community Portal."
        );
        return;
      }

      googlePopupRef.current = null;
      sessionStorage.removeItem("googleOAuthPopup");

      setUser?.(loggedInUser);
      onClose?.();
      navigate("/community/home");
    };

    window.addEventListener("message", handleGoogleOAuthMessage);

    const googleChannel = new BroadcastChannel("hive-google-oauth");
    googleChannelRef.current = googleChannel;

    googleChannel.addEventListener("message", (event) =>
      handleGoogleOAuthMessage(event, false)
    );

    return () => {
      window.removeEventListener("message", handleGoogleOAuthMessage);
      googleChannel.close();
      googleChannelRef.current = null;
    };
  }, [navigate, onClose, setUser]);

  // LOGIN MUTATION
  const mutation = useMutation({
    mutationFn: async () => {
      if (!executeRecaptcha) {
        throw new Error("reCAPTCHA not loaded. Please refresh the page.");
      }

      const recaptchaToken = await executeRecaptcha("login");

      const res = await axios.post(
        `${API_BASE}/auth_system/signin/`,
        {
          email,
          password,
          recaptcha_token: recaptchaToken,
          remember_me: rememberMe,
        },
        {
          headers: {
            "X-CSRFToken": getCookie("csrftoken"),
          },
          withCredentials: true,
        }
      );

      return res;
    },

    onSuccess: (res) => {
      if (res.data && res.data.success) {
        const loggedInUser = res.data.user;

        const isCommunity =
          Boolean(loggedInUser?.is_superuser) ||
          (Array.isArray(loggedInUser?.roles)
            ? loggedInUser.roles.some((role) =>
                String(role).toLowerCase().includes("community")
              )
            : false);

        const isAdmin = Array.isArray(loggedInUser?.roles)
          ? loggedInUser.roles.some((role) =>
              String(role).toLowerCase().includes("admin")
            )
          : false;

        const isClinic = Array.isArray(loggedInUser?.roles)
          ? loggedInUser.roles.some((role) =>
              String(role).toLowerCase().includes("clinic")
            )
          : false;

        if (isAdmin) {
          setError(
            "This account is registered as an Admin account. Please use the Admin Portal to sign in."
          );
          return;
        }

        if (isClinic) {
          setError(
            "This account is registered as a Clinic account. Please use the Clinic Portal to sign in."
          );
          return;
        }

        if (!isCommunity) {
          setError(
            "This account is not authorized to access the Community Portal."
          );
          return;
        }

        setUser?.(loggedInUser);
        onClose?.();
        navigate("/community/home");
      } else {
        setError(
          res?.data?.message || "Unexpected response from server."
        );
      }
    },

    onError: (err) => {
      if (err.response) {
        const data = err.response.data;

        setError(
          data.message || "Login failed. Please check your credentials."
        );
      } else if (err.request && !err.response) {
        setError("Please check your internet connection.");
      } else {
        setError(
          err.message || "Server error. Please try again."
        );
      }
    },

    onSettled: () => {
      setLoading(false);
    },
  });

  // HANDLE LOGIN
  const handleLogin = (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim()) {
      setError("Email is required.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setError("Password is required.");
      return;
    }

    setLoading(true);
    mutation.mutate();
  };

  // OAUTH ERROR
  useEffect(() => {
    if (initialError) {
      setError(initialError);
      return;
    }

    if (location.state?.error) {
      setError(location.state.error);
    }
  }, [initialError, location.state]);

  // GOOGLE LOGIN
  const handleGoogleLogin = () => {
    setError("");
    googlePopupRef.current = null;

    const userAgent = navigator.userAgent || "";

    const isMobileDevice =
      /Android|iPhone|iPad|iPod|Mobile/i.test(userAgent) ||
      (navigator.maxTouchPoints > 1 && /Macintosh/i.test(userAgent));

    if (isMobileDevice) {
      sessionStorage.removeItem("googleOAuthPopup");

      window.location.assign(
        `${API_BASE}/auth_system/google/login/`
      );
      return;
    }

    sessionStorage.setItem("googleOAuthPopup", "true");

    const popupWidth = 500;
    const popupHeight = 600;

    const left =
      window.screenX + (window.outerWidth - popupWidth) / 2;

    const top =
      window.screenY + (window.outerHeight - popupHeight) / 2;

    const popup = window.open(
      `${API_BASE}/auth_system/google/login/`,
      "google-oauth",
      `width=${popupWidth},height=${popupHeight},left=${Math.max(
        0,
        left
      )},top=${Math.max(
        0,
        top
      )},menubar=no,toolbar=no,location=yes,status=no,resizable=yes,scrollbars=yes`
    );

    if (!popup) {
      sessionStorage.removeItem("googleOAuthPopup");

      setError(
        "Unable to open Google sign-in. Please allow pop-ups and try again."
      );
      return;
    }

    googlePopupRef.current = popup;
  };

  // RESET FIELDS WHEN MODAL CLOSES
  useEffect(() => {
    if (!open) {
      setEmail("");
      setPassword("");
      setRememberMe(false);
      setShowPassword(false);
      setError("");
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#481706]/65 px-4 py-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[420px] overflow-hidden rounded-[30px] border border-[#E28D26]/50 bg-[#EFD8A5] px-6 py-6 shadow-[0_24px_60px_rgba(72,23,6,0.35)]"
        style={{ fontFamily: "Poppins, sans-serif" }}
        onClick={(event) => event.stopPropagation()}
      >
        {/* CLOSE BUTTON */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login modal"
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-[#CA571F]/30 bg-[#F7CA60] text-xl leading-none text-[#481706] transition hover:bg-[#EFAD32]"
        >
          ×
        </button>

        {/* LOGO AND HEADER */}
        <div className="px-1 pt-5 text-center">
          <img
            src={logo}
            alt="HIVe Logo"
            className="mx-auto mb-3 h-16 w-auto object-contain"
          />

          <h2 className="text-[2rem] font-bold leading-none text-[#481706] md:text-[2.35rem]">
            Welcome Back
          </h2>

          <p className="mt-2 text-[0.9rem] font-medium text-[#5F2609]">
            Hey! Good to see you again
          </p>

          <h3 className="mt-5 text-[1.3rem] font-bold uppercase tracking-wide text-[#B2200F]">
            Sign In
          </h3>
        </div>

        {/* LOGIN FORM */}
        <form onSubmit={handleLogin} className="mt-6 px-1">
          <div className="space-y-4">

            {/* EMAIL */}
            <div className="space-y-1.5">
              <label className="block text-[0.8rem] font-semibold text-[#5F2609]">
                Email
              </label>

              <div className="flex h-11 items-center gap-3 rounded-[22px] border border-[#CA571F] bg-[#F7CA60]/45 px-4 text-[#481706] shadow-inner transition focus-within:border-[#B2200F] focus-within:ring-2 focus-within:ring-[#E28D26]/30">
                <img
                  src={emailIcon}
                  alt="Email"
                  className="h-4 w-4 shrink-0"
                />

                <input
                  type="email"
                  placeholder="hive@example.com"
                  className="w-full bg-transparent text-[0.85rem] font-medium text-[#481706] outline-none placeholder:text-[#5F2609]/65"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div className="space-y-1.5">
              <label className="block text-[0.8rem] font-semibold text-[#5F2609]">
                Password
              </label>

              <div className="flex h-11 items-center gap-3 rounded-[22px] border border-[#CA571F] bg-[#F7CA60]/45 px-4 text-[#481706] shadow-inner transition focus-within:border-[#B2200F] focus-within:ring-2 focus-within:ring-[#E28D26]/30">
                <img
                  src={passwordIcon}
                  alt="Password"
                  className="h-4 w-4 shrink-0"
                />

                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  className="min-w-0 flex-1 bg-transparent text-[0.85rem] font-medium text-[#481706] outline-none placeholder:text-[#5F2609]/65"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                />

                {/* SHOW / HIDE PASSWORD */}
                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((value) => !value)
                  }
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  className="flex items-center justify-center rounded p-1 text-[#5F2609] transition hover:text-[#B2200F]"
                >
                  {showPassword ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    >
                      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    >
                      <path d="M3 3l18 18" />
                      <path d="M9.88 9.88A3 3 0 0114.12 14.12" />
                      <path d="M10.66 6.28A9 9 0 0121 12c-2.5 4-7 6-9 6-1.06 0-2.06-.18-3-.5" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* REMEMBER ME AND FORGOT PASSWORD */}
          <div className="mt-3 flex items-center justify-between gap-4 px-1 text-sm font-medium text-[#5F2609]">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#B2200F]"
                checked={rememberMe}
                onChange={(e) =>
                  setRememberMe(e.target.checked)
                }
              />

              <span>Remember me</span>
            </label>

            <button
              type="button"
              onClick={onOpenForgotPassword}
              className="font-semibold text-[#B2200F] transition hover:text-[#481706] hover:underline"
            >
              Forgot Password?
            </button>
          </div>

          {/* ERROR MESSAGE */}
          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-[#B2200F]/30 bg-[#B2200F]/10 p-3 text-center text-sm font-medium text-[#B2200F]"
            >
              {error}
            </div>
          )}

          {/* SIGN IN BUTTON */}
          <button
            type="submit"
            disabled={loading}
            className="mt-6 w-full rounded-full bg-[#B2200F] py-3 text-[0.9rem] font-bold uppercase tracking-wide text-[#EFD8A5] shadow-[0_6px_0_#5F2609,0_12px_24px_rgba(72,23,6,0.20)] transition hover:-translate-y-0.5 hover:bg-[#CA571F] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>

          {/* GOOGLE SIGN IN */}
          <div className="mt-4">
            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#CA571F]/40" />

              <span className="text-sm font-semibold text-[#5F2609]">
                or
              </span>

              <div className="h-px flex-1 bg-[#CA571F]/40" />
            </div>

            <button
              type="button"
              className="flex w-full items-center justify-center gap-3 rounded-full border border-[#CA571F]/50 bg-[#FFF8E8] py-2.5 text-[0.95rem] font-semibold text-[#481706] shadow-sm transition hover:bg-[#F7CA60]/50"
              onClick={handleGoogleLogin}
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 533.5 544.3"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M533.5 278.4c0-17.6-1.5-35-4.6-51.7H272v98h147.9c-6.4 34.6-25.5 63.9-54.5 83.3v69.2h88c51.6-47.6 81.1-117.6 81.1-198.8z"
                  />
                  <path
                    fill="#34A853"
                    d="M272 544.3c73.5 0 135.3-24.3 180.4-66.1l-88-69.2c-24.5 16.5-55.9 26.1-92.4 26.1-71 0-131.2-47.9-152.7-112.3H29.7v70.6C74.6 486.2 166.6 544.3 272 544.3z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M119.3 323.8c-10.4-30.6-10.4-63.8 0-94.4V158.8H29.7c-38.5 76.9-38.5 168.3 0 245.2l89.6-70.2z"
                  />
                  <path
                    fill="#EA4335"
                    d="M272 107.7c39 0 74 13.4 101.6 39.6l76-76C407.3 24 344.8 0 272 0 166.6 0 74.6 58.1 29.7 144.4l89.6 70.6C140.8 155.6 201 107.7 272 107.7z"
                  />
                </svg>
              </span>

              <span>Sign in with Google</span>
            </button>
          </div>

          {/* SIGN UP LINK */}
          <p className="pb-1 pt-5 text-center text-sm font-medium text-[#5F2609]">
            Don’t have an account?{" "}

            <button
              type="button"
              onClick={onOpenSignup}
              className="font-bold text-[#B2200F] transition hover:text-[#481706] hover:underline"
            >
              Sign up
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}

export default PublicLoginModal;
