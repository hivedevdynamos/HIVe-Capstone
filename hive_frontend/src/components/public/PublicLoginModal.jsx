import { useEffect, useState, useContext, useRef } from "react";
import { getCookie, UserContext, API_BASE } from "../../UserContext.jsx";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { useMutation } from "@tanstack/react-query";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import emailIcon from "../../assets/email.png";
import passwordIcon from "../../assets/password.png";
import user from "../../assets/user.png";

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
          event.data.message || "Google login was not completed successfully.",
        );
        return;
      }

      if (event.data?.type !== "google-oauth-success" || !event.data.user) {
        return;
      }

      const loggedInUser = event.data.user;
      const isCommunity =
        Boolean(loggedInUser?.is_superuser) ||
        (Array.isArray(loggedInUser?.roles)
          ? loggedInUser.roles.some((role) =>
              String(role).toLowerCase().includes("community"),
            )
          : false);

      if (!isCommunity) {
        googlePopupRef.current = null;
        sessionStorage.removeItem("googleOAuthPopup");
        setError(
          "This account is not authorized to access the Community Portal.",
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
      handleGoogleOAuthMessage(event, false),
    );

    return () => {
      window.removeEventListener("message", handleGoogleOAuthMessage);
      googleChannel.close();
      googleChannelRef.current = null;
    };
  }, [navigate, onClose, setUser]);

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
          headers: { "X-CSRFToken": getCookie("csrftoken") },
          withCredentials: true,
        },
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
                String(role).toLowerCase().includes("community"),
              )
            : false);

        const isAdmin = Array.isArray(loggedInUser?.roles)
          ? loggedInUser.roles.some((role) =>
              String(role).toLowerCase().includes("admin"),
            )
          : false;

        const isClinic = Array.isArray(loggedInUser?.roles)
          ? loggedInUser.roles.some((role) =>
              String(role).toLowerCase().includes("clinic"),
            )
          : false;

        if (isAdmin) {
          setError(
            "This account is registered as an Admin account. Please use the Admin Portal to sign in.",
          );
          return;
        }

        if (isClinic) {
          setError(
            "This account is registered as a Clinic account. Please use the Clinic Portal to sign in.",
          );
          return;
        }

        if (!isCommunity) {
          setError(
            "This account is not authorized to access the Community Portal.",
          );
          return;
        }

        setUser?.(loggedInUser);
        onClose?.();
        navigate("/community/home");
      } else {
        setError(res?.data?.message || "Unexpected response from server.");
      }
    },
    onError: (err) => {
      if (err.response) {
        const data = err.response.data;
        setError(
          data.message || "Login failed. Please check your credentials.",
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

  // Check for error from OAuth callback
  useEffect(() => {
    if (initialError) {
      setError(initialError);
      return;
    }

    if (location.state?.error) {
      setError(location.state.error);
    }
  }, [initialError, location]);

  const handleGoogleLogin = () => {
    setError("");
    googlePopupRef.current = null;
    const userAgent = navigator.userAgent || "";
    const isMobileDevice =
      /Android|iPhone|iPad|iPod|Mobile/i.test(userAgent) ||
      (navigator.maxTouchPoints > 1 && /Macintosh/i.test(userAgent));

    if (isMobileDevice) {
      sessionStorage.removeItem("googleOAuthPopup");
      window.location.assign(`${API_BASE}/auth_system/google/login/`);
      return;
    }

    sessionStorage.setItem("googleOAuthPopup", "true");

    const popupWidth = 500;
    const popupHeight = 600;
    const left = window.screenX + (window.outerWidth - popupWidth) / 2;
    const top = window.screenY + (window.outerHeight - popupHeight) / 2;

    const popup = window.open(
      `${API_BASE}/auth_system/google/login/`,
      "google-oauth",
      `width=${popupWidth},height=${popupHeight},left=${Math.max(0, left)},top=${Math.max(0, top)},menubar=no,toolbar=no,location=yes,status=no,resizable=yes,scrollbars=yes`,
    );

    if (!popup) {
      sessionStorage.removeItem("googleOAuthPopup");
      setError(
        "Unable to open Google sign-in. Please allow pop-ups and try again.",
      );
      return;
    }

    googlePopupRef.current = popup;
  };

  useEffect(() => {
    if (!open) {
      setEmail("");
      setPassword("");
      setRememberMe(false);
      setError("");
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[420px] overflow-hidden rounded-[30px] border border-[#ff7f86] bg-[#fffafa] px-6 py-6 shadow-[0_24px_60px_rgba(229,36,36,0.16)]"
        style={{ fontFamily: "Poppins, sans-serif" }}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login modal"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-[#f3c9cc] bg-white text-xl leading-none text-[#8a3b40] transition-colors hover:bg-[#fff0f1]"
        >
          ×
        </button>

        <div className="px-1 pt-8 text-center">
          <h2 className="text-[2rem] font-semibold leading-none text-[#AE2A3B] md:text-[2.35rem]">
            Welcome Back
          </h2>
          <p className="mt-1 text-[0.9rem] font-semibold text-[#444040]">
            Hey! Good to see you again
          </p>

          <h3 className="mt-6 text-[1.35rem] font-semibold uppercase tracking-wide text-[#AE2A3B]">
            Sign In
          </h3>
        </div>

        <form className="mt-6 px-1">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                Email
              </label>
              <div className="flex h-11 items-center gap-3 rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                <img
                  src={emailIcon}
                  alt="Email"
                  className="h-4.5 w-4.5 shrink-0"
                />
                <input
                  type="email"
                  placeholder="hive@example.com"
                  className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                Password
              </label>
              <div className="flex h-11 items-center gap-3 rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                <img
                  src={passwordIcon}
                  alt="Password"
                  className="h-4.5 w-4.5 shrink-0"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  className="min-w-0 flex-1 bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="flex items-center justify-center rounded p-1 text-[#8a3b40] transition-colors hover:text-[#AE2A3B]"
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

          <div className="mt-1.5 flex items-center justify-between gap-4 px-1 text-sm font-semibold text-[#6F5D5F]">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#AE2A3B]"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Remember me</span>
            </label>
            <button
              type="button"
              onClick={onOpenForgotPassword}
              className="hover:text-[#AE2A3B]"
            >
              Forgot Password?
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div className="text-red-600 text-sm text-center p-3 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            onClick={handleLogin}
            className="mt-6 w-full rounded-full bg-[#FF667A] py-2.5 text-[0.9rem] font-semibold uppercase tracking-wide text-white shadow-[0_10px_0_rgba(0,0,0,0.15),0_12px_28px_rgba(255,91,112,0.35)] transition-transform hover:-translate-y-0.5"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
          <div className="mt-4">
            <div className="flex items-center gap-3 my-4">
              <div className="h-px bg-[#f3c9cc] flex-1" />
              <span className="text-sm font-semibold text-[#6F5D5F]">or</span>
              <div className="h-px bg-[#f3c9cc] flex-1" />
            </div>

            <button
              type="button"
              className="w-full rounded-full border border-[#e6e6e6] bg-white py-2.5 text-[0.95rem] font-semibold text-[#444040] shadow-sm flex items-center justify-center gap-3"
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

          <p className="pb-1 pt-4 text-center text-sm font-semibold text-[#6F5D5F]">
            Don’t have an account?{" "}
            <button
              type="button"
              onClick={onOpenSignup}
              className="font-semibold text-[#6F5D5F] hover:text-[#AE2A3B] hover:underline"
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
