import { useEffect, useMemo, useRef, useState } from "react";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { getCookie, API_BASE } from "../../UserContext.jsx";
import user from "../../assets/user.png";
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

@media (prefers-reduced-motion:reduce){
  .hive-pop,.hive-fade,.hive-rise,.hive-float,.hive-pulse,.hive-shine,.hive-shake,.hive-spin{animation:none}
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

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

const EyeIcon = ({ open }) =>
  open ? (
    <svg {...iconProps} className="h-5 w-5">
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg {...iconProps} className="h-5 w-5">
      <path d="M3 3l18 18" />
      <path d="M9.88 9.88A3 3 0 0114.12 14.12" />
      <path d="M10.66 6.28A9 9 0 0121 12c-2.5 4-7 6-9 6-1.06 0-2.06-.18-3-.5" />
    </svg>
  );

/* Section title used to group the fields. */
function SectionTitle({ children, delay = 0 }) {
  return (
    <div
      className="hive-rise mb-3 flex items-center gap-3"
      style={{ animationDelay: `${delay}ms` }}
    >
      <span className="h-7 w-2 shrink-0 rounded-full bg-gradient-to-b from-[#EFAD32] to-[#B2200F]" />
      <h4 className="f-head text-xl text-[#481706]">{children}</h4>
      <span className="h-[3px] flex-1 rounded-full bg-gradient-to-r from-[#EFAD32]/70 to-transparent" />
    </div>
  );
}

/* One labelled field with a staggered entrance. */
function Field({ label, delay = 0, children }) {
  return (
    <div className="hive-rise" style={{ animationDelay: `${delay}ms` }}>
      <label className={LABEL}>{label}</label>
      {children}
    </div>
  );
}

/* Simple 4-step password strength (display only, no effect on validation). */
function getStrength(value) {
  let score = 0;

  if (value.length >= 8) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;

  return score;
}

const STRENGTH_LABELS = ["Too weak", "Weak", "Okay", "Good", "Strong"];
const STRENGTH_COLORS = [
  "bg-[#B2200F]",
  "bg-[#B2200F]",
  "bg-[#E28D26]",
  "bg-[#EFAD32]",
  "bg-[#1b7f46]",
];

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

  const strength = useMemo(() => getStrength(password), [password]);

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

  // LOCK PAGE SCROLL + CLOSE ON ESCAPE WHILE OPEN
  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;
  const passwordsDiffer =
    confirmPassword.length > 0 && password !== confirmPassword;

  return (
    <div
      className="f-body hive-fade fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#2D1005]/75 px-3 py-4 backdrop-blur-sm sm:items-center sm:py-6"
      onClick={onClose}
    >
      <style>{FONT_IMPORT}</style>
      <style>{MODAL_CSS}</style>

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signup-modal-title"
        className="hive-pop relative my-auto w-full max-w-[940px] overflow-hidden rounded-[30px] border-4 border-white bg-gradient-to-b from-[#FFF8E6] via-[#FFF4D6] to-[#EFD8A5] shadow-[0_12px_0_rgba(72,23,6,0.4),0_30px_60px_rgba(72,23,6,0.35)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* animated top stripe */}
        <span className="hive-shine absolute inset-x-0 top-0 h-2.5 bg-gradient-to-r from-[#481706] via-[#B2200F] to-[#EFAD32]" />

        {/* soft glow blobs */}
        <div className="pointer-events-none absolute -left-20 top-24 h-56 w-56 rounded-full bg-[#F7CA60]/50 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-24 h-56 w-56 rounded-full bg-[#CA571F]/20 blur-3xl" />

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close signup modal"
          className={`f-head absolute right-4 top-5 z-20 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] text-2xl leading-none text-white shadow-[0_4px_0_rgba(72,23,6,0.35)] hover:rotate-90 ${POP}`}
        >
          ×
        </button>

        <div className="relative px-5 pb-8 pt-9 sm:px-9">
          {/* Header */}
          <div className="text-center">
            <img
              src={logo}
              alt="HIVe Logo"
              className="hive-float mx-auto h-20 w-auto object-contain drop-shadow-lg sm:h-24"
            />

            <h2
              id="signup-modal-title"
              className="f-head hive-rise mt-1 text-4xl text-[#481706] sm:text-5xl"
              style={{ animationDelay: "80ms" }}
            >
              Sign Up
            </h2>

            <p
              className="hive-rise mt-1 text-base font-semibold text-[#5F2609]"
              style={{ animationDelay: "140ms" }}
            >
              Hello! Let’s join our community.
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
              Create Account
            </h3>

            {/* Profile picture */}
            <div
              className="hive-rise mt-5 flex flex-col items-center gap-2"
              style={{ animationDelay: "300ms" }}
            >
              <div
                className={`group relative h-28 w-28 rounded-full bg-gradient-to-br from-[#F7CA60] via-[#EFAD32] to-[#CA571F] p-[4px] shadow-[0_6px_0_rgba(72,23,6,0.3)] hover:rotate-3 ${POP}`}
              >
                <div className="relative h-full w-full overflow-hidden rounded-full border-2 border-white bg-[#EFD8A5]">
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
                    className="absolute inset-0 flex cursor-pointer items-center justify-center bg-[#481706]/45 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#B2200F] shadow-lg">
                      <svg {...iconProps} className="h-5 w-5" strokeWidth={2.2}>
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </span>
                  </label>
                </div>

                <span className="f-head absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] text-white shadow-[0_3px_0_rgba(72,23,6,0.35)]">
                  <svg {...iconProps} className="h-4 w-4">
                    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                    <circle cx="12" cy="13" r="3.5" />
                  </svg>
                </span>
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
                className="f-head cursor-pointer text-base text-[#B2200F] transition-all duration-300 hover:scale-105 hover:text-[#481706] hover:underline"
              >
                {profilePicture ? "Change profile image" : "Add profile image"}
              </label>
            </div>
          </div>

          {/* Validation errors */}
          {validationErrors.length > 0 && (
            <div
              key={validationErrors.join("|")}
              role="alert"
              className="hive-shake mt-5 rounded-2xl border-2 border-[#B2200F]/40 bg-white p-4 shadow-[0_4px_0_rgba(178,32,15,0.15)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="f-head text-lg text-[#B2200F]">
                    Please check the following:
                  </p>

                  <ul className="mt-2 space-y-1">
                    {validationErrors.map((message) => (
                      <li
                        key={message}
                        className="flex gap-2 text-sm font-medium text-[#5F2609]"
                      >
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gradient-to-br from-[#EFAD32] to-[#B2200F]" />
                        {message}
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => setValidationErrors([])}
                  aria-label="Dismiss validation errors"
                  className="text-2xl leading-none text-[#5F2609] transition-all duration-300 hover:rotate-90 hover:text-[#B2200F]"
                >
                  ×
                </button>
              </div>
            </div>
          )}

          <form className="mt-7" onSubmit={handleSubmit} noValidate>
            <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
              {/* LEFT COLUMN */}
              <div>
                <SectionTitle delay={340}>About you</SectionTitle>

                <div className="space-y-4">
                  <Field label="First name" delay={380}>
                    <div className={FIELD_WRAP}>
                      <input
                        type="text"
                        value={firstName}
                        onChange={(e) => {
                          setFirstName(e.target.value);
                          setError("");
                        }}
                        placeholder="Enter first name"
                        autoComplete="given-name"
                        className={FIELD_INPUT}
                      />
                    </div>
                  </Field>

                  <Field label="Middle name (optional)" delay={420}>
                    <div className={FIELD_WRAP}>
                      <input
                        type="text"
                        value={middleName}
                        onChange={(e) => {
                          setMiddleName(e.target.value);
                          setError("");
                        }}
                        placeholder="Enter middle name"
                        autoComplete="additional-name"
                        className={FIELD_INPUT}
                      />
                    </div>
                  </Field>

                  <Field label="Last name" delay={460}>
                    <div className={FIELD_WRAP}>
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => {
                          setLastName(e.target.value);
                          setError("");
                        }}
                        placeholder="Enter last name"
                        autoComplete="family-name"
                        className={FIELD_INPUT}
                      />
                    </div>
                  </Field>

                  <Field label="Sex" delay={500}>
                    <div className={FIELD_WRAP}>
                      <select
                        value={sex}
                        onChange={(e) => {
                          setSex(e.target.value);
                          setError("");
                        }}
                        className={`${FIELD_INPUT} cursor-pointer`}
                      >
                        <option value="">Select sex</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </Field>

                  <Field label="Date of birth" delay={540}>
                    <div className={FIELD_WRAP}>
                      <input
                        type="date"
                        value={dateOfBirth}
                        onChange={(e) => {
                          setDateOfBirth(e.target.value);
                          setError("");
                        }}
                        autoComplete="bday"
                        className={FIELD_INPUT}
                      />
                    </div>
                  </Field>
                </div>
              </div>

              {/* RIGHT COLUMN */}
              <div className="flex flex-col">
                <SectionTitle delay={340}>Contact details</SectionTitle>

                <div className="space-y-4">
                  <Field label="Email" delay={380}>
                    <div className={FIELD_WRAP}>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setError("");
                        }}
                        placeholder="hive@example.com"
                        autoComplete="email"
                        className={FIELD_INPUT}
                      />
                    </div>
                  </Field>

                  <Field label="Contact number" delay={420}>
                    <div className={FIELD_WRAP}>
                      <input
                        type="tel"
                        value={contactNumber}
                        onChange={(e) => {
                          setContactNumber(e.target.value);
                          setError("");
                        }}
                        placeholder="09XXXXXXXXX"
                        autoComplete="tel"
                        className={FIELD_INPUT}
                      />
                    </div>
                  </Field>

                  <Field label="Address" delay={460}>
                    <div className={FIELD_WRAP}>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => {
                          setAddress(e.target.value);
                          setError("");
                        }}
                        placeholder="Enter address"
                        autoComplete="street-address"
                        className={FIELD_INPUT}
                      />
                    </div>
                  </Field>
                </div>

                {/* SECURITY */}
                <div className="mt-6">
                  <SectionTitle delay={500}>Secure your account</SectionTitle>

                  <div className="space-y-4">
                    <Field label="Password" delay={540}>
                      <div className={FIELD_WRAP}>
                        <input
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            setError("");
                          }}
                          placeholder="Enter password"
                          autoComplete="new-password"
                          className={FIELD_INPUT}
                        />

                        <button
                          type="button"
                          onClick={() => setShowPassword((value) => !value)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="shrink-0 rounded-full p-1 text-[#5F2609] transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-125 hover:text-[#B2200F] active:scale-90"
                        >
                          <EyeIcon open={showPassword} />
                        </button>
                      </div>

                      {/* strength meter */}
                      {password && (
                        <div className="hive-pop mt-2 px-2">
                          <div className="flex gap-1.5">
                            {[1, 2, 3, 4].map((bar) => (
                              <span
                                key={bar}
                                className={`h-2 flex-1 rounded-full transition-all duration-500 ${
                                  strength >= bar
                                    ? STRENGTH_COLORS[strength]
                                    : "bg-[#EFD8A5]"
                                }`}
                              />
                            ))}
                          </div>
                          <p className="mt-1 text-xs font-bold text-[#5F2609]">
                            Strength: {STRENGTH_LABELS[strength]}
                          </p>
                        </div>
                      )}
                    </Field>

                    <Field label="Confirm password" delay={580}>
                      <div className={FIELD_WRAP}>
                        <input
                          type={showConfirm ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            setError("");
                          }}
                          placeholder="Re-enter password"
                          autoComplete="new-password"
                          className={FIELD_INPUT}
                        />

                        <button
                          type="button"
                          onClick={() => setShowConfirm((value) => !value)}
                          aria-label={
                            showConfirm
                              ? "Hide confirm password"
                              : "Show confirm password"
                          }
                          className="shrink-0 rounded-full p-1 text-[#5F2609] transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-125 hover:text-[#B2200F] active:scale-90"
                        >
                          <EyeIcon open={showConfirm} />
                        </button>
                      </div>

                      {passwordsMatch && (
                        <p className="hive-pop mt-1 pl-3 text-xs font-bold text-[#1b7f46]">
                          ✓ Passwords match
                        </p>
                      )}

                      {passwordsDiffer && (
                        <p className="hive-pop mt-1 pl-3 text-xs font-bold text-[#B2200F]">
                          Passwords do not match yet
                        </p>
                      )}
                    </Field>
                  </div>
                </div>
              </div>
            </div>

            {/* ERROR MESSAGE */}
            {error && (
              <div
                key={error}
                role="alert"
                className="hive-shake mt-6 flex items-start gap-2 rounded-2xl border-2 border-[#B2200F]/40 bg-white px-4 py-3 text-sm font-semibold text-[#B2200F] shadow-[0_4px_0_rgba(178,32,15,0.15)]"
              >
                <svg {...iconProps} className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2}>
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 8v5M12 16h.01" />
                </svg>
                <span className="min-w-0 break-words">{error}</span>
              </div>
            )}

            {/* SUCCESS MESSAGE */}
            {successMessage && (
              <div
                className="hive-pop mt-6 flex items-start gap-3 rounded-2xl border-2 border-[#1b7f46]/40 bg-white px-4 py-3 shadow-[0_4px_0_rgba(27,127,70,0.18)]"
                role="status"
                aria-live="polite"
              >
                <svg
                  {...iconProps}
                  className="mt-0.5 h-6 w-6 shrink-0 text-[#1b7f46]"
                  strokeWidth={2.2}
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="m8 12.5 2.8 2.8L16 9.5" />
                </svg>
                <p className="min-w-0 break-words text-sm font-semibold text-[#5F2609]">
                  {successMessage}
                </p>
              </div>
            )}

            {/* RESEND VERIFICATION */}
            {successMessage && (
              <div className="mt-3 text-center text-sm font-semibold text-[#5F2609]">
                <span>Didn't get your verification email? </span>

                <button
                  type="button"
                  className="font-bold text-[#B2200F] transition-all duration-300 hover:text-[#481706] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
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
            <div className="mt-7 flex justify-center">
              <button
                type="submit"
                disabled={loading}
                className={`f-head flex w-full max-w-[340px] items-center justify-center gap-3 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] py-3 text-xl uppercase tracking-wide text-white shadow-[0_6px_0_rgba(72,23,6,0.45)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100 ${POP}`}
              >
                {loading && (
                  <span
                    className="hive-spin h-5 w-5 rounded-full border-2 border-white/40 border-t-white"
                    aria-hidden="true"
                  />
                )}
                {loading ? "Creating account..." : "Create Account"}
              </button>
            </div>

            {/* LOGIN LINK */}
            <p className="pt-6 text-center text-base font-semibold text-[#5F2609]">
              Already have an account?{" "}
              <button
                type="button"
                onClick={onOpenLogin}
                className="f-head inline-block text-lg text-[#B2200F] transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-110 hover:text-[#481706] hover:underline active:scale-95"
              >
                Sign in
              </button>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

export default PublicSignupModal;
