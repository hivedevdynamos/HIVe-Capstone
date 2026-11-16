import { useEffect, useState, useContext, useRef } from "react";
import { getCookie, UserContext, API_BASE } from "../../UserContext.jsx";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { useMutation } from "@tanstack/react-query";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import DisabledAccountNotice from "../admin/auth/DisabledAccountNotice.jsx";

import emailIcon from "../../assets/email.png";
import passwordIcon from "../../assets/password.png";
import logo from "../../assets/new_logo.png";

/*
  HIVe PALETTE
  #481706 dark maroon brown   #5F2609 deep reddish brown
  #B2200F crimson red         #CA571F burnt orange
  #E28D26 amber orange        #EFAD32 golden yellow
  #F7CA60 soft pastel yellow  #EFD8A5 light cream

  GAME FONTS (same as the pages + navbar)
  Lilita One -> headings (class f-head)   Fredoka -> body (class f-body)
*/

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Lilita+One&display=swap');";

const MODAL_CSS = `
.f-head{font-family:'Lilita One','Fredoka',cursive;letter-spacing:.02em}
.f-body{font-family:'Fredoka',system-ui,sans-serif}

@keyframes hive-pop{from{opacity:0;transform:scale(.9) translateY(24px)}to{opacity:1;transform:none}}
.hive-pop{animation:hive-pop .45s both cubic-bezier(.34,1.56,.64,1)}
@keyframes hive-fade{from{opacity:0}to{opacity:1}}
.hive-fade{animation:hive-fade .25s both ease}
@keyframes hive-rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
.hive-rise{animation:hive-rise .6s both cubic-bezier(.22,1,.36,1)}
@keyframes hive-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
.hive-float{animation:hive-float 4s ease-in-out infinite}
@keyframes hive-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.2)}}
.hive-pulse{animation:hive-pulse 2.4s ease-in-out infinite}
@keyframes hive-shine{0%{background-position:0% 50%}100%{background-position:200% 50%}}
.hive-shine{background-size:200% 100%;animation:hive-shine 6s linear infinite}
@keyframes hive-shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-8px)}40%{transform:translateX(8px)}60%{transform:translateX(-5px)}80%{transform:translateX(5px)}}
.hive-shake{animation:hive-shake .45s both ease-in-out}
@keyframes hive-spin{to{transform:rotate(360deg)}}
.hive-spin{animation:hive-spin .8s linear infinite}
@keyframes hive-bounce{0%,80%,100%{transform:translateY(0) scale(.8);opacity:.5}40%{transform:translateY(-6px) scale(1.1);opacity:1}}
.hive-bounce{animation:hive-bounce 1s ease-in-out infinite}
@keyframes hive-sweep{0%{transform:translateX(-100%)}100%{transform:translateX(200%)}}
.hive-sweep{animation:hive-sweep 1.4s ease-in-out infinite}

@media (prefers-reduced-motion:reduce){
  .hive-pop,.hive-fade,.hive-rise,.hive-float,.hive-pulse,.hive-shine,.hive-shake,.hive-spin,.hive-bounce,.hive-sweep{animation:none}
}
`;

/* springy pop in / pop out on hover + press */
const POP =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-[1.03] active:scale-95";

const FIELD_WRAP =
  "flex h-12 items-center gap-3 rounded-full border-2 border-[#E28D26]/50 bg-white px-4 text-[#481706] shadow-inner transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] focus-within:scale-[1.02] focus-within:border-[#B2200F] focus-within:ring-4 focus-within:ring-[#E28D26]/25";

const FIELD_INPUT =
  "min-w-0 flex-1 bg-transparent text-base font-medium text-[#481706] outline-none placeholder:text-[#5F2609]/45";

const LABEL = "f-head mb-1 block pl-2 text-lg text-[#481706]";

