import { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import userIcon from "../../assets/user.png";
import { API_BASE, getCookie, UserContext } from "../../UserContext";

import {
  COMMUNITY_ROUTES,
  CommunityPageShell,
  HeroBanner,
  POP,
  POP_SOFT,
  Reveal,
} from "./CommunityShared";

const INPUT_BASE =
  "w-full rounded-xl border-2 border-[#EFD8A5] bg-white px-4 py-2.5 text-base font-semibold text-[#481706] outline-none transition-all duration-300 placeholder:font-medium placeholder:text-[#481706]/40 hover:border-[#EFAD32] focus:border-[#B2200F] focus:shadow-[0_0_0_4px_rgba(178,32,15,0.15)]";

const CARD =
  "relative overflow-hidden rounded-[28px] border-4 border-white bg-gradient-to-br from-white via-[#FFF8E6] to-[#EFD8A5] shadow-[0_10px_0_rgba(72,23,6,0.35)]";

const svgBase = {
  xmlns: "http://www.w3.org/2000/svg",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

const EyeIcon = () => (
  <svg {...svgBase} className="h-5 w-5">
    <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = () => (
  <svg {...svgBase} className="h-5 w-5">
    <path d="M3 3l18 18" />
    <path d="M9.88 9.88A3 3 0 0114.12 14.12" />
    <path d="M10.66 6.28A9 9 0 0121 12c-2.5 4-7 6-9 6-1.06 0-2.06-.18-3-.5" />
  </svg>
);

const LockIcon = () => (
  <svg {...svgBase} className="h-4 w-4 shrink-0">
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 018 0v4" />
  </svg>
);

const UserIcon = () => (
  <svg {...svgBase} className="h-6 w-6">
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </svg>
);

const PhoneIcon = () => (
  <svg {...svgBase} className="h-6 w-6">
    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" />
  </svg>
);

const ShieldIcon = () => (
  <svg {...svgBase} className="h-6 w-6">
    <path d="M12 3 4 6v6c0 5 3.4 8.4 8 9 4.6-.6 8-4 8-9V6l-8-3Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const ArrowIcon = () => (
  <svg {...svgBase} className="h-4 w-4">
    <path d="M5 12h14M12 5l7 7-7 7" />
  </svg>
);

const CameraIcon = () => (
  <svg {...svgBase} className="h-5 w-5">
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2Z" />
    <circle cx="12" cy="13" r="4" />
  </svg>
);

const TABS = [
  {
    id: "personal",
    label: "Personal",
    title: "Personal Details",
    hint: "Your name, birthday and sex.",
    icon: <UserIcon />,
  },
  {
    id: "contact",
    label: "Contact",
    title: "Contact",
    hint: "How we can reach you.",
    icon: <PhoneIcon />,
  },
  {
    id: "security",
    label: "Security",
    title: "Security",
    hint: "Keep your account protected.",
    icon: <ShieldIcon />,
  },
];

function Field({ label, htmlFor, hint, className = "", children }) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#CA571F]"
      >
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 px-1 text-xs font-medium text-[#8C6A55]">{hint}</p>}
    </div>
  );
}

function ViewValue({ value, id, locked = false }) {
  return (
    <div
      id={id}
      className="flex min-h-[46px] items-center justify-between gap-2 border-b-2 border-dashed border-[#CA571F]/25 pb-2"
    >
      <p
        className={`min-w-0 break-words text-lg font-semibold ${
          value ? "text-[#481706]" : "italic text-[#8C6A55]"
        }`}
      >
        {value || "Not provided"}
      </p>
      {locked && (
        <span className="text-[#8C6A55]" title="This can't be changed here">
          <LockIcon />
        </span>
      )}
    </div>
  );
}

function PasswordField({ id, label, value, onChange, placeholder, visible, onToggle }) {
  return (
    <Field label={label} htmlFor={id}>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete="new-password"
          className={`${INPUT_BASE} pr-12`}
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[#8a3b40] transition-all duration-300 hover:scale-110 hover:text-[#B2200F]"
        >
          {visible ? <EyeIcon /> : <EyeOffIcon />}
        </button>
      </div>
    </Field>
  );
}

function CommunityAccount() {
  const { user } = useContext(UserContext);
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);

  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState("personal");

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

  const fullName =
    `${user?.first_name || ""} ${user?.last_name || ""}`.trim() || "Community Member";

  const completenessFields = [
    user?.first_name,
    user?.last_name,
    user?.dob,
    user?.phone,
    user?.sex,
    user?.address,
    user?.profile_img,
  ];
  const completePct = Math.round(
    (completenessFields.filter(Boolean).length / completenessFields.length) * 100
  );

  const currentTab = TABS.find((tab) => tab.id === activeTab) || TABS[0];

  return (
    <CommunityPageShell>
      <HeroBanner
        overlap
        pill="Community Account"
        title="My Account"
        subtitle="Keep your details up to date so your HIVe experience stays personal and secure."
      />

      {validationErrors.length > 0 && (
        <div
          role="alert"
          className="hive-rise fixed right-4 top-24 z-[60] w-[min(92vw,380px)] rounded-2xl border-4 border-white bg-gradient-to-br from-white to-[#FFF0CF] p-4 shadow-[0_8px_0_rgba(178,32,15,0.35)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="f-head text-lg text-[#B2200F]">A few things need attention</p>
              <ul className="mt-2 space-y-1 text-sm font-medium text-[#5F2609]">
                {validationErrors.map((message) => (
                  <li key={message} className="flex gap-2">
                    <span className="mt-[0.4rem] h-2 w-2 shrink-0 rounded-full bg-gradient-to-br from-[#EFAD32] to-[#B2200F]" />
                    <span>{message}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => setValidationErrors([])}
              aria-label="Dismiss validation errors"
              className="text-2xl leading-none text-[#8a3b40] transition-all duration-300 hover:scale-125 hover:text-[#B2200F]"
            >
              ×
            </button>
          </div>
        </div>
      )}

      <div className="flow-root w-full flex-1 bg-gradient-to-b from-[#EFD8A5] via-[#F7CA60]/40 to-[#EFD8A5]">
        <form
          onSubmit={handleSave}
          className="relative z-10 mx-auto -mt-16 w-full max-w-[1100px] px-4 pb-10 sm:px-6 lg:px-8"
        >
          <div className="grid items-stretch gap-5 lg:grid-cols-[300px_1fr] lg:gap-6">
            <Reveal variant="left" className="h-full">
              <div className={`${CARD} flex h-full flex-col items-center gap-3 p-5 pt-9 text-center`}>
                <span className="hive-shine absolute inset-x-0 top-0 h-2.5 bg-gradient-to-r from-[#481706] via-[#B2200F] to-[#EFAD32]" />

                <div className="relative">
                  <div className="absolute inset-0 rounded-full bg-gradient-to-br from-[#F7CA60] to-[#E28D26] opacity-60 blur-xl" />
                  <button
                    type="button"
                    onClick={() => isEditing && fileInputRef.current?.click()}
                    disabled={!isEditing}
                    aria-label="Profile picture"
                    className={`group relative h-28 w-28 overflow-hidden rounded-full border-4 border-white bg-[#F7CA60] shadow-[0_8px_0_rgba(72,23,6,0.3)] ${
                      isEditing ? `cursor-pointer ${POP_SOFT}` : "cursor-default"
                    }`}
                  >
                    <img
                      src={profileImage}
                      alt="Profile"
                      className="h-full w-full object-cover"
                    />
                    {isEditing && (
                      <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-[#481706]/55 text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                        <CameraIcon />
                        <span className="f-head text-base uppercase tracking-wide">Change</span>
                      </span>
                    )}
                  </button>
                </div>

                <div className="min-w-0 max-w-full">
                  <h2 className="f-head break-words text-2xl text-[#B2200F]">{fullName}</h2>
                  <p className="mt-0.5 truncate text-sm font-semibold text-[#5F2609]">
                    {user?.email || email}
                  </p>
                  <span className="mt-2 inline-block rounded-full border-2 border-[#EFAD32]/60 bg-[#FDF4D9] px-3 py-0.5 text-xs font-bold text-[#81530B]">
                    HIVe Community
                  </span>
                </div>

                <div className="w-full rounded-2xl border-2 border-[#CA571F]/25 bg-white/80 px-4 py-3 text-left shadow-[0_4px_0_rgba(72,23,6,0.12)]">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-[#5F2609]">
                    <span>Profile completeness</span>
                    <span className="f-head text-base text-[#B2200F]">{completePct}%</span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#EFD8A5]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#EFAD32] via-[#E28D26] to-[#B2200F] transition-all duration-700"
                      style={{ width: `${completePct}%` }}
                    />
                  </div>
                  {completePct < 100 && (
                    <p className="mt-1.5 text-xs font-medium text-[#79513A]">
                      Add the missing details to complete your profile.
                    </p>
                  )}
                </div>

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
                      className={`f-head rounded-full border-2 border-[#EFAD32] bg-white px-5 py-1.5 text-sm uppercase tracking-wide text-[#B2200F] ${POP}`}
                    >
                      Update photo
                    </button>
                    {profilePicture && (
                      <p className="max-w-full truncate text-xs font-semibold text-[#5F2609]">
                        {profilePicture.name}
                      </p>
                    )}
                  </>
                )}

                <Link
                  to={COMMUNITY_ROUTES.profile}
                  className="f-head mt-auto inline-flex items-center gap-2 text-lg text-[#B2200F] transition-all duration-300 hover:gap-3 hover:text-[#CA571F]"
                >
                  View my profile
                  <ArrowIcon />
                </Link>
              </div>
            </Reveal>

            <Reveal variant="right" className="h-full">
              <div className={`${CARD} flex h-full flex-col`}>
                <span className="hive-shine absolute inset-x-0 top-0 h-2.5 bg-gradient-to-r from-[#481706] via-[#B2200F] to-[#EFAD32]" />

                <div className="px-4 pb-0 pt-7 sm:px-6">
                  <div
                    role="tablist"
                    aria-label="Account sections"
                    className="grid grid-cols-3 gap-2 rounded-full border-2 border-[#EFAD32]/50 bg-[#FFF1D0] p-1.5"
                  >
                    {TABS.map((tab) => {
                      const selected = tab.id === activeTab;

                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setActiveTab(tab.id)}
                          className={`f-head flex items-center justify-center gap-2 rounded-full px-3 py-2 text-base uppercase tracking-wide transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] sm:text-lg ${
                            selected
                              ? "bg-gradient-to-b from-[#CA571F] to-[#B2200F] text-white shadow-[0_4px_0_rgba(72,23,6,0.35)]"
                              : "text-[#5F2609] hover:bg-white/70"
                          }`}
                        >
                          <span className="hidden sm:inline [&>svg]:h-5 [&>svg]:w-5">
                            {tab.icon}
                          </span>
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex-1 px-5 py-5 sm:px-7 lg:min-h-[330px]">
                  {successMessage && (
                    <p
                      role="status"
                      className="hive-rise mb-4 rounded-2xl border-2 border-green-600/40 bg-green-100 px-4 py-2.5 text-center text-sm font-bold text-green-800"
                    >
                      {successMessage}{" "}
                      <Link
                        to={COMMUNITY_ROUTES.profile}
                        className="underline underline-offset-2 hover:text-green-900"
                      >
                        See your profile
                      </Link>
                    </p>
                  )}

                  {error && (
                    <p
                      role="alert"
                      className="hive-rise mb-4 rounded-2xl border-2 border-[#B2200F]/40 bg-[#FFE9E4] px-4 py-2.5 text-center text-sm font-bold text-[#B2200F]"
                    >
                      {error}
                    </p>
                  )}

                  <div key={activeTab} className="hive-rise">
                    <div className="mb-5">
                      <h3 className="f-head text-2xl text-[#481706] sm:text-3xl">
                        {currentTab.title}
                      </h3>
                      <p className="text-sm font-medium text-[#79513A]">{currentTab.hint}</p>
                    </div>

                    {activeTab === "personal" && (
                      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                        <Field label="First name" htmlFor="acc-first-name">
                          {isEditing ? (
                            <input
                              id="acc-first-name"
                              type="text"
                              value={firstName}
                              onChange={(event) => setFirstName(event.target.value)}
                              placeholder="Enter your first name"
                              className={INPUT_BASE}
                            />
                          ) : (
                            <ViewValue id="acc-first-name" value={user?.first_name} />
                          )}
                        </Field>

                        <Field label="Middle name" htmlFor="acc-middle-name">
                          {isEditing ? (
                            <input
                              id="acc-middle-name"
                              type="text"
                              value={middleName}
                              onChange={(event) => setMiddleName(event.target.value)}
                              placeholder="Enter your middle name"
                              className={INPUT_BASE}
                            />
                          ) : (
                            <ViewValue id="acc-middle-name" value={user?.middle_name} />
                          )}
                        </Field>

                        <Field label="Last name" htmlFor="acc-last-name">
                          {isEditing ? (
                            <input
                              id="acc-last-name"
                              type="text"
                              value={lastName}
                              onChange={(event) => setLastName(event.target.value)}
                              placeholder="Enter your last name"
                              className={INPUT_BASE}
                            />
                          ) : (
                            <ViewValue id="acc-last-name" value={user?.last_name} />
                          )}
                        </Field>

                        <Field label="Date of birth" htmlFor="acc-dob">
                          {isEditing ? (
                            <input
                              id="acc-dob"
                              type="date"
                              value={dob}
                              onChange={(event) => setDob(event.target.value)}
                              className={INPUT_BASE}
                            />
                          ) : (
                            <ViewValue id="acc-dob" value={user?.dob} />
                          )}
                        </Field>

                        <Field label="Sex" htmlFor="acc-sex">
                          {isEditing ? (
                            <select
                              id="acc-sex"
                              value={sex}
                              onChange={(event) => setSex(event.target.value)}
                              className={INPUT_BASE}
                            >
                              <option value="">Select sex</option>
                              <option value="Male">Male</option>
                              <option value="Female">Female</option>
                              <option value="Other">Other</option>
                            </select>
                          ) : (
                            <ViewValue id="acc-sex" value={user?.sex} />
                          )}
                        </Field>
                      </div>
                    )}

                    {activeTab === "contact" && (
                      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                        <Field
                          label="Email"
                          htmlFor="acc-email"
                          hint={isEditing ? "Email can't be changed here." : undefined}
                        >
                          <ViewValue id="acc-email" value={email} locked />
                        </Field>

                        <Field label="Contact number" htmlFor="acc-phone">
                          {isEditing ? (
                            <input
                              id="acc-phone"
                              type="text"
                              inputMode="numeric"
                              value={phone}
                              onChange={(event) => setPhone(event.target.value)}
                              placeholder="e.g. 09123456789"
                              className={INPUT_BASE}
                            />
                          ) : (
                            <ViewValue id="acc-phone" value={user?.phone} />
                          )}
                        </Field>

                        <Field label="Address" htmlFor="acc-address" className="sm:col-span-2">
                          {isEditing ? (
                            <input
                              id="acc-address"
                              type="text"
                              value={address}
                              onChange={(event) => setAddress(event.target.value)}
                              placeholder="Enter your address"
                              className={INPUT_BASE}
                            />
                          ) : (
                            <ViewValue id="acc-address" value={user?.address} />
                          )}
                        </Field>
                      </div>
                    )}

                    {activeTab === "security" &&
                      (isEditing ? (
                        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                          <PasswordField
                            id="acc-password"
                            label="New password"
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            placeholder="Leave empty to keep current"
                            visible={showPassword}
                            onToggle={() => setShowPassword((value) => !value)}
                          />

                          <PasswordField
                            id="acc-confirm-password"
                            label="Confirm password"
                            value={confirmPassword}
                            onChange={(event) => setConfirmPassword(event.target.value)}
                            placeholder="Confirm new password"
                            visible={showConfirm}
                            onToggle={() => setShowConfirm((value) => !value)}
                          />

                          <p className="px-1 text-xs font-medium text-[#8C6A55] sm:col-span-2">
                            Use at least 8 characters. Leave both fields empty if you don't want
                            to change your password.
                          </p>
                        </div>
                      ) : (
                        <Field label="Password" htmlFor="acc-password-view" className="max-w-md">
                          <ViewValue id="acc-password-view" value="••••••••••" locked />
                          <p className="mt-1 px-1 text-xs font-medium text-[#8C6A55]">
                            Press "Edit profile" to change your password.
                          </p>
                        </Field>
                      ))}
                  </div>
                </div>

                <div className="flex flex-col gap-3 border-t-2 border-dashed border-[#CA571F]/30 bg-[#EFD8A5]/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-7">
                  {!isEditing ? (
                    <button
                      type="button"
                      onClick={handleEditToggle}
                      className={`f-head rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-10 py-2.5 text-xl uppercase tracking-wide text-white shadow-[0_5px_0_rgba(72,23,6,0.4)] ${POP}`}
                    >
                      Edit profile
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className={`f-head rounded-full border-2 border-[#EFAD32] bg-white px-10 py-2.5 text-xl uppercase tracking-wide text-[#B2200F] shadow-[0_5px_0_rgba(72,23,6,0.2)] ${POP}`}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={updateMutation.isPending}
                        className={`f-head rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-10 py-2.5 text-xl uppercase tracking-wide text-white shadow-[0_5px_0_rgba(72,23,6,0.4)] disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:scale-100 ${POP}`}
                      >
                        {updateMutation.isPending ? "Saving..." : "Save changes"}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </Reveal>
          </div>
        </form>
      </div>
    </CommunityPageShell>
  );
}

export default CommunityAccount;
