import { useEffect, useRef, useState } from "react";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { getCookie, API_BASE } from "../../UserContext.jsx";
import user from "../../assets/user.png";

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
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState(null);
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [validationErrors, setValidationErrors] = useState([]);
  const [successMessage, setSuccessMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    return () => {
      if (profilePicturePreview) {
        URL.revokeObjectURL(profilePicturePreview);
      }
    };
  }, [profilePicturePreview]);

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

      const formData = new FormData();

      formData.append("email", email);
      formData.append("first_name", firstName);
      formData.append("middle_name", middleName);
      formData.append("last_name", lastName);
      formData.append("phone", contactNumber);
      formData.append("address", address);
      formData.append("sex", sex);
      formData.append("dob", dateOfBirth);
      formData.append("password", password);
      formData.append("recaptcha_token", recaptchaToken);

      if (profilePicture) {
        formData.append("profile_picture", profilePicture);
      }

      const resp = await axios.post(
        `${API_BASE}/auth_system/signup_community/`,
        formData,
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
        setProfilePicture(null);
        setProfilePicturePreview(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = null;
        }
        setError("");
        setValidationErrors([]);
      } else {
        setError(resp?.data?.message || "Unexpected response from server.");
      }
    },
    // Backend returned an error response
    onError: (err) => {
      if (err.response) {
        const data = err.response.data;
        setError(data.message || "Signup failed. Please try again.");
      } else if (err.request && !err.response) {
        setError("Network error. Please check your connection.");
      } else {
        setError("An error occurred. Please try again.");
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
        setValidationErrors([]);
      } else {
        setError(r.data.message || "Failed to resend verification.");
      }
    },
    onError: (e) => {
      if (e.response) {
        const data = e.response.data;
        setError(data.message || "Failed to resend verification.");
      } else if (e.request && !e.response) {
        setError("Network error. Please check your connection.");
      } else {
        setError("An error occurred. Please try again.");
      }
    },
    onSettled: () => {
      setIsResending(false);
    },
  });

  const handleProfilePictureChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setProfilePicture(file);

    if (file.type.startsWith("image/")) {
      setProfilePicturePreview(URL.createObjectURL(file));
    } else {
      setProfilePicturePreview(null);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    const errors = [];

    if (!email) {
      errors.push("Email is required");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push("Please enter a valid email address.");
    }
    if (!firstName) errors.push("First name is required");
    if (!lastName) errors.push("Last name is required");
    if (!contactNumber) errors.push("Contact number is required");
    if (!address) errors.push("Address is required");
    if (!sex) errors.push("Sex is required");
    if (!dateOfBirth) errors.push("Date of birth is required");
    if (!password) errors.push("Password is required");
    if (password && password.length < 8) {
      errors.push("Password must be at least 8 characters long");
    }
    if (password && confirmPassword && password !== confirmPassword) {
      errors.push("Passwords do not match");
    }
    const cleanedMiddleName = middleName.trim().replace(".", "");
    if (cleanedMiddleName.length > 0 && cleanedMiddleName.length < 2) {
      errors.push(
        "Please enter your full middle name, not just a middle initial.",
      );
    }
    if (contactNumber && !/^\d{11}$/.test(contactNumber)) {
      errors.push("Contact number must be 11 digits long");
    }

    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    setValidationErrors([]);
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
      setProfilePicture(null);
      setProfilePicturePreview(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = null;
      }
      setError("");
      setValidationErrors([]);
      setSuccessMessage("");
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 px-4 py-4 backdrop-blur-sm sm:items-center sm:py-6"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[920px] max-h-[calc(100vh-3.5rem)] rounded-[20px] sm:rounded-[30px] border border-[#ff7f86] bg-[#fffafa] px-4 py-4 shadow-[0_24px_60px_rgba(229,36,36,0.08)] sm:px-6 md:px-8 overflow-auto"
        style={{ fontFamily: "Poppins, sans-serif" }}
        onClick={(e) => e.stopPropagation()}
      >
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

          <div className="mt-6 flex flex-col items-center gap-3">
            <div className="relative h-28 w-28 rounded-full bg-[#f3d3d3] overflow-hidden border border-[#efe6e7]">
              {profilePicturePreview ? (
                <img
                  src={profilePicturePreview}
                  alt="Profile preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <img
                  src={user}
                  alt="User avatar"
                  className="h-full w-full object-contain p-6"
                />
              )}
              <label
                htmlFor="profile-picture-input"
                className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-full bg-black/10 transition-opacity md:opacity-0 hover:opacity-100"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-[#8A1B1B] shadow-sm">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    className="h-6 w-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </label>
            </div>
            <input
              id="profile-picture-input"
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleProfilePictureChange}
              className="sr-only"
            />
            <label
              htmlFor="profile-picture-input"
              className="mt-2 text-sm font-semibold text-[#6F5D5F] cursor-pointer text-center block mx-auto"
            >
              Add profile image
            </label>
          </div>
        </div>

        {validationErrors.length > 0 && (
          <div className="fixed right-4 top-4 z-[60] w-[min(92vw,360px)] rounded-2xl border border-[#f1b5bb] bg-white p-4 shadow-[0_18px_45px_rgba(229,36,36,0.18)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#AE2A3B]">
                  There are a few issues that need attention
                </p>
                <ul className="mt-2 space-y-1 text-sm text-[#6F5D5F]">
                  {validationErrors.map((message) => (
                    <li key={message} className="flex gap-2">
                      <span className="mt-[0.35rem] h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF667A]" />
                      <span>{message}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => setValidationErrors([])}
                aria-label="Dismiss validation errors"
                className="text-lg leading-none text-[#8a3b40] transition-colors hover:text-[#AE2A3B]"
              >
                ×
              </button>
            </div>
          </div>
        )}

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
                    placeholder="hive@example.com"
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
                  Middle name (optional)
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
                    placeholder="09XXXXXXXXX"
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
                  placeholder="Re-enter password"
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

          {/* removed stray separator line */}
        </form>
      </div>
    </div>
  );
}

export default PublicSignupModal;
