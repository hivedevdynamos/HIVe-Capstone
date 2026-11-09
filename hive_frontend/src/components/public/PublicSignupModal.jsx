
import { useEffect, useRef, useState } from "react";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { getCookie, API_BASE } from "../../UserContext.jsx";
import user from "../../assets/user.png";
import logo from "../../assets/new_logo.png";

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

  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => {
        setResendCooldown((value) => value - 1);
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const mutation = useMutation({
    mutationFn: async () => {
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

      return await axios.post(
        `${API_BASE}/auth_system/signup_community/`,
        formData,
        {
          headers: { "X-CSRFToken": getCookie("csrftoken") },
          withCredentials: true,
        }
      );
    },

    onSuccess: (resp) => {
      if (resp.data?.success) {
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

    onError: (err) => {
      if (err.response) {
        setError(err.response.data.message || "Signup failed. Please try again.");
      } else if (err.request) {
        setError("Network error. Please check your connection.");
      } else {
        setError(err.message || "An error occurred. Please try again.");
      }
    },

    onSettled: () => {
      setLoading(false);
    },
  });

  const resendMutation = useMutation({
    mutationFn: async () => {
      if (!executeRecaptcha) {
        throw new Error("reCAPTCHA not loaded. Please refresh the page.");
      }

      const recaptchaToken = await executeRecaptcha("resend_verification");

      return await axios.post(
        `${API_BASE}/auth_system/resend_verification/`,
        { email, recaptcha_token: recaptchaToken },
        {
          headers: { "X-CSRFToken": getCookie("csrftoken") },
          withCredentials: true,
        }
      );
    },

    onSuccess: (r) => {
      if (r.data?.success) {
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
        setError(e.response.data.message || "Failed to resend verification.");
      } else if (e.request) {
        setError("Network error. Please check your connection.");
      } else {
        setError(e.message || "An error occurred. Please try again.");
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

    if (!firstName.trim()) errors.push("First name is required");
    if (!lastName.trim()) errors.push("Last name is required");
    if (!contactNumber) errors.push("Contact number is required");
    if (!address.trim()) errors.push("Address is required");
    if (!sex) errors.push("Sex is required");
    if (!dateOfBirth) errors.push("Date of birth is required");
    if (!password) errors.push("Password is required");

    if (password && password.length < 8) {
      errors.push("Password must be at least 8 characters long");
    }

    if (password && password !== confirmPassword) {
      errors.push("Passwords do not match");
    }

    const cleanedMiddleName = middleName.trim().replace(".", "");

    if (cleanedMiddleName.length > 0 && cleanedMiddleName.length < 2) {
      errors.push("Please enter your full middle name, not just a middle initial.");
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
      setEmail("");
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
      setShowPassword(false);
      setShowConfirm(false);
      setResendCooldown(0);
    }
  }, [open]);

  if (!open) return null;

  const inputClass =
    "w-full bg-transparent text-sm font-medium text-[#481706] outline-none placeholder:text-[#5F2609]/50";

  const fieldClass =
    "flex h-11 items-center rounded-xl border border-[#E28D26]/60 bg-[#EFD8A5]/35 px-4 transition focus-within:border-[#B2200F] focus-within:ring-2 focus-within:ring-[#EFAD32]/30";

  const labelClass = "block text-xs font-bold text-[#5F2609]";

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#481706]/65 px-3 py-4 backdrop-blur-sm sm:items-center sm:py-6"
      onClick={onClose}
    >
      <div
        className="relative my-auto w-full max-w-[920px] max-h-[calc(100vh-2rem)] overflow-y-auto rounded-2xl border border-[#EFAD32]/50 bg-[#FFFCF5] shadow-[0_24px_70px_rgba(72,23,6,0.3)] sm:rounded-[26px]"
        style={{ fontFamily: "Poppins, sans-serif" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Decorative top accent */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#481706] via-[#B2200F] to-[#EFAD32]" />

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close signup modal"
          className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-[#EFD8A5] bg-white text-xl text-[#5F2609] transition hover:border-[#B2200F] hover:bg-[#EFD8A5]/40 hover:text-[#B2200F]"
        >
          ×
        </button>

        {/* Header */}
        <div className="px-4 pt-6 text-center sm:px-8">
          <img
            src={logo}
            alt="HIVe Logo"
            className="mx-auto h-16 w-auto object-contain sm:h-20"
          />

          <h2 className="mt-2 text-3xl font-extrabold leading-tight text-[#481706] sm:text-[2.1rem]">
            Sign Up
          </h2>

          <p className="mt-1 text-sm font-medium text-[#5F2609]/75">
            Hello! Let’s join our community.
          </p>

          <div className="mx-auto mt-4 h-1 w-16 rounded-full bg-gradient-to-r from-[#B2200F] to-[#EFAD32]" />

          <h3 className="mt-4 text-sm font-extrabold uppercase tracking-[0.15em] text-[#B2200F]">
            Create Account
          </h3>

          {/* Profile picture */}
          <div className="mt-5 flex flex-col items-center gap-2">
            <div className="relative h-24 w-24 overflow-hidden rounded-full border-[3px] border-[#EFAD32] bg-[#EFD8A5]/60 shadow-md">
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
                  className="h-full w-full object-contain p-5"
                />
              )}

              <label
                htmlFor="profile-picture-input"
                className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-full bg-[#481706]/30 opacity-0 transition hover:opacity-100"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFFCF5] text-[#B2200F] shadow">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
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
              className="cursor-pointer text-xs font-bold text-[#5F2609] transition hover:text-[#B2200F]"
            >
              Add profile image
            </label>
          </div>
        </div>

        {/* Validation errors */}
        {validationErrors.length > 0 && (
          <div className="mx-4 mt-4 rounded-xl border border-[#B2200F]/30 bg-[#B2200F]/5 p-4 sm:mx-8">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[#B2200F]">
                  Please check the following:
                </p>

                <ul className="mt-2 space-y-1">
                  {validationErrors.map((message) => (
                    <li key={message} className="flex gap-2 text-xs text-[#5F2609]">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#CA571F]" />
                      {message}
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => setValidationErrors([])}
                aria-label="Dismiss validation errors"
                className="text-lg leading-none text-[#5F2609] hover:text-[#B2200F]"
              >
                ×
              </button>
            </div>
          </div>
        )}

        <form
          className="mt-5 px-4 pb-6 sm:px-8"
          onSubmit={handleSubmit}
        >
          <div className="grid gap-4 md:grid-cols-2 md:gap-x-8">
            {/* LEFT COLUMN */}
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className={labelClass}>Email</label>
                <div className={fieldClass}>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError("");
                    }}
                    placeholder="hive@example.com"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelClass}>First name</label>
                <div className={fieldClass}>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      setError("");
                    }}
                    placeholder="Enter first name"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelClass}>Middle name (optional)</label>
                <div className={fieldClass}>
                  <input
                    type="text"
                    value={middleName}
                    onChange={(e) => {
                      setMiddleName(e.target.value);
                      setError("");
                    }}
                    placeholder="Enter middle name"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelClass}>Last name</label>
                <div className={fieldClass}>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => {
                      setLastName(e.target.value);
                      setError("");
                    }}
                    placeholder="Enter last name"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN */}
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className={labelClass}>Contact number</label>
                <div className={fieldClass}>
                  <input
                    type="tel"
                    value={contactNumber}
                    onChange={(e) => {
                      setContactNumber(e.target.value);
                      setError("");
                    }}
                    placeholder="09XXXXXXXXX"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelClass}>Address</label>
                <div className={fieldClass}>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      setError("");
                    }}
                    placeholder="Enter address"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelClass}>Sex</label>
                <div className={fieldClass}>
                  <select
                    value={sex}
                    onChange={(e) => {
                      setSex(e.target.value);
                      setError("");
                    }}
                    className={inputClass}
                  >
                    <option value="">Select sex</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelClass}>Date of birth</label>
                <div className={fieldClass}>
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => {
                      setDateOfBirth(e.target.value);
                      setError("");
                    }}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* PASSWORD FIELDS */}
          <div className="mt-4 grid gap-4 md:grid-cols-2 md:gap-x-8">
            <div className="space-y-1.5">
              <label className={labelClass}>Password</label>

              <div className={fieldClass + " gap-3"}>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="Enter password"
                  className={inputClass}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="shrink-0 text-[#5F2609] transition hover:text-[#B2200F]"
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
              <label className={labelClass}>Confirm password</label>

              <div className={fieldClass + " gap-3"}>
                <input
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="Re-enter password"
                  className={inputClass}
                />

                <button
                  type="button"
                  onClick={() => setShowConfirm((value) => !value)}
                  aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                  className="shrink-0 text-[#5F2609] transition hover:text-[#B2200F]"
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

          {/* ERROR MESSAGE */}
          {error && (
            <div
              className="mt-4 rounded-xl border border-[#B2200F]/20 bg-[#B2200F]/5 p-3 text-center text-sm font-medium text-[#B2200F]"
              role="alert"
            >
              {error}
            </div>
          )}

          {/* SUCCESS MESSAGE */}
          {successMessage && (
            <div
              className="mt-4 rounded-xl border border-[#CA571F]/30 bg-[#F7CA60]/20 p-3 text-center text-sm font-semibold text-[#5F2609]"
              role="status"
              aria-live="polite"
            >
              {successMessage}
            </div>
          )}

          {/* RESEND VERIFICATION */}
          {successMessage && (
            <div className="mt-3 text-center text-sm font-medium text-[#5F2609]">
              <span>Didn't get your verification email? </span>

              <button
                type="button"
                className="font-bold text-[#B2200F] transition hover:text-[#481706] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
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

          {/* CREATE ACCOUNT BUTTON */}
          <div className="mt-6 flex justify-center">
            <button
              type="submit"
              disabled={loading}
              className="w-full max-w-[280px] rounded-full bg-gradient-to-r from-[#B2200F] to-[#CA571F] py-3 text-sm font-extrabold uppercase tracking-wider text-white shadow-[0_5px_0_#5F2609] transition hover:-translate-y-0.5 hover:shadow-[0_7px_0_#5F2609] active:translate-y-1 active:shadow-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </div>

          {/* LOGIN LINK */}
          <p className="pt-5 text-center text-sm font-medium text-[#5F2609]">
            Already have an account?{" "}
            <button
              type="button"
              onClick={onOpenLogin}
              className="font-extrabold text-[#B2200F] transition hover:text-[#481706] hover:underline"
            >
              Sign in
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}

export default PublicSignupModal;
