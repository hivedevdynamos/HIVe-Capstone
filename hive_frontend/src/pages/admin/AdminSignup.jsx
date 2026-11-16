import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { getCookie, API_BASE } from "../../UserContext.jsx";
import axios from "axios";
import { useMutation } from "@tanstack/react-query";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import user from "../../assets/user.png";
import logo from "../../assets/hive_logo_circle_plain.png";

function AdminSignup() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { executeRecaptcha } = useGoogleReCaptcha();

  useEffect(() => {
    document.title = "Admin Sign-up | HIVe";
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
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [validationErrors, setValidationErrors] = useState([]);
  const [successMessage, setSuccessMessage] = useState("");
  const [invitationToken, setInvitationToken] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    const token = searchParams.get("token") || "";
    const invitedEmail = searchParams.get("email") || "";

    if (token) {
      setInvitationToken(token);
    }

    if (invitedEmail) {
      setEmail(invitedEmail);
    }
  }, [searchParams]);

  useEffect(() => {
    return () => {
      if (profilePicturePreview) {
        URL.revokeObjectURL(profilePicturePreview);
      }
    };
  }, [profilePicturePreview]);

  const mutation = useMutation({
    mutationFn: async () => {
      // Get reCAPTCHA token
      if (!executeRecaptcha) {
        throw new Error("reCAPTCHA not loaded. Please refresh the page.");
      }

      const recaptchaToken = await executeRecaptcha("admin_register");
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
      formData.append("token", invitationToken);

      if (profilePicture) {
        formData.append("profile_picture", profilePicture);
      }

      const resp = await axios.post(
        `${API_BASE}/auth_system/admin_register/`,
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
        setPassword("");
        setConfirmPassword("");
        setShowPassword(false);
        setShowConfirmPassword(false);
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
    if (!invitationToken) errors.push("Invitation link is invalid or missing.");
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

  return (
    <div className="min-h-screen bg-[#F0E1E1] px-6 py-10 font-['Poppins'] flex items-center justify-center">
      <div className="relative w-full max-w-[720px] rounded-[32px] bg-white/30 px-5 sm:px-10 pb-8 pt-14 shadow-[0_16px_40px_rgba(95,38,48,0.08)]">
        <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 flex h-16 w-16 items-center justify-center rounded-full bg-[#f5efef] shadow-sm overflow-hidden">
          <img
            src={logo}
            alt="HIVe logo"
            className="h-full w-full object-cover scale-100"
          />
        </div>

        <div className="mb-3 flex flex-col items-center gap-3">
          <div className="relative h-24 w-24 rounded-full bg-[#f3d3d3] overflow-hidden border border-[#efe6e7]">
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
              className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-full bg-black/10 opacity-0 transition hover:opacity-100"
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
        </div>

        <label
          htmlFor="profile-picture-input"
          className="mt-2 text-sm font-semibold text-[#6F5D5F] cursor-pointer text-center block mx-auto"
        >
          Add profile image
        </label>

        <div className="mb-3 mt-4 flex justify-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8A1B1B]/15 bg-[#8A1B1B]/10 px-3 py-1 text-xs font-semibold tracking-wide text-[#8A1B1B]">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3l8 3v6c0 4.5-3.2 8.2-8 9-4.8-.8-8-4.5-8-9V6l8-3z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
            Admin Sign-up
          </span>
        </div>

        <h1 className="mb-6 text-center text-[22px] font-bold tracking-[-0.01em] text-[#8A1B1B]">
          Register Admin Account
        </h1>

        {validationErrors.length > 0 && (
          <div className="fixed right-4 top-4 z-[60] w-[min(92vw,360px)] rounded-2xl border border-[#efd4d4] bg-white p-4 shadow-[0_18px_45px_rgba(138,27,27,0.18)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#8A1B1B]">
                  There are a few issues that need attention
                </p>
                <ul className="mt-2 space-y-1 text-sm text-[#6F5D5F]">
                  {validationErrors.map((message) => (
                    <li key={message} className="flex gap-2">
                      <span className="mt-[0.35rem] h-1.5 w-1.5 shrink-0 rounded-full bg-[#8A1B1B]" />
                      <span>{message}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => setValidationErrors([])}
                aria-label="Dismiss validation errors"
                className="text-lg leading-none text-[#8A1B1B] transition-colors hover:text-[#4EBD6E]"
              >
                ×
              </button>
            </div>
          </div>
        )}

        <form className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-2 block text-sm font-medium text-[#8A1B1B]"
            >
              Email Address
            </label>
            <input
              id="admin-email"
              type="email"
              placeholder="hive@example.com"
              value={email}
              readOnly
              className="h-11 w-full rounded-md border border-[#efe6e7] bg-[#f3ecec] px-4 text-sm text-[#6a4a4e] placeholder:text-[#c6b9bb] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="admin-first-name"
                className="mb-2 block text-sm font-medium text-[#8A1B1B]"
              >
                First Name
              </label>
              <input
                id="admin-first-name"
                type="text"
                placeholder="First name"
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value);
                  setError("");
                }}
                className="h-11 w-full rounded-md border border-[#efe6e7] bg-[#fcf9f9] px-4 text-sm text-[#6a4a4e] placeholder:text-[#c6b9bb] focus:outline-none focus:ring-2 focus:ring-[#9e2127]/30"
              />
            </div>

            <div>
              <label
                htmlFor="admin-middle-name"
                className="mb-2 block text-sm font-medium text-[#8A1B1B]"
              >
                Middle Name (optional)
              </label>
              <input
                id="admin-middle-name"
                type="text"
                placeholder="Middle name"
                value={middleName}
                onChange={(e) => {
                  setMiddleName(e.target.value);
                  setError("");
                }}
                className="h-11 w-full rounded-md border border-[#efe6e7] bg-[#fcf9f9] px-4 text-sm text-[#6a4a4e] placeholder:text-[#c6b9bb] focus:outline-none focus:ring-2 focus:ring-[#9e2127]/30"
              />
            </div>

            <div>
              <label
                htmlFor="admin-last-name"
                className="mb-2 block text-sm font-medium text-[#8A1B1B]"
              >
                Last Name
              </label>
              <input
                id="admin-last-name"
                type="text"
                placeholder="Last name"
                value={lastName}
                onChange={(e) => {
                  setLastName(e.target.value);
                  setError("");
                }}
                className="h-11 w-full rounded-md border border-[#efe6e7] bg-[#fcf9f9] px-4 text-sm text-[#6a4a4e] placeholder:text-[#c6b9bb] focus:outline-none focus:ring-2 focus:ring-[#9e2127]/30"
              />
            </div>

            <div>
              <label
                htmlFor="admin-contact"
                className="mb-2 block text-sm font-medium text-[#8A1B1B]"
              >
                Contact Number
              </label>
              <input
                id="admin-contact"
                type="tel"
                placeholder="09XXXXXXXXX"
                value={contactNumber}
                onChange={(e) => {
                  setContactNumber(e.target.value);
                  setError("");
                }}
                className="h-11 w-full rounded-md border border-[#efe6e7] bg-[#fcf9f9] px-4 text-sm text-[#6a4a4e] placeholder:text-[#c6b9bb] focus:outline-none focus:ring-2 focus:ring-[#9e2127]/30"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-address"
              className="mb-2 block text-sm font-medium text-[#8A1B1B]"
            >
              Address
            </label>
            <input
              id="admin-address"
              type="text"
              placeholder="Enter address"
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                setError("");
              }}
              className="h-11 w-full rounded-md border border-[#efe6e7] bg-[#fcf9f9] px-4 text-sm text-[#6a4a4e] placeholder:text-[#c6b9bb] focus:outline-none focus:ring-2 focus:ring-[#9e2127]/30"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="admin-sex"
                className="mb-2 block text-sm font-medium text-[#8A1B1B]"
              >
                Sex
              </label>
              <select
                id="admin-sex"
                value={sex}
                onChange={(e) => {
                  setSex(e.target.value);
                  setError("");
                }}
                className="h-11 w-full rounded-md border border-[#efe6e7] bg-[#fcf9f9] px-4 text-sm text-[#6a4a4e] focus:outline-none focus:ring-2 focus:ring-[#9e2127]/30"
              >
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="admin-dob"
                className="mb-2 block text-sm font-medium text-[#8A1B1B]"
              >
                Date of Birth
              </label>
              <input
                id="admin-dob"
                type="date"
                value={dateOfBirth}
                onChange={(e) => {
                  setDateOfBirth(e.target.value);
                  setError("");
                }}
                className="h-11 w-full rounded-md border border-[#efe6e7] bg-[#fcf9f9] px-4 text-sm text-[#6a4a4e] focus:outline-none focus:ring-2 focus:ring-[#9e2127]/30"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-2 block text-sm font-medium text-[#8A1B1B]"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError("");
                }}
                className="h-11 w-full rounded-md border border-[#efe6e7] bg-[#fcf9f9] px-4 pr-12 text-sm text-[#6a4a4e] placeholder:text-[#c6b9bb] focus:outline-none focus:ring-2 focus:ring-[#8A1B1B]/30"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center rounded p-1 text-[#7f6b6d] hover:text-[#8A1B1B]"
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

          <div>
            <label
              htmlFor="admin-confirm-password"
              className="mb-2 block text-sm font-medium text-[#8A1B1B]"
            >
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="admin-confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setError("");
                }}
                className="h-11 w-full rounded-md border border-[#efe6e7] bg-[#fcf9f9] px-4 pr-12 text-sm text-[#6a4a4e] placeholder:text-[#c6b9bb] focus:outline-none focus:ring-2 focus:ring-[#8A1B1B]/30"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center rounded p-1 text-[#7f6b6d] hover:text-[#8A1B1B]"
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

          {error && (
            <div className="rounded-lg p-3 text-center text-sm text-red-600">
              {error}
            </div>
          )}

          {successMessage && (
            <div
              className="rounded-lg p-3 text-center text-sm text-green-700"
              role="status"
              aria-live="polite"
            >
              {successMessage}
            </div>
          )}

          {!successMessage && (
            <button
              type="submit"
              disabled={loading}
              onClick={handleSubmit}
              className="mt-1 h-11 w-full rounded-md bg-[#8A1B1B] text-base font-bold leading-none text-white transition hover:bg-[#771717] disabled:opacity-50"
            >
              {loading ? "Registering..." : "Register"}
            </button>
          )}
          {successMessage && (
            <div>
              <button
                type="button"
                onClick={() => navigate("/admin")}
                className="mt-1 h-11 w-full rounded-md bg-[#8A1B1B] text-base font-bold leading-none text-white transition hover:bg-[#771717]"
              >
                Go to Login
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

export default AdminSignup;