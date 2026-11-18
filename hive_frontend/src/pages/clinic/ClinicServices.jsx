import { API_BASE, getCookie } from "../../UserContext";
import { useCallback, useEffect, useMemo, useState } from "react";

const emptyForm = {
  clinic_name: "",
  clinic_desc: "",
  clinic_address: "",
  clinic_contact_info: "",
};

const emptyServiceForm = {
  title: "",
  category: "testing",
  description: "",
};

const serviceCategories = [
  { value: "testing", label: "HIV Testing" },
  { value: "consultation", label: "Consultation" },
  { value: "prevention", label: "Prevention" },
  { value: "treatment", label: "Treatment and Care" },
  { value: "other", label: "Other Services" },
];

// Process guide shown at the top so users understand how the system works
const processSteps = [
  { title: "Register Clinic", text: "Click “Add Clinic” and upload your proof document." },
  { title: "Admin Review", text: "An administrator checks your clinic. Approved clinics become Active and Registered." },
  { title: "Add Services & Schedule", text: "Once Active, press “View Services” on your clinic row to add services and their schedules." },
  { title: "Service Approval", text: "Each service is reviewed by an administrator before it is shown." },
];

const API_BASE_URL = (API_BASE || "").replace(/\/+$/, "");
const MAX_SERVICE_FILE_SIZE = 5 * 1024 * 1024;
const MAX_CLINIC_FILE_SIZE = 10 * 1024 * 1024;

const weekDays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const emptyScheduleForm = {
  days: [],
  start_time: "",
  end_time: "",
  slot_duration: "30",
  slot_capacity: "",
  is_available: true,
  note: "",
};

// Backend endpoints used for editing services and managing schedules.
// Change these if your Django URLs are named differently.
const serviceDetailUrl = (serviceId, clinicId) =>
  `${API_BASE_URL}/public_hive/clinic-services/${serviceId}/?clinic_id=${encodeURIComponent(clinicId)}`;

const scheduleListUrl = (serviceId, clinicId) =>
  `${API_BASE_URL}/public_hive/clinic-services/${serviceId}/schedules/?clinic_id=${encodeURIComponent(clinicId)}`;

const scheduleDetailUrl = (scheduleId, clinicId) =>
  `${API_BASE_URL}/public_hive/service-schedules/${scheduleId}/?clinic_id=${encodeURIComponent(clinicId)}`;

function getServiceId(service) {
  return service?.id ?? service?.service_id;
}

function getScheduleId(slot) {
  return slot?.id ?? slot?.schedule_id;
}

function toTimeInput(value) {
  return value ? String(value).slice(0, 5) : "";
}