// Safety net: if the popup never reports back (e.g. user closed it manually),
// the Google button is re-enabled after this long.
const GOOGLE_TIMEOUT_MS = 3 * 60 * 1000;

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
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");
  const [disabledEmail, setDisabledEmail] = useState("");
  const [appealOpen, setAppealOpen] = useState(false);

  const googlePopupRef = useRef(null);
  const googleChannelRef = useRef(null);
  const googlePollRef = useRef(null); // holds the safety timeout id
  const googleRedirectRef = useRef(false); // true while a mobile full-page redirect is in progress

  // Stops the safety timeout and turns the loading state off
  const stopGoogleLoading = () => {
    if (googlePollRef.current) {
      clearTimeout(googlePollRef.current);
      googlePollRef.current = null;
    }
    googlePopupRef.current = null;
    googleRedirectRef.current = false;
    sessionStorage.removeItem("googleOAuthPopup");
    setGoogleLoading(false);
  };

  // Lets the user manually reset if they closed the Google window
  const handleCancelGoogle = () => {
    try {
      googlePopupRef.current?.close();
    } catch {
      // ignore: the popup may be cross-origin
    }
    stopGoogleLoading();
  };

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
        stopGoogleLoading();

        if (event.data.code === "account_disabled") {
          setError("");
          setDisabledEmail(event.data.email || "");
          return;
        }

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
        stopGoogleLoading();

        setError(
          "This account is not authorized to access the Community Portal.",
        );
        return;
      }

      stopGoogleLoading();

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

  // CLEAN UP THE SAFETY TIMEOUT ON UNMOUNT
  useEffect(() => {
    return () => {
      if (googlePollRef.current) {
        clearTimeout(googlePollRef.current);
        googlePollRef.current = null;
      }
    };
  }, []);

  // STOP LOADING WHEN THE GOOGLE POPUP IS CLOSED
  // popup.closed is `true` the whole time the popup is on accounts.google.com
  // (COOP), so it can't tell "closed" from "minimized" by itself. The
  // difference is how focus comes back to this window:
  //  - popup CLOSED   -> the browser hands focus back with no input from the user
  //  - popup MINIMIZED -> the user has to click this window to get back to it
  // So: if this window regains focus and no click/keypress happens around it,
  // the popup was closed. A click means the user just came back to the page,
  // so the button stays disabled.
  useEffect(() => {
    if (!googleLoading || !googlePopupRef.current) return undefined;

    let lastInputAt = 0;
    let focusTimer = null;

    const onInput = () => {
      lastInputAt = Date.now();
    };

    const onFocus = () => {
      const focusedAt = Date.now();
      clearTimeout(focusTimer);

      focusTimer = setTimeout(() => {
        const userClicked = lastInputAt >= focusedAt - 300;

        if (!userClicked && googlePopupRef.current?.closed) {
          stopGoogleLoading();
        }
      }, 400);
    };

    const onBlur = () => clearTimeout(focusTimer);

    window.addEventListener("focus", onFocus);
    window.addEventListener("blur", onBlur);
    window.addEventListener("pointerdown", onInput, true);
    window.addEventListener("keydown", onInput, true);

    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("pointerdown", onInput, true);
      window.removeEventListener("keydown", onInput, true);
    };
  }, [googleLoading]);

  // RESET GOOGLE LOADING WHEN USER SWIPES/GOES BACK (mobile redirect flow)
  // On mobile we leave the page via window.location.assign(). Going back
  // restores the page from the browser's back/forward cache, with
  // googleLoading still true, so we have to reset it ourselves.
  useEffect(() => {
    const handlePageShow = (event) => {
      // event.persisted === true means the page came back from bfcache
      if (event.persisted) {
        googleRedirectRef.current = false;
        setGoogleLoading(false);
      }
    };

    const handleVisibility = () => {
      // Fallback for browsers that don't fire pageshow reliably:
      // if we return to the page while a redirect was in progress, reset.
      if (document.visibilityState === "visible" && googleRedirectRef.current) {
        googleRedirectRef.current = false;
        setGoogleLoading(false);
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("pageshow", handlePageShow);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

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
      if (err.response?.data?.code === "account_disabled") {
        setDisabledEmail(err.response.data.email || email);
        return;
      }
      if (err.response) {
        const data = err.response.data;

        setError(
          data.message || "Login failed. Please check your credentials.",
        );
      } else if (err.request && !err.response) {
        setError("Please check your internet connection.");
      } else {
        setError(err.message || "Server error. Please try again.");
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
    setDisabledEmail("");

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
    if (location.state?.code === "account_disabled") {
      setDisabledEmail(location.state.email || "");
      return;
    }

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
    if (googleLoading) return;

    setError("");
    setDisabledEmail("");
    googlePopupRef.current = null;

    const userAgent = navigator.userAgent || "";

    const isMobileDevice =
      /Android|iPhone|iPad|iPod|Mobile/i.test(userAgent) ||
      (navigator.maxTouchPoints > 1 && /Macintosh/i.test(userAgent));

    if (isMobileDevice) {
      sessionStorage.removeItem("googleOAuthPopup");

      // Full-page redirect: keep the button loading until the page leaves.
      // If the user swipes back, the pageshow / visibilitychange listeners
      // reset the loading state.
      setGoogleLoading(true);
      googleRedirectRef.current = true;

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
      `width=${popupWidth},height=${popupHeight},left=${Math.max(
        0,
        left,
      )},top=${Math.max(
        0,
        top,
      )},menubar=no,toolbar=no,location=yes,status=no,resizable=yes,scrollbars=yes`,
    );

    if (!popup) {
      sessionStorage.removeItem("googleOAuthPopup");

      setError(
        "Unable to open Google sign-in. Please allow pop-ups and try again.",
      );
      return;
    }

    googlePopupRef.current = popup;
    setGoogleLoading(true);

    // Don't try to detect the popup closing: Google's COOP makes popup.closed
    // unreliable (and a minimized popup looks closed). Stay disabled until the
    // callback reports back, the user cancels, or this safety timeout fires.
    if (googlePollRef.current) clearTimeout(googlePollRef.current);

    googlePollRef.current = setTimeout(() => {
      stopGoogleLoading();
      setError("Google sign-in timed out. Please try again.");
    }, GOOGLE_TIMEOUT_MS);
  };

  // RESET FIELDS WHEN MODAL CLOSES
  useEffect(() => {
    if (!open) {
      setEmail("");
      setPassword("");
      setRememberMe(false);
      setShowPassword(false);
      setError("");
      setDisabledEmail("");
      setAppealOpen(false);
      stopGoogleLoading();
    }
  }, [open]);

  // LOCK PAGE SCROLL + CLOSE ON ESCAPE WHILE OPEN
  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event) => {
      if (event.key === "Escape" && !appealOpen) onClose?.();
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose, appealOpen]);

  if (!open) return null;

  return (
    <div
      className="f-body hive-fade fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#2D1005]/75 px-4 py-6 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <style>{FONT_IMPORT}</style>
      <style>{MODAL_CSS}</style>

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-modal-title"
        className="hive-pop relative my-auto w-full max-w-[440px] overflow-hidden rounded-[30px] border-4 border-white bg-gradient-to-b from-[#FFF8E6] via-[#FFF4D6] to-[#EFD8A5] shadow-[0_12px_0_rgba(72,23,6,0.4),0_30px_60px_rgba(72,23,6,0.35)]"
        onClick={(event) => event.stopPropagation()}
      >
        {/* animated top stripe */}
        <span className="hive-shine absolute inset-x-0 top-0 h-2.5 bg-gradient-to-r from-[#481706] via-[#B2200F] to-[#EFAD32]" />

        {/* soft glow blobs */}
        <div className="pointer-events-none absolute -left-16 top-10 h-44 w-44 rounded-full bg-[#F7CA60]/50 blur-3xl" />
        <div className="pointer-events-none absolute -right-16 bottom-10 h-44 w-44 rounded-full bg-[#CA571F]/20 blur-3xl" />

        {/* CLOSE BUTTON */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login modal"
          className={`f-head absolute right-4 top-5 z-20 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] text-2xl leading-none text-white shadow-[0_4px_0_rgba(72,23,6,0.35)] hover:rotate-90 ${POP}`}
        >
          ×
        </button>

        <div className="relative px-6 pb-7 pt-9 sm:px-8">
          {/* LOGO AND HEADER */}
          <div className="text-center">
            <img
              src={logo}
              alt="HIVe Logo"
              className="hive-float mx-auto mb-2 h-20 w-auto object-contain drop-shadow-lg"
            />

            <h2
              id="login-modal-title"
              className="f-head hive-rise text-4xl text-[#481706] sm:text-[2.6rem]"
              style={{ animationDelay: "80ms" }}
            >
              Welcome Back
            </h2>

            <p
              className="hive-rise mt-1 text-base font-semibold text-[#5F2609]"
              style={{ animationDelay: "140ms" }}
            >
              Hey! Good to see you again
            </p>

            <div
              className="hive-rise mt-3 flex items-center justify-center gap-2"
              style={{ animationDelay: "200ms" }}
              aria-hidden="true"
            >
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className="hive-pulse h-3 w-3 rounded-full border border-[#CA571F] bg-gradient-to-b from-[#F7CA60] to-[#EFAD32]"
                  style={{ animationDelay: `${dot * 180}ms` }}
                />
              ))}
            </div>

            <h3
              className="f-head hive-rise mt-3 inline-block rounded-full bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-5 py-1 text-base uppercase tracking-wide text-[#481706] shadow-[0_3px_0_rgba(72,23,6,0.2)]"
              style={{ animationDelay: "240ms" }}
            >
              Sign In
            </h3>
          </div>

          {/* LOGIN FORM */}
          <form onSubmit={handleLogin} className="mt-6" noValidate>
            <div className="space-y-4">
              {/* EMAIL */}
              <div className="hive-rise" style={{ animationDelay: "300ms" }}>
                <label htmlFor="login-email" className={LABEL}>
                  Email
                </label>

                <div className={FIELD_WRAP}>
                  <img
                    src={emailIcon}
                    alt=""
                    aria-hidden="true"
                    className="h-5 w-5 shrink-0"
                  />

                  <input
                    id="login-email"
                    type="email"
                    placeholder="hive@example.com"
                    autoComplete="email"
                    className={FIELD_INPUT}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError("");
                      setDisabledEmail("");
                    }}
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div className="hive-rise" style={{ animationDelay: "360ms" }}>
                <label htmlFor="login-password" className={LABEL}>
                  Password
                </label>

                <div className={FIELD_WRAP}>
                  <img
                    src={passwordIcon}
                    alt=""
                    aria-hidden="true"
                    className="h-5 w-5 shrink-0"
                  />

                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter password"
                    autoComplete="current-password"
                    className={FIELD_INPUT}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError("");
                      setDisabledEmail("");
                    }}
                  />

                  {/* SHOW / HIDE PASSWORD */}
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="flex items-center justify-center rounded-full p-1 text-[#5F2609] transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-125 hover:text-[#B2200F] active:scale-90"
                  >
                    {showPassword ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        className="h-5 w-5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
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
                        strokeWidth="1.8"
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
            <div
              className="hive-rise mt-4 flex items-center justify-between gap-4 px-2 text-sm font-semibold text-[#5F2609]"
              style={{ animationDelay: "420ms" }}
            >
              <label className="flex cursor-pointer items-center gap-2 transition-transform duration-300 hover:scale-105">
                <input
                  type="checkbox"
                  className="h-5 w-5 cursor-pointer rounded accent-[#B2200F]"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />

                <span>Remember me</span>
              </label>

              <button
                type="button"
                onClick={onOpenForgotPassword}
                className="font-bold text-[#B2200F] transition-all duration-300 hover:translate-x-0.5 hover:text-[#481706] hover:underline"
              >
                Forgot Password?
              </button>
            </div>

            {disabledEmail && (
              <DisabledAccountNotice
                email={disabledEmail}
                onOpenChange={setAppealOpen}
                className="hive-shake mt-4 rounded-2xl border-2 border-[#B2200F]/40 bg-white px-4 py-3 text-sm font-semibold text-[#B2200F] shadow-[0_4px_0_rgba(178,32,15,0.15)]"
              />
            )}

            {/* ERROR MESSAGE (shakes whenever the message changes) */}
            {error && (
              <div
                key={error}
                role="alert"
                className="hive-shake mt-4 flex items-start gap-2 rounded-2xl border-2 border-[#B2200F]/40 bg-white px-4 py-3 text-sm font-semibold text-[#B2200F] shadow-[0_4px_0_rgba(178,32,15,0.15)]"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 8v5M12 16h.01" />
                </svg>
                <span className="min-w-0 break-words">{error}</span>
              </div>
            )}

            {/* SIGN IN BUTTON */}
            <button
              type="submit"
              disabled={loading}
              className={`f-head mt-6 flex w-full items-center justify-center gap-3 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] py-3 text-xl uppercase tracking-wide text-white shadow-[0_6px_0_rgba(72,23,6,0.45)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100 ${POP}`}
            >
              {loading && (
                <span
                  className="hive-spin h-5 w-5 rounded-full border-2 border-white/40 border-t-white"
                  aria-hidden="true"
                />
              )}
              {loading ? "Signing in..." : "Sign In"}
            </button>

            {/* GOOGLE SIGN IN */}
            <div className="my-5 flex items-center gap-3">
              <div className="h-[3px] flex-1 rounded-full bg-gradient-to-r from-transparent to-[#CA571F]/40" />

              <span className="f-head text-base text-[#5F2609]">or</span>

              <div className="h-[3px] flex-1 rounded-full bg-gradient-to-l from-transparent to-[#CA571F]/40" />
            </div>

            <button
              type="button"
              disabled={googleLoading}
              aria-busy={googleLoading}
              className={`f-head relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-full border-2 border-[#481706] bg-white py-2.5 text-lg text-[#481706] shadow-[0_5px_0_rgba(72,23,6,0.25)] hover:bg-[#FFF3C4] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100 disabled:hover:bg-white ${POP}`}
              onClick={handleGoogleLogin}
            >
              {googleLoading && (
                <span
                  className="hive-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#F7CA60]/60 to-transparent"
                  aria-hidden="true"
                />
              )}

              {googleLoading ? (
                <span
                  className="relative flex items-center gap-1"
                  aria-hidden="true"
                >
                  {[0, 1, 2].map((dot) => (
                    <span
                      key={dot}
                      className="hive-bounce h-2.5 w-2.5 rounded-full border border-[#CA571F] bg-gradient-to-b from-[#F7CA60] to-[#EFAD32]"
                      style={{ animationDelay: `${dot * 150}ms` }}
                    />
                  ))}
                </span>
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white shadow">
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
              )}

              <span>
                {googleLoading ? "Opening Google..." : "Sign in with Google"}
              </span>
            </button>

            {/* SIGN UP LINK */}
            <p className="pt-6 text-center text-base font-semibold text-[#5F2609]">
              Don't have an account?{" "}
              <button
                type="button"
                onClick={onOpenSignup}
                className="f-head inline-block text-lg text-[#B2200F] transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-110 hover:text-[#481706] hover:underline active:scale-95"
              >
                Sign up
              </button>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

export default PublicLoginModal;
