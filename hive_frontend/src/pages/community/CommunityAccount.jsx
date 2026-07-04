import { useContext, useEffect, useRef, useState } from "react";
import axios from "axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import userIcon from "../../assets/user.png";
import { API_BASE, getCookie, UserContext } from "../../UserContext";

function CommunityAccount() {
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
    document.title = "Account | HIVe";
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

  return (
    <div className="flex min-h-[calc(100vh-120px)] items-center justify-center px-4 py-6">
      <div className="mx-auto w-full max-w-[920px] overflow-hidden rounded-[30px] border border-[#ff7f86] bg-[#fffafa] shadow-[0_24px_60px_rgba(229,36,36,0.08)]">
        <div className="px-6 py-6 sm:px-8 sm:py-8">
          <div className="text-center">
            <p className="text-[0.8rem] font-semibold uppercase tracking-[0.3em] text-[#AE2A3B]">
              Community Account
            </p>
          </div>

          <div className="mt-6 grid gap-6 px-1 md:grid-cols-[240px_1fr] md:gap-8">
            <div className="flex flex-col items-center gap-4 text-center md:items-center md:text-center">
              <button
                type="button"
                onClick={() => isEditing && fileInputRef.current?.click()}
                disabled={!isEditing}
                className="relative h-28 w-28 overflow-hidden rounded-full border border-[#efe6e7] bg-[#f3d3d3] sm:h-32 sm:w-32"
                aria-label="Profile picture"
              >
                <img
                  src={profileImage}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
                {isEditing && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/20 text-xs font-semibold uppercase tracking-[0.2em] text-white opacity-0 transition-opacity hover:opacity-100">
                    Change
                  </span>
                )}
              </button>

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

              {isEditing && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleProfilePictureChange}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-full border border-[#f0d8d8] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wide text-[#AE2A3B] transition hover:bg-[#fff0f1]"
                  >
                    Update photo
                  </button>
                </>
              )}
            </div>

            <div className="grid gap-3 md:grid-cols-2 md:gap-x-6 md:gap-y-4">
              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                  First name
                </label>
                <div className="flex min-h-11 items-center rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                  {isEditing ? (
                    <input
                      type="text"
                      value={firstName}
                      onChange={(event) => setFirstName(event.target.value)}
                      placeholder="Enter your first name"
                      className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                    />
                  ) : (
                    <p className="w-full text-[0.85rem] font-semibold text-[#6F5D5F]">
                      {user?.first_name || "Not provided"}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                  Middle name
                </label>
                <div className="flex min-h-11 items-center rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                  {isEditing ? (
                    <input
                      type="text"
                      value={middleName}
                      onChange={(event) => setMiddleName(event.target.value)}
                      placeholder="Enter your middle name"
                      className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                    />
                  ) : (
                    <p className="w-full text-[0.85rem] font-semibold text-[#6F5D5F]">
                      {user?.middle_name || "Not provided"}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                  Last name
                </label>
                <div className="flex min-h-11 items-center rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                  {isEditing ? (
                    <input
                      type="text"
                      value={lastName}
                      onChange={(event) => setLastName(event.target.value)}
                      placeholder="Enter your last name"
                      className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                    />
                  ) : (
                    <p className="w-full text-[0.85rem] font-semibold text-[#6F5D5F]">
                      {user?.last_name || "Not provided"}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                  Date of birth
                </label>
                <div className="flex min-h-11 items-center rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                  {isEditing ? (
                    <input
                      type="date"
                      value={dob}
                      onChange={(event) => setDob(event.target.value)}
                      className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none"
                    />
                  ) : (
                    <p className="w-full text-[0.85rem] font-semibold text-[#6F5D5F]">
                      {user?.dob || "Not provided"}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                  Email
                </label>
                <div className="flex min-h-11 items-center rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                  <p className="w-full text-[0.85rem] font-semibold text-[#6F5D5F] opacity-80">
                    {email || "Not provided"}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                  Contact number
                </label>
                <div className="flex min-h-11 items-center rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                  {isEditing ? (
                    <input
                      type="text"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="Enter your contact number"
                      className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                    />
                  ) : (
                    <p className="w-full text-[0.85rem] font-semibold text-[#6F5D5F]">
                      {user?.phone || "Not provided"}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                  Sex
                </label>
                <div className="flex min-h-11 items-center rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                  {isEditing ? (
                    <select
                      value={sex}
                      onChange={(event) => setSex(event.target.value)}
                      className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none"
                    >
                      <option value="">Select sex</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  ) : (
                    <p className="w-full text-[0.85rem] font-semibold text-[#6F5D5F]">
                      {user?.sex || "Not provided"}
                    </p>
                  )}
                </div>
              </div>

              <div className="md:col-span-2">
                <div className="space-y-1.5">
                  <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                    Address
                  </label>
                  <div className="flex min-h-11 items-center rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                    {isEditing ? (
                      <input
                        type="text"
                        value={address}
                        onChange={(event) => setAddress(event.target.value)}
                        placeholder="Enter your address"
                        className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                      />
                    ) : (
                      <p className="w-full text-[0.85rem] font-semibold text-[#6F5D5F]">
                        {user?.address || "Not provided"}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {isEditing && (
                <>
                  <div className="md:col-span-2">
                    <div className="space-y-1.5">
                      <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                        Password
                      </label>
                      <div className="flex h-11 items-center gap-3 rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                        <input
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(event) => setPassword(event.target.value)}
                          placeholder="Leave empty to keep current password"
                          className="min-w-0 flex-1 bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((value) => !value)}
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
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
                  </div>

                  <div className="md:col-span-2">
                    <div className="space-y-1.5">
                      <label className="block text-[0.8rem] font-semibold text-[#AE2A3B]">
                        Confirm password
                      </label>
                      <div className="flex h-11 items-center gap-3 rounded-[22px] border border-[#C44646] bg-[#FFEDF2] px-4 text-[#6F5D5F] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                        <input
                          type={showConfirm ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(event) =>
                            setConfirmPassword(event.target.value)
                          }
                          placeholder="Confirm new password"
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
                </>
              )}
            </div>
          </div>

          {error && (
            <p className="mt-5 text-center text-sm font-semibold text-[#AE2A3B]">
              {error}
            </p>
          )}

          {successMessage && (
            <p className="mt-5 text-center text-sm font-semibold text-[#2f7a48]">
              {successMessage}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            {!isEditing ? (
              <button
                type="button"
                onClick={handleEditToggle}
                className="rounded-full bg-[#FF667A] px-6 py-3 text-sm font-semibold uppercase tracking-wide text-white shadow-[0_10px_0_rgba(0,0,0,0.08)] transition-transform hover:-translate-y-0.5"
              >
                Edit profile
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="rounded-full border border-[#f0d8d8] bg-white px-6 py-3 text-sm font-semibold uppercase tracking-wide text-[#AE2A3B] transition hover:bg-[#fff0f1]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={updateMutation.isPending}
                  className="rounded-full bg-[#FF667A] px-6 py-3 text-sm font-semibold uppercase tracking-wide text-white shadow-[0_10px_0_rgba(0,0,0,0.08)] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {updateMutation.isPending ? "Saving..." : "Save changes"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CommunityAccount;
