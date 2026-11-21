import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { getCookie, API_BASE } from "../../UserContext.jsx";
import axios from "axios";
import { useMutation } from "@tanstack/react-query";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import logo from "../../assets/new_logo.png";
import adminApproval from "../../assets/admin-approval.png";
import emailVerification from "../../assets/email-verification.png";
import success from "../../assets/success.png";
import user from "../../assets/user.png";
import learnVirus from "../../assets/learn-virus.png";

/*
  CLINIC PALETTE
  #FF3D3D bright red   #1A1A1A near black   #FFE4E1 soft pink
  #B22222 dark red     #E0E0E0 light grey

  FONT: Poppins (professional)
*/

const ALLOWED_PROOF_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".pdf", ".doc", ".docx"];
const MAX_PROOF_SIZE = 20 * 1024 * 1024; // same 20MB limit as the backend

const isAllowedProof = (file) =>
  ALLOWED_PROOF_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext));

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
const POP_SOFT =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-[1.02] active:scale-[0.99]";

const INPUT =
  "h-12 w-full rounded-full border-2 border-[#E0E0E0] bg-white px-5 text-sm font-medium text-[#1A1A1A] outline-none transition-all duration-300 placeholder:font-normal placeholder:text-[#1A1A1A]/40 hover:border-[#FF3D3D]/60 focus:border-[#B22222] focus:shadow-[0_0_0_4px_rgba(255,61,61,0.2)]";

const virusDecorations = [
  { top: "3%", left: "4%", size: "3.5rem", rotate: "-8deg", opacity: 0.5 },
  { top: "14%", left: "2%", size: "2.5rem", rotate: "12deg", opacity: 0.4 },
  { top: "28%", left: "6%", size: "4rem", rotate: "-4deg", opacity: 0.5 },
  { top: "42%", left: "2%", size: "2.75rem", rotate: "16deg", opacity: 0.4 },
  { top: "56%", left: "5%", size: "3.25rem", rotate: "-14deg", opacity: 0.5 },
  { top: "70%", left: "3%", size: "2.5rem", rotate: "10deg", opacity: 0.4 },
  { top: "84%", left: "6%", size: "3.5rem", rotate: "-6deg", opacity: 0.5 },
  { top: "95%", left: "18%", size: "2.25rem", rotate: "14deg", opacity: 0.35 },
  { top: "2%", left: "30%", size: "2rem", rotate: "-12deg", opacity: 0.3 },
  { top: "1%", right: "28%", size: "2.25rem", rotate: "8deg", opacity: 0.3 },
  { top: "4%", right: "4%", size: "3.5rem", rotate: "10deg", opacity: 0.5 },
  { top: "17%", right: "2%", size: "2.75rem", rotate: "-6deg", opacity: 0.4 },
  { top: "31%", right: "5%", size: "4rem", rotate: "-14deg", opacity: 0.5 },
  { top: "45%", right: "2%", size: "3rem", rotate: "18deg", opacity: 0.4 },
  { top: "59%", right: "6%", size: "2.5rem", rotate: "-10deg", opacity: 0.45 },
  { top: "73%", right: "3%", size: "3.5rem", rotate: "12deg", opacity: 0.5 },
  { top: "87%", right: "5%", size: "2.75rem", rotate: "-8deg", opacity: 0.4 },
  { top: "96%", right: "20%", size: "2.25rem", rotate: "16deg", opacity: 0.35 },
];

const steps = [
  {
    img: adminApproval,
    alt: "Admin approval",
    title: "Admin Approval",
    text: "Wait for the administrator to approve your clinic account via email.",
  },
  {
    img: emailVerification,
    alt: "Email verification",
    title: "Email Verification",
    text: "Verify your clinic email address sent to your inbox.",
  },
  {
    img: success,
    alt: "Success",
    title: "Success",
    text: "Success — you can now log in using your registered clinic account",
  },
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

const PlusIcon = ({ className = "h-5 w-5" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M12 5v14M5 12h14" />
  </svg>
);

const FileIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    className="mx-auto mb-1 h-6 w-6 text-[#B22222]"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
    <path d="M14 2v6h6" />
  </svg>
);

function Field({ label, htmlFor, children }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="f-label block text-sm text-[#B22222]">
        {label}
      </label>
      {children}
    </div>
  );
}

