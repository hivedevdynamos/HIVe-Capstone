import { useEffect, useState } from "react";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { getCookie, API_BASE } from "../../UserContext.jsx";

function PublicSignupModal({ open, onClose, onOpenLogin }) {
  const { executeRecaptcha } = useGoogleReCaptcha();

  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [address, setAddress] = useState("");
  const [sex, setSex] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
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

  const mutation = useMutation({
    mutationFn: async () => {
      // Get reCAPTCHA token
      if (!executeRecaptcha) {
        throw new Error("reCAPTCHA not loaded. Please refresh the page.");
      }

      const recaptchaToken = await executeRecaptcha("signup_community");

      const resp = await axios.post(
        `${API_BASE}/auth_system/signup_community/`,
        {
          email,
          first_name: firstName,
          middle_name: middleName,
          last_name: lastName,
          phone: contactNumber,
          address,
          sex,
          dob: dateOfBirth,
          password,
          recaptcha_token: recaptchaToken,
        },
        {
          headers: { "X-CSRFToken": getCookie("csrftoken") },
          withCredentials: true,
        },
      );
      return resp;
    },
    // Backend returned success
    onSuccess: (resp) => {
      if (resp.data && resp.data.success) {
        setSuccessMessage(resp.data.message);
        setPassword("");
        setConfirmPassword("");
        setShowPassword(false);
        setShowConfirm(false);
        setError("");
      } else {
        setError(resp?.data?.detail || "Unexpected response from server.");
      }
    },
    // Backend returned an error response
    onError: (err) => {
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
    if (!firstName) return setError("First name is required");
    if (!lastName) return setError("Last name is required");
    if (!contactNumber) return setError("Contact number is required");
    if (!address) return setError("Address is required");
    if (!sex) return setError("Sex is required");
    if (!dateOfBirth) return setError("Date of birth is required");
    if (!password) return setError("Password is required");
    if (password !== confirmPassword) return setError("Passwords do not match");

    setLoading(true);

    mutation.mutate();
  };

  useEffect(() => {
    if (!open) {
      setFirstName("");
      setMiddleName("");
      setLastName("");
      setContactNumber("");
      setAddress("");
      setSex("");
      setDateOfBirth("");
      setPassword("");
      setConfirmPassword("");
      setError("");
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 px-4 py-4 backdrop-blur-sm sm:items-center sm:py-6"
      onClick={onClose}
    >
      <div
        className="relative w-[min(100%,920px)] max-h-[calc(100vh-1rem)] overflow-y-auto rounded-[30px] border border-[#ff7f86] bg-[#fffafa] px-4 py-4 shadow-[0_24px_60px_rgba(229,36,36,0.08)] sm:max-h-[calc(100vh-1.5rem)] sm:px-6 md:px-8"
        style={{ fontFamily: "Poppins, sans-serif" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-none absolute left-4 right-4 md:left-6 md:right-6 top-4 h-1 bg-[#ff6f7d]" />
        <div className="pointer-events-none absolute left-4 right-4 md:left-6 md:right-6 bottom-4 h-1 bg-[#ff6f7d]" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close signup modal"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-[#f3c9cc] bg-white text-xl leading-none text-[#8a3b40] transition-colors hover:bg-[#fff0f1]"
        >
          ×
        </button>

        <div className="px-1 pt-6 text-center">
          <h2 className="text-[1.75rem] font-semibold leading-none text-[#AE2A3B] md:text-[2.1rem]">
            Sign Up
          </h2>
          <p className="mt-1 text-[0.85rem] font-semibold text-[#444040]">
            Hello! let’s join with us
          </p>

          <h3 className="mt-4 text-[1rem] font-semibold uppercase tracking-wide text-[#AE2A3B]">
            Create Account
          </h3>
        </div>

        <form className="mt-4 px-1">
          <div className="grid gap-3 md:grid-cols-2 md:gap-x-6 md:gap-y-4">
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                  Email
                </label>
                <div className="flex h-11 items-center rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError("");
                    }}
                    placeholder="Enter your email"
                    className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                  First name
                </label>
                <div className="flex h-11 items-center rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      setError("");
                    }}
                    placeholder="Enter first name"
                    className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                  Middle name
                </label>
                <div className="flex h-11 items-center rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                  <input
                    type="text"
                    value={middleName}
                    onChange={(e) => {
                      setMiddleName(e.target.value);
                      setError("");
                    }}
                    placeholder="Enter middle name"
                    className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                  Last name
                </label>
                <div className="flex h-11 items-center rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => {
                      setLastName(e.target.value);
                      setError("");
                    }}
                    placeholder="Enter last name"
                    className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                  Contact number
                </label>
                <div className="flex h-11 items-center rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                  <input
                    type="tel"
                    value={contactNumber}
                    onChange={(e) => {
                      setContactNumber(e.target.value);
                      setError("");
                    }}
                    placeholder="Enter contact number"
                    className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                  Address
                </label>
                <div className="flex h-11 items-center rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      setError("");
                    }}
                    placeholder="Enter address"
                    className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                  Sex
                </label>
                <div className="flex h-11 items-center rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                  <select
                    value={sex}
                    onChange={(e) => {
                      setSex(e.target.value);
                      setError("");
                    }}
                    className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none"
                  >
                    <option value="">Select sex</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                  Date of birth
                </label>
                <div className="flex h-11 items-center rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => {
                      setDateOfBirth(e.target.value);
                      setError("");
                    }}
                    className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 grid gap-3 md:grid-cols-2 md:gap-x-6">
            <div className="space-y-1.5">
              <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                Password
              </label>
              <div className="flex h-11 items-center gap-3 rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="Enter password"
                  className="min-w-0 flex-1 bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="flex shrink-0 items-center justify-center rounded p-1 text-[#8a3b40] transition-colors hover:text-[#AE2A3B]"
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

            <div className="space-y-1.5">
              <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                Confirm password
              </label>
              <div className="flex h-11 items-center gap-3 rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                <input
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="Confirm password"
                  className="min-w-0 flex-1 bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((value) => !value)}
                  aria-label={
                    showConfirm
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  className="flex shrink-0 items-center justify-center rounded p-1 text-[#8a3b40] transition-colors hover:text-[#AE2A3B]"
                >
                  {showConfirm ? (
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

          {/* Resend Verification */}
          {successMessage && (
            <div className="text-center text-sm font-semibold text-[#AE2A3B]">
              <span>Didn't get your verification email? </span>
              <button
                type="button"
                className="font-semibold text-[#6F5D5F] hover:text-[#AE2A3B] hover:underline disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                disabled={!email || resendCooldown > 0 || isResending}
                onClick={() => {
                  setError("");
                  setIsResending(true);
                  resendMutation.mutate();
                }}
              >
                {isResending
                  ? "Sending..."
                  : resendCooldown > 0
                    ? `Wait ${resendCooldown}s`
                    : "Tap here to resend it."}
              </button>
            </div>
          )}

          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="w-full max-w-[260px] rounded-full bg-[#FF667A] py-2 text-[0.85rem] font-semibold uppercase tracking-wide text-white shadow-[0_10px_0_rgba(0,0,0,0.08)] transition-transform hover:-translate-y-0.5"
            >
              {loading ? "Creating account..." : "Create account"}
            </button>
          </div>

          <p className="pt-3 text-center text-sm font-semibold text-[#6F5D5F]">
            Already have an account?{" "}
            <button
              type="button"
              onClick={onOpenLogin}
              className="font-semibold text-[#6F5D5F] hover:text-[#AE2A3B] hover:underline"
            >
              Sign in
            </button>
          </p>

          <div className="mt-4 h-px w-full bg-[#f3c9cc] sm:mt-2" />
        </form>
      </div>
    </div>
  );
}

export default PublicSignupModal;