function formatTime(value) {
  if (!value) return "—";
  const [h, m] = String(value).split(":");
  const hour = Number(h);
  if (Number.isNaN(hour)) return String(value);
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${(m || "00").slice(0, 2)} ${suffix}`;
}

function formatDate(dateString) {
  if (!dateString) return "—";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getStatusStyle(status) {
  const normalized = String(status || "pending").toLowerCase();
  if (["approved", "active", "verified"].includes(normalized)) {
    return "border-[#FF3D3D] bg-white text-[#B22222]";
  }
  if (["rejected", "declined", "disapproved", "inactive"].includes(normalized)) {
    return "border-[#B22222]/40 bg-[#FFE4E1] text-[#B22222]";
  }
  return "border-amber-300 bg-amber-50 text-amber-700";
}

function getServiceStatusStyle(status) {
  const normalized = String(status || "pending").toLowerCase();
  if (normalized === "approved") return "border-green-200 bg-green-50 text-green-700";
  if (normalized === "rejected") return "border-red-200 bg-red-50 text-red-700";
  return "border-amber-200 bg-amber-50 text-amber-700";
}

// "active"   = approved by the administrator -> a Registered Clinic
// "pending"  = still waiting for the administrator
// "rejected" = disapproved/rejected -> NOT registered, and nothing left to wait for
function getClinicState(clinic) {
  const status = String(clinic?.clinic_status || "pending").toLowerCase();
  if (["approved", "active", "verified"].includes(status)) return "active";
  if (["rejected", "declined", "disapproved", "inactive"].includes(status)) return "rejected";
  return "pending";
}

function getServiceStatusLabel(status) {
  const normalized = String(status || "pending").toLowerCase();
  if (normalized === "approved") return "Approved";
  if (normalized === "rejected") return "Rejected";
  return "Pending Approval";
}

function getErrorMessage(result, fallback) {
  if (!result || typeof result !== "object") return fallback;
  if (result.message) return result.message;
  if (result.detail) return result.detail;

  return (
    Object.entries(result)
      .map(([field, errors]) => {
        const message = Array.isArray(errors)
          ? errors.join(" ")
          : typeof errors === "string"
          ? errors
          : JSON.stringify(errors);
        return `${field}: ${message}`;
      })
      .join(" ") || fallback
  );
}

function validateProofFile(file, maxSize, label) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  const allowedExtensions = ["jpg", "jpeg", "png", "webp", "pdf"];
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

  if (!allowedExtensions.includes(extension) || !allowedTypes.includes(file.type)) {
    return "Please upload a JPG, PNG, WEBP, or PDF document.";
  }
  if (file.size > maxSize) {
    return `The ${label} must not exceed ${Math.round(maxSize / (1024 * 1024))} MB.`;
  }
  return "";
}

/* Small icons */
const EyeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const PencilIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
);

const CalendarIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="17" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </svg>
);

function ClinicServices() {
  // Clinic registration state
  const [form, setForm] = useState(emptyForm);
  const [proofFiles, setProofFiles] = useState([]);

  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAddClinicModal, setShowAddClinicModal] = useState(false);

  // Clinic list state
  const [clinics, setClinics] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoadingClinics, setIsLoadingClinics] = useState(true);
  const [clinicListError, setClinicListError] = useState("");
  const [selectedClinic, setSelectedClinic] = useState(null);

  // Clinic services state
  const [serviceClinic, setServiceClinic] = useState(null);
  const [clinicServices, setClinicServices] = useState([]);
  const [isLoadingServices, setIsLoadingServices] = useState(false);
  const [isSavingService, setIsSavingService] = useState(false);
  const [serviceError, setServiceError] = useState("");
  const [serviceSuccess, setServiceSuccess] = useState("");
  const [showAddServiceForm, setShowAddServiceForm] = useState(false);
  const [serviceForm, setServiceForm] = useState(emptyServiceForm);
  const [serviceDocuments, setServiceDocuments] = useState([]);
  const [expandedServiceId, setExpandedServiceId] = useState(null);
  const [schedulesByService, setSchedulesByService] = useState({});
  const [loadingScheduleFor, setLoadingScheduleFor] = useState(null);

  // Edit service state
  const [editingService, setEditingService] = useState(null);
  const [editServiceForm, setEditServiceForm] = useState(emptyServiceForm);
  const [isSavingServiceEdit, setIsSavingServiceEdit] = useState(false);
  const [editServiceError, setEditServiceError] = useState("");

  // Schedule slot state: { service, schedule } (schedule is null when adding)
  const [scheduleModal, setScheduleModal] = useState(null);
  const [scheduleForm, setScheduleForm] = useState(emptyScheduleForm);
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);
  const [scheduleFormError, setScheduleFormError] = useState("");

  // Clinic updates state
  const [showClinicUpdatesModal, setShowClinicUpdatesModal] = useState(false);
  const [updateClinic, setUpdateClinic] = useState(null);
  const [clinicUpdates, setClinicUpdates] = useState([]);
  const [updateDescription, setUpdateDescription] = useState("");
  const [updateProofFile, setUpdateProofFile] = useState(null);
  const [isLoadingUpdates, setIsLoadingUpdates] = useState(false);
  const [isSavingUpdate, setIsSavingUpdate] = useState(false);
  const [updateError, setUpdateError] = useState("");
  const [updateSuccess, setUpdateSuccess] = useState("");

  // Clinic details edit state
  const [clinicEditForm, setClinicEditForm] = useState({
    clinic_name: "",
    clinic_contact_info: "",
    clinic_address: "",
    clinic_desc: "",
  });
  const [isSavingClinicDetails, setIsSavingClinicDetails] = useState(false);
  const [clinicDetailsError, setClinicDetailsError] = useState("");
  const [clinicDetailsSuccess, setClinicDetailsSuccess] = useState("");

  const inputClass =
    "w-full rounded-xl border border-[#E0E0E0] bg-white px-4 py-3 text-[#1A1A1A] outline-none transition placeholder:text-gray-400 focus:border-[#B22222] focus:ring-2 focus:ring-[#FF3D3D]/20 disabled:cursor-not-allowed disabled:bg-gray-50";

  // ---------------------------------------------------------
  // Clinic updates
  // ---------------------------------------------------------
  const fetchClinicUpdates = useCallback(async (clinic) => {
    if (!clinic?.clinic_id) return;

    setIsLoadingUpdates(true);
    setUpdateError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/public_hive/clinic-updates/?clinic_id=${clinic.clinic_id}`,
        {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/json" },
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(getErrorMessage(result, "Unable to load clinic updates."));
      }

      setClinicUpdates(Array.isArray(result.updates) ? result.updates : []);
    } catch (error) {
      setUpdateError(error.message || "Unable to load clinic updates.");
    } finally {
      setIsLoadingUpdates(false);
    }
  }, []);

  const openClinicUpdates = async (clinic) => {
    setUpdateClinic(clinic);
    setUpdateDescription("");
    setUpdateProofFile(null);
    setClinicUpdates([]);
    setUpdateError("");
    setUpdateSuccess("");

    setClinicEditForm({
      clinic_name: clinic.clinic_name || "",
      clinic_contact_info: clinic.clinic_contact_info || "",
      clinic_address: clinic.clinic_address || "",
      clinic_desc: clinic.clinic_desc || "",
    });

    setClinicDetailsError("");
    setClinicDetailsSuccess("");
    setShowClinicUpdatesModal(true);

    await fetchClinicUpdates(clinic);
  };

  const closeClinicUpdates = () => {
    if (isSavingUpdate) return;

    setShowClinicUpdatesModal(false);
    setUpdateClinic(null);
    setUpdateDescription("");
    setUpdateProofFile(null);
    setClinicUpdates([]);
    setUpdateError("");
    setUpdateSuccess("");
  };

  const handleSaveClinicDetails = async (event) => {
    event.preventDefault();

    if (!updateClinic || isSavingClinicDetails) return;

    setClinicDetailsError("");
    setClinicDetailsSuccess("");

    if (!clinicEditForm.clinic_name.trim()) {
      setClinicDetailsError("Clinic name is required.");
      return;
    }

    setIsSavingClinicDetails(true);

    try {
      const updatedDetails = {
        clinic_name: clinicEditForm.clinic_name.trim(),
        clinic_contact_info: clinicEditForm.clinic_contact_info.trim(),
        clinic_address: clinicEditForm.clinic_address.trim(),
        clinic_desc: clinicEditForm.clinic_desc.trim(),
      };

      const response = await fetch(
        `${API_BASE_URL}/public_hive/clinics/${updateClinic.clinic_id}/update/`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
          body: JSON.stringify(updatedDetails),
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || result.success === false) {
        throw new Error(getErrorMessage(result, "Unable to update clinic information."));
      }

      const merged = { ...updatedDetails, ...(result.clinic || {}) };

      // Keep the list, the open modal and the details pop-up in sync
      setClinics((previous) =>
        previous.map((clinic) =>
          clinic.clinic_id === updateClinic.clinic_id ? { ...clinic, ...merged } : clinic
        )
      );
      setUpdateClinic((previous) => ({ ...previous, ...merged }));
      setSelectedClinic((previous) =>
        previous?.clinic_id === updateClinic.clinic_id ? { ...previous, ...merged } : previous
      );

      setClinicEditForm({
        clinic_name: merged.clinic_name || "",
        clinic_contact_info: merged.clinic_contact_info || "",
        clinic_address: merged.clinic_address || "",
        clinic_desc: merged.clinic_desc || "",
      });

      setClinicDetailsSuccess(result.message || "Clinic information updated successfully.");
    } catch (error) {
      setClinicDetailsError(error.message || "Unable to update clinic information.");
    } finally {
      setIsSavingClinicDetails(false);
    }
  };

  const handleUpdateProofChange = (event) => {
    const file = event.target.files?.[0];

    setUpdateError("");
    setUpdateSuccess("");

    if (!file) {
      setUpdateProofFile(null);
      return;
    }

    const problem = validateProofFile(file, MAX_CLINIC_FILE_SIZE, "supporting document");
    if (problem) {
      setUpdateError(problem);
      event.target.value = "";
      setUpdateProofFile(null);
      return;
    }

    setUpdateProofFile(file);
  };

  const handleClinicUpdateSubmit = async (event) => {
    event.preventDefault();

    if (isSavingUpdate || !updateClinic) return;

    setUpdateError("");
    setUpdateSuccess("");

    if (!updateDescription.trim()) {
      setUpdateError("Please enter a description of the clinic update.");
      return;
    }

    const formData = new FormData();
    formData.append("clinic_id", updateClinic.clinic_id);
    formData.append("update_desc", updateDescription.trim());
    if (updateProofFile) formData.append("proof_document", updateProofFile);

    setIsSavingUpdate(true);

    try {
      const response = await fetch(`${API_BASE_URL}/public_hive/clinic-updates/`, {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "X-CSRFToken": getCookie("csrftoken") || "",
        },
        body: formData,
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(getErrorMessage(result, "Unable to submit the clinic update."));
      }

      setUpdateSuccess(
        result.message || "Your clinic update was submitted for administrator review."
      );
      setUpdateDescription("");
      setUpdateProofFile(null);

      const fileInput = document.getElementById("clinic_update_proof");
      if (fileInput) fileInput.value = "";

      await fetchClinicUpdates(updateClinic);
    } catch (error) {
      setUpdateError(error.message || "Unable to submit the clinic update. Please try again.");
    } finally {
      setIsSavingUpdate(false);
    }
  };

  // ---------------------------------------------------------
  // Effects
  // ---------------------------------------------------------
  useEffect(() => {
    document.title = "Clinic Services | HIVe";
  }, []);

  // Professional typeface (Inter)
  useEffect(() => {
    const id = "inter-font";
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap";
    document.head.appendChild(link);
  }, []);

  // ---------------------------------------------------------
  // Clinic records
  // ---------------------------------------------------------
  const fetchClinics = useCallback(async () => {
    setIsLoadingClinics(true);
    setClinicListError("");

    try {
      const response = await fetch(`${API_BASE_URL}/public_hive/clinics/`, {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        if (response.status === 401 || response.status === 403) {
          throw new Error(
            "Your session may have expired, or you are not authorized to view clinics."
          );
        }
        throw new Error(getErrorMessage(result, "Unable to load clinic records."));
      }

      setClinics(Array.isArray(result.clinics) ? result.clinics : []);
    } catch (error) {
      setClinicListError(
        error.message || "Unable to connect to the server. Please try again."
      );
    } finally {
      setIsLoadingClinics(false);
    }
  }, []);

  useEffect(() => {
    fetchClinics();
  }, [fetchClinics]);

  const filteredClinics = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    const matched = query
      ? clinics.filter((clinic) =>
          [clinic.clinic_id, clinic.clinic_name, clinic.clinic_address, clinic.clinic_status].some(
            (value) => String(value ?? "").toLowerCase().includes(query)
          )
        )
      : clinics;

    // Ascending order: first clinic (#1) at the top, newest clinic last.
    return [...matched].sort((a, b) => Number(a.clinic_id) - Number(b.clinic_id));
  }, [clinics, searchTerm]);

  // ---------------------------------------------------------
  // Clinic registration handlers
  // ---------------------------------------------------------
  const openAddClinicModal = () => {
    setFormError("");
    setSuccessMessage("");
    setShowAddClinicModal(true);
  };

  const closeAddClinicModal = () => {
    if (isSubmitting) return;
    setShowAddClinicModal(false);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFormError("");
    setSuccessMessage("");
  };

  const handleProofChange = (event, index) => {
    const file = event.target.files?.[0];

    setFormError("");
    setSuccessMessage("");

    if (!file) return;

    const problem = validateProofFile(
      file,
      MAX_CLINIC_FILE_SIZE,
      `document ${index + 1}`
    );

    if (problem) {
      setFormError(problem);
      event.target.value = "";
      return;
    }

    setProofFiles((current) => {
      const next = [...current];
      next[index] = file;
      return next;
    });
  };

  const removeProof = (index) => {
    setProofFiles((current) => {
      const next = [...current];
      next[index] = null;
      return next;
    });

    const input = document.getElementById(`proof_document_${index + 1}`);
    if (input) input.value = "";

    setFormError("");
    setSuccessMessage("");
  };

  const clearForm = () => {
    setForm(emptyForm);
    setProofFiles([]);
    setFormError("");
    setSuccessMessage("");

    [1, 2, 3].forEach((number) => {
      const input = document.getElementById(`proof_document_${number}`);
      if (input) input.value = "";
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) return;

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

    const selectedProofFiles = proofFiles.filter(Boolean);

    if (selectedProofFiles.length < 2) {
      setFormError("Please upload at least 2 clinic verification documents.");

      const missingIndex = proofFiles.findIndex((file) => !file);
      const inputNumber = missingIndex === -1 ? 1 : missingIndex + 1;

      document.getElementById(`proof_document_${inputNumber}`)?.focus();

      return;
    }

    if (selectedProofFiles.length > 3) {
      setFormError("You can upload a maximum of 3 documents.");
      return;
    }

    const formData = new FormData();

    formData.append("clinic_name", form.clinic_name.trim());
    formData.append("clinic_desc", form.clinic_desc.trim());
    formData.append("clinic_address", form.clinic_address.trim());
    formData.append("clinic_contact_info", form.clinic_contact_info.trim());

    selectedProofFiles.forEach((file) => {
      formData.append("proof_documents", file);
    });

    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/public_hive/add-clinic/`, {
        method: "POST",
        credentials: "include",
        headers: {
          "X-CSRFToken": getCookie("csrftoken") || "",
        },
        body: formData,
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        if (response.status === 401 || response.status === 403) {
          throw new Error(
            result.detail ||
              result.message ||
              "Your session may have expired or you are not authorized. Please sign in again."
          );
        }

        throw new Error(
          getErrorMessage(
            result,
            "Unable to submit your clinic information. Please try again."
          )
        );
      }

      setSuccessMessage(
        result.message ||
          "Your clinic submission was saved and is pending administrator review."
      );

      setForm(emptyForm);
      setProofFiles([]);
      setShowAddClinicModal(false);

      [1, 2, 3].forEach((number) => {
        const input = document.getElementById(`proof_document_${number}`);
        if (input) input.value = "";
      });

      await fetchClinics();
    } catch (error) {
      setFormError(
        error.message || "Unable to connect to the server. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const fetchClinicServices = useCallback(async (clinicId) => {
    if (!clinicId) {
      setServiceError("Please select a clinic first.");
      return;
    }

    setIsLoadingServices(true);
    setServiceError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/public_hive/clinic-services/?clinic_id=${encodeURIComponent(clinicId)}`,
        {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/json" },
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        if (response.status === 401) {
          throw new Error("You are not authenticated. Please sign in again.");
        }

        if (response.status === 403) {
          throw new Error(
            result.detail ||
              result.message ||
              "Your clinic must be active and authorized to manage services."
          );
        }

        throw new Error(
          getErrorMessage(
            result,
            "Unable to retrieve clinic services. Please check your clinic account."
          )
        );
      }

      setClinicServices(
        Array.isArray(result.services) ? result.services : []
      );
    } catch (error) {
      setServiceError(error.message || "Unable to load clinic services.");
    } finally {
      setIsLoadingServices(false);
    }
  }, []);

  const resetServiceForm = () => {
    setServiceForm(emptyServiceForm);
    setServiceDocuments([]);
    const input = document.getElementById("service_documents");
    if (input) input.value = "";
  };

  const openServiceModal = async (clinic) => {
    setServiceClinic(clinic);
    setServiceForm(emptyServiceForm);
    setServiceDocuments([]);
    setClinicServices([]);
    setServiceError("");
    setServiceSuccess("");
    setShowAddServiceForm(false);
    setExpandedServiceId(null);
    setSchedulesByService({});

    await fetchClinicServices(clinic.clinic_id);
  };

  const closeServiceModal = () => {
    if (isSavingService) return;

    setServiceClinic(null);
    setServiceForm(emptyServiceForm);
    setServiceDocuments([]);
    setClinicServices([]);
    setServiceError("");
    setServiceSuccess("");
    setShowAddServiceForm(false);
    setExpandedServiceId(null);
    setSchedulesByService({});
  };

  const handleServiceChange = (event) => {
    const { name, value } = event.target;
    setServiceForm((current) => ({ ...current, [name]: value }));
    setServiceError("");
    setServiceSuccess("");
  };

  const handleServiceDocumentsChange = (event) => {
    const files = Array.from(event.target.files || []);

    setServiceError("");
    setServiceSuccess("");

    if (files.length === 0) {
      setServiceDocuments([]);
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png"];
    const allowedExtensions = ["jpg", "jpeg", "png"];

    for (const file of files) {
      const extension = file.name.split(".").pop()?.toLowerCase();

      if (!allowedExtensions.includes(extension) || !allowedTypes.includes(file.type)) {
        setServiceError("Only JPG, JPEG, and PNG supporting document photos are allowed.");
        event.target.value = "";
        setServiceDocuments([]);
        return;
      }

      if (file.size > MAX_SERVICE_FILE_SIZE) {
        setServiceError(`The file "${file.name}" exceeds the 5 MB limit.`);
        event.target.value = "";
        setServiceDocuments([]);
        return;
      }
    }

    setServiceDocuments(files);
  };

  const removeServiceDocuments = () => {
    setServiceDocuments([]);
    setServiceError("");
    const input = document.getElementById("service_documents");
    if (input) input.value = "";
  };

  const handleServiceSubmit = async (event) => {
    event.preventDefault();

    if (isSavingService) return;

    setServiceError("");
    setServiceSuccess("");

    if (
      !serviceForm.title.trim() ||
      !serviceForm.category.trim() ||
      !serviceForm.description.trim()
    ) {
      setServiceError("Please complete all required service fields.");
      return;
    }

    if (serviceDocuments.length === 0) {
      setServiceError("Please upload at least one supporting document photo.");
      document.getElementById("service_documents")?.focus();
      return;
    }

    const formData = new FormData();
    formData.append("title", serviceForm.title.trim());
    formData.append("category", serviceForm.category.trim());
    formData.append("description", serviceForm.description.trim());
    serviceDocuments.forEach((file) => formData.append("documents", file));

    if (!serviceClinic?.clinic_id) {
      setServiceError("Please select a clinic first.");
      return;
    }

    formData.append("clinic_id", serviceClinic.clinic_id);

    setIsSavingService(true);

    try {
      // Do not set Content-Type for FormData; the browser adds the boundary.
      const response = await fetch(`${API_BASE_URL}/public_hive/clinic-services/`, {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "X-CSRFToken": getCookie("csrftoken") || "",
        },
        body: formData,
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        if (response.status === 401) {
          throw new Error(
            result.detail ||
              result.message ||
              "You are not authenticated. Please sign in again, then try submitting the service."
          );
        }
        if (response.status === 403) {
          throw new Error(
            result.detail ||
              result.message ||
              "Your clinic account may not be active or you may not have permission to submit services."
          );
        }
        if (response.status === 400) {
          throw new Error(
            getErrorMessage(
              result,
              "The service information or supporting documents are invalid."
            )
          );
        }
        throw new Error(getErrorMessage(result, "Unable to submit the service. Please try again."));
      }

      setServiceSuccess(
        result.message ||
          "Service submitted successfully and is pending administrator approval."
      );
      resetServiceForm();
      setShowAddServiceForm(false);

      await fetchClinicServices(serviceClinic.clinic_id);
    } catch (error) {
      setServiceError(error.message || "Unable to submit the service. Please try again.");
    } finally {
      setIsSavingService(false);
    }
  };

  // ---------------------------------------------------------
  // Service schedules
  // ---------------------------------------------------------
  const fetchSchedules = useCallback(async (service) => {
    const serviceId = getServiceId(service);
    if (serviceId === undefined || serviceId === null) return;

    if (!serviceClinic?.clinic_id) {
      setServiceError("Please select a clinic first.");
      return;
    }

    setLoadingScheduleFor(serviceId);

    try {
      const response = await fetch(
        scheduleListUrl(serviceId, serviceClinic.clinic_id),
        {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/json" },
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || result.success === false) {
        throw new Error(getErrorMessage(result, "Unable to load the schedule."));
      }

      const list = Array.isArray(result.schedules)
        ? result.schedules
        : Array.isArray(result)
        ? result
        : [];

      setSchedulesByService((previous) => ({ ...previous, [serviceId]: list }));
    } catch (error) {
      setServiceError(error.message || "Unable to load the schedule.");
    } finally {
      setLoadingScheduleFor(null);
    }
  }, [serviceClinic]);

  const toggleServiceDetails = (rowId, service) => {
    if (expandedServiceId === rowId) {
      setExpandedServiceId(null);
      return;
    }
    setExpandedServiceId(rowId);
    fetchSchedules(service);
  };

  const openScheduleModal = (service, schedule = null) => {
    setScheduleModal({ service, schedule });
    setScheduleFormError("");
    setScheduleForm(
      schedule
        ? {
            days: [schedule.day_of_week ?? schedule.day ?? "Monday"],
            start_time: toTimeInput(schedule.start_time),
            end_time: toTimeInput(schedule.end_time),
            slot_duration: String(schedule.slot_duration ?? 30),
            slot_capacity: String(schedule.slot_capacity ?? schedule.capacity ?? ""),
            is_available: schedule.is_available ?? true,
            note: schedule.note ?? "",
          }
        : emptyScheduleForm
    );
  };

  const closeScheduleModal = () => {
    if (isSavingSchedule) return;
    setScheduleModal(null);
    setScheduleFormError("");
  };

  const setScheduleDays = (days) => {
    setScheduleForm((previous) => ({ ...previous, days }));
    setScheduleFormError("");
  };

  const toggleScheduleDay = (day) => {
    // Editing one existing slot: a slot belongs to a single day.
    if (scheduleModal?.schedule) {
      setScheduleDays([day]);
      return;
    }

    setScheduleForm((previous) => {
      const selected = previous.days.includes(day);
      const days = selected
        ? previous.days.filter((item) => item !== day)
        : weekDays.filter((item) => item === day || previous.days.includes(item));
      return { ...previous, days };
    });
    setScheduleFormError("");
  };

  const handleScheduleSubmit = async (event) => {
    event.preventDefault();

    if (!scheduleModal || isSavingSchedule) return;

    const { service, schedule } = scheduleModal;
    const isEdit = Boolean(schedule);

    if (!serviceClinic?.clinic_id) {
      setScheduleFormError("Please select a clinic first.");
      return;
    }
    setScheduleFormError("");

    if (scheduleForm.days.length === 0) {
      setScheduleFormError("Please pick at least one day of the week.");
      return;
    }

    if (!scheduleForm.start_time || !scheduleForm.end_time) {
      setScheduleFormError("Please set both a start time and an end time.");
      return;
    }

    if (scheduleForm.end_time <= scheduleForm.start_time) {
      setScheduleFormError("The end time must be later than the start time.");
      return;
    }

    const capacity = Number(scheduleForm.slot_capacity);
    if (!Number.isInteger(capacity) || capacity < 1) {
      setScheduleFormError("Slot capacity must be a whole number of at least 1.");
      return;
    }

    const duration = Number(scheduleForm.slot_duration);

    if (!Number.isInteger(duration) || duration < 1) {
      setScheduleFormError("Slot duration must be at least 1 minute.");
      return;
    }

    const [startHour, startMinute] = scheduleForm.start_time.split(":").map(Number);
    const [endHour, endMinute] = scheduleForm.end_time.split(":").map(Number);

    const totalMinutes = endHour * 60 + endMinute - (startHour * 60 + startMinute);

    if (duration > totalMinutes) {
      setScheduleFormError("Slot duration cannot exceed the schedule time range.");
      return;
    }

    const base = {
      start_time: scheduleForm.start_time,
      end_time: scheduleForm.end_time,
      slot_duration: duration,
      slot_capacity: capacity,
      is_available: scheduleForm.is_available,
      note: scheduleForm.note.trim(),
    };

    const send = async (url, method, day) => {
      const response = await fetch(url, {
        method,
        credentials: "include",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-CSRFToken": getCookie("csrftoken") || "",
        },
        body: JSON.stringify({ ...base, day_of_week: day }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || result.success === false) {
        throw new Error(
          getErrorMessage(result, "Unable to save the schedule. Please try again.")
        );
      }

      return result;
    };

    setIsSavingSchedule(true);

    try {
      if (isEdit) {
        const result = await send(
          scheduleDetailUrl(getScheduleId(schedule), serviceClinic.clinic_id),
          "PATCH",
          scheduleForm.days[0]
        );

        setServiceError("");
        setServiceSuccess(result.message || "Schedule updated successfully.");
        setScheduleModal(null);
        await fetchSchedules(service);
        return;
      }

      // Adding: one slot is created for every selected day.
      const failedDays = [];
      let lastMessage = "";
      let savedCount = 0;

      for (const day of scheduleForm.days) {
        try {
          await send(
            scheduleListUrl(getServiceId(service), serviceClinic.clinic_id),
            "POST",
            day
          );
          savedCount += 1;
        } catch (error) {
          failedDays.push(day);
          lastMessage = error.message;
        }
      }

      if (savedCount > 0) await fetchSchedules(service);

      if (failedDays.length > 0) {
        // Keep the form open with only the days that still need saving.
        setScheduleDays(failedDays);
        setScheduleFormError(
          savedCount > 0
            ? `Saved ${savedCount} day(s), but could not save ${failedDays.join(", ")}. ${lastMessage}`
            : lastMessage || "Unable to save the schedule. Please try again."
        );
        return;
      }

      setServiceError("");
      setServiceSuccess(
        savedCount === 1
          ? "Schedule added successfully."
          : `Schedule added for ${savedCount} days.`
      );
      setScheduleModal(null);
    } catch (error) {
      setScheduleFormError(error.message || "Unable to save the schedule.");
    } finally {
      setIsSavingSchedule(false);
    }
  };

  // ---------------------------------------------------------
  // Edit service
  // ---------------------------------------------------------
  const openEditService = (service) => {
    setEditingService(service);
    setEditServiceError("");
    setEditServiceForm({
      title: service.title || "",
      category: service.category || "other",
      description: service.description || "",
    });
  };

  const closeEditService = () => {
    if (isSavingServiceEdit) return;
    setEditingService(null);
    setEditServiceError("");
  };

  const handleEditServiceSubmit = async (event) => {
    event.preventDefault();

    if (!editingService || isSavingServiceEdit) return;

    setEditServiceError("");

    // Only the service name and description are editable.
    if (!editServiceForm.title.trim() || !editServiceForm.description.trim()) {
      setEditServiceError("Please provide a service name and description.");
      return;
    }

    if (!serviceClinic?.clinic_id) {
      setEditServiceError("Please select a clinic first.");
      return;
    }

    // Do not include category in the edit request.
    const payload = {
      title: editServiceForm.title.trim(),
      description: editServiceForm.description.trim(),
    };

    setIsSavingServiceEdit(true);

    try {
      const response = await fetch(
        serviceDetailUrl(getServiceId(editingService), serviceClinic.clinic_id),
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || result.success === false) {
        throw new Error(
          getErrorMessage(
            result,
            "Unable to submit the service edit request. Please try again."
          )
        );
      }

      // IMPORTANT:
      // Do not update clinicServices here.
      // The existing service remains unchanged until Admin approval.

      setServiceError("");
      setServiceSuccess(
        result.message ||
          "Service edit request submitted. It will be applied after administrator approval."
      );

      setEditingService(null);
    } catch (error) {
      setEditServiceError(
        error.message || "Unable to submit the service edit request."
      );
    } finally {
      setIsSavingServiceEdit(false);
    }
  };

  // Close pop-ups with the Escape key
  useEffect(() => {
    if (
      !showAddClinicModal &&
      !serviceClinic &&
      !showClinicUpdatesModal &&
      !selectedClinic &&
      !scheduleModal &&
      !editingService
    ) {
      return undefined;
    }

    const handleEscape = (event) => {
      if (event.key !== "Escape") return;

      if (scheduleModal) {
        closeScheduleModal();
      } else if (editingService) {
        closeEditService();
      } else if (showClinicUpdatesModal) {
        closeClinicUpdates();
      } else if (serviceClinic) {
        closeServiceModal();
      } else if (showAddClinicModal) {
        closeAddClinicModal();
      } else if (selectedClinic) {
        setSelectedClinic(null);
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    showAddClinicModal,
    serviceClinic,
    showClinicUpdatesModal,
    selectedClinic,
    scheduleModal,
    editingService,
    isSubmitting,
    isSavingService,
    isSavingUpdate,
    isSavingSchedule,
    isSavingServiceEdit,
  ]);

  const isActive = (clinic) => getClinicState(clinic) === "active";

  const getScheduleSummary = (service) => {
    const list = schedulesByService[getServiceId(service)] ?? service.schedules;
    if (!Array.isArray(list)) return "—";
    if (list.length === 0) return "No schedule yet";
    return `${list.length} slot${list.length === 1 ? "" : "s"}`;
  };

  // ---------------------------------------------------------
  // Page
  // ---------------------------------------------------------
  return (
    <div
      className="min-h-screen bg-[#FFF5F3] text-[#1A1A1A] antialiased"
      style={{ fontFamily: '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif' }}
    >
      {/* Page header band */}
      <header className="bg-gradient-to-r from-[#1A1A1A] via-[#3a0d0d] to-[#B22222]">
        <div className="mx-auto w-full max-w-[1600px] px-4 py-9 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
            Clinic Services
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/75">
            Register your clinic, wait for approval, then add the healthcare services you offer.
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1600px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            {successMessage && !showAddClinicModal && (
              <div
                role="status"
                className="mb-6 rounded-xl border border-green-200 bg-green-50 px-4 py-4 text-sm leading-relaxed text-green-800"
              >
                <p className="font-semibold">Clinic submitted successfully!</p>
                <p className="mt-1">{successMessage}</p>
              </div>
            )}

            {/* Clinics panel */}
            <section className="overflow-hidden rounded-2xl border border-[#E0E0E0] bg-white shadow-sm">
              {/*
                ONE ROW toolbar:
                [ Total HIV Clinics | Records Displaying ]      [ Search ] [ + Add Clinic ]
                (the "Clinics" title and its description were removed)
              */}
              <div className="flex flex-col gap-4 border-b border-[#E0E0E0] bg-[#FFF5F3] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
                {/* Counters */}
                <div className="flex w-full items-center justify-center gap-5 rounded-xl border border-[#E0E0E0] bg-white px-4 py-2.5 sm:gap-8 lg:w-auto lg:justify-start lg:px-6">
                  <div className="text-center">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1A1A1A]/60">
                      Total HIV Clinics
                    </p>
                    <p className="mt-0.5 text-xl font-bold leading-none text-[#B22222]">
                      {isLoadingClinics ? "—" : clinics.length}
                    </p>
                  </div>

                  <div className="h-10 w-px bg-[#E0E0E0]" aria-hidden="true" />

                  <div className="text-center">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1A1A1A]/60">
                      Records Displaying
                    </p>
                    <p className="mt-0.5 text-xl font-bold leading-none text-[#B22222]">
                      {isLoadingClinics ? "…" : `${filteredClinics.length} of ${clinics.length}`}
                    </p>
                  </div>
                </div>

                {/* Search + Add Clinic */}
                <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto">
                  <label className="relative block w-full min-w-0 sm:flex-1 lg:w-72 lg:flex-none">
                    <span className="sr-only">Search clinics</span>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                    >
                      <circle cx="11" cy="11" r="8" />
                      <path d="m21 21-4.35-4.35" />
                    </svg>
                    <input
                      type="search"
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                      placeholder="Search clinics..."
                      className="h-11 w-full rounded-full border border-[#E0E0E0] bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#B22222] focus:ring-2 focus:ring-[#FF3D3D]/20"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={openAddClinicModal}
                    className="inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 focus:outline-none focus:ring-4 focus:ring-[#FF3D3D]/30"
                  >
                    <span className="text-lg leading-none">+</span>
                    Add Clinic
                  </button>
                </div>
              </div>

              {clinicListError && (
                <div role="alert" className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 sm:m-7">
                  <p className="font-semibold text-red-800">Unable to load clinics</p>
                  <p className="mt-1 text-sm leading-relaxed text-red-700">{clinicListError}</p>
                  <button
                    type="button"
                    onClick={fetchClinics}
                    className="mt-3 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
                  >
                    Try Again
                  </button>
                </div>
              )}

              {/* ================= CLINIC TABLE ================= */}
              <div className="w-full overflow-x-auto">
                <table className="w-full min-w-[950px] border-collapse text-left">
                  <thead>
                    <tr className="bg-[#1A1A1A]">
                      {["ID", "Clinic", "Type", "Address", "Created Date", "Status", "Actions"].map(
                        (heading) => (
                          <th
                            key={heading}
                            className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-white"
                          >
                            {heading}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#E0E0E0]">
                    {isLoadingClinics && (
                      <tr>
                        <td colSpan={7} className="px-5 py-16 text-center">
                          <div className="flex flex-col items-center gap-3">
                            <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#E0E0E0] border-t-[#FF3D3D]" />
                            <p className="text-sm text-gray-500">Loading clinic records...</p>
                          </div>
                        </td>
                      </tr>
                    )}

                    {!isLoadingClinics &&
                      !clinicListError &&
                      filteredClinics.map((clinic) => (
                        <tr
                          key={clinic.clinic_id}
                          className="transition-colors even:bg-[#FFF5F3] hover:bg-[#FFE4E1]/60"
                        >
                          <td className="whitespace-nowrap px-5 py-5 text-sm font-semibold text-gray-500">
                            #{clinic.clinic_id}
                          </td>
                          <td className="px-5 py-5">
                            <p className="min-w-[160px] break-words font-semibold text-[#1A1A1A]">
                              {clinic.clinic_name || "Unnamed Clinic"}
                            </p>
                          </td>
                          <td className="px-5 py-5">
                            {getClinicState(clinic) === "active" ? (
                              <span className="inline-flex whitespace-nowrap rounded-full border border-[#FF3D3D] bg-white px-3 py-1.5 text-xs font-semibold text-[#B22222]">
                                Registered Clinic
                              </span>
                            ) : getClinicState(clinic) === "pending" ? (
                              <span className="inline-flex whitespace-nowrap rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                                Pending Registration
                              </span>
                            ) : (
                              <span className="inline-flex whitespace-nowrap rounded-full border border-[#E0E0E0] bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-500">
                                Not Registered
                              </span>
                            )}
                          </td>
                          <td className="max-w-[260px] px-5 py-5 text-sm leading-relaxed text-gray-600">
                            <p className="break-words">
                              {clinic.clinic_address || "No address provided"}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-5 py-5 text-sm text-gray-600">
                            {formatDate(clinic.clinic_created_at)}
                          </td>
                          <td className="px-5 py-5">
                            <span
                              className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${getStatusStyle(
                                clinic.clinic_status
                              )}`}
                            >
                              {clinic.clinic_status || "pending"}
                            </span>
                          </td>
                          <td className="px-5 py-5">
                            <div className="flex flex-nowrap items-center gap-2 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setSelectedClinic(clinic)}
                                className="min-w-[96px] rounded-full border-2 border-[#1A1A1A] bg-white px-4 py-1.5 text-sm font-semibold text-[#1A1A1A] transition hover:bg-[#1A1A1A] hover:text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3D3D]/30"
                                aria-label={`View details for ${clinic.clinic_name}`}
                              >
                                View
                              </button>

                              {isActive(clinic) ? (
                                <button
                                  type="button"
                                  onClick={() => openServiceModal(clinic)}
                                  className="min-w-[132px] rounded-full border-2 border-transparent bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-4 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3D3D]/30"
                                  aria-label={`View services for ${clinic.clinic_name}`}
                                >
                                  View Services
                                </button>
                              ) : getClinicState(clinic) === "pending" ? (
                                <span
                                  className="min-w-[132px] cursor-not-allowed rounded-full border-2 border-transparent bg-[#E0E0E0] px-4 py-1.5 text-center text-sm font-medium text-[#1A1A1A]/60"
                                  title="The clinic must be approved before services can be managed."
                                >
                                  Awaiting Approval
                                </span>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      ))}

                    {!isLoadingClinics && !clinicListError && filteredClinics.length === 0 && (
                      <tr>
                        <td colSpan={7}>
                          <EmptyClinics searchTerm={searchTerm} onClear={() => setSearchTerm("")} />
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col gap-2 border-t border-[#E0E0E0] bg-[#FFF5F3] px-5 py-4 text-xs text-gray-500 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                <p>
                  Showing {isLoadingClinics ? "—" : filteredClinics.length}{" "}
                  {filteredClinics.length === 1 ? "clinic" : "clinics"}
                </p>
                <p>HIVe Clinic Records</p>
              </div>
            </section>
          </div>

          {/* How it works: a side guide, not part of the table */}
          <aside
            aria-label="How the clinic process works"
            className="rounded-2xl border border-[#E0E0E0] bg-white p-5 shadow-sm xl:sticky xl:top-6"
          >
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#B22222]">
              How it works
            </h2>

            <ol className="mt-5">
              {processSteps.map((step, index) => (
                <li
                  key={step.title}
                  className={`relative flex items-start gap-3 ${
                    index < processSteps.length - 1 ? "pb-6" : ""
                  }`}
                >
                  {index < processSteps.length - 1 && (
                    <span
                      className="absolute left-4 top-9 -bottom-1 w-px -translate-x-1/2 bg-[#E0E0E0]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#FF3D3D] to-[#B22222] text-sm font-bold text-white">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1A1A1A]">{step.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-gray-500">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </aside>
        </div>

        {/* ================= CLINIC DETAILS MODAL ================= */}
        {selectedClinic && (
          <div
            className="fixed inset-0 z-[55] flex items-center justify-center overflow-y-auto bg-[#1A1A1A]/60 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setSelectedClinic(null);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="clinic-details-modal-title"
              className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E0E0E0] bg-white shadow-2xl"
            >
              <div className="h-2 bg-gradient-to-r from-[#1A1A1A] to-[#B22222]" aria-hidden="true" />

              <div className="p-5 sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {getClinicState(selectedClinic) === "active" && (
                        <span className="rounded-full border border-[#FF3D3D] px-3 py-1 text-xs font-semibold text-[#B22222]">
                          Registered Clinic
                        </span>
                      )}
                      {getClinicState(selectedClinic) === "rejected" && (
                        <span className="rounded-full border border-[#E0E0E0] bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-500">
                          Not Registered
                        </span>
                      )}
                      <span className="text-xs font-semibold text-gray-400">
                        ID #{selectedClinic.clinic_id}
                      </span>
                    </div>

                    <h2
                      id="clinic-details-modal-title"
                      className="mt-3 break-words text-2xl font-bold leading-tight tracking-tight text-[#1A1A1A] sm:text-3xl"
                    >
                      {selectedClinic.clinic_name}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedClinic(null)}
                    aria-label="Close clinic details"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E0E0E0] text-2xl leading-none text-gray-500 transition hover:bg-[#FFE4E1] hover:text-[#B22222]"
                  >
                    ×
                  </button>
                </div>

                <div className="mt-6 rounded-xl bg-[#FFE4E1] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#B22222]">
                    Description
                  </p>
                  <p className="mt-2 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-[#1A1A1A]">
                    {selectedClinic.clinic_desc || "No description provided."}
                  </p>
                </div>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div>
                    <p className="text-sm font-semibold text-gray-500">Address</p>
                    <p className="mt-2 break-words text-sm leading-relaxed text-gray-800">
                      {selectedClinic.clinic_address || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-500">Contact Information</p>
                    <p className="mt-2 break-words text-sm leading-relaxed text-gray-800">
                      {selectedClinic.clinic_contact_info || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-500">Registration Date</p>
                    <p className="mt-2 text-sm text-gray-800">
                      {formatDate(selectedClinic.clinic_created_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-500">Registration Status</p>
                    <span
                      className={`mt-2 inline-flex rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${getStatusStyle(
                        selectedClinic.clinic_status
                      )}`}
                    >
                      {selectedClinic.clinic_status || "pending"}
                    </span>
                  </div>
                </div>

                <div className="mt-8 flex flex-col-reverse gap-3 border-t border-[#E0E0E0] pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setSelectedClinic(null)}
                    className="rounded-full border-2 border-[#1A1A1A] bg-white px-5 py-2.5 font-semibold text-[#1A1A1A] transition hover:bg-[#1A1A1A] hover:text-white"
                  >
                    Close
                  </button>

                  {isActive(selectedClinic) && (
                    <button
                      type="button"
                      onClick={() => {
                        const clinic = selectedClinic;
                        setSelectedClinic(null);
                        openServiceModal(clinic);
                      }}
                      className="rounded-full border-2 border-[#B22222] bg-[#FFE4E1] px-5 py-2.5 font-semibold text-[#B22222] transition hover:bg-[#ffd0cc]"
                    >
                      View Services
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      const clinic = selectedClinic;
                      setSelectedClinic(null);
                      openClinicUpdates(clinic);
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-5 py-2.5 font-semibold text-white shadow-sm transition hover:brightness-110"
                  >
                    <span aria-hidden="true">↻</span>
                    Clinic Updates
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================= SERVICES MODAL (table layout) ================= */}
        {serviceClinic && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-[#1A1A1A]/60 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !isSavingService) closeServiceModal();
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="service-modal-title"
              className="my-auto flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#1A1A1A] to-[#B22222] px-5 py-4 sm:px-7">
                <h2
                  id="service-modal-title"
                  className="break-words text-lg font-bold uppercase tracking-wide text-white sm:text-xl"
                >
                  Services for {serviceClinic.clinic_name}
                </h2>
                <button
                  type="button"
                  onClick={closeServiceModal}
                  disabled={isSavingService}
                  aria-label="Close services modal"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-2xl leading-none text-white transition hover:bg-white/15 disabled:opacity-50"
                >
                  ×
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7">
                {serviceSuccess && (
                  <div role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 p-4 text-sm leading-relaxed text-green-800">
                    {serviceSuccess}
                  </div>
                )}

                {serviceError && (
                  <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-relaxed text-red-700">
                    {serviceError}
                  </div>
                )}

                <p className="mb-3 text-xs text-gray-500">
                  New services stay <span className="font-semibold">Pending Approval</span> until an
                  administrator reviews them.
                </p>

                {/* Services table */}
                <div className="overflow-x-auto rounded-xl border border-[#E0E0E0]">
                  <table className="w-full min-w-[640px] border-collapse text-left">
                    <thead>
                      <tr className="bg-[#1A1A1A]">
                        {["Service Name", "Description", "Provider", "Schedule", "Action"].map(
                          (heading) => (
                            <th
                              key={heading}
                              className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-white"
                            >
                              {heading}
                            </th>
                          )
                        )}
                      </tr>
                    </thead>

                    <tbody>
                      {isLoadingServices && (
                        <tr>
                          <td colSpan={5} className="py-10 text-center">
                            <div className="flex flex-col items-center gap-3">
                              <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#E0E0E0] border-t-[#FF3D3D]" />
                              <p className="text-sm text-gray-500">Loading services...</p>
                            </div>
                          </td>
                        </tr>
                      )}

                      {!isLoadingServices && clinicServices.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-10 text-center">
                            <p className="font-semibold text-gray-800">No services submitted yet</p>
                            <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">
                              Press “Add New Service” below. Your service will be sent to the
                              administrator for approval.
                            </p>
                          </td>
                        </tr>
                      )}

                      {!isLoadingServices &&
                        clinicServices.map((service, index) => {
                          const serviceId = getServiceId(service);
                          const rowId = serviceId ?? `${service.title}-${index}`;
                          const expanded = expandedServiceId === rowId;
                          const slots =
                            schedulesByService[serviceId] ??
                            (Array.isArray(service.schedules) ? service.schedules : []);

                          return [
                            <tr key={rowId} className="border-b border-[#E0E0E0] align-top">
                              <td className="px-3 py-4">
                                <p className="break-words text-sm font-semibold text-gray-900">
                                  {service.title || "Untitled Service"}
                                </p>
                                <span
                                  className={`mt-1.5 inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getServiceStatusStyle(
                                    service.status
                                  )}`}
                                >
                                  {getServiceStatusLabel(service.status)}
                                </span>
                              </td>
                              <td className="px-3 py-4 text-sm leading-relaxed text-gray-700">
                                <p className="line-clamp-3 break-words">
                                  {service.description || "No description provided."}
                                </p>
                              </td>
                              <td className="px-3 py-4 text-sm text-gray-700">
                                {service.provider || service.provider_name || "—"}
                              </td>
                              <td className="px-3 py-4 text-sm text-gray-700">
                                {getScheduleSummary(service)}
                              </td>
                              <td className="px-3 py-4">
                                <div className="flex items-center gap-3 text-[#B22222]">
                                  <button
                                    type="button"
                                    onClick={() => toggleServiceDetails(rowId, service)}
                                    aria-expanded={expanded}
                                    aria-label={`View details and schedule for ${service.title}`}
                                    title="View details and schedule"
                                    className="rounded-md p-1 transition hover:bg-[#FFE4E1]"
                                  >
                                    <EyeIcon />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditService(service)}
                                    aria-label={`Edit ${service.title}`}
                                    title="Edit service"
                                    className="rounded-md p-1 transition hover:bg-[#FFE4E1]"
                                  >
                                    <PencilIcon />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openScheduleModal(service, null)}
                                    aria-label={`Add schedule for ${service.title}`}
                                    title="Add schedule"
                                    className="rounded-md p-1 transition hover:bg-[#FFE4E1]"
                                  >
                                    <CalendarIcon />
                                  </button>
                                </div>
                              </td>
                            </tr>,

                            expanded && (
                              <tr key={`${rowId}-details`} className="border-b border-[#E0E0E0] bg-[#FFF5F3]">
                                <td colSpan={5} className="px-4 py-4 text-sm">
                                  <div className="grid gap-3 sm:grid-cols-3">
                                    <div>
                                      <p className="text-xs font-semibold uppercase text-gray-500">Category</p>
                                      <p className="mt-1 capitalize text-gray-800">
                                        {String(service.category || "other").replaceAll("_", " ")}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-xs font-semibold uppercase text-gray-500">Submitted</p>
                                      <p className="mt-1 text-gray-800">{formatDate(service.created_at)}</p>
                                    </div>
                                    <div>
                                      <p className="text-xs font-semibold uppercase text-gray-500">Documents</p>
                                      <p className="mt-1 text-gray-800">
                                        {Array.isArray(service.documents) ? service.documents.length : 0} attached
                                      </p>
                                    </div>
                                  </div>

                                  <p className="mt-3 whitespace-pre-wrap break-words leading-relaxed text-gray-700">
                                    {service.description || "No description provided."}
                                  </p>

                                  <div className="mt-4 rounded-xl border border-[#E0E0E0] bg-white p-3 sm:p-4">
                                    <div className="flex items-center justify-between gap-3">
                                      <p className="text-xs font-semibold uppercase tracking-wider text-[#B22222]">
                                        Schedule
                                      </p>
                                      <button
                                        type="button"
                                        onClick={() => openScheduleModal(service, null)}
                                        className="rounded-full bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-3 py-1.5 text-xs font-semibold text-white transition hover:brightness-110"
                                      >
                                        + Add Schedule
                                      </button>
                                    </div>

                                    {loadingScheduleFor === serviceId ? (
                                      <p className="mt-3 text-sm text-gray-500">Loading schedule...</p>
                                    ) : slots.length > 0 ? (
                                      <ul className="mt-3 divide-y divide-gray-100">
                                        {slots.map((slot, slotIndex) => (
                                          <li
                                            key={getScheduleId(slot) ?? slotIndex}
                                            className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                                          >
                                            <div className="min-w-0">
                                              <p className="text-sm font-semibold text-gray-800">
                                                {slot.day_of_week ?? slot.day} ·{" "}
                                                {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                                              </p>
                                              <p className="mt-0.5 text-xs text-gray-500">
                                                Duration: {slot.slot_duration ?? 30} minutes ·{" "}
                                                Capacity: {slot.slot_capacity ?? slot.capacity ?? "—"} ·{" "}
                                                <span
                                                  className={
                                                    (slot.is_available ?? true)
                                                      ? "font-semibold text-green-700"
                                                      : "font-semibold text-red-700"
                                                  }
                                                >
                                                  {(slot.is_available ?? true)
                                                    ? "Available for booking"
                                                    : "Not available"}
                                                </span>
                                              </p>
                                              {slot.note && (
                                                <p className="mt-1 break-words text-xs italic text-[#B22222]">
                                                  Note: {slot.note}
                                                </p>
                                              )}
                                            </div>

                                            <button
                                              type="button"
                                              onClick={() => openScheduleModal(service, slot)}
                                              className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#1A1A1A] px-3 py-1 text-xs font-semibold text-[#1A1A1A] transition hover:bg-[#1A1A1A] hover:text-white"
                                              aria-label="Edit this schedule slot"
                                            >
                                              <PencilIcon />
                                              Edit
                                            </button>
                                          </li>
                                        ))}
                                      </ul>
                                    ) : (
                                      <p className="mt-3 text-sm text-gray-500">
                                        No schedule yet. Press “Add Schedule” to set the days and
                                        times patients can book.
                                      </p>
                                    )}
                                  </div>

                                  {service.rejection_reason && (
                                    <div className="mt-3 rounded-lg border border-red-100 bg-red-50 p-3">
                                      <p className="text-xs font-semibold text-red-800">Administrator feedback</p>
                                      <p className="mt-1 whitespace-pre-wrap text-sm text-red-700">
                                        {service.rejection_reason}
                                      </p>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            ),
                          ];
                        })}
                    </tbody>
                  </table>
                </div>

                {/* Add service form */}
                {showAddServiceForm && (
                  <form
                    onSubmit={handleServiceSubmit}
                    className="mt-6 rounded-2xl border border-[#E0E0E0] bg-[#FFF5F3] p-4 sm:p-6"
                  >
                    <div className="mb-5">
                      <h3 className="text-lg font-bold text-[#1A1A1A]">New Clinic Service</h3>
                      <p className="mt-1 text-sm leading-relaxed text-gray-500">
                        Fields marked with an asterisk (*) are required.
                      </p>
                    </div>

                    <div className="space-y-5">
                      <div>
                        <label htmlFor="service_title" className="mb-2 block text-sm font-semibold text-gray-700">
                          Service Name <span className="text-red-600">*</span>
                        </label>
                        <input
                          id="service_title"
                          name="title"
                          type="text"
                          value={serviceForm.title}
                          onChange={handleServiceChange}
                          maxLength={150}
                          placeholder="e.g., HIV Testing and Counseling"
                          required
                          disabled={isSavingService}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="service_category" className="mb-2 block text-sm font-semibold text-gray-700">
                          Service Category <span className="text-red-600">*</span>
                        </label>
                        <select
                          id="service_category"
                          name="category"
                          value={serviceForm.category}
                          onChange={handleServiceChange}
                          required
                          disabled={isSavingService}
                          className={inputClass}
                        >
                          {serviceCategories.map((category) => (
                            <option key={category.value} value={category.value}>
                              {category.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="service_description" className="mb-2 block text-sm font-semibold text-gray-700">
                          Service Description <span className="text-red-600">*</span>
                        </label>
                        <textarea
                          id="service_description"
                          name="description"
                          value={serviceForm.description}
                          onChange={handleServiceChange}
                          maxLength={1000}
                          rows={4}
                          placeholder="Describe the service and how it supports HIV prevention, testing, or care."
                          required
                          disabled={isSavingService}
                          className={`${inputClass} resize-y`}
                        />
                        <p className="mt-1 text-right text-xs text-gray-400">
                          {serviceForm.description.length}/1000 characters
                        </p>
                      </div>

                      <div>
                        <label htmlFor="service_documents" className="mb-2 block text-sm font-semibold text-gray-700">
                          Supporting Document Photos <span className="text-red-600">*</span>
                        </label>
                        <p className="mb-3 text-sm leading-relaxed text-gray-500">
                          Upload at least one supporting photo. JPG, JPEG, and PNG, up to 5 MB each.
                        </p>
                        <input
                          id="service_documents"
                          name="documents"
                          type="file"
                          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                          multiple
                          required
                          disabled={isSavingService}
                          onChange={handleServiceDocumentsChange}
                          className="block w-full rounded-xl border border-[#E0E0E0] bg-white p-3 text-sm text-gray-700 file:mr-4 file:rounded-lg file:border-0 file:bg-[#FFE4E1] file:px-4 file:py-2 file:font-semibold file:text-[#B22222] hover:file:bg-[#ffd0cc] disabled:cursor-not-allowed disabled:opacity-60"
                        />

                        {serviceDocuments.length > 0 && (
                          <div className="mt-3 rounded-xl border border-green-200 bg-green-50 p-3">
                            <p className="text-sm font-semibold text-green-800">
                              {serviceDocuments.length} file(s) selected
                            </p>
                            <ul className="mt-2 space-y-1">
                              {serviceDocuments.map((file, index) => (
                                <li key={`${file.name}-${index}`} className="break-all text-sm text-green-700">
                                  {file.name} ({(file.size / (1024 * 1024)).toFixed(2)} MB)
                                </li>
                              ))}
                            </ul>
                            <button
                              type="button"
                              disabled={isSavingService}
                              onClick={removeServiceDocuments}
                              className="mt-3 text-sm font-semibold text-red-700 underline disabled:opacity-50"
                            >
                              Remove selected files
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
                      <p className="text-sm font-semibold text-amber-800">Administrator review required</p>
                      <p className="mt-1 text-sm leading-relaxed text-amber-700">
                        Your service will show “Pending Approval” after submission. It is not
                        approved automatically.
                      </p>
                    </div>

                    <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddServiceForm(false);
                          resetServiceForm();
                          setServiceError("");
                        }}
                        disabled={isSavingService}
                        className="rounded-full border-2 border-[#1A1A1A] bg-white px-5 py-2.5 font-semibold text-[#1A1A1A] transition hover:bg-[#1A1A1A] hover:text-white disabled:opacity-50"
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        disabled={isSavingService}
                        className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-6 py-2.5 font-semibold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isSavingService ? (
                          <>
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                            Submitting...
                          </>
                        ) : (
                          "Submit for Approval"
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Footer: Close + Add New Service */}
              <div className="flex items-center justify-between gap-3 border-t border-[#E0E0E0] px-5 py-4 sm:px-7">
                <button
                  type="button"
                  onClick={closeServiceModal}
                  disabled={isSavingService}
                  className="rounded-full border-2 border-[#1A1A1A] bg-white px-6 py-2 text-sm font-semibold text-[#1A1A1A] transition hover:bg-[#1A1A1A] hover:text-white disabled:opacity-50"
                >
                  Close
                </button>

                {!showAddServiceForm && (
                  <button
                    type="button"
                    onClick={() => {
                      resetServiceForm();
                      setServiceError("");
                      setServiceSuccess("");
                      setShowAddServiceForm(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110"
                  >
                    <span className="text-lg leading-none">+</span>
                    Add New Service
                  </button>
                )}
              </div>
            </section>
          </div>
        )}

        {/* ================= EDIT SERVICE MODAL ================= */}
        {editingService && (
          <div
            className="fixed inset-0 z-[75] flex items-center justify-center overflow-y-auto bg-[#1A1A1A]/60 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeEditService();
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="edit-service-title"
              className="my-auto max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#1A1A1A] to-[#B22222] px-5 py-4 sm:px-7">
                <h2
                  id="edit-service-title"
                  className="text-lg font-bold uppercase tracking-wide text-white"
                >
                  Edit Service
                </h2>
                <button
                  type="button"
                  onClick={closeEditService}
                  disabled={isSavingServiceEdit}
                  aria-label="Close edit service"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-2xl leading-none text-white transition hover:bg-white/15 disabled:opacity-50"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleEditServiceSubmit} className="space-y-5 p-5 sm:p-7">
                {editServiceError && (
                  <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {editServiceError}
                  </p>
                )}

                <div>
                  <label htmlFor="edit_service_title" className="mb-2 block text-sm font-semibold text-gray-700">
                    Service Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="edit_service_title"
                    type="text"
                    value={editServiceForm.title}
                    onChange={(event) => {
                      setEditServiceForm((previous) => ({ ...previous, title: event.target.value }));
                      setEditServiceError("");
                    }}
                    maxLength={150}
                    required
                    disabled={isSavingServiceEdit}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit_service_category"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Service Category
                  </label>

                  <select
                    id="edit_service_category"
                    value={editServiceForm.category}
                    disabled
                    className={`${inputClass} cursor-not-allowed bg-gray-100 text-gray-500`}
                  >
                    {serviceCategories.map((category) => (
                      <option key={category.value} value={category.value}>
                        {category.label}
                      </option>
                    ))}
                  </select>

                  <p className="mt-1 text-xs text-gray-500">
                    Service category cannot be changed after submission.
                  </p>
                </div>

                <div>
                  <label htmlFor="edit_service_description" className="mb-2 block text-sm font-semibold text-gray-700">
                    Service Description <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="edit_service_description"
                    value={editServiceForm.description}
                    onChange={(event) => {
                      setEditServiceForm((previous) => ({ ...previous, description: event.target.value }));
                      setEditServiceError("");
                    }}
                    maxLength={1000}
                    rows={5}
                    required
                    disabled={isSavingServiceEdit}
                    className={`${inputClass} resize-y`}
                  />
                  <p className="mt-1 text-right text-xs text-gray-400">
                    {editServiceForm.description.length}/1000 characters
                  </p>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-[#E0E0E0] pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeEditService}
                    disabled={isSavingServiceEdit}
                    className="rounded-full border-2 border-[#1A1A1A] px-5 py-2.5 font-semibold text-[#1A1A1A] transition hover:bg-[#1A1A1A] hover:text-white disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingServiceEdit}
                    className="rounded-full bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-6 py-2.5 font-semibold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSavingServiceEdit ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {/* ================= SCHEDULE SLOT MODAL ================= */}
        {scheduleModal && (
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-[#1A1A1A]/60 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeScheduleModal();
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="schedule-modal-title"
              className="my-auto max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E0E0E0] bg-[#FFF5F3] p-5 shadow-2xl sm:p-7"
            >
              <div className="flex items-start gap-3">
                <h2
                  id="schedule-modal-title"
                  className="flex-1 rounded-full border border-[#B22222] bg-[#FFE4E1] px-4 py-2 text-center text-lg font-bold text-[#B22222]"
                >
                  {scheduleModal.schedule ? "Edit Schedule Slot" : "Add Schedule Slot"}
                </h2>
                <button
                  type="button"
                  onClick={closeScheduleModal}
                  disabled={isSavingSchedule}
                  aria-label="Close schedule form"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1A1A1A] text-xl leading-none text-white transition hover:bg-[#B22222] disabled:opacity-50"
                >
                  ×
                </button>
              </div>

              <p className="mt-3 text-center text-xs text-gray-600">
                Service:{" "}
                <span className="font-semibold text-[#B22222]">
                  {scheduleModal.service.title || "Untitled Service"}
                </span>
              </p>

              <form onSubmit={handleScheduleSubmit} className="mt-5 space-y-4">
                {scheduleFormError && (
                  <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {scheduleFormError}
                  </p>
                )}

                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span id="schedule_days_label" className="text-sm font-semibold text-gray-700">
                      Days of Week
                    </span>

                    {!scheduleModal.schedule && (
                      <div className="flex gap-3 text-xs font-semibold text-[#B22222]">
                        <button type="button" disabled={isSavingSchedule} onClick={() => setScheduleDays(weekDays.slice(0, 5))} className="underline hover:text-[#FF3D3D]">
                          Mon–Fri
                        </button>
                        <button type="button" disabled={isSavingSchedule} onClick={() => setScheduleDays([...weekDays])} className="underline hover:text-[#FF3D3D]">
                          All days
                        </button>
                        <button type="button" disabled={isSavingSchedule} onClick={() => setScheduleDays([])} className="underline hover:text-[#FF3D3D]">
                          Clear
                        </button>
                      </div>
                    )}
                  </div>

                  <div role="group" aria-labelledby="schedule_days_label" className="flex flex-wrap gap-2">
                    {weekDays.map((day) => {
                      const selected = scheduleForm.days.includes(day);

                      return (
                        <button
                          key={day}
                          type="button"
                          aria-pressed={selected}
                          aria-label={day}
                          title={day}
                          disabled={isSavingSchedule}
                          onClick={() => toggleScheduleDay(day)}
                          className={`min-w-[3.4rem] flex-1 rounded-full border px-2 py-2 text-xs font-semibold transition ${
                            selected
                              ? "border-[#B22222] bg-[#B22222] text-white shadow-sm"
                              : "border-[#E0E0E0] bg-white text-gray-700 hover:border-[#FF3D3D] hover:bg-[#FFE4E1]"
                          }`}
                        >
                          {day.slice(0, 3)}
                        </button>
                      );
                    })}
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-gray-500">
                    {scheduleModal.schedule
                      ? "You are editing the slot for one day."
                      : scheduleForm.days.length > 0
                      ? `${scheduleForm.days.length} day(s) selected: ${scheduleForm.days.join(", ")}. The same time applies to each day.`
                      : "Tap one or more days. The same time will apply to every day you pick."}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="schedule_duration"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Slot Duration (minutes)
                  </label>

                  <input
                    id="schedule_duration"
                    type="number"
                    min="1"
                    step="1"
                    value={scheduleForm.slot_duration}
                    onChange={(event) => {
                      setScheduleForm((previous) => ({
                        ...previous,
                        slot_duration: event.target.value,
                      }));
                      setScheduleFormError("");
                    }}
                    placeholder="e.g., 30"
                    required
                    disabled={isSavingSchedule}
                    className={`${inputClass} !rounded-full`}
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Length of each appointment slot in minutes.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="schedule_start" className="mb-2 block text-sm font-semibold text-gray-700">
                      Start Time
                    </label>
                    <input
                      id="schedule_start"
                      type="time"
                      value={scheduleForm.start_time}
                      onChange={(event) => {
                        setScheduleForm((previous) => ({ ...previous, start_time: event.target.value }));
                        setScheduleFormError("");
                      }}
                      required
                      disabled={isSavingSchedule}
                      className={`${inputClass} !rounded-full`}
                    />
                  </div>

                  <div>
                    <label htmlFor="schedule_end" className="mb-2 block text-sm font-semibold text-gray-700">
                      End Time
                    </label>
                    <input
                      id="schedule_end"
                      type="time"
                      value={scheduleForm.end_time}
                      onChange={(event) => {
                        setScheduleForm((previous) => ({ ...previous, end_time: event.target.value }));
                        setScheduleFormError("");
                      }}
                      required
                      disabled={isSavingSchedule}
                      className={`${inputClass} !rounded-full`}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="schedule_capacity" className="mb-2 block text-sm font-semibold text-gray-700">
                    Slot Capacity
                  </label>
                  <input
                    id="schedule_capacity"
                    type="number"
                    min="1"
                    step="1"
                    value={scheduleForm.slot_capacity}
                    onChange={(event) => {
                      setScheduleForm((previous) => ({ ...previous, slot_capacity: event.target.value }));
                      setScheduleFormError("");
                    }}
                    placeholder="How many patients per slot?"
                    required
                    disabled={isSavingSchedule}
                    className={`${inputClass} !rounded-full`}
                  />
                </div>

                <div>
                  <label htmlFor="schedule_note" className="mb-2 block text-sm font-semibold text-gray-700">
                    Note <span className="font-normal text-gray-400">(optional)</span>
                  </label>
                  <textarea
                    id="schedule_note"
                    rows={2}
                    maxLength={200}
                    value={scheduleForm.note}
                    onChange={(event) => {
                      setScheduleForm((previous) => ({ ...previous, note: event.target.value }));
                      setScheduleFormError("");
                    }}
                    placeholder="e.g., 12:00 PM – 1:00 PM is lunch break"
                    disabled={isSavingSchedule}
                    className={`${inputClass} !rounded-2xl resize-none`}
                  />
                  <p className="mt-1 text-right text-xs text-gray-400">{scheduleForm.note.length}/200</p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={scheduleForm.is_available}
                    aria-label="Available for booking"
                    disabled={isSavingSchedule}
                    onClick={() =>
                      setScheduleForm((previous) => ({
                        ...previous,
                        is_available: !previous.is_available,
                      }))
                    }
                    className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                      scheduleForm.is_available ? "bg-[#B22222]" : "bg-[#E0E0E0]"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                        scheduleForm.is_available ? "left-[22px]" : "left-0.5"
                      }`}
                    />
                  </button>
                  <span className="text-sm text-gray-700">Available for Booking</span>
                </div>

                <div className="flex justify-center pt-2">
                  <button
                    type="submit"
                    disabled={isSavingSchedule}
                    className="w-full max-w-[220px] rounded-full bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-6 py-2.5 font-semibold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSavingSchedule
                      ? "Saving..."
                      : scheduleModal.schedule
                      ? "Save Schedule"
                      : "Add Schedule"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {/* ================= CLINIC UPDATES MODAL ================= */}
        {showClinicUpdatesModal && updateClinic && (
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-[#1A1A1A]/60 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !isSavingUpdate) closeClinicUpdates();
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="clinic-updates-modal-title"
              className="my-auto flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-[#1A1A1A] to-[#B22222] px-5 py-4 sm:px-7">
                <div className="min-w-0">
                  <h2
                    id="clinic-updates-modal-title"
                    className="text-lg font-bold uppercase tracking-wide text-white sm:text-xl"
                  >
                    Clinic Updates
                  </h2>
                  <p className="mt-1 break-words text-sm text-white/80">
                    {updateClinic.clinic_name} · ID #{updateClinic.clinic_id}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeClinicUpdates}
                  disabled={isSavingUpdate}
                  aria-label="Close Clinic Updates"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-2xl leading-none text-white transition hover:bg-white/15 disabled:opacity-50"
                >
                  ×
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7">
                {updateSuccess && (
                  <div role="status" className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm leading-relaxed text-green-800">
                    <p className="font-semibold">Update submitted</p>
                    <p className="mt-1">{updateSuccess}</p>
                  </div>
                )}

                {updateError && (
                  <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-relaxed text-red-700">
                    {updateError}
                  </div>
                )}

                {/* Step 1: edit clinic information */}
                <form
                  onSubmit={handleSaveClinicDetails}
                  className="rounded-2xl border border-[#E0E0E0] bg-white p-4 sm:p-6"
                >
                  <h3 className="text-lg font-bold text-[#1A1A1A]">Update Clinic Information</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Edit the details of your existing clinic. Your clinic ID cannot be changed.
                  </p>

                  <div className="mt-4">
                    <label className="mb-2 block text-sm font-semibold text-gray-700">Clinic ID</label>
                    <input
                      value={`#${updateClinic.clinic_id}`}
                      readOnly
                      className={`${inputClass} cursor-not-allowed bg-gray-100`}
                    />
                  </div>

                  {[
                    { name: "clinic_name", label: "Clinic Name", required: true, max: 255 },
                    { name: "clinic_contact_info", label: "Contact Information", required: false, max: 20 },
                    { name: "clinic_address", label: "Clinic Address", required: false, max: undefined },
                  ].map((field) => (
                    <div className="mt-4" key={field.name}>
                      <label htmlFor={`edit_${field.name}`} className="mb-2 block text-sm font-semibold text-gray-700">
                        {field.label}
                      </label>
                      <input
                        id={`edit_${field.name}`}
                        type="text"
                        required={field.required}
                        maxLength={field.max}
                        value={clinicEditForm[field.name]}
                        onChange={(event) => {
                          setClinicEditForm((previous) => ({
                            ...previous,
                            [field.name]: event.target.value,
                          }));
                          setClinicDetailsError("");
                          setClinicDetailsSuccess("");
                        }}
                        disabled={isSavingClinicDetails}
                        className={inputClass}
                      />
                    </div>
                  ))}

                  <div className="mt-4">
                    <label htmlFor="edit_clinic_desc" className="mb-2 block text-sm font-semibold text-gray-700">
                      Clinic Description
                    </label>
                    <textarea
                      id="edit_clinic_desc"
                      rows={4}
                      value={clinicEditForm.clinic_desc}
                      onChange={(event) => {
                        setClinicEditForm((previous) => ({
                          ...previous,
                          clinic_desc: event.target.value,
                        }));
                        setClinicDetailsError("");
                        setClinicDetailsSuccess("");
                      }}
                      disabled={isSavingClinicDetails}
                      className={`${inputClass} resize-y`}
                    />
                  </div>

                  {clinicDetailsError && (
                    <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                      {clinicDetailsError}
                    </p>
                  )}

                  {clinicDetailsSuccess && (
                    <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">
                      {clinicDetailsSuccess}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isSavingClinicDetails}
                    className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-5 py-3 font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSavingClinicDetails ? "Saving Changes..." : "Save Clinic Information"}
                  </button>
                </form>

                {/* Step 2: submit update for admin review */}
                <form
                  onSubmit={handleClinicUpdateSubmit}
                  className="mt-6 rounded-2xl border border-[#E0E0E0] bg-[#FFF5F3] p-4 sm:p-6"
                >
                  <h3 className="text-lg font-bold text-[#1A1A1A]">Submit New Update</h3>
                  <p className="mt-1 text-sm leading-relaxed text-gray-500">
                    Describe what has changed. An administrator must review your submission before
                    it is approved.
                  </p>

                  <div className="mt-5">
                    <label htmlFor="clinic_update_description" className="mb-2 block text-sm font-semibold text-gray-700">
                      Update Description <span className="text-red-600">*</span>
                    </label>
                    <textarea
                      id="clinic_update_description"
                      value={updateDescription}
                      onChange={(event) => {
                        setUpdateDescription(event.target.value);
                        setUpdateError("");
                        setUpdateSuccess("");
                      }}
                      maxLength={3000}
                      rows={5}
                      required
                      disabled={isSavingUpdate}
                      placeholder="For example: Our clinic contact number has changed, or we have added a new HIV testing service."
                      className={`${inputClass} resize-y`}
                    />
                    <p className="mt-1 text-right text-xs text-gray-400">
                      {updateDescription.length}/3000 characters
                    </p>
                  </div>

                  <div className="mt-5">
                    <label htmlFor="clinic_update_proof" className="mb-2 block text-sm font-semibold text-gray-700">
                      Supporting Document <span className="text-gray-400">(Optional)</span>
                    </label>
                    <p className="mb-3 text-sm leading-relaxed text-gray-500">
                      JPG, JPEG, PNG, WEBP, and PDF files are accepted, up to 10 MB.
                    </p>
                    <input
                      id="clinic_update_proof"
                      name="proof_document"
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                      onChange={handleUpdateProofChange}
                      disabled={isSavingUpdate}
                      className="block w-full rounded-xl border border-[#E0E0E0] bg-white p-3 text-sm text-gray-700 file:mr-4 file:rounded-lg file:border-0 file:bg-[#FFE4E1] file:px-4 file:py-2 file:font-semibold file:text-[#B22222] hover:file:bg-[#ffd0cc] disabled:cursor-not-allowed disabled:opacity-60"
                    />

                    {updateProofFile && (
                      <div className="mt-3 flex flex-col gap-3 rounded-xl border border-green-200 bg-green-50 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="break-all text-sm font-semibold text-green-800">{updateProofFile.name}</p>
                          <p className="mt-1 text-xs text-green-700">
                            {(updateProofFile.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={isSavingUpdate}
                          onClick={() => {
                            setUpdateProofFile(null);
                            setUpdateError("");
                            const input = document.getElementById("clinic_update_proof");
                            if (input) input.value = "";
                          }}
                          className="self-start text-sm font-semibold text-red-700 underline disabled:opacity-50"
                        >
                          Remove file
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <p className="text-sm font-semibold text-amber-800">Administrator review required</p>
                    <p className="mt-1 text-sm leading-relaxed text-amber-700">
                      Submitting an update does not automatically change your clinic's registration
                      status.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={isSavingUpdate}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-5 py-3 font-semibold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSavingUpdate ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                        Submitting Update...
                      </>
                    ) : (
                      "Submit Update for Review"
                    )}
                  </button>
                </form>

                {/* Update history */}
                <div className="mt-8">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-[#1A1A1A]">Update History</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        Review the status of your previously submitted updates.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => fetchClinicUpdates(updateClinic)}
                      disabled={isLoadingUpdates}
                      className="rounded-full border-2 border-[#1A1A1A] px-4 py-1.5 text-sm font-semibold text-[#1A1A1A] transition hover:bg-[#1A1A1A] hover:text-white disabled:opacity-50"
                    >
                      {isLoadingUpdates ? "Refreshing..." : "Refresh History"}
                    </button>
                  </div>

                  {isLoadingUpdates ? (
                    <div className="flex flex-col items-center gap-3 py-10">
                      <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#E0E0E0] border-t-[#FF3D3D]" />
                      <p className="text-sm text-gray-500">Loading clinic updates...</p>
                    </div>
                  ) : clinicUpdates.length > 0 ? (
                    <div className="mt-4 space-y-3">
                      {clinicUpdates.map((update, index) => {
                        const status = String(update.update_status || "pending").toLowerCase();
                        const statusLabel =
                          status === "approved"
                            ? "Approved"
                            : status === "rejected"
                            ? "Rejected"
                            : "Pending Review";

                        return (
                          <article key={update.update_id ?? index} className="rounded-xl border border-[#E0E0E0] bg-white p-4">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <div className="min-w-0">
                                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-800">
                                  {update.update_desc || "No description provided."}
                                </p>
                                <p className="mt-2 text-xs text-gray-500">
                                  Submitted: {formatDate(update.update_created_at || update.created_at)}
                                </p>
                              </div>
                              <span
                                className={`inline-flex self-start whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold ${getServiceStatusStyle(
                                  status
                                )}`}
                              >
                                {statusLabel}
                              </span>
                            </div>

                            {update.proof_url && (
                              <a
                                href={update.proof_url}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-3 inline-flex text-sm font-semibold text-[#B22222] underline hover:text-[#FF3D3D]"
                              >
                                View supporting document
                              </a>
                            )}

                            {update.reviewed_by_name && (
                              <p className="mt-2 text-xs text-gray-500">Reviewed by: {update.reviewed_by_name}</p>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="mt-4 rounded-xl border border-dashed border-[#E0E0E0] bg-gray-50 px-4 py-8 text-center">
                      <h4 className="font-semibold text-gray-800">No clinic updates yet</h4>
                      <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-gray-500">
                        Updates you submit will appear here with their administrator review status.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-start border-t border-[#E0E0E0] px-5 py-4 sm:px-7">
                <button
                  type="button"
                  onClick={closeClinicUpdates}
                  disabled={isSavingUpdate}
                  className="rounded-full border-2 border-[#1A1A1A] bg-white px-6 py-2 text-sm font-semibold text-[#1A1A1A] transition hover:bg-[#1A1A1A] hover:text-white disabled:opacity-50"
                >
                  Close
                </button>
              </div>
            </section>
          </div>
        )}

        {/* ================= ADD CLINIC MODAL ================= */}
        {showAddClinicModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1A1A1A]/60 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !isSubmitting) closeAddClinicModal();
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-clinic-modal-title"
              className="my-auto flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-[#1A1A1A] to-[#B22222] px-5 py-4 sm:px-8">
                <div>
                  <h2
                    id="add-clinic-modal-title"
                    className="text-lg font-bold uppercase tracking-wide text-white sm:text-xl"
                  >
                    Register New Clinic
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-white/80">
                    Enter accurate clinic details and upload proof of your clinic's identity.
                    Fields marked with * are required.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeAddClinicModal}
                  disabled={isSubmitting}
                  aria-label="Close Add Clinic modal"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-2xl leading-none text-white transition hover:bg-white/15 disabled:opacity-50"
                >
                  ×
                </button>
              </div>

              <form
                onSubmit={handleSubmit}
                className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 sm:p-8 md:grid-cols-2"
              >
                <div>
                  <label htmlFor="clinic_name" className="mb-2 block text-sm font-semibold text-gray-700">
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
                  <label htmlFor="clinic_contact_info" className="mb-2 block text-sm font-semibold text-gray-700">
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
                    Use a contact number where the administrator can reach your clinic.
                  </p>
                </div>

                <div>
                  <label htmlFor="clinic_address" className="mb-2 block text-sm font-semibold text-gray-700">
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
                  <label htmlFor="clinic_desc" className="mb-2 block text-sm font-semibold text-gray-700">
                    Clinic Description <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="clinic_desc"
                    name="clinic_desc"
                    value={form.clinic_desc}
                    onChange={handleChange}
                    placeholder="Describe your clinic and the healthcare support it provides..."
                    rows={3}
                    required
                    disabled={isSubmitting}
                    className={`${inputClass} resize-y`}
                  />
                </div>

                <div className="border-t border-[#E0E0E0] pt-5 md:col-span-2">
                  <div className="mb-4">
                    <h3 className="text-lg font-bold text-[#1A1A1A]">
                      Clinic Verification Documents{" "}
                      <span className="text-red-600">*</span>
                    </h3>

                    <p className="mt-1 text-sm leading-relaxed text-gray-500">
                      Upload at least 2 official documents that support your clinic
                      registration. You may upload up to 3 documents.
                    </p>

                    <p className="mt-2 text-xs font-semibold text-[#B22222]">
                      Required: Documents 1 and 2 · Optional: Document 3
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {proofFiles.filter(Boolean).length} of 3 documents selected
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {[0, 1, 2].map((index) => {
                      const file = proofFiles[index] || null;
                      const documentNumber = index + 1;
                      const isRequired = index < 2;

                      return (
                        <div
                          key={documentNumber}
                          className="rounded-2xl border border-[#E0E0E0] bg-white p-4"
                        >
                          <div className="mb-3 flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-bold text-gray-800">
                                Document {documentNumber}
                                {isRequired && (
                                  <span className="ml-1 text-red-600">*</span>
                                )}
                              </p>

                              <p className="mt-1 text-xs text-gray-500">
                                {isRequired ? "Required document" : "Optional document"}
                              </p>
                            </div>

                            {file && (
                              <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                                Selected
                              </span>
                            )}
                          </div>

                          {!file ? (
                            <label
                              htmlFor={`proof_document_${documentNumber}`}
                              className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#FF3D3D]/50 bg-[#FFF5F3] px-4 py-6 text-center transition ${
                                isSubmitting
                                  ? "cursor-not-allowed opacity-60"
                                  : "hover:border-[#B22222] hover:bg-[#FFE4E1]"
                              }`}
                            >
                              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#B22222] shadow-sm">
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  width="25"
                                  height="25"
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

                              <span className="mt-3 text-sm font-semibold text-gray-800">
                                Upload Document {documentNumber}
                              </span>

                              <span className="mt-1 text-xs text-gray-500">
                                Click to browse files
                              </span>

                              <span className="mt-2 text-xs text-gray-400">
                                JPG, PNG, WEBP, or PDF · Maximum 10 MB
                              </span>

                              <input
                                id={`proof_document_${documentNumber}`}
                                name="proof_documents"
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                                onChange={(event) => handleProofChange(event, index)}
                                disabled={isSubmitting}
                                className="sr-only"
                              />
                            </label>
                          ) : (
                            <div className="flex flex-col gap-3 rounded-xl border border-green-200 bg-green-50 p-3 sm:flex-row sm:items-center sm:justify-between">
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white text-sm font-bold text-[#B22222]">
                                  {file.type === "application/pdf" ? "PDF" : "IMG"}
                                </div>

                                <div className="min-w-0">
                                  <p className="break-all text-sm font-semibold text-gray-800">
                                    {file.name}
                                  </p>

                                  <p className="mt-1 text-xs text-gray-500">
                                    {(file.size / (1024 * 1024)).toFixed(2)} MB
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => removeProof(index)}
                                disabled={isSubmitting}
                                className="shrink-0 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                              >
                                Remove file
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-gray-500">
                    Your documents will be reviewed by the administrator for clinic
                    verification. Please upload official documents relevant to your
                    clinic registration.
                  </p>
                </div>

                {formError && (
                  <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 md:col-span-2">
                    {formError}
                  </p>
                )}

                {successMessage && (
                  <p role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm leading-relaxed text-green-800 md:col-span-2">
                    {successMessage}
                  </p>
                )}

                <div className="flex flex-col-reverse gap-3 border-t border-[#E0E0E0] pt-5 sm:flex-row sm:justify-end md:col-span-2">
                  <button
                    type="button"
                    onClick={clearForm}
                    disabled={isSubmitting}
                    className="rounded-full border border-[#E0E0E0] px-5 py-2.5 font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                  >
                    Clear Form
                  </button>

                  <button
                    type="button"
                    onClick={closeAddClinicModal}
                    disabled={isSubmitting}
                    className="rounded-full border-2 border-[#1A1A1A] px-5 py-2.5 font-semibold text-[#1A1A1A] transition hover:bg-[#1A1A1A] hover:text-white disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="rounded-full bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-6 py-2.5 font-semibold text-white shadow-sm transition hover:brightness-110 focus:outline-none focus:ring-4 focus:ring-[#FF3D3D]/30 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? "Submitting..." : "Submit Clinic Information"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

function EmptyClinics({ searchTerm, onClear }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-14 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFE4E1] text-[#B22222]">
        <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 21h18" />
          <path d="M5 21V7l8-4v18" />
          <path d="M19 21V11l-6-4" />
        </svg>
      </div>

      <h3 className="mt-4 text-lg font-semibold text-gray-800">No clinics found.</h3>

      <p className="mt-2 text-sm leading-relaxed text-gray-500">
        {searchTerm.trim()
          ? "Try another search term to see more clinics."
          : "There are no clinic records yet. Click “Add Clinic” to register one."}
      </p>

      {searchTerm.trim() && (
        <button
          type="button"
          onClick={onClear}
          className="mt-4 rounded-full bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-5 py-2 text-sm font-semibold text-white transition hover:brightness-110"
        >
          Clear Search
        </button>
      )}
    </div>
  );
}

export default ClinicServices;