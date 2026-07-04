import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { getCookie, API_BASE } from "../../UserContext.jsx";
import axios from "axios";
import { useMutation } from "@tanstack/react-query";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import logo from "../../assets/logo.png";
import adminApproval from "../../assets/admin-approval.png";
import emailVerification from "../../assets/email-verification.png";
import success from "../../assets/success.png";
import user from "../../assets/user.png";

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
  const fileInputRef = useRef(null);
  const profileInputRef = useRef(null);
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState(null);

  useEffect(() => {
    return () => {
      // revoke object URLs on unmount
      proofFiles.forEach((f) => {
        if (f.preview) URL.revokeObjectURL(f.preview);
      });
      if (profilePicturePreview) URL.revokeObjectURL(profilePicturePreview);
    };
  }, [proofFiles]);

  const handleProfilePictureChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfilePicture(file);
    if (file.type.startsWith("image/")) {
      setProfilePicturePreview(URL.createObjectURL(file));
    } else {
      setProfilePicturePreview(null);
    }
    e.target.value = null;
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const mapped = files.map((file, idx) => ({
      id: Date.now() + idx,
      file,
      preview: file.type.startsWith("image/")
        ? URL.createObjectURL(file)
        : null,
    }));
    setProofFiles((prev) => [...prev, ...mapped]);
    e.target.value = null;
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
      errors.push("Please attach at least one proof document.");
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
    <div className="min-h-screen flex items-center justify-center px-4 py-6 bg-[#E5F5EA] font-[Poppins,_sans-serif]">
      <div className="w-full max-w-[920px]">
        <div className="bg-white rounded-3xl px-8 py-10 shadow-lg">
          <div className="text-center mb-8">
            <div className="mt-4 flex flex-col items-center gap-3">
              <div className="relative h-24 w-24 rounded-full bg-[#E5F5EA] overflow-hidden border border-[#4EBD6E]">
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
                  htmlFor="clinic-profile-picture-input"
                  className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-full bg-black/10 opacity-0 transition hover:opacity-100"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#2F7A48] shadow-sm">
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
                id="clinic-profile-picture-input"
                ref={profileInputRef}
                type="file"
                accept="image/*"
                onChange={handleProfilePictureChange}
                className="sr-only"
              />
              <label
                htmlFor="clinic-profile-picture-input"
                className="mt-2 text-sm font-semibold text-[#6F5D5F] cursor-pointer text-center block"
              >
                Add profile image
              </label>
            </div>
            <h1 className="text-4xl font-bold text-[#2C473E] mb-2">
              Register HIVe Clinic Account
            </h1>
            <p className="text-[#141414] font-medium text-base">
              Join us for expert support and care.
            </p>
          </div>

          {validationErrors.length > 0 && (
            <div className="fixed right-4 top-4 z-[60] w-[min(92vw,360px)] rounded-2xl border border-[#b9e3c4] bg-white p-4 shadow-[0_18px_45px_rgba(44,71,62,0.18)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#2C473E]">
                    There are a few issues that need attention
                  </p>
                  <ul className="mt-2 space-y-1 text-sm text-[#6F5D5F]">
                    {validationErrors.map((message) => (
                      <li key={message} className="flex gap-2">
                        <span className="mt-[0.35rem] h-1.5 w-1.5 shrink-0 rounded-full bg-[#4EBD6E]" />
                        <span>{message}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => setValidationErrors([])}
                  aria-label="Dismiss validation errors"
                  className="text-lg leading-none text-[#2C473E] transition-colors hover:text-[#4EBD6E]"
                >
                  ×
                </button>
              </div>
            </div>
          )}

          <form className="space-y-5">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="block text-[0.8rem] font-semibold text-[#4EBD6E]">
                Email
              </label>
              <div className="flex h-11 items-center gap-3 rounded-[22px] border border-[#4EBD6E] px-4 bg-[#E5F5EA]">
                <input
                  type="email"
                  placeholder="hive@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                  className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                />
              </div>
            </div>

            {/* First Name and Last Name */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#4EBD6E]">
                  First Name
                </label>
                <input
                  type="text"
                  placeholder="First name"
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    setError("");
                  }}
                  className="w-full h-11 rounded-[22px] border border-[#4EBD6E] bg-[#E5F5EA] px-4 text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#4EBD6E]">
                  Middle Name (optional)
                </label>
                <input
                  type="text"
                  placeholder="Middle name"
                  value={middleName}
                  onChange={(e) => {
                    setMiddleName(e.target.value);
                    setError("");
                  }}
                  className="w-full h-11 rounded-[22px] border border-[#4EBD6E] bg-[#E5F5EA] px-4 text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#4EBD6E]">
                  Last Name
                </label>
                <input
                  type="text"
                  placeholder="Last name"
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    setError("");
                  }}
                  className="w-full h-11 rounded-[22px] border border-[#4EBD6E] bg-[#E5F5EA] px-4 text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F]"
                />
              </div>
            </div>

            {/* Contact Number */}
            <div className="space-y-1.5">
              <label className="block text-[0.8rem] font-semibold text-[#4EBD6E]">
                Contact Number
              </label>
              <input
                type="tel"
                placeholder="09XXXXXXXXX"
                value={contactNumber}
                onChange={(e) => {
                  setContactNumber(e.target.value);
                  setError("");
                }}
                className="w-full h-11 rounded-[22px] border border-[#4EBD6E] bg-[#E5F5EA] px-4 text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F]"
              />
            </div>

            {/* Address */}
            <div className="space-y-1.5">
              <label className="block text-[0.8rem] font-semibold text-[#4EBD6E]">
                Address
              </label>
              <input
                type="text"
                placeholder="Enter address"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  setError("");
                }}
                className="w-full h-11 rounded-[22px] border border-[#4EBD6E] bg-[#E5F5EA] px-4 text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F]"
              />
            </div>

            {/* Sex and Date of Birth */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#4EBD6E]">
                  Sex
                </label>
                <select
                  value={sex}
                  onChange={(e) => {
                    setSex(e.target.value);
                    setError("");
                  }}
                  className="w-full h-11 rounded-[22px] border border-[#4EBD6E] bg-[#E5F5EA] px-4 text-[0.85rem] font-semibold text-[#6F5D5F] outline-none"
                >
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#4EBD6E]">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => {
                    setDateOfBirth(e.target.value);
                    setError("");
                  }}
                  className="w-full h-11 rounded-[22px] border border-[#4EBD6E] bg-[#E5F5EA] px-4 text-[0.85rem] font-semibold text-[#6F5D5F] outline-none"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <label className="block text-[0.8rem] font-semibold text-[#4EBD6E]">
                Password
              </label>
              <div className="flex h-11 items-center gap-3 rounded-[22px] border border-[#4EBD6E] px-4 bg-[#E5F5EA]">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  className="min-w-0 flex-1 bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="flex items-center justify-center rounded p-1 text-[#666666] transition-colors hover:text-[#4EBD6E]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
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

            {/* Confirm Password Field */}
            <div className="space-y-1.5">
              <label className="block text-[0.8rem] font-semibold text-[#4EBD6E]">
                Confirm Password
              </label>
              <div className="flex h-11 items-center gap-3 rounded-[22px] border border-[#4EBD6E] px-4 bg-[#E5F5EA]">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError("");
                  }}
                  className="min-w-0 flex-1 bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="flex items-center justify-center rounded p-1 text-[#666666] transition-colors hover:text-[#4EBD6E]"
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                >
                  {showConfirmPassword ? (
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

            {/* Proof Clinic Document Upload */}
            <div className="space-y-1.5">
              <label className="block text-[0.8rem] font-semibold text-[#4EBD6E]">
                Proof Clinic Document
              </label>
              <p className="text-sm text-[#6F5D5F]">
                Attach files or pictures for clinic verification (Docx, PDF or
                images).
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />

              <div
                onClick={() =>
                  fileInputRef.current && fileInputRef.current.click()
                }
                className="mt-2 flex min-h-[64px] cursor-pointer items-center gap-3 rounded-[22px] border border-[#4EBD6E] bg-[#E5F5EA] px-4 py-3 text-[0.85rem] font-semibold text-[#6F5D5F]"
                role="button"
                tabIndex={0}
                onKeyDown={(e) =>
                  (e.key === "Enter" || e.key === " ") &&
                  fileInputRef.current.click()
                }
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-[#4EBD6E]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    d="M12 5v14"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M5 12h14"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Click to upload or drag files here</span>
              </div>

              {proofFiles.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-3 md:grid-cols-6">
                  {proofFiles.map((p) => (
                    <div
                      key={p.id}
                      className="relative flex flex-col items-center"
                    >
                      {p.preview ? (
                        <img
                          src={p.preview}
                          alt={p.file.name}
                          className="h-20 w-20 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-white text-sm text-[#6F5D5F]">
                          <div className="px-2 text-center">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="mx-auto mb-1 h-6 w-6 text-[#4EBD6E]"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                            >
                              <path
                                d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                              <path
                                d="M14 2v6h6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            <div className="text-xs truncate">
                              {p.file.name}
                            </div>
                          </div>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => removeFile(p.id)}
                        className="absolute -right-2 -top-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-white text-sm text-red-600 shadow"
                        aria-label="Remove file"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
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

            {/* Sign Up Button */}
            <button
              type="button"
              disabled={loading}
              onClick={handleSubmit}
              className="mt-6 w-full rounded-full bg-[#4EBD6E] py-2.5 text-[0.9rem] font-semibold uppercase tracking-wide text-white shadow-[0_10px_0_rgba(0,0,0,0.15),0_12px_28px_rgba(78,189,110,0.35)] transition-transform hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {loading ? "Registering..." : "Register"}
            </button>

            <p className="pb-1 pt-4 text-center text-sm font-semibold text-[#666666]">
              Already have a clinic account?{" "}
              <button
                type="button"
                onClick={() => navigate("/clinic")}
                className="font-semibold text-[#666666] hover:text-[#4EBD6E] hover:underline"
              >
                Login
              </button>
            </p>
          </form>
        </div>

        {/* Clinic Registration Process */}
        <div className="mt-8">
          <h3 className="text-center text-lg font-bold text-[#2C473E]">
            Clinic Registration Process
          </h3>
          <p className="mt-2 text-center text-sm text-[#6F5D5F]">
            Follow these steps to activate your clinic account
          </p>

          <div className="mt-6 flex flex-col items-center justify-center gap-4 md:flex-row">
            <div className="flex-1 flex flex-col items-center text-center rounded-2xl border border-[#EDF7EE] bg-white p-6 shadow-sm">
              <div className="mb-3 h-16 w-16 rounded-full bg-[#F4FAEE] flex items-center justify-center">
                <img
                  src={adminApproval}
                  alt="Admin approval"
                  className="h-8 w-8"
                />
              </div>
              <h4 className="font-semibold text-[#2C473E]">Admin Approval</h4>
              <p className="mt-2 text-sm text-[#6F5D5F]">
                Wait for the administrator to approve your clinic account via
                email.
              </p>
            </div>

            <div className="hidden md:flex items-center">
              <svg
                className="h-6 w-6 text-[#4EBD6E]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  d="M5 12h14"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M13 6l6 6-6 6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div className="flex-1 flex flex-col items-center text-center rounded-2xl border border-[#EDF7EE] bg-white p-6 shadow-sm">
              <div className="mb-3 h-16 w-16 rounded-full bg-[#F4FAEE] flex items-center justify-center">
                <img
                  src={emailVerification}
                  alt="Email verification"
                  className="h-8 w-8"
                />
              </div>
              <h4 className="font-semibold text-[#2C473E]">
                Email Verification
              </h4>
              <p className="mt-2 text-sm text-[#6F5D5F]">
                Verify your clinic email address sent to your inbox.
              </p>
            </div>

            <div className="hidden md:flex items-center">
              <svg
                className="h-6 w-6 text-[#4EBD6E]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  d="M5 12h14"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M13 6l6 6-6 6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div className="flex-1 flex flex-col items-center text-center rounded-2xl border border-[#EDF7EE] bg-white p-6 shadow-sm">
              <div className="mb-3 h-16 w-16 rounded-full bg-[#F4FAEE] flex items-center justify-center">
                <img src={success} alt="Success" className="h-8 w-8" />
              </div>
              <h4 className="font-semibold text-[#2C473E]">Success</h4>
              <p className="mt-2 text-sm text-[#6F5D5F]">
                Success — you can now log in using your registered clinic
                account
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ClinicSignup;
