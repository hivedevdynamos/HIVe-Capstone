import { useContext, useEffect, useRef, useState } from "react";
import axios from "axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import userIcon from "../../assets/user.png";
import { API_BASE, getCookie, UserContext } from "../../UserContext";

/*
  CLINIC PALETTE
  #FF3D3D bright red   #1A1A1A near black   #FFE4E1 soft pink
  #B22222 dark red     #E0E0E0 light grey   (#FFF5F3 = pink tint)
*/

const FOCUS =
  "focus:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3D3D]/30";

const viewBoxClass =
  "flex min-h-[48px] items-center break-words rounded-2xl border-2 border-[#E0E0E0] bg-[#FFF5F3] px-4 py-3 text-sm font-semibold text-[#1A1A1A]";

const inputClass =
  "w-full rounded-full border-2 border-[#E0E0E0] bg-white px-5 py-3 text-sm font-medium text-[#1A1A1A] outline-none transition-all duration-200 placeholder:font-normal placeholder:text-[#1A1A1A]/40 hover:border-[#FF3D3D]/60 focus:border-[#B22222] focus:shadow-[0_0_0_4px_rgba(255,61,61,0.2)]";

const primaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-full border-2 border-white bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-6 py-2.5 text-sm font-bold text-white shadow-[0_5px_0_rgba(26,26,26,0.45)] transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_2px_0_rgba(26,26,26,0.45)] disabled:cursor-not-allowed disabled:opacity-60 " +
  FOCUS;

const ghostBtn =
  "inline-flex items-center justify-center rounded-full border-2 border-[#1A1A1A] bg-white px-6 py-2.5 text-sm font-bold text-[#1A1A1A] transition hover:bg-[#1A1A1A] hover:text-white disabled:opacity-50 " +
  FOCUS;

// ======================================================
// SMALL COMPONENTS
// ======================================================
function FieldLabel({ htmlFor, children }) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block px-1 text-sm font-semibold text-[#B22222]"
    >
      {children}
    </label>
  );
}

