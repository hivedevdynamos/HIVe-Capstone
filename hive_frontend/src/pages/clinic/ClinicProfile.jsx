
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import ribbon from "../../assets/ribbon.png";
import logoXBg from "../../assets/logo-x bg.png";

// ======================================================
// API CONFIGURATION
// Change these paths to match your existing Django URLs.
// ======================================================
const PROFILE_API = "/api/clinic/profile/";
const DOCUMENTS_API = "/api/clinic/profile/documents/";

const emptyForm = {
  clinicName: "",
  email: "",
  contactNumber: "",
  operatingHours: "",
  address: "",
};

const fieldMapping = {
  clinicName: ["clinicName", "clinic_name", "name"],
  email: ["email", "clinic_email"],
  contactNumber: ["contactNumber", "contact_number", "phone"],
  operatingHours: ["operatingHours", "operating_hours", "hours"],
  address: ["address", "clinic_address"],
};

function getValue(data, possibleKeys) {
  for (const key of possibleKeys) {
    if (data?.[key] !== undefined && data[key] !== null) {
      return data[key];
    }
  }
  return "";
}

function normalizeProfile(data) {
  const profile = data?.clinic || data?.profile || data || {};

  return Object.fromEntries(
    Object.entries(fieldMapping).map(([field, keys]) => [
      field,
      getValue(profile, keys),
    ])
  );
}

function getDocumentName(document) {
  return (
    document.original_name ||
    document.file_name ||
    document.name ||
    document.title ||
    "Clinic document"
  );
}

function getDocumentUrl(document) {
  return (
    document.file_url ||
    document.url ||
    document.file ||
    document.image ||
    ""
  );
}

function isImageDocument(document) {
  const url = getDocumentUrl(document);
  const name = getDocumentName(document);

  return (
    document.content_type?.startsWith("image/") ||
    /\.(png|jpe?g|gif|webp|bmp)$/i.test(name) ||
    /\.(png|jpe?g|gif|webp|bmp)(\?.*)?$/i.test(url)
  );
}

// ======================================================
// REUSABLE ICONS
// ======================================================
function Icon({ name, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  const paths = {
    edit: (
      <>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
      </>
    ),
    save: (
      <>
        <path d="M20 7 10 17l-5-5" />
      </>
    ),
    cancel: (
      <>
        <path d="m18 6-12 12M6 6l12 12" />
      </>
    ),
    document: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6M8 13h8M8 17h8" />
      </>
    ),
    location: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    phone: (
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 8.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.8 2.1Z" />
    ),
    email: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    image: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="m21 15-5-5L5 21" />
      </>
    ),
    external: (
      <>
        <path d="M14 3h7v7M10 14 21 3" />
        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      </>
    ),
  };

  return <svg {...common}>{paths[name] || paths.document}</svg>;
}