function PasswordField({
  id,
  label,
  placeholder,
  value,
  onChange,
  visible,
  onToggle,
}) {
  return (
    <Field label={label} htmlFor={id}>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          className={`${INPUT} pr-14`}
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[#1A1A1A]/60 transition-all duration-300 hover:scale-110 hover:text-[#B22222]"
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
        >
          {visible ? <EyeIcon /> : <EyeOffIcon />}
        </button>
      </div>
    </Field>
  );
}

function ClinicSignup() {
  const navigate = useNavigate();
  const { executeRecaptcha } = useGoogleReCaptcha();

  useEffect(() => {
    document.title = "Clinic Sign-up | HIVe";
  }, []);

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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [validationErrors, setValidationErrors] = useState([]);
  const [successMessage, setSuccessMessage] = useState("");
  const [proofFiles, setProofFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  const profileInputRef = useRef(null);
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState(null);

  // Keep the latest previews in refs so they are only revoked on unmount.
  const proofFilesRef = useRef([]);
  const profilePreviewRef = useRef(null);

  useEffect(() => {
    proofFilesRef.current = proofFiles;
  }, [proofFiles]);

  useEffect(() => {
    profilePreviewRef.current = profilePicturePreview;
  }, [profilePicturePreview]);

  useEffect(() => {
    return () => {
      proofFilesRef.current.forEach((f) => {
        if (f.preview) URL.revokeObjectURL(f.preview);
      });
      if (profilePreviewRef.current) {
        URL.revokeObjectURL(profilePreviewRef.current);
      }
    };
  }, []);

  const handleProfilePictureChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfilePicture(file);
    if (profilePicturePreview) URL.revokeObjectURL(profilePicturePreview);
    if (file.type.startsWith("image/")) {
      setProfilePicturePreview(URL.createObjectURL(file));
    } else {
      setProfilePicturePreview(null);
    }
    e.target.value = null;
  };

  const addFiles = (files) => {
    if (files.length === 0) return;

    const accepted = files.filter((f) => isAllowedProof(f) && f.size <= MAX_PROOF_SIZE);
    const rejected = files.filter((f) => !isAllowedProof(f) || f.size > MAX_PROOF_SIZE);

    if (rejected.length > 0) {
      setValidationErrors([
        `Not added (unsupported type or over 20MB): ${rejected.map((f) => f.name).join(", ")}. Allowed: JPG, PNG, WEBP, PDF, DOC, DOCX.`,
      ]);
    }
    if (accepted.length === 0) return;

    const mapped = accepted.map((file, idx) => ({
      id: Date.now() + idx,
      file,
      preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
    }));
    setProofFiles((prev) => [...prev, ...mapped]);
  };

  const handleFileChange = (e) => {
    addFiles(Array.from(e.target.files || []));
    e.target.value = null;
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    addFiles(Array.from(e.dataTransfer?.files || []));
  };

  const removeFile = (id) => {
    setProofFiles((prev) => {
      const found = prev.find((p) => p.id === id);
      if (found && found.preview) URL.revokeObjectURL(found.preview);
      return prev.filter((p) => p.id !== id);
    });
  };

  const mutation = useMutation({
    mutationFn: async () => {
      // Get reCAPTCHA token
      if (!executeRecaptcha) {
        throw new Error("reCAPTCHA not loaded. Please refresh the page.");
      }

      const recaptchaToken = await executeRecaptcha("register_clinic");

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
      proofFiles.forEach((fileEntry) => {
        formData.append("proof_files", fileEntry.file);
      });

      const resp = await axios.post(
        `${API_BASE}/auth_system/register_clinic/`,
        formData,
        {
          headers: {
            "X-CSRFToken": getCookie("csrftoken"),
          },
          withCredentials: true,
        },
      );
      return resp;
    },
    // Backend returned success
    onSuccess: (resp) => {
      if (resp.data && resp.data.success) {
        setSuccessMessage(resp.data.message);
        setProofFiles([]);
        setProfilePicture(null);
        setProfilePicturePreview(null);
        if (profileInputRef.current) profileInputRef.current.value = null;
        setPassword("");
        setConfirmPassword("");
        setShowPassword(false);
        setShowConfirmPassword(false);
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
        setError(data.message || "Register failed. Please try again.");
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");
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
    if (proofFiles.length === 0) {
      errors.push("Please attach at least 1-3 proof document.");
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

  return (
    <div className="f-body relative min-h-screen w-full overflow-hidden bg-gradient-to-br from-[#1A1A1A] via-[#3a0d0d] to-[#B22222] px-4 py-10 text-[#1A1A1A]">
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
            animationDuration: `${6 + (i % 4)}s`,
          }}
        />
      ))}

      {/* VALIDATION TOAST */}
      {validationErrors.length > 0 && (
        <div
          role="alert"
          className="hive-rise fixed right-4 top-4 z-[60] w-[min(92vw,380px)] rounded-2xl border-4 border-white bg-gradient-to-br from-white to-[#FFE4E1] p-4 shadow-[0_8px_0_rgba(0,0,0,0.5)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="f-head text-base text-[#B22222]">
                A few things need attention
              </p>
              <ul className="mt-2 space-y-1 text-sm font-medium text-[#1A1A1A]">
                {validationErrors.map((message) => (
                  <li key={message} className="flex gap-2">
                    <span className="mt-[0.4rem] h-2 w-2 shrink-0 rounded-full bg-gradient-to-br from-[#FF3D3D] to-[#B22222]" />
                    <span>{message}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => setValidationErrors([])}
              aria-label="Dismiss validation errors"
              className="text-2xl leading-none text-[#1A1A1A]/60 transition-all duration-300 hover:scale-125 hover:text-[#B22222]"
            >
              ×
            </button>
          </div>
        </div>
      )}

      <div className="relative z-10 mx-auto w-full max-w-[920px]">
        <div className="hive-pop relative overflow-hidden rounded-[28px] border-4 border-white bg-gradient-to-br from-white via-[#FFF3F1] to-[#FFE4E1] px-6 pb-9 pt-12 shadow-[0_10px_0_rgba(0,0,0,0.55)] sm:px-10">
          <span className="hive-shine absolute inset-x-0 top-0 h-2.5 bg-gradient-to-r from-[#1A1A1A] via-[#B22222] to-[#FF3D3D]" />

          {/* HEADER */}
          <div className="mb-8 text-center">
            <div className="mb-4 flex justify-center">
              <img
                src={logo}
                alt="HIVe Logo"
                className="h-14 w-auto object-contain"
              />
            </div>

            {/* Profile picture */}
            <div className="flex flex-col items-center gap-2">
              <div className="group relative">
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-[#FF3D3D] to-[#B22222] opacity-40 blur-xl" />
                <div
                  className={`relative h-28 w-28 overflow-hidden rounded-full border-4 border-white bg-[#E0E0E0] shadow-[0_6px_0_rgba(0,0,0,0.35)] ${POP_SOFT}`}
                >
                  <img
                    src={profilePicturePreview || user}
                    alt={profilePicturePreview ? "Profile preview" : "User avatar"}
                    className={
                      profilePicturePreview
                        ? "h-full w-full object-cover"
                        : "h-full w-full object-contain p-6"
                    }
                  />
                  <label
                    htmlFor="clinic-profile-picture-input"
                    className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-full bg-[#1A1A1A]/55 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#B22222] shadow-md">
                      <PlusIcon />
                    </span>
                  </label>
                </div>
              </div>
              <input
                id="clinic-profile-picture-input"
                ref={profileInputRef}
                type="file"
                accept="image/jpeg,image/png"
                onChange={handleProfilePictureChange}
                className="sr-only"
              />
              <label
                htmlFor="clinic-profile-picture-input"
                className="f-label cursor-pointer text-sm text-[#B22222] transition-colors duration-300 hover:text-[#FF3D3D]"
              >
                Add profile image
              </label>
            </div>

            <span className="f-label mt-3 inline-block rounded-full border-2 border-white bg-gradient-to-r from-[#FF3D3D] to-[#B22222] px-4 py-1 text-xs uppercase tracking-wider text-white shadow-md">
              Clinic Portal
            </span>

            <h1 className="f-head mt-3 text-3xl text-[#1A1A1A] sm:text-4xl">
              Register <span className="text-[#B22222]">HIVe Clinic</span> Account
            </h1>
            <p className="mt-2 text-sm font-medium text-[#1A1A1A]/70 sm:text-base">
              Join us for expert support and care.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit} noValidate>
            <Field label="Email" htmlFor="clinic-email">
              <input
                id="clinic-email"
                type="email"
                autoComplete="email"
                placeholder="hive@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                className={INPUT}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="First Name" htmlFor="clinic-first-name">
                <input
                  id="clinic-first-name"
                  type="text"
                  placeholder="First name"
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    setError("");
                  }}
                  className={INPUT}
                />
              </Field>

              <Field label="Middle Name (optional)" htmlFor="clinic-middle-name">
                <input
                  id="clinic-middle-name"
                  type="text"
                  placeholder="Middle name"
                  value={middleName}
                  onChange={(e) => {
                    setMiddleName(e.target.value);
                    setError("");
                  }}
                  className={INPUT}
                />
              </Field>

              <Field label="Last Name" htmlFor="clinic-last-name">
                <input
                  id="clinic-last-name"
                  type="text"
                  placeholder="Last name"
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    setError("");
                  }}
                  className={INPUT}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Contact Number" htmlFor="clinic-contact">
                <input
                  id="clinic-contact"
                  type="tel"
                  inputMode="numeric"
                  placeholder="09XXXXXXXXX"
                  value={contactNumber}
                  onChange={(e) => {
                    setContactNumber(e.target.value);
                    setError("");
                  }}
                  className={INPUT}
                />
              </Field>

              <Field label="Address" htmlFor="clinic-address">
                <input
                  id="clinic-address"
                  type="text"
                  placeholder="Enter address"
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    setError("");
                  }}
                  className={INPUT}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Sex" htmlFor="clinic-sex">
                <select
                  id="clinic-sex"
                  value={sex}
                  onChange={(e) => {
                    setSex(e.target.value);
                    setError("");
                  }}
                  className={INPUT}
                >
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </Field>

              <Field label="Date of Birth" htmlFor="clinic-dob">
                <input
                  id="clinic-dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => {
                    setDateOfBirth(e.target.value);
                    setError("");
                  }}
                  className={INPUT}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <PasswordField
                id="clinic-password"
                label="Password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError("");
                }}
                visible={showPassword}
                onToggle={() => setShowPassword(!showPassword)}
              />

              <PasswordField
                id="clinic-confirm-password"
                label="Confirm Password"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setError("");
                }}
                visible={showConfirmPassword}
                onToggle={() => setShowConfirmPassword(!showConfirmPassword)}
              />
            </div>

            {/* Proof document upload */}
            <div className="space-y-1.5">
              <span className="f-label block text-sm text-[#B22222]">
                Proof Clinic Document
              </span>
              <p className="text-sm font-medium text-[#1A1A1A]/70">
                Attach files 1-3 or pictures for clinic verification (Docx, PDF or
                images).
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />

              <div
                onClick={() => fileInputRef.current && fileInputRef.current.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`mt-2 flex min-h-[72px] cursor-pointer items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-4 py-4 text-sm font-semibold transition-all duration-300 ${
                  isDragging
                    ? "scale-[1.01] border-[#B22222] bg-[#FFE4E1] text-[#B22222]"
                    : "border-[#FF3D3D]/50 bg-white text-[#1A1A1A]/70 hover:border-[#B22222] hover:bg-[#FFF3F1]"
                }`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) =>
                  (e.key === "Enter" || e.key === " ") &&
                  fileInputRef.current.click()
                }
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#FF3D3D] to-[#B22222] text-white">
                  <PlusIcon className="h-5 w-5" />
                </span>
                <span>Click to upload or drag files here</span>
              </div>

              {proofFiles.length > 0 && (
                <div className="mt-4 grid grid-cols-3 gap-4 md:grid-cols-6">
                  {proofFiles.map((p) => (
                    <div
                      key={p.id}
                      className="hive-pop relative flex flex-col items-center"
                    >
                      {p.preview ? (
                        <img
                          src={p.preview}
                          alt={p.file.name}
                          className="h-20 w-20 rounded-xl border-2 border-white object-cover shadow-[0_4px_0_rgba(0,0,0,0.25)]"
                        />
                      ) : (
                        <div className="flex h-20 w-20 items-center justify-center rounded-xl border-2 border-white bg-white text-sm text-[#1A1A1A]/70 shadow-[0_4px_0_rgba(0,0,0,0.25)]">
                          <div className="px-2 text-center">
                            <FileIcon />
                            <div className="w-16 truncate text-xs">{p.file.name}</div>
                          </div>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => removeFile(p.id)}
                        className="absolute -right-2 -top-2 inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#B22222] text-base leading-none text-white shadow transition-all duration-300 hover:scale-110 hover:bg-[#FF3D3D]"
                        aria-label={`Remove ${p.file.name}`}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="hive-rise rounded-2xl border-2 border-[#B22222]/40 bg-[#FFE4E1] px-4 py-3 text-center text-sm font-semibold text-[#B22222]"
              >
                {error}
              </div>
            )}

            {successMessage && (
              <div
                className="hive-rise rounded-2xl border-2 border-green-600/40 bg-green-100 px-4 py-3 text-center text-sm font-semibold text-green-800"
                role="status"
                aria-live="polite"
              >
                {successMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`f-head w-full rounded-full border-2 border-white bg-gradient-to-b from-[#FF3D3D] to-[#B22222] py-3 text-base uppercase tracking-wider text-white shadow-[0_6px_0_rgba(0,0,0,0.5)] disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:scale-100 ${POP}`}
            >
              {loading ? "Registering..." : "Register"}
            </button>

            <p className="pt-2 text-center text-sm font-medium text-[#1A1A1A]/70">
              Already have a clinic account?{" "}
              <button
                type="button"
                onClick={() => navigate("/clinic")}
                className="f-label text-sm text-[#B22222] transition-colors duration-300 hover:text-[#FF3D3D] hover:underline"
              >
                Login
              </button>
            </p>
          </form>
        </div>

        {/* CLINIC REGISTRATION PROCESS */}
        <div className="mt-10">
          <h3 className="f-head text-center text-2xl text-white [text-shadow:0_3px_6px_rgba(0,0,0,0.6)]">
            Clinic Registration Process
          </h3>
          <p className="mt-1 text-center text-sm font-medium text-[#FFE4E1] sm:text-base">
            Follow these steps to activate your clinic account
          </p>

          <div className="mt-6 flex flex-col items-stretch justify-center gap-4 md:flex-row md:items-center">
            {steps.map((step, i) => (
              <div key={step.title} className="contents">
                <div
                  className={`hive-rise flex flex-1 flex-col items-center self-stretch rounded-[24px] border-4 border-white bg-gradient-to-br from-white to-[#FFE4E1] p-6 text-center shadow-[0_8px_0_rgba(0,0,0,0.5)] hover:-rotate-1 ${POP_SOFT}`}
                  style={{ animationDelay: `${i * 140}ms` }}
                >
                  <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#FF3D3D] to-[#B22222] shadow-[0_4px_0_rgba(0,0,0,0.3)]">
                    <img src={step.img} alt={step.alt} className="h-8 w-8 object-contain" />
                  </div>
                  <h4 className="f-head text-lg text-[#1A1A1A]">{step.title}</h4>
                  <p className="mt-2 text-sm font-medium text-[#1A1A1A]/75">
                    {step.text}
                  </p>
                </div>

                {i < steps.length - 1 && (
                  <div className="hidden items-center md:flex">
                    <svg
                      className="h-7 w-7 text-[#FFE4E1]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      aria-hidden="true"
                    >
                      <path d="M5 12h14" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ClinicSignup;