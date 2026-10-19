
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import ribbon from "../../assets/ribbon.png";
import logoXBg from "../../assets/logo-x bg.png";

const emptyForm = {
  clinic_name: "",
  clinic_desc: "",
  clinic_address: "",
  clinic_contact_info: "",
};

const quickLinks = [
  { label: "Dashboard", path: "/clinic/dashboard" },
  { label: "Appointments", path: "/clinic/appointments" },
  { label: "Services", path: "/clinic/services" },
  { label: "Profile", path: "/clinic/profile" },
];

const healthResources = [
  { label: "CDC HIV Info", href: "https://www.cdc.gov/hiv/" },
  {
    label: "WHO HIV/AIDS",
    href: "https://www.who.int/health-topics/hiv-aids",
  },
  { label: "UNAIDS", href: "https://www.unaids.org/" },
  { label: "PrEP Locator", href: "https://preplocator.org/" },
  { label: "DOH Philippines", href: "https://doh.gov.ph/" },
];

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

function ClinicServices() {
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [proofFile, setProofFile] = useState(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState("");
  const [submittedClinic, setSubmittedClinic] = useState(null);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = "Add Clinic | HIVe";
  }, []);

  // Release temporary image preview URLs when they change or the page closes.
  useEffect(() => {
    return () => {
      if (proofPreviewUrl) {
        URL.revokeObjectURL(proofPreviewUrl);
      }
    };
  }, [proofPreviewUrl]);

  const inputClass =
    "w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#24A83E] focus:ring-2 focus:ring-[#24A83E]/20";

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setFormError("");
    setSuccessMessage("");
  };

  const handleProofChange = (event) => {
    const file = event.target.files?.[0];

    setFormError("");
    setSuccessMessage("");

    if (!file) {
      setProofFile(null);
      setProofPreviewUrl("");
      return;
    }

    const extension = file.name.split(".").pop()?.toLowerCase();
    const allowedExtensions = ["jpg", "jpeg", "png", "webp", "pdf"];
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf",
    ];

    if (
      !allowedExtensions.includes(extension) ||
      !allowedTypes.includes(file.type)
    ) {
      setFormError("Please upload a JPG, PNG, WEBP, or PDF document.");
      event.target.value = "";
      setProofFile(null);
      setProofPreviewUrl("");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setFormError("The proof file must not exceed 10 MB.");
      event.target.value = "";
      setProofFile(null);
      setProofPreviewUrl("");
      return;
    }

    setProofFile(file);
    setProofPreviewUrl(
      file.type.startsWith("image/") ? URL.createObjectURL(file) : ""
    );
  };

  const removeProof = () => {
    setProofFile(null);
    setProofPreviewUrl("");

    const input = document.getElementById("proof_document");

    if (input) {
      input.value = "";
    }

    setFormError("");
    setSuccessMessage("");
  };

  const clearForm = () => {
    setForm(emptyForm);
    setProofFile(null);
    setProofPreviewUrl("");
    setFormError("");
    setSuccessMessage("");

    const input = document.getElementById("proof_document");

    if (input) {
      input.value = "";
    }
  };

  // Submit the clinic details and proof file to Django.
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setFormError("");
    setSuccessMessage("");

    if (
      !form.clinic_name.trim() ||
      !form.clinic_desc.trim() ||
      !form.clinic_address.trim() ||
      !form.clinic_contact_info.trim()
    ) {
      setFormError("Please complete all clinic information fields.");
      return;
    }

    if (!proofFile) {
      setFormError(
        "Please upload a required clinic proof document or photo."
      );
      document.getElementById("proof_document")?.focus();
      return;
    }

    const formData = new FormData();

    formData.append("clinic_name", form.clinic_name.trim());
    formData.append("clinic_desc", form.clinic_desc.trim());
    formData.append("clinic_address", form.clinic_address.trim());
    formData.append(
      "clinic_contact_info",
      form.clinic_contact_info.trim()
    );
    formData.append("proof_document", proofFile);

    setIsSubmitting(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/public_hive/add-clinic/`,
        {
          method: "POST",
          credentials: "include",
          body: formData,
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        if (response.status === 401 || response.status === 403) {
          throw new Error(
            "Your session may have expired or you are not authorized. Please sign in again."
          );
        }

        throw new Error(
          result.message ||
            "Unable to submit your clinic information. Please try again."
        );
      }

      // Only show success when the backend confirms the submission.
      setSubmittedClinic(result.clinic);
      setSuccessMessage(
        result.message ||
          "Your clinic submission was saved and is pending administrator review."
      );

      setForm(emptyForm);
      setProofFile(null);
      setProofPreviewUrl("");

      const input = document.getElementById("proof_document");

      if (input) {
        input.value = "";
      }
    } catch (error) {
      setFormError(
        error.message ||
          "Unable to connect to the server. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#1f1f1f]">
      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-10">
        <header className="flex flex-col gap-4 border-b border-gray-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#24A83E]">
              HIVe Clinic Portal
            </p>

            <h1 className="mt-2 text-4xl font-extrabold leading-tight sm:text-5xl">
              Add Clinic
            </h1>

            <p className="mt-3 max-w-2xl text-base leading-relaxed text-gray-600">
              Register your clinic and upload a verification document for
              administrator review.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/clinic/dashboard")}
            className="rounded-xl border border-gray-300 px-5 py-3 font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            Back to Dashboard
          </button>
        </header>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]">
          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8">
            <div className="mb-7">
              <h2 className="text-2xl font-bold text-[#244a2a]">
                Clinic Information
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-gray-500">
                Enter accurate clinic details and attach proof of your
                clinic&apos;s identity or authorization. All fields marked
                with an asterisk (*) are required.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label
                  htmlFor="clinic_name"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Clinic Name <span className="text-red-600">*</span>
                </label>

                <input
                  id="clinic_name"
                  name="clinic_name"
                  type="text"
                  value={form.clinic_name}
                  onChange={handleChange}
                  placeholder="Enter the official clinic name"
                  maxLength={255}
                  required
                  disabled={isSubmitting}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="clinic_desc"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Clinic Description <span className="text-red-600">*</span>
                </label>

                <textarea
                  id="clinic_desc"
                  name="clinic_desc"
                  value={form.clinic_desc}
                  onChange={handleChange}
                  placeholder="Describe your clinic and the healthcare support it provides..."
                  rows={5}
                  required
                  disabled={isSubmitting}
                  className={`${inputClass} resize-y`}
                />
              </div>

              <div>
                <label
                  htmlFor="clinic_address"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Clinic Address <span className="text-red-600">*</span>
                </label>

                <textarea
                  id="clinic_address"
                  name="clinic_address"
                  value={form.clinic_address}
                  onChange={handleChange}
                  placeholder="Building, street, barangay, city, and province"
                  rows={3}
                  required
                  disabled={isSubmitting}
                  className={`${inputClass} resize-y`}
                />
              </div>

              <div>
                <label
                  htmlFor="clinic_contact_info"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Contact Information <span className="text-red-600">*</span>
                </label>

                <input
                  id="clinic_contact_info"
                  name="clinic_contact_info"
                  type="text"
                  value={form.clinic_contact_info}
                  onChange={handleChange}
                  placeholder="Phone number or official contact number"
                  maxLength={20}
                  required
                  disabled={isSubmitting}
                  className={inputClass}
                />

                <p className="mt-2 text-xs text-gray-500">
                  Use a contact number where the administrator can reach
                  your clinic.
                </p>
              </div>

              {/* Required clinic verification proof */}
              <div className="border-t border-gray-100 pt-6">
                <div className="mb-3">
                  <h3 className="text-lg font-bold text-[#244a2a]">
                    Clinic Verification Document{" "}
                    <span className="text-red-600">*</span>
                  </h3>

                  <p className="mt-1 text-sm leading-relaxed text-gray-500">
                    Upload a clear photo, scanned image, or PDF of an
                    official document that supports your clinic registration.
                  </p>
                </div>

                <label
                  htmlFor="proof_document"
                  className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#a9d9b0] bg-[#f7fcf6] px-5 py-8 text-center transition ${
                    isSubmitting
                      ? "cursor-not-allowed opacity-60"
                      : "cursor-pointer hover:border-[#24A83E] hover:bg-[#eff9ee]"
                  }`}
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#24A83E] shadow-sm">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="28"
                      height="28"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M12 16V4" />
                      <path d="m7 9 5-5 5 5" />
                      <path d="M20 16.5v2A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5v-2" />
                    </svg>
                  </div>

                  <span className="mt-4 text-base font-bold text-gray-800">
                    {proofFile ? "Choose a different file" : "Upload proof document"}
                  </span>

                  <span className="mt-2 text-sm text-gray-500">
                    Click to browse files on your device
                  </span>

                  <span className="mt-2 text-xs text-gray-400">
                    JPG, PNG, WEBP, or PDF · Maximum 10 MB
                  </span>

                  <input
                    id="proof_document"
                    name="proof_document"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                    onChange={handleProofChange}
                    required={!proofFile}
                    disabled={isSubmitting}
                    className="sr-only"
                  />
                </label>

                {proofFile && (
                  <div className="mt-4 overflow-hidden rounded-xl border border-gray-200 bg-white">
                    {proofPreviewUrl && (
                      <div className="flex max-h-72 justify-center overflow-hidden bg-gray-50 p-3">
                        <img
                          src={proofPreviewUrl}
                          alt="Preview of the uploaded clinic proof"
                          className="max-h-64 max-w-full rounded-lg object-contain"
                        />
                      </div>
                    )}

                    <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#eff9ee] text-sm font-bold text-[#198b30]">
                          {proofFile.type === "application/pdf" ? "PDF" : "IMG"}
                        </div>

                        <div className="min-w-0">
                          <p className="break-all text-sm font-semibold text-gray-800">
                            {proofFile.name}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {(proofFile.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={removeProof}
                        disabled={isSubmitting}
                        className="shrink-0 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Remove file
                      </button>
                    </div>
                  </div>
                )}

                <p className="mt-3 text-xs leading-relaxed text-gray-500">
                  Your document will be used for clinic verification.
                  Please do not upload unrelated personal documents.
                </p>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                >
                  {formError}
                </p>
              )}

              {successMessage && (
                <p
                  role="status"
                  className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm leading-relaxed text-green-800"
                >
                  {successMessage}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={clearForm}
                  disabled={isSubmitting}
                  className="rounded-xl border border-gray-300 px-5 py-3 font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Clear Form
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-xl bg-[#24A83E] px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-[#198b30] focus:outline-none focus:ring-2 focus:ring-[#24A83E]/40 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting
                    ? "Submitting..."
                    : "Submit Clinic Information"}
                </button>
              </div>
            </form>
          </section>

          <aside className="space-y-5">
            <section className="rounded-2xl border border-[#cde8d0] bg-[#f5fbf4] p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-2xl text-[#24A83E] shadow-sm">
                +
              </div>

              <h2 className="mt-4 text-xl font-bold text-[#244a2a]">
                Application Process
              </h2>

              <ol className="mt-5 space-y-5">
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#24A83E] text-sm font-bold text-white">
                    1
                  </span>
                  <div>
                    <p className="font-semibold text-gray-800">
                      Enter clinic details
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-gray-600">
                      Provide your clinic name, description, address, and
                      contact information.
                    </p>
                  </div>
                </li>

                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#24A83E] text-sm font-bold text-white">
                    2
                  </span>
                  <div>
                    <p className="font-semibold text-gray-800">
                      Upload verification proof
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-gray-600">
                      Attach a clear image or PDF of an appropriate clinic
                      verification document.
                    </p>
                  </div>
                </li>

                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#24A83E] text-sm font-bold text-white">
                    3
                  </span>
                  <div>
                    <p className="font-semibold text-gray-800">
                      Administrator review
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-gray-600">
                      The administrator reviews the clinic details and
                      submitted proof before deciding on the application.
                    </p>
                  </div>
                </li>
              </ol>
            </section>

            {submittedClinic && (
              <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-gray-800">
                    Submission Details
                  </h2>

                  <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                    {submittedClinic.clinic_status || "pending"}
                  </span>
                </div>

                <h3 className="mt-4 break-words text-xl font-bold text-[#244a2a]">
                  {submittedClinic.clinic_name}
                </h3>

                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-600">
                  {submittedClinic.clinic_desc}
                </p>

                <div className="mt-5 space-y-3 border-t border-gray-100 pt-4 text-sm">
                  <div>
                    <p className="font-semibold text-gray-700">Address</p>
                    <p className="mt-1 break-words text-gray-600">
                      {submittedClinic.clinic_address}
                    </p>
                  </div>

                  <div>
                    <p className="font-semibold text-gray-700">Contact</p>
                    <p className="mt-1 break-words text-gray-600">
                      {submittedClinic.clinic_contact_info}
                    </p>
                  </div>

                  <div>
                    <p className="font-semibold text-gray-700">
                      Proof document
                    </p>
                    <p className="mt-1 break-all text-gray-600">
                      {submittedClinic.proof_name}
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-green-700">
                  Submission saved successfully. Your clinic is awaiting
                  administrator review.
                </p>
              </section>
            )}
          </aside>
        </div>
      </main>

      <footer className="mt-10 border-t-4 border-[#0b7a1b] bg-[#eef8e8] text-[#2f4a2b]">
        <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6 lg:px-10">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.8fr_1fr] lg:gap-16">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex h-24 w-[120px] items-center justify-center overflow-hidden rounded-lg border border-[#ff3b3b] bg-[#FFCECE]">
                  <img
                    src={ribbon}
                    alt="HIVe ribbon icon"
                    className="h-[76px] w-[76px] object-contain"
                  />
                </div>

                <div className="flex items-center justify-center overflow-hidden">
                  <img
                    src={logoXBg}
                    alt="HIVe wordmark"
                    className="h-[74px] w-auto object-contain"
                  />
                </div>
              </div>

              <p className="max-w-[320px] text-[0.92rem] leading-relaxed text-[#466243]">
                A comprehensive clinic portal supporting HIV education,
                testing services, and patient care management.
              </p>
            </div>

            <div>
              <h3 className="text-xl font-medium uppercase tracking-wide text-[#1f3f1f]">
                Quick Links
              </h3>

              <ul className="mt-6 space-y-2 text-[0.92rem]">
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

            <div>
              <h3 className="text-xl font-medium uppercase tracking-wide text-[#1f3f1f]">
                Health Resources
              </h3>

              <ul className="mt-6 space-y-2 text-[0.92rem]">
                {healthResources.map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 transition-colors hover:text-[#0b7a1b] hover:underline"
                    >
                      {item.label}
                      <span aria-hidden="true">↗</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-8 border-t border-[#0b7a1b] pt-5 text-center text-sm text-[#4e694a]">
            © 2026 HIVe Public Health Platform. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default ClinicServices;