// ======================================================
// REUSABLE INPUT
// ======================================================
function ProfileField({
  label,
  name,
  value,
  onChange,
  editing,
  icon,
  type = "text",
  placeholder,
}) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-semibold text-gray-700"
      >
        {label}
      </label>

      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-green-700">
            <Icon name={icon} size={18} />
          </span>
        )}

        <input
          id={name}
          name={name}
          type={type}
          value={value ?? ""}
          onChange={onChange}
          readOnly={!editing}
          placeholder={placeholder || "Not provided"}
          className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition ${
            icon ? "pl-11" : ""
          } ${
            editing
              ? "border-green-300 bg-white text-gray-900 focus:border-green-600 focus:ring-4 focus:ring-green-100"
              : "border-gray-200 bg-gray-50 text-gray-700"
          }`}
        />
      </div>
    </div>
  );
}

// ======================================================
// MAIN CLINIC PROFILE
// ======================================================
function ClinicProfile() {
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [originalForm, setOriginalForm] = useState(emptyForm);

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [documents, setDocuments] = useState([]);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(false);
  const [showDocuments, setShowDocuments] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Use your application's existing authentication strategy here.
  // This version supports Django session authentication.
  const apiRequest = async (url, options = {}) => {
    const response = await fetch(url, {
      credentials: "include",
      ...options,
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });

    if (!response.ok) {
      let message = `Request failed (${response.status}).`;

      try {
        const body = await response.json();
        message =
          body.detail ||
          body.message ||
          body.error ||
          JSON.stringify(body);
      } catch {
        // Keep the default error message if the response isn't JSON.
      }

      throw new Error(message);
    }

    if (response.status === 204) return null;

    return response.json();
  };

  // Load the real clinic information from Django.
  const loadProfile = async () => {
    setIsLoading(true);
    setError("");

    try {
      const data = await apiRequest(PROFILE_API);
      const profile = normalizeProfile(data);

      setForm(profile);
      setOriginalForm(profile);
    } catch (err) {
      setError(
        `Unable to load clinic information. ${err.message}`
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Load documents already uploaded to the backend.
  const loadDocuments = async () => {
    setIsLoadingDocuments(true);

    try {
      const data = await apiRequest(DOCUMENTS_API);
      const list = Array.isArray(data)
        ? data
        : data?.results || data?.documents || [];

      setDocuments(list);
    } catch (err) {
      setError(`Unable to load clinic documents. ${err.message}`);
    } finally {
      setIsLoadingDocuments(false);
    }
  };

  useEffect(() => {
    document.title = "Clinic Profile | HIVe";
    loadProfile();
    // Initial page load only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleCancel = () => {
    setForm(originalForm);
    setIsEditing(false);
    setError("");
    setSuccess("");
  };

  const handleSave = async (event) => {
    event.preventDefault();

    setIsSaving(true);
    setError("");
    setSuccess("");

    try {
      // Assumes the existing profile endpoint accepts PATCH.
      const data = await apiRequest(PROFILE_API, {
        method: "PATCH",
        body: JSON.stringify({
          clinic_name: form.clinicName,
          email: form.email,
          contact_number: form.contactNumber,
          operating_hours: form.operatingHours,
          address: form.address,
        }),
      });

      const updated = normalizeProfile(data);
      setForm(updated);
      setOriginalForm(updated);
      setIsEditing(false);
      setSuccess("Clinic information saved successfully.");
    } catch (err) {
      setError(
        `Unable to save clinic information. ${err.message}`
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenDocuments = async () => {
    setShowDocuments(true);
    setError("");
    await loadDocuments();
  };

  const clinicPhoto = documents.find(
    (document) =>
      isImageDocument(document) &&
      (document.is_profile_photo ||
        document.document_type === "profile_photo" ||
        document.category === "profile_photo")
  );

  const quickLinks = [
    { label: "Home", path: "/" },
    { label: "Clinic Dashboard", path: "/clinic/dashboard" },
    { label: "Clinic Profile", path: "/clinic/profile" },
    { label: "Clinic Services", path: "/clinic/services" },
  ];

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
    <div className="flex min-h-screen flex-col bg-[#f7faf7] text-gray-800">
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {/* Page heading */}
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-1 text-sm font-semibold uppercase tracking-wider text-green-700">
              Clinic Portal
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              Clinic Profile
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-gray-600 sm:text-base">
              Manage your clinic information and view your uploaded documents.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenDocuments}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-green-200 bg-white px-5 py-3 text-sm font-semibold text-green-800 shadow-sm transition hover:border-green-400 hover:bg-green-50 focus:outline-none focus:ring-4 focus:ring-green-100"
          >
            <Icon name="document" />
            Documents
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs">
              {documents.length}
            </span>
          </button>
        </div>

        {/* Error and success messages */}
        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
              className="font-bold"
            >
              ×
            </button>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-800"
          >
            {success}
          </div>
        )}

        {/* Profile card */}
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="h-1.5 bg-green-600" />

          {/* Clinic identity */}
          <div className="border-b border-gray-100 p-5 sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-green-100 bg-green-50">
                {clinicPhoto && getDocumentUrl(clinicPhoto) ? (
                  <img
                    src={getDocumentUrl(clinicPhoto)}
                    alt="Clinic profile"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src={ribbon}
                    alt="HIVe ribbon"
                    className="h-16 w-16 object-contain"
                  />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="break-words text-xl font-bold text-gray-900 sm:text-2xl">
                  {isLoading
                    ? "Loading clinic..."
                    : form.clinicName || "Clinic Name Not Available"}
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                  {form.email || "Clinic email not provided"}
                </p>

                <button
                  type="button"
                  onClick={handleOpenDocuments}
                  className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-green-700 hover:text-green-900 hover:underline"
                >
                  <Icon name="image" size={17} />
                  View clinic documents and images
                </button>
              </div>

              {!isEditing && (
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setSuccess("");
                    setForm(originalForm);
                    setIsEditing(true);
                  }}
                  disabled={isLoading}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-800 focus:outline-none focus:ring-4 focus:ring-green-200 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Icon name="edit" size={18} />
                  Edit Profile
                </button>
              )}
            </div>
          </div>

          {/* Information form */}
          <form onSubmit={handleSave} className="p-5 sm:p-8">
            <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  Clinic Information
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  {isEditing
                    ? "Update your clinic details, then save your changes."
                    : "Your registered clinic contact information."}
                </p>
              </div>

              {isEditing && (
                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  Editing mode
                </span>
              )}
            </div>

            {isLoading ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {[1, 2, 3, 4, 5].map((item) => (
                  <div key={item} className="animate-pulse">
                    <div className="mb-2 h-4 w-28 rounded bg-gray-200" />
                    <div className="h-12 rounded-xl bg-gray-100" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                <ProfileField
                  label="Clinic Name"
                  name="clinicName"
                  value={form.clinicName}
                  onChange={handleChange}
                  editing={isEditing}
                  icon="document"
                  placeholder="Enter clinic name"
                />

                <ProfileField
                  label="Email Address"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  editing={isEditing}
                  icon="email"
                  placeholder="Enter clinic email"
                />

                <ProfileField
                  label="Contact Number"
                  name="contactNumber"
                  value={form.contactNumber}
                  onChange={handleChange}
                  editing={isEditing}
                  icon="phone"
                  placeholder="Enter contact number"
                />

                <ProfileField
                  label="Operating Hours"
                  name="operatingHours"
                  value={form.operatingHours}
                  onChange={handleChange}
                  editing={isEditing}
                  icon="clock"
                  placeholder="Enter operating hours"
                />

                <div className="sm:col-span-2">
                  <ProfileField
                    label="Clinic Address"
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    editing={isEditing}
                    icon="location"
                    placeholder="Enter clinic address"
                  />
                </div>
              </div>
            )}

            {isEditing && !isLoading && (
              <div className="mt-8 flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={isSaving}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  <Icon name="cancel" size={18} />
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-green-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-green-800 focus:outline-none focus:ring-4 focus:ring-green-200 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Icon name="save" size={18} />
                  {isSaving ? "Saving Changes..." : "Save Changes"}
                </button>
              </div>
            )}
          </form>
        </section>

        {/* Documents preview */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Clinic Documents
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                View documents and images uploaded for your clinic.
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpenDocuments}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-green-200 px-4 py-2 text-sm font-semibold text-green-800 transition hover:bg-green-50"
            >
              <Icon name="document" size={18} />
              View Documents
            </button>
          </div>

          {documents.length > 0 ? (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {documents.slice(0, 4).map((document, index) => {
                const url = getDocumentUrl(document);
                const image = isImageDocument(document);

                return (
                  <a
                    key={document.id || `${getDocumentName(document)}-${index}`}
                    href={url || undefined}
                    target={url ? "_blank" : undefined}
                    rel={url ? "noreferrer" : undefined}
                    className="group overflow-hidden rounded-xl border border-gray-200 bg-gray-50 transition hover:border-green-300 hover:shadow-sm"
                  >
                    <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-green-50">
                      {image && url ? (
                        <img
                          src={url}
                          alt={getDocumentName(document)}
                          className="h-full w-full object-cover transition group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-2 p-4 text-green-700">
                          <Icon name="document" size={30} />
                          <span className="text-xs font-semibold">
                            {image ? "Image preview unavailable" : "Document"}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-3">
                      <p className="truncate text-xs font-semibold text-gray-700">
                        {getDocumentName(document)}
                      </p>
                      {url && (
                        <span className="mt-1 inline-flex items-center gap-1 text-xs text-green-700">
                          Open file <Icon name="external" size={13} />
                        </span>
                      )}
                    </div>
                  </a>
                );
              })}
            </div>
          ) : (
            <p className="mt-5 rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center text-sm text-gray-500">
              {isLoadingDocuments
                ? "Loading clinic documents..."
                : "No clinic documents loaded yet. Use View Documents to refresh."}
            </p>
          )}
        </section>
      </main>

      {/* Documents modal */}
      {showDocuments && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/50 p-3 sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowDocuments(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="documents-modal-title"
            className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-gray-100 p-5 sm:p-6">
              <div>
                <h2
                  id="documents-modal-title"
                  className="text-xl font-bold text-gray-900"
                >
                  Clinic Documents
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Uploaded files and image previews
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowDocuments(false)}
                aria-label="Close documents"
                className="flex h-10 w-10 items-center justify-center rounded-full text-2xl text-gray-500 hover:bg-gray-100"
              >
                ×
              </button>
            </div>

            <div className="max-h-[70vh] overflow-y-auto p-5 sm:p-6">
              {isLoadingDocuments ? (
                <p className="py-10 text-center text-sm text-gray-500">
                  Loading documents...
                </p>
              ) : documents.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 px-5 py-12 text-center">
                  <div className="mb-3 flex justify-center text-green-700">
                    <Icon name="document" size={36} />
                  </div>
                  <p className="font-semibold text-gray-800">
                    No documents found
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    No files were returned by the documents API.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {documents.map((document, index) => {
                    const url = getDocumentUrl(document);
                    const image = isImageDocument(document);

                    return (
                      <article
                        key={document.id || `${getDocumentName(document)}-${index}`}
                        className="overflow-hidden rounded-xl border border-gray-200"
                      >
                        <div className="flex aspect-video items-center justify-center overflow-hidden bg-gray-50">
                          {image && url ? (
                            <img
                              src={url}
                              alt={getDocumentName(document)}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <div className="flex flex-col items-center gap-2 text-gray-500">
                              <Icon name="document" size={38} />
                              <span className="text-xs">File preview unavailable</span>
                            </div>
                          )}
                        </div>

                        <div className="p-4">
                          <p className="break-words text-sm font-semibold text-gray-800">
                            {getDocumentName(document)}
                          </p>

                          {document.uploaded_at && (
                            <p className="mt-1 text-xs text-gray-500">
                              Uploaded:{" "}
                              {new Date(document.uploaded_at).toLocaleDateString()}
                            </p>
                          )}

                          {url ? (
                            <a
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-green-700 hover:underline"
                            >
                              Open document <Icon name="external" size={16} />
                            </a>
                          ) : (
                            <p className="mt-3 text-xs text-amber-700">
                              No file URL was provided by the API.
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex justify-end border-t border-gray-100 p-4 sm:p-5">
              <button
                type="button"
                onClick={() => setShowDocuments(false)}
                className="rounded-xl bg-green-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-800"
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-8 border-t-4 border-green-700 bg-[#eef8e8] text-[#2f4a2b]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <div className="flex items-center gap-3">
                <img
                  src={ribbon}
                  alt="HIVe ribbon"
                  className="h-12 w-12 rounded-lg bg-[#FFCECE] object-contain p-1.5"
                />
                <img
                  src={logoXBg}
                  alt="HIVe"
                  className="max-h-10 w-auto max-w-36 object-contain"
                />
              </div>

              <p className="mt-5 max-w-sm text-sm leading-relaxed text-[#466243]">
                A clinic portal supporting HIV education, testing services,
                and patient care management.
              </p>
            </div>

            <div>
              <h2 className="font-bold uppercase tracking-wide text-[#1f3f1f]">
                Quick Links
              </h2>
              <ul className="mt-4 space-y-3 text-sm">
                {quickLinks.map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={() => navigate(item.path)}
                      className="text-left transition hover:text-green-800 hover:underline"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-bold uppercase tracking-wide text-[#1f3f1f]">
                Health Resources
              </h2>
              <ul className="mt-4 space-y-3 text-sm">
                {healthResources.map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 hover:text-green-800 hover:underline"
                    >
                      {item.label}
                      <Icon name="external" size={14} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-10 border-t border-green-200 pt-5 text-center text-xs text-[#4e694a] sm:text-sm">
            © 2026 HIVe Public Health Platform. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default ClinicProfile;
