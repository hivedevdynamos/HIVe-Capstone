
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import ribbon from "../../assets/ribbon.png";
import logoXBg from "../../assets/logo-x bg.png";

// Pencil Icon
const PencilSquareIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />
  </svg>
);

// Reusable Input Field
function Field({
  label,
  name,
  value,
  onChange,
  readOnly,
  className = "",
}) {
  return (
    <div className={className}>
      <label
        htmlFor={name}
        className="mb-1.5 block text-[17px] font-medium text-black"
      >
        {label}
      </label>

      <input
        id={name}
        name={name}
        type="text"
        value={value}
        onChange={onChange}
        readOnly={readOnly}
        className={`w-full rounded-xl border bg-white px-4 py-2.5 text-[15px] font-medium text-green-700 outline-none transition sm:px-6 ${
          readOnly
            ? "cursor-default border-indigo-600"
            : "border-indigo-600 focus:ring-2 focus:ring-indigo-300"
        }`}
      />
    </div>
  );
}

// Main Clinic Profile Component
function ClinicProfile() {
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);

  const [form, setForm] = useState({
    clinicName: "Hive Community Health Clinic",
    email: "clinic@hivehealthportal.com",
    contactNumber: "+1 (555) 123-4567",
    operatingHours: "Mon-Fri 8:00 AM - 5:00 PM, Sat 9:00 AM - 12:00 PM",
    address: "123 Health Avenue, Cebu Metro City",
  });

  useEffect(() => {
    document.title = "Clinic Profile | HIVe";
  }, []);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Toggle edit mode
  const handleToggleEdit = () => {
    if (isEditing) {
      // TODO: Connect this to your Django backend
      // so the updated clinic information can be saved.
      console.log("Clinic profile form:", form);
    }

    setIsEditing((prev) => !prev);
  };

  // Footer Quick Links
  const quickLinks = [
    { label: "Home", path: "/" },
    { label: "Clinic Dashboard", path: "/clinic/dashboard" },
    { label: "Clinic Profile", path: "/clinic/profile" },
    { label: "Clinic Services", path: "/clinic/services" },
  ];

  // Footer Health Resources
  const healthResources = [
    {
      label: "Department of Health Philippines",
      href: "https://doh.gov.ph/",
    },
    {
      label: "HIV/AIDS and ART Registry of the Philippines",
      href: "https://doh.gov.ph/",
    },
    {
      label: "World Health Organization",
      href: "https://www.who.int/health-topics/hiv-aids",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-white">
      {/* Main Clinic Profile */}
      <main className="flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <div className="mx-auto max-w-3xl rounded-lg border-2 border-indigo-500/70 bg-green-50 p-4 shadow-sm sm:p-6">
          {/* Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="flex h-[60px] w-[60px] shrink-0 items-center justify-center bg-[#3b2a2a] sm:h-[68px] sm:w-[68px]">
                <img
                  src={ribbon}
                  alt="HIVe ribbon"
                  className="h-full w-full object-contain p-2"
                />
              </div>

              <div>
                <h1 className="text-xl font-semibold text-gray-900">
                  Clinic Information
                </h1>

                <p className="text-sm text-gray-700">
                  Basic details about your clinic
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleToggleEdit}
              className="flex items-center justify-center gap-2 self-start rounded-xl border border-green-500 bg-green-50 px-6 py-2 text-base font-medium text-green-700 transition hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-green-300 sm:self-auto sm:px-8 sm:text-lg"
            >
              <PencilSquareIcon />
              {isEditing ? "Save" : "Edit"}
            </button>
          </div>

          {/* Clinic Information Fields */}
          <div className="mt-6 grid grid-cols-1 gap-x-10 gap-y-5 md:grid-cols-5">
            <Field
              label="Clinic Name:"
              name="clinicName"
              value={form.clinicName}
              onChange={handleChange}
              readOnly={!isEditing}
              className="md:col-span-3"
            />

            <Field
              label="Email:"
              name="email"
              value={form.email}
              onChange={handleChange}
              readOnly={!isEditing}
              className="md:col-span-2"
            />

            <Field
              label="Contact Number:"
              name="contactNumber"
              value={form.contactNumber}
              onChange={handleChange}
              readOnly={!isEditing}
              className="md:col-span-2"
            />

            <Field
              label="Operating Hours:"
              name="operatingHours"
              value={form.operatingHours}
              onChange={handleChange}
              readOnly={!isEditing}
              className="md:col-span-3"
            />

            <Field
              label="Address:"
              name="address"
              value={form.address}
              onChange={handleChange}
              readOnly={!isEditing}
              className="md:col-span-5"
            />
          </div>

          {isEditing && (
            <p className="mt-4 text-sm text-gray-600">
              You are editing your clinic information. Click Save to finish
              editing.
            </p>
          )}
        </div>
      </main>

      {/* HIVe Footer */}
      <footer className="mt-10 min-h-[320px] w-full border-t-4 border-[#0b7a1b] bg-[#eef8e8] text-[#2f4a2b]">
        <div className="mx-auto max-w-[1600px] px-4 py-10 sm:px-6 lg:px-10">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.8fr_1fr] lg:gap-16">
            {/* HIVe Logo and Description */}
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                {/* HIVe Ribbon */}
                <div className="flex h-[50px] w-[50px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#ff3b3b] bg-[#FFCECE] p-1.5">
                  <img
                    src={ribbon}
                    alt="HIVe ribbon icon"
                    className="h-full w-full object-contain"
                  />
                </div>

                {/* HIVe Logo */}
                <div className="flex items-center justify-center overflow-hidden">
                  <img
                    src={logoXBg}
                    alt="HIVe wordmark"
                    className="h-auto max-h-[40px] w-auto max-w-[150px] object-contain"
                  />
                </div>
              </div>

              <p className="max-w-[320px] text-[0.92rem] leading-relaxed text-[#466243]">
                A comprehensive clinic portal supporting HIV education,
                testing services, and patient care management.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h2 className="text-[1.25rem] font-medium uppercase tracking-[0.04em] text-[#1f3f1f]">
                Quick Links
              </h2>

              <ul className="mt-6 space-y-2 text-[0.92rem] text-[#2f4a2b]">
                {quickLinks.map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={() => navigate(item.path)}
                      className="text-left transition-colors hover:text-[#0b7a1b] hover:underline"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Health Resources */}
            <div>
              <h2 className="text-[1.25rem] font-medium uppercase tracking-[0.04em] text-[#1f3f1f]">
                Health Resources
              </h2>

              <ul className="mt-6 space-y-2 text-[0.92rem] text-[#2f4a2b]">
                {healthResources.map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 transition-colors hover:text-[#0b7a1b] hover:underline"
                    >
                      <span>{item.label}</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Copyright */}
          <div className="mt-10 border-t border-[#0b7a1b] pt-5 text-center text-[0.88rem] text-[#4e694a]">
            © 2026 HIVe Public Health Platform. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default ClinicProfile;