function Section({ title, hint, children }) {
  return (
    <section>
      <div className="mb-4 flex items-center gap-3">
        <span
          className="h-6 w-1.5 rounded-full bg-gradient-to-b from-[#FF3D3D] to-[#B22222]"
          aria-hidden="true"
        />
        <div>
          <h3 className="text-base font-bold text-[#1A1A1A]">{title}</h3>
          {hint && <p className="mt-0.5 text-xs text-[#1A1A1A]/60">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function TextField({
  id,
  label,
  editing,
  value,
  displayValue,
  onChange,
  type = "text",
  placeholder,
  className = "",
  inputProps = {},
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      {editing ? (
        <>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <input
            id={id}
            type={type}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className={inputClass}
            {...inputProps}
          />
        </>
      ) : (
        <>
          <FieldLabel>{label}</FieldLabel>
          <p className={viewBoxClass}>{displayValue || "Not provided"}</p>
        </>
      )}
    </div>
  );
}

function EyeIcon({ open }) {
  return open ? (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M3 3l18 18" />
      <path d="M9.88 9.88A3 3 0 0114.12 14.12" />
      <path d="M10.66 6.28A9 9 0 0121 12c-2.5 4-7 6-9 6-1.06 0-2.06-.18-3-.5" />
    </svg>
  );
}

function PasswordField({ id, label, value, onChange, show, onToggle, placeholder, toggleLabel }) {
  return (
    <div className="min-w-0">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        <input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete="new-password"
          className={`${inputClass} pr-14`}
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={toggleLabel}
          className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[#1A1A1A]/60 transition hover:bg-[#FFE4E1] hover:text-[#B22222]"
        >
          <EyeIcon open={show} />
        </button>
      </div>
    </div>
  );
}

// ======================================================
// MAIN PAGE
// ======================================================
function ClinicAccount() {
  const { user } = useContext(UserContext);
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);

  const [isEditing, setIsEditing] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dob, setDob] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [sex, setSex] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState("");

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [validationErrors, setValidationErrors] = useState([]);

  const getInitialProfileValues = () => ({
    firstName: user?.first_name || "",
    middleName: user?.middle_name || "",
    lastName: user?.last_name || "",
    dob: user?.dob || "",
    email: user?.email || "",
    phone: user?.phone || "",
    sex: user?.sex || "",
    address: user?.address || "",
  });

  useEffect(() => {
    document.title = "Clinic Account | HIVe";
  }, []);

  useEffect(() => {
    if (!user) return;

    const initialValues = getInitialProfileValues();
    setFirstName(initialValues.firstName);
    setMiddleName(initialValues.middleName);
    setLastName(initialValues.lastName);
    setDob(initialValues.dob);
    setEmail(initialValues.email);
    setPhone(initialValues.phone);
    setSex(initialValues.sex);
    setAddress(initialValues.address);

    if (!isEditing) {
      setPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setShowConfirm(false);
      setProfilePicture(null);
      setProfilePicturePreview("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isEditing]);

  useEffect(() => {
    if (isEditing) {
      setPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setShowConfirm(false);
    }
  }, [isEditing]);

  useEffect(() => {
    return () => {
      if (profilePicturePreview?.startsWith("blob:")) {
        URL.revokeObjectURL(profilePicturePreview);
      }
    };
  }, [profilePicturePreview]);

  const handleProfilePictureChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setProfilePicture(file);

    if (profilePicturePreview?.startsWith("blob:")) {
      URL.revokeObjectURL(profilePicturePreview);
    }

    setProfilePicturePreview(URL.createObjectURL(file));
  };

  const profileImage = profilePicturePreview || user?.profile_img || userIcon;

  const hasProfileChanges = () => {
    if (!user) return false;

    const initialValues = getInitialProfileValues();

    return (
      firstName !== initialValues.firstName ||
      middleName !== initialValues.middleName ||
      lastName !== initialValues.lastName ||
      dob !== initialValues.dob ||
      phone !== initialValues.phone ||
      sex !== initialValues.sex ||
      address !== initialValues.address ||
      Boolean(profilePicture) ||
      Boolean(password) ||
      Boolean(confirmPassword)
    );
  };

  const updateMutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();

      formData.append("first_name", firstName);
      formData.append("middle_name", middleName);
      formData.append("last_name", lastName);
      formData.append("dob", dob);
      formData.append("phone", phone);
      formData.append("sex", sex);
      formData.append("address", address);
      formData.append("password", password);

      if (profilePicture) {
        formData.append("profile_picture", profilePicture);
      }

      const response = await axios.patch(
        `${API_BASE}/auth_system/update_account/`,
        formData,
        {
          headers: { "X-CSRFToken": getCookie("csrftoken") },
          withCredentials: true,
        },
      );

      return response;
    },
    onSuccess: (resp) => {
      if (resp.data?.success) {
        setSuccessMessage(
          resp.data.message || "Your account has been updated successfully.",
        );
        setValidationErrors([]);
        setIsEditing(false);
        setShowPassword(false);
        setShowConfirm(false);
        setPassword("");
        setConfirmPassword("");
        setProfilePicture(null);
        setProfilePicturePreview("");
        if (fileInputRef.current) {
          fileInputRef.current.value = null;
        }
        queryClient.invalidateQueries({ queryKey: ["current_user"] });
      } else {
        setError(resp.data?.message || "Failed to update account.");
      }
    },
    onError: (e) => {
      if (e.response) {
        const data = e.response.data;
        setError(data.message || "Failed to update account.");
      } else if (e.request && !e.response) {
        setError("Network error. Please check your connection.");
      } else {
        setError("An error occurred. Please try again.");
      }
    },
  });

  const handleCancelEdit = () => {
    setIsEditing(false);
    setError("");
    setSuccessMessage("");
    setValidationErrors([]);
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirm(false);
    setProfilePicture(null);
    setProfilePicturePreview("");

    if (user) {
      setFirstName(user.first_name || "");
      setMiddleName(user.middle_name || "");
      setLastName(user.last_name || "");
      setDob(user.dob || "");
      setEmail(user.email || "");
      setPhone(user.phone || "");
      setSex(user.sex || "");
      setAddress(user.address || "");
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = null;
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");
    const errors = [];

    if (!hasProfileChanges()) {
      errors.push("No changes.");
    }

    if ((password || confirmPassword) && (!password || !confirmPassword)) {
      errors.push("Password and confirm password are required.");
    }

    if (password && confirmPassword && password !== confirmPassword) {
      errors.push("Passwords do not match.");
    }

    if (password && password.length < 8) {
      errors.push("Password must be at least 8 characters long.");
    }

    const cleanedMiddleName = middleName.trim().replace(".", "");
    if (cleanedMiddleName.length > 0 && cleanedMiddleName.length < 2) {
      errors.push(
        "Please enter your full middle name, not just a middle initial.",
      );
    }

    if (phone && !/^\d{11}$/.test(phone)) {
      errors.push("Phone number must be 11 digits long");
    }

    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    setValidationErrors([]);
    updateMutation.mutate();
  };

  const handleEditToggle = () => {
    setError("");
    setSuccessMessage("");
    setValidationErrors([]);
    setIsEditing((value) => !value);
    setShowPassword(false);
    setShowConfirm(false);
    setPassword("");
    setConfirmPassword("");
  };

  const fullName =
    [user?.first_name, user?.middle_name, user?.last_name]
      .filter(Boolean)
      .join(" ")
      .trim() || "Clinic Account";

  const hasUnsavedChanges = isEditing && hasProfileChanges();

  return (
    <div className="min-h-screen bg-[#FFF5F3] font-[Poppins,sans-serif] text-[#1A1A1A]">
      {/* Page header */}
      <header className="bg-gradient-to-r from-[#1A1A1A] via-[#3a0d0d] to-[#B22222]">
        <div className="mx-auto w-full max-w-[1600px] px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
            Clinic account
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
            View and update the personal details linked to your clinic login.
          </p>
        </div>
      </header>

      {/* Validation pop-up */}
      {validationErrors.length > 0 && (
        <div
          role="alert"
          className="fixed inset-x-3 top-3 z-[60] overflow-hidden rounded-2xl border-4 border-white bg-gradient-to-br from-white to-[#FFE4E1] shadow-[0_8px_0_rgba(26,26,26,0.5)] sm:left-auto sm:right-4 sm:top-4 sm:w-[min(92vw,380px)]"
        >
          <div className="flex items-start justify-between gap-3 p-4">
            <div>
              <p className="text-base font-bold text-[#B22222]">
                A few things need attention
              </p>
              <ul className="mt-2 space-y-1.5 text-sm font-medium text-[#1A1A1A]">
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
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xl leading-none text-[#1A1A1A]/60 transition hover:bg-[#FFE4E1] hover:text-[#B22222]"
            >
              ×
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="grid items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          {/* ================= PROFILE CARD ================= */}
          <aside className="overflow-hidden rounded-3xl border-2 border-[#E0E0E0] bg-white shadow-[0_6px_0_rgba(26,26,26,0.08)] lg:sticky lg:top-24">
            <div className="h-20 bg-gradient-to-r from-[#B22222] to-[#FF3D3D]" aria-hidden="true" />

            <div className="-mt-14 px-6 pb-7 text-center">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#B22222] ring-1 ring-[#B22222]/30">
                  Clinic account
                </span>
                {isEditing && (
                  <span className="rounded-full bg-[#1A1A1A] px-3 py-1 text-xs font-bold text-white">
                    Editing
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => isEditing && fileInputRef.current?.click()}
                  disabled={!isEditing}
                  className={`group relative h-32 w-32 overflow-hidden rounded-full border-4 border-white bg-[#FFE4E1] shadow-[0_6px_0_rgba(26,26,26,0.2)] ring-2 ring-[#B22222] sm:h-36 sm:w-36 ${
                    isEditing ? "cursor-pointer" : "cursor-default"
                  } ${FOCUS}`}
                  aria-label={isEditing ? "Change profile picture" : "Profile picture"}
                >
                  <img
                    src={profileImage}
                    alt="Profile"
                    className="h-full w-full object-cover"
                  />
                  {isEditing && (
                    <span className="absolute inset-0 flex items-center justify-center bg-[#1A1A1A]/60 text-xs font-bold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      Change photo
                    </span>
                  )}
                </button>

                <h2 className="mt-4 break-words text-xl font-extrabold leading-tight text-[#1A1A1A]">
                  {fullName}
                </h2>
                <p className="mt-1 max-w-full break-all text-sm text-[#1A1A1A]/60">
                  {user?.email || "Email not provided"}
                </p>

                {isEditing && (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleProfilePictureChange}
                      className="sr-only"
                      aria-label="Upload profile picture"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className={`mt-5 rounded-full border-2 border-[#B22222] bg-[#FFE4E1] px-5 py-2 text-sm font-bold text-[#B22222] transition hover:bg-[#B22222] hover:text-white ${FOCUS}`}
                    >
                      Update photo
                    </button>
                    <p className="mt-2 max-w-[220px] break-all text-xs text-[#1A1A1A]/60">
                      {profilePicture
                        ? `Selected: ${profilePicture.name}`
                        : "Choose a clear photo of yourself."}
                    </p>
                  </>
                )}
              </div>
            </div>
          </aside>

          {/* ================= INFORMATION CARD ================= */}
          <section className="min-w-0 overflow-hidden rounded-3xl border-2 border-[#E0E0E0] bg-white shadow-[0_6px_0_rgba(26,26,26,0.08)]">
            <div className="flex flex-col gap-4 border-b-2 border-[#FFE4E1] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
              <div>
                <h2 className="text-xl font-extrabold text-[#1A1A1A] sm:text-2xl">
                  Account information
                </h2>
                <p className="mt-1 text-sm text-[#1A1A1A]/60">
                  {isEditing
                    ? "Change the details you need, then press Save changes."
                    : "Your details are shown below. Press Edit profile to change them."}
                </p>
              </div>

              {!isEditing && (
                <button
                  type="button"
                  onClick={handleEditToggle}
                  className={`${primaryBtn} shrink-0`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                  </svg>
                  Edit profile
                </button>
              )}
            </div>

            <form onSubmit={handleSave} className="p-5 sm:p-7" noValidate>
              {successMessage && (
                <div
                  role="status"
                  className="mb-6 rounded-2xl border-2 border-[#1A1A1A]/15 bg-[#FFF5F3] px-4 py-3 text-sm font-semibold leading-relaxed text-[#1A1A1A]"
                >
                  {successMessage}
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mb-6 rounded-2xl border-2 border-[#B22222]/40 bg-[#FFE4E1] px-4 py-3 text-sm font-semibold leading-relaxed text-[#B22222]"
                >
                  {error}
                </div>
              )}

              <div className="space-y-8">
                <Section title="Personal information">
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    <TextField
                      id="first_name"
                      label="First name"
                      editing={isEditing}
                      value={firstName}
                      displayValue={user?.first_name}
                      onChange={(event) => setFirstName(event.target.value)}
                      placeholder="Enter your first name"
                    />
                    <TextField
                      id="middle_name"
                      label="Middle name"
                      editing={isEditing}
                      value={middleName}
                      displayValue={user?.middle_name}
                      onChange={(event) => setMiddleName(event.target.value)}
                      placeholder="Enter your middle name"
                    />
                    <TextField
                      id="last_name"
                      label="Last name"
                      editing={isEditing}
                      value={lastName}
                      displayValue={user?.last_name}
                      onChange={(event) => setLastName(event.target.value)}
                      placeholder="Enter your last name"
                    />
                    <TextField
                      id="dob"
                      label="Date of birth"
                      type="date"
                      editing={isEditing}
                      value={dob}
                      displayValue={user?.dob}
                      onChange={(event) => setDob(event.target.value)}
                    />

                    <div className="min-w-0">
                      {isEditing ? (
                        <>
                          <FieldLabel htmlFor="sex">Sex</FieldLabel>
                          <select
                            id="sex"
                            value={sex}
                            onChange={(event) => setSex(event.target.value)}
                            className={inputClass}
                          >
                            <option value="">Select sex</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                          </select>
                        </>
                      ) : (
                        <>
                          <FieldLabel>Sex</FieldLabel>
                          <p className={viewBoxClass}>{user?.sex || "Not provided"}</p>
                        </>
                      )}
                    </div>
                  </div>
                </Section>

                <Section title="Contact information">
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    <div className="min-w-0">
                      <FieldLabel>Email</FieldLabel>
                      <p className={`${viewBoxClass} justify-between gap-3`}>
                        <span className="min-w-0 break-all">{email || "Not provided"}</span>
                        <span className="shrink-0 rounded-full bg-[#E0E0E0] px-2.5 py-0.5 text-[10px] font-bold text-[#1A1A1A]/70">
                          Locked
                        </span>
                      </p>
                    </div>

                    <TextField
                      id="phone"
                      label="Contact number"
                      editing={isEditing}
                      value={phone}
                      displayValue={user?.phone}
                      onChange={(event) =>
                        setPhone(event.target.value.replace(/\D/g, "").slice(0, 11))
                      }
                      placeholder="11-digit mobile number"
                      inputProps={{ inputMode: "numeric", maxLength: 11 }}
                    />

                    <TextField
                      id="address"
                      label="Address"
                      className="sm:col-span-2 xl:col-span-3"
                      editing={isEditing}
                      value={address}
                      displayValue={user?.address}
                      onChange={(event) => setAddress(event.target.value)}
                      placeholder="Enter your address"
                    />
                  </div>
                </Section>

                {isEditing && (
                  <Section
                    title="Password"
                    hint="Leave both boxes empty to keep your current password."
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <PasswordField
                        id="password"
                        label="New password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        show={showPassword}
                        onToggle={() => setShowPassword((value) => !value)}
                        placeholder="At least 8 characters"
                        toggleLabel={showPassword ? "Hide password" : "Show password"}
                      />
                      <PasswordField
                        id="confirm_password"
                        label="Confirm new password"
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        show={showConfirm}
                        onToggle={() => setShowConfirm((value) => !value)}
                        placeholder="Type the new password again"
                        toggleLabel={
                          showConfirm ? "Hide confirm password" : "Show confirm password"
                        }
                      />
                    </div>
                  </Section>
                )}
              </div>

              {isEditing && (
                <div className="mt-8 flex flex-col gap-3 border-t-2 border-[#FFE4E1] pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-[#1A1A1A]/60">
                    {hasUnsavedChanges ? (
                      <span className="inline-flex items-center gap-2 font-bold text-[#B22222]">
                        <span className="h-2 w-2 rounded-full bg-[#FF3D3D]" />
                        You have unsaved changes
                      </span>
                    ) : (
                      "No changes yet."
                    )}
                  </p>

                  <div className="flex flex-col-reverse gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      disabled={updateMutation.isPending}
                      className={ghostBtn}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={updateMutation.isPending}
                      className={primaryBtn}
                    >
                      {updateMutation.isPending ? (
                        <>
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                          Saving...
                        </>
                      ) : (
                        "Save changes"
                      )}
                    </button>
                  </div>
                </div>
              )}
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}

export default ClinicAccount;
