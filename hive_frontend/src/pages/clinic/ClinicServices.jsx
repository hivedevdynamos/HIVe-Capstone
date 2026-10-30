import { API_BASE, getCookie } from "../../UserContext";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import ribbon from "../../assets/ribbon.png";
import logoXBg from "../../assets/logo-x bg.png";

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

const quickLinks = [
  { label: "Dashboard", path: "/clinic/dashboard" },
  { label: "Appointments", path: "/clinic/appointments" },
  { label: "Services", path: "/clinic/services" },
  { label: "Profile", path: "/clinic/profile" },
];

const healthResources = [
  { label: "CDC HIV Info", href: "https://www.cdc.gov/hiv/" },
  { label: "WHO HIV/AIDS", href: "https://www.who.int/health-topics/hiv-aids" },
  { label: "UNAIDS", href: "https://www.unaids.org/" },
  { label: "PrEP Locator", href: "https://preplocator.org/" },
  { label: "DOH Philippines", href: "https://doh.gov.ph/" },
];

const serviceCategories = [
  { value: "testing", label: "HIV Testing" },
  { value: "consultation", label: "Consultation" },
  { value: "prevention", label: "Prevention" },
  { value: "treatment", label: "Treatment and Care" },
  { value: "other", label: "Other Services" },
];

const API_BASE_URL = (API_BASE || "").replace(/\/+$/, "");
const MAX_SERVICE_FILE_SIZE = 5 * 1024 * 1024;
const MAX_CLINIC_FILE_SIZE = 10 * 1024 * 1024;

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
    return "border-green-200 bg-green-50 text-green-700";
  }

  if (["rejected", "declined", "inactive"].includes(normalized)) {
    return "border-red-200 bg-red-50 text-red-700";
  }

  return "border-amber-200 bg-amber-50 text-amber-700";
}

function getServiceStatusStyle(status) {
  const normalized = String(status || "pending").toLowerCase();

  if (normalized === "approved") {
    return "border-green-200 bg-green-50 text-green-700";
  }

  if (normalized === "rejected") {
    return "border-red-200 bg-red-50 text-red-700";
  }

  return "border-amber-200 bg-amber-50 text-amber-700";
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

  return Object.entries(result)
    .map(([field, errors]) => {
      const message = Array.isArray(errors)
        ? errors.join(" ")
        : typeof errors === "string"
        ? errors
        : JSON.stringify(errors);

      return `${field}: ${message}`;
    })
    .join(" ") || fallback;
}

function ClinicServices() {
  const navigate = useNavigate();
   const [clinicEditForm, setClinicEditForm] = useState({
    clinic_name: "",
    clinic_contact_info: "",
    clinic_address: "",
    clinic_desc: "",
  });

  const [isSavingClinicDetails, setIsSavingClinicDetails] =
    useState(false);

  const [clinicDetailsError, setClinicDetailsError] = useState("");
  const [clinicDetailsSuccess, setClinicDetailsSuccess] = useState("");

  // Add another service form
const handleAddServiceForm = () => {
  setServiceForms((previousForms) => [
    ...previousForms,
    {
      ...emptyServiceForm,
      documents: [],
    },
  ]);
};

// Remove a service form
const handleRemoveServiceForm = (indexToRemove) => {
  setServiceForms((previousForms) =>
    previousForms.filter((_, index) => index !== indexToRemove)
  );
};

// Update a service's text fields
const handleServiceFieldChange = (index, field, value) => {
  setServiceForms((previousForms) =>
    previousForms.map((service, serviceIndex) =>
      serviceIndex === index
        ? { ...service, [field]: value }
        : service
    )
  );
};

 

  // Clinic registration state
  const [form, setForm] = useState(emptyForm);
  const [proofFile, setProofFile] = useState(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState("");
  const [submittedClinic, setSubmittedClinic] = useState(null);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAddClinicModal, setShowAddClinicModal] = useState(false);

  // Clinic table state
  const [clinics, setClinics] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoadingClinics, setIsLoadingClinics] = useState(true);
  const [clinicListError, setClinicListError] = useState("");
  const [selectedClinic, setSelectedClinic] = useState(null);

  // Clinic list view: square cards (default) or the original table
  const [viewMode, setViewMode] = useState("cards");

  // Clinic services state
  const [serviceClinic, setServiceClinic] = useState(null);
  const [clinicServices, setClinicServices] = useState([]);
  const [isLoadingServices, setIsLoadingServices] = useState(false);
  const [isSavingService, setIsSavingService] = useState(false);
  const [serviceError, setServiceError] = useState("");
  const [serviceSuccess, setServiceSuccess] = useState("");
  const [showAddServiceForm, setShowAddServiceForm] = useState(false);

  // Clinic Updates state
  const [showClinicUpdatesModal, setShowClinicUpdatesModal] = useState(false);
  const [updateClinic, setUpdateClinic] = useState(null);
  const [clinicUpdates, setClinicUpdates] = useState([]);
  const [updateDescription, setUpdateDescription] = useState("");
  const [updateProofFile, setUpdateProofFile] = useState(null);
  const [isLoadingUpdates, setIsLoadingUpdates] = useState(false);
  const [isSavingUpdate, setIsSavingUpdate] = useState(false);
  const [updateError, setUpdateError] = useState("");
  const [updateSuccess, setUpdateSuccess] = useState("");


  const [serviceForm, setServiceForm] = useState(emptyServiceForm);

  const [serviceDocuments, setServiceDocuments] = useState([]);

  const [serviceForms, setServiceForms] = useState([
  {
    ...emptyServiceForm,
    documents: [],
  },
  ]);
  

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
        headers: {
          Accept: "application/json",
        },
      }
    );

    const result = await response.json().catch(() => ({}));

    if (!response.ok || !result.success) {
      throw new Error(
        getErrorMessage(result, "Unable to load clinic updates.")
      );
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
  event?.preventDefault();

  setClinicDetailsError("");
  setClinicDetailsSuccess("");

  if (!updateClinic?.clinic_id) {
    setClinicDetailsError("Please select a clinic first.");
    return;
  }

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
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-CSRFToken": getCookie("csrftoken"),
        },
        body: JSON.stringify(updatedDetails),
      }
    );

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        getErrorMessage(result, "Failed to update clinic information.")
      );
    }

    // Update the clinic table without requiring a page refresh.
    setClinics((previousClinics) =>
      previousClinics.map((clinic) =>
        clinic.clinic_id === updateClinic.clinic_id
          ? { ...clinic, ...updatedDetails }
          : clinic
      )
    );

    // Update the clinic currently open in the modal.
    setUpdateClinic((previousClinic) => ({
      ...previousClinic,
      ...updatedDetails,
    }));

    // Keep the selected clinic details synchronized, if applicable.
    setSelectedClinic((previousClinic) =>
      previousClinic?.clinic_id === updateClinic.clinic_id
        ? { ...previousClinic, ...updatedDetails }
        : previousClinic
    );

    setClinicDetailsSuccess(
      result.message || "Clinic information updated successfully!"
    );
  } catch (error) {
    setClinicDetailsError(
      error.message || "Unable to update clinic information."
    );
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
    setUpdateError("Please upload a JPG, PNG, WEBP, or PDF document.");
    event.target.value = "";
    setUpdateProofFile(null);
    return;
  }

  if (file.size > MAX_CLINIC_FILE_SIZE) {
    setUpdateError("The supporting document must not exceed 10 MB.");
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
        body: JSON.stringify({
          clinic_name: clinicEditForm.clinic_name.trim(),
          clinic_contact_info: clinicEditForm.clinic_contact_info.trim(),
          clinic_address: clinicEditForm.clinic_address.trim(),
          clinic_desc: clinicEditForm.clinic_desc.trim(),
        }),
      }
    );

    const result = await response.json().catch(() => ({}));

    if (!response.ok || !result.success) {
      throw new Error(
        getErrorMessage(result, "Unable to update clinic information.")
      );
    }

    const updatedClinic = result.clinic;

    setUpdateClinic(updatedClinic);

    setClinicEditForm({
      clinic_name: updatedClinic.clinic_name || "",
      clinic_contact_info: updatedClinic.clinic_contact_info || "",
      clinic_address: updatedClinic.clinic_address || "",
      clinic_desc: updatedClinic.clinic_desc || "",
    });

    setClinicDetailsSuccess(
      result.message || "Clinic information updated successfully."
    );
  } catch (error) {
    setClinicDetailsError(
      error.message || "Unable to update clinic information."
    );
  } finally {
    setIsSavingClinicDetails(false);
  }
};


  const formData = new FormData();
  formData.append("clinic_id", updateClinic.clinic_id);
  formData.append("update_desc", updateDescription.trim());

  if (updateProofFile) {
    formData.append("proof_document", updateProofFile);
  }

  setIsSavingUpdate(true);

  try {
    const response = await fetch(
      `${API_BASE_URL}/public_hive/clinic-updates/`,
      {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "X-CSRFToken": getCookie("csrftoken") || "",
        },
        body: formData,
      }
    );

    const result = await response.json().catch(() => ({}));

    if (!response.ok || !result.success) {
      throw new Error(
        getErrorMessage(result, "Unable to submit the clinic update.")
      );
    }

    setUpdateSuccess(
      result.message ||
        "Your clinic update was submitted for administrator review."
    );
    setUpdateDescription("");
    setUpdateProofFile(null);

    const fileInput = document.getElementById("clinic_update_proof");
    if (fileInput) fileInput.value = "";

    await fetchClinicUpdates(updateClinic);
  } catch (error) {
    setUpdateError(
      error.message || "Unable to submit the clinic update. Please try again."
    );
  } finally {
    setIsSavingUpdate(false);
  }
};

  const inputClass =
    "w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#24A83E] focus:ring-2 focus:ring-[#24A83E]/20 disabled:cursor-not-allowed disabled:bg-gray-50";

  useEffect(() => {
    document.title = "Clinic Services | HIVe";
  }, []);

  useEffect(() => {
    return () => {
      if (proofPreviewUrl) {
        URL.revokeObjectURL(proofPreviewUrl);
      }
    };
  }, [proofPreviewUrl]);

  
useEffect(() => {
  if (
    !showAddClinicModal &&
    !serviceClinic &&
    !showClinicUpdatesModal &&
    !selectedClinic
  ) {
    return;
  }

  const handleEscape = (event) => {
    if (event.key !== "Escape") return;

    if (showAddClinicModal && !isSubmitting) {
      setShowAddClinicModal(false);
    }

    if (serviceClinic && !isSavingService) {
      closeServiceModal();
    }

    if (showClinicUpdatesModal && !isSavingUpdate) {
      closeClinicUpdates();
    }

    // Close the clinic details pop-up only when no other modal is on top of it.
    if (
      selectedClinic &&
      !serviceClinic &&
      !showClinicUpdatesModal &&
      !showAddClinicModal
    ) {
      setSelectedClinic(null);
    }
  };

  window.addEventListener("keydown", handleEscape);

  return () => window.removeEventListener("keydown", handleEscape);
}, [
  showAddClinicModal,
  serviceClinic,
  showClinicUpdatesModal,
  selectedClinic,
  isSubmitting,
  isSavingService,
  isSavingUpdate,
]);

  // ---------------------------------------------------------
  // Retrieve clinic records from Django
  // ---------------------------------------------------------
  const fetchClinics = useCallback(async () => {
    setIsLoadingClinics(true);
    setClinicListError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/public_hive/clinics/`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        if (response.status === 401 || response.status === 403) {
          throw new Error(
            "Your session may have expired, or you are not authorized to view clinics."
          );
        }

        throw new Error(
          getErrorMessage(result, "Unable to load clinic records.")
        );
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

  // ---------------------------------------------------------
  // Search clinic records
  // ---------------------------------------------------------
  const filteredClinics = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    if (!query) return clinics;

    return clinics.filter((clinic) =>
      [
        clinic.clinic_id,
        clinic.clinic_name,
        clinic.clinic_address,
        clinic.clinic_status,
      ].some((value) =>
        String(value ?? "").toLowerCase().includes(query)
      )
    );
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

    if (file.size > MAX_CLINIC_FILE_SIZE) {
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
    if (input) input.value = "";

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
    if (input) input.value = "";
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
          headers: {
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
          body: formData,
        }
      );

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

      setSubmittedClinic(result.clinic);
      setSuccessMessage(
        result.message ||
          "Your clinic submission was saved and is pending administrator review."
      );

      setForm(emptyForm);
      setProofFile(null);
      setProofPreviewUrl("");
      setShowAddClinicModal(false);

      const input = document.getElementById("proof_document");
      if (input) input.value = "";

      await fetchClinics();
    } catch (error) {
      setFormError(
        error.message || "Unable to connect to the server. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ---------------------------------------------------------
  // Clinic service handlers
  // ---------------------------------------------------------
  const fetchClinicServices = useCallback(async () => {
    setIsLoadingServices(true);
    setServiceError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/public_hive/clinic-services/`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        if (response.status === 401) {
          throw new Error(
            "You are not authenticated. Please sign in again."
          );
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

  const openServiceModal = async (clinic) => {
    setServiceClinic(clinic);
    setServiceForm(emptyServiceForm);
    setServiceDocuments([]);
    setClinicServices([]);
    setServiceError("");
    setServiceSuccess("");
    setShowAddServiceForm(false);

    await fetchClinicServices();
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
  };

  const handleServiceChange = (event) => {
    const { name, value } = event.target;

    setServiceForm((current) => ({
      ...current,
      [name]: value,
    }));

    setServiceError("");
    setServiceSuccess("");
  };

  // NEW: Validate supporting documents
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

      if (
        !allowedExtensions.includes(extension) ||
        !allowedTypes.includes(file.type)
      ) {
        setServiceError(
          "Only JPG, JPEG, and PNG supporting document photos are allowed."
        );
        event.target.value = "";
        setServiceDocuments([]);
        return;
      }

      if (file.size > MAX_SERVICE_FILE_SIZE) {
        setServiceError(
          `The file "${file.name}" exceeds the 5 MB limit.`
        );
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

  // UPDATED: Send service data and files using multipart FormData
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
      setServiceError(
        "Please upload at least one supporting document photo."
      );
      document.getElementById("service_documents")?.focus();
      return;
    }

    const formData = new FormData();

    formData.append("title", serviceForm.title.trim());
    formData.append("category", serviceForm.category.trim());
    formData.append("description", serviceForm.description.trim());

    serviceDocuments.forEach((file) => {
      formData.append("documents", file);
    });

    setIsSavingService(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/public_hive/clinic-services/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
          // Do not manually set Content-Type for FormData.
          // The browser will add the multipart boundary automatically.
          body: formData,
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        console.error("Clinic service submission failed:", {
          status: response.status,
          response: result,
        });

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

        throw new Error(
          getErrorMessage(result, "Unable to submit the service. Please try again.")
        );
      }

      setServiceSuccess(
        result.message ||
          "Service submitted successfully and is pending administrator approval."
      );

      setServiceForm(emptyServiceForm);
      setServiceDocuments([]);
      setShowAddServiceForm(false);

      const fileInput = document.getElementById("service_documents");
      if (fileInput) fileInput.value = "";

      await fetchClinicServices();
    } catch (error) {
      console.error("Service submission error:", error);

      setServiceError(
        error.message || "Unable to submit the service. Please try again."
      );
    } finally {
      setIsSavingService(false);
    }
  };

  // ---------------------------------------------------------
  // Page
  // ---------------------------------------------------------
  return (
    <div className="min-h-screen bg-white text-[#1f1f1f]">
      <main className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-10">
        {/* Page Header */}
        <header className="flex flex-col gap-4 border-b border-gray-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-4xl font-extrabold leading-tight text-[#244a2a] sm:text-5xl">
              Clinic Services
            </h1>

            <p className="mt-3 max-w-2xl text-base leading-relaxed text-gray-600">
              Manage registered clinics and submit clinic information
              and healthcare services for administrator review.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddClinicModal}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#b8e6bd] bg-[#e4f7e6] px-5 py-3 font-bold text-[#247a35] shadow-sm transition duration-200 hover:border-[#8fd69a] hover:bg-[#d2f0d6] focus:outline-none focus:ring-2 focus:ring-[#24A83E]/30 focus:ring-offset-2"
          >
            <span className="text-xl leading-none">+</span>
            Add Clinic
          </button>
        </header>

        {/* Registration Success Message */}
        {successMessage && !showAddClinicModal && (
          <div
            role="status"
            className="mt-6 rounded-xl border border-green-200 bg-green-50 px-4 py-4 text-sm leading-relaxed text-green-800"
          >
            <p className="font-bold">Clinic submitted successfully!</p>
            <p className="mt-1">{successMessage}</p>
          </div>
        )}

        {/* Clinics */}
        <section className="mt-8 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-col gap-5 border-b border-gray-100 p-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-extrabold text-[#244a2a] sm:text-3xl">
                  Clinics
                </h2>

                <span className="rounded-full bg-[#e4f7e6] px-3 py-1 text-xs font-bold text-[#247a35]">
                  Clinic Records
                </span>
              </div>

              <p className="mt-2 text-sm text-gray-500">
                View and search clinic registrations in the database.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <label className="relative block min-w-0 sm:w-72">
                <span className="sr-only">Search clinics</span>

                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="19"
                  height="19"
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
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#24A83E] focus:bg-white focus:ring-2 focus:ring-[#24A83E]/15"
                />
              </label>

              <button
                type="button"
                onClick={() => setSearchTerm("")}
                disabled={!searchTerm}
                className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-600 transition hover:border-[#b8e6bd] hover:bg-[#f5fbf4] hover:text-[#247a35] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Reset
              </button>

              <button
                type="button"
                onClick={fetchClinics}
                disabled={isLoadingClinics}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#24A83E] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#198b30] disabled:cursor-not-allowed disabled:opacity-60"
              >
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
                  className={isLoadingClinics ? "animate-spin" : ""}
                >
                  <path d="M20 7v5h-5" />
                  <path d="M4 17v-5h5" />
                  <path d="M5.6 9a7 7 0 0 1 11.5-2L20 12" />
                  <path d="M18.4 15a7 7 0 0 1-11.5 2L4 12" />
                </svg>
                Refresh
              </button>

              {/* Cards / Table switch */}
              <div
                className="inline-flex rounded-xl border border-gray-200 bg-gray-50 p-1"
                role="group"
                aria-label="Clinic list view"
              >
                {["cards", "table"].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setViewMode(mode)}
                    aria-pressed={viewMode === mode}
                    className={`rounded-lg px-4 py-2 text-sm font-semibold capitalize transition ${
                      viewMode === mode
                        ? "bg-white text-[#247a35] shadow-sm"
                        : "text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Clinic Summary */}
          <div className="grid gap-4 border-b border-gray-100 bg-[#fbfdfb] p-5 sm:grid-cols-2 sm:p-7">
            <div className="rounded-xl border border-[#d9eedb] bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e4f7e6] text-[#247a35]">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="23"
                    height="23"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 21h18" />
                    <path d="M5 21V7l8-4v18" />
                    <path d="M19 21V11l-6-4" />
                    <path d="M9 9v.01M9 12v.01M9 15v.01M9 18v.01" />
                    <path d="M16 14v.01M16 17v.01" />
                  </svg>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Total Clinics
                  </p>
                  <p className="mt-1 text-3xl font-extrabold text-[#244a2a]">
                    {isLoadingClinics ? "—" : clinics.length}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center rounded-xl border border-gray-200 bg-white p-5">
              <div>
                <p className="text-sm font-medium text-gray-500">
                  Displaying Records
                </p>
                <p className="mt-1 text-2xl font-bold text-gray-800">
                  {isLoadingClinics
                    ? "Loading..."
                    : `${filteredClinics.length} of ${clinics.length}`}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {searchTerm.trim()
                    ? "Matching your search"
                    : "All retrieved clinic records"}
                </p>
              </div>
            </div>
          </div>

          {/* Clinic List Error */}
          {clinicListError && (
            <div
              role="alert"
              className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 sm:m-7"
            >
              <p className="font-semibold text-red-800">
                Unable to load clinics
              </p>
              <p className="mt-1 text-sm leading-relaxed text-red-700">
                {clinicListError}
              </p>
              <button
                type="button"
                onClick={fetchClinics}
                className="mt-3 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
              >
                Try Again
              </button>
            </div>
          )}

          {/* =====================================================
              CARDS VIEW (square clinic cards)
          ====================================================== */}
          {viewMode === "cards" && (
            <div className="p-5 sm:p-7">
              {isLoadingClinics && (
                <div className="flex flex-col items-center gap-3 py-16">
                  <div className="h-9 w-9 animate-spin rounded-full border-4 border-gray-200 border-t-[#24A83E]" />
                  <p className="text-sm text-gray-500">
                    Loading clinic records...
                  </p>
                </div>
              )}

              {!isLoadingClinics &&
                !clinicListError &&
                filteredClinics.length > 0 && (
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                    {filteredClinics.map((clinic) => {
                      const isActiveClinic =
                        String(clinic.clinic_status || "").toLowerCase() ===
                        "active";

                      return (
                        <article key={clinic.clinic_id}>
                          {/* Outer frame with the darker top edge */}
                          <div className="flex aspect-square min-h-[330px] flex-col overflow-hidden rounded-2xl border-2 border-[#e11d1d] bg-[#8f1d1d] pt-2 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg">
                            <div className="flex flex-1 flex-col rounded-t-xl bg-[#f3e8e6]">
                              <div className="flex flex-1 flex-col px-5 pb-3 pt-5">
                                {/* Pills */}
                                <div className="flex items-center justify-between gap-2">
                                  <span className="rounded-full border border-[#e11d1d] px-3 py-1 text-xs font-medium text-[#e11d1d]">
                                    Registered Clinic
                                  </span>

                                  <span
                                    className={`rounded-full border px-4 py-1 text-xs font-medium capitalize ${
                                      isActiveClinic
                                        ? "border-[#e11d1d] text-[#e11d1d]"
                                        : getStatusStyle(clinic.clinic_status)
                                    }`}
                                  >
                                    {clinic.clinic_status || "pending"}
                                  </span>
                                </div>

                                {/* Title + description */}
                                <h3 className="mt-5 line-clamp-2 break-words text-2xl font-semibold leading-tight text-[#e11d1d]">
                                  {clinic.clinic_name || "Unnamed Clinic"}
                                </h3>

                                <p className="mt-3 line-clamp-3 break-words text-[15px] leading-relaxed text-[#7a1f1f]">
                                  {clinic.clinic_desc ||
                                    clinic.clinic_address ||
                                    "No description provided."}
                                </p>

                                <p className="mt-auto pt-3 text-xs text-[#7a1f1f]/70">
                                  ID #{clinic.clinic_id} ·{" "}
                                  {formatDate(clinic.clinic_created_at)}
                                </p>
                              </div>

                              {/* Footer */}
                              <div className="flex items-center gap-2 border-t border-gray-400 px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => setSelectedClinic(clinic)}
                                  className="shrink-0 rounded-full border border-[#e11d1d] bg-white px-4 py-2 text-sm font-medium text-[#7a1f1f] transition hover:bg-[#ffe9e9] focus:outline-none focus:ring-4 focus:ring-[#e11d1d]/20"
                                  aria-label={`View details for ${clinic.clinic_name}`}
                                >
                                  View
                                </button>

                                {isActiveClinic ? (
                                  <button
                                    type="button"
                                    onClick={() => openServiceModal(clinic)}
                                    className="min-w-0 flex-1 rounded-full border border-[#e11d1d] bg-[#ffd0d0] px-4 py-2 text-base font-medium text-[#7a1f1f] transition hover:bg-[#ffbcbc] focus:outline-none focus:ring-4 focus:ring-[#e11d1d]/20"
                                    aria-label={`Manage services for ${clinic.clinic_name}`}
                                  >
                                    Add Services
                                  </button>
                                ) : (
                                  <span
                                    className="min-w-0 flex-1 cursor-not-allowed rounded-full border border-dashed border-gray-400 px-4 py-2 text-center text-sm font-medium text-gray-500"
                                    title="The clinic must be approved before services can be managed."
                                  >
                                    Awaiting Approval
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}

              {!isLoadingClinics &&
                !clinicListError &&
                filteredClinics.length === 0 && (
                  <div className="mx-auto flex max-w-md flex-col items-center py-14 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="30"
                        height="30"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3 21h18" />
                        <path d="M5 21V7l8-4v18" />
                        <path d="M19 21V11l-6-4" />
                      </svg>
                    </div>

                    <h3 className="mt-4 text-lg font-bold text-gray-800">
                      No clinics found.
                    </h3>

                    <p className="mt-2 text-sm leading-relaxed text-gray-500">
                      {searchTerm.trim()
                        ? "Try another search term or reset your search to see all clinics."
                        : "There are currently no clinic records available."}
                    </p>

                    {searchTerm.trim() && (
                      <button
                        type="button"
                        onClick={() => setSearchTerm("")}
                        className="mt-4 rounded-xl bg-[#24A83E] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#198b30]"
                      >
                        Clear Search
                      </button>
                    )}
                  </div>
                )}
            </div>
          )}

          {/* =====================================================
              TABLE VIEW (original table, unchanged)
          ====================================================== */}
          {viewMode === "table" && (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[850px] border-collapse text-left">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  {["ID", "Clinic", "Address", "Created Date", "Status", "Actions"].map(
                    (heading) => (
                      <th
                        key={heading}
                        className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-gray-500"
                      >
                        {heading}
                      </th>
                    )
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {isLoadingClinics && (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="h-9 w-9 animate-spin rounded-full border-4 border-gray-200 border-t-[#24A83E]" />
                        <p className="text-sm text-gray-500">
                          Loading clinic records...
                        </p>
                      </div>
                    </td>
                  </tr>
                )}

                {!isLoadingClinics &&
                  !clinicListError &&
                  filteredClinics.map((clinic) => (
                    <tr
                      key={clinic.clinic_id}
                      className="transition-colors hover:bg-[#f8fcf7]"
                    >
                      <td className="whitespace-nowrap px-5 py-5 text-sm font-semibold text-gray-500">
                        #{clinic.clinic_id}
                      </td>

                      <td className="px-5 py-5">
                        <div className="flex min-w-[190px] items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e4f7e6] text-[#247a35]">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="20"
                              height="20"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M3 21h18" />
                              <path d="M5 21V7l8-4v18" />
                              <path d="M19 21V11l-6-4" />
                              <path d="M9 9v.01M9 12v.01M9 15v.01M9 18v.01" />
                            </svg>
                          </div>

                          <div className="min-w-0">
                            <p className="break-words font-bold text-gray-800">
                              {clinic.clinic_name || "Unnamed Clinic"}
                            </p>
                            <p className="mt-1 text-xs text-gray-400">
                              Clinic ID: {clinic.clinic_id}
                            </p>
                          </div>
                        </div>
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
                          className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold capitalize ${getStatusStyle(
                            clinic.clinic_status
                          )}`}
                        >
                          {clinic.clinic_status || "pending"}
                        </span>
                      </td>

                      <td className="px-5 py-5">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedClinic(clinic)}
                            className="inline-flex items-center gap-2 rounded-lg border border-[#cde8d0] bg-white px-3 py-2 text-sm font-semibold text-[#247a35] transition hover:bg-[#e4f7e6]"
                            aria-label={`View details for ${clinic.clinic_name}`}
                          >
                            View
                          </button>

                          {String(clinic.clinic_status || "").toLowerCase() ===
                          "active" ? (
                            <button
                              type="button"
                              onClick={() => openServiceModal(clinic)}
                              className="inline-flex items-center gap-2 rounded-lg bg-[#24A83E] px-3 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#198b30] focus:outline-none focus:ring-2 focus:ring-[#24A83E]/40"
                              aria-label={`Manage services for ${clinic.clinic_name}`}
                            >
                              <span aria-hidden="true">+</span>
                              Add Services
                            </button>
                          ) : (
                            <span
                              className="inline-flex cursor-not-allowed items-center rounded-lg bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-500"
                              title="The clinic must be approved before services can be managed."
                            >
                              Awaiting Approval
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}

                {!isLoadingClinics &&
                  !clinicListError &&
                  filteredClinics.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-20 text-center">
                        <div className="mx-auto flex max-w-md flex-col items-center">
                          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="30"
                              height="30"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M3 21h18" />
                              <path d="M5 21V7l8-4v18" />
                              <path d="M19 21V11l-6-4" />
                            </svg>
                          </div>

                          <h3 className="mt-4 text-lg font-bold text-gray-800">
                            No clinics found.
                          </h3>

                          <p className="mt-2 text-sm leading-relaxed text-gray-500">
                            {searchTerm.trim()
                              ? "Try another search term or reset your search to see all clinics."
                              : "There are currently no clinic records available."}
                          </p>

                          {searchTerm.trim() && (
                            <button
                              type="button"
                              onClick={() => setSearchTerm("")}
                              className="mt-4 rounded-xl bg-[#24A83E] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#198b30]"
                            >
                              Clear Search
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
              </tbody>
            </table>
          </div>
          )}

          <div className="flex flex-col gap-2 border-t border-gray-100 bg-gray-50 px-5 py-4 text-xs text-gray-500 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <p>
              Showing {isLoadingClinics ? "—" : filteredClinics.length}{" "}
              {filteredClinics.length === 1 ? "clinic" : "clinics"}
            </p>
            <p>HIVe Clinic Records</p>
          </div>
        </section>

        {/* =====================================================
            CLINIC DETAILS MODAL (opened by the "View" button)
        ====================================================== */}
        {selectedClinic && (
          <div
            className="fixed inset-0 z-[55] flex items-center justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setSelectedClinic(null);
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="clinic-details-modal-title"
              className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border-2 border-[#e11d1d] bg-white shadow-2xl"
            >
              {/* Top accent bar */}
              <div className="h-2 bg-[#8f1d1d]" aria-hidden="true" />

              <div className="p-5 sm:p-8">
                {/* Header */}
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-[#e11d1d] px-3 py-1 text-xs font-medium text-[#e11d1d]">
                        Registered Clinic
                      </span>
                      <span className="text-xs font-semibold text-gray-400">
                        ID #{selectedClinic.clinic_id}
                      </span>
                    </div>

                    <h2
                      id="clinic-details-modal-title"
                      className="mt-3 break-words text-2xl font-extrabold leading-tight text-[#e11d1d] sm:text-3xl"
                    >
                      {selectedClinic.clinic_name}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedClinic(null)}
                    aria-label="Close clinic details"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 text-2xl leading-none text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
                  >
                    ×
                  </button>
                </div>

                {/* Description */}
                <div className="mt-6 rounded-xl bg-[#f3e8e6] p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#7a1f1f]/70">
                    Description
                  </p>
                  <p className="mt-2 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-[#7a1f1f]">
                    {selectedClinic.clinic_desc || "No description provided."}
                  </p>
                </div>

                {/* Details */}
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div>
                    <p className="text-sm font-semibold text-gray-500">
                      Address
                    </p>
                    <p className="mt-2 break-words text-sm leading-relaxed text-gray-800">
                      {selectedClinic.clinic_address || "Not provided"}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-gray-500">
                      Contact Information
                    </p>
                    <p className="mt-2 break-words text-sm leading-relaxed text-gray-800">
                      {selectedClinic.clinic_contact_info || "Not provided"}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-gray-500">
                      Registration Date
                    </p>
                    <p className="mt-2 text-sm text-gray-800">
                      {formatDate(selectedClinic.clinic_created_at)}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-gray-500">
                      Registration Status
                    </p>
                    <span
                      className={`mt-2 inline-flex rounded-full border px-3 py-1.5 text-xs font-bold capitalize ${getStatusStyle(
                        selectedClinic.clinic_status
                      )}`}
                    >
                      {selectedClinic.clinic_status || "pending"}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-8 flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setSelectedClinic(null)}
                    className="rounded-xl border border-gray-300 bg-white px-5 py-3 font-semibold text-gray-700 transition hover:bg-gray-50"
                  >
                    Close
                  </button>

                  {String(selectedClinic.clinic_status || "").toLowerCase() ===
                    "active" && (
                    <button
                      type="button"
                      onClick={() => {
                        const clinic = selectedClinic;
                        setSelectedClinic(null);
                        openServiceModal(clinic);
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e11d1d] bg-[#ffd0d0] px-5 py-3 font-semibold text-[#7a1f1f] transition hover:bg-[#ffbcbc]"
                    >
                      Add Services
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      const clinic = selectedClinic;
                      setSelectedClinic(null);
                      openClinicUpdates(clinic);
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#24A83E] px-5 py-3 font-bold text-white shadow-sm transition hover:bg-[#198b30] focus:outline-none focus:ring-2 focus:ring-[#24A83E]/40 focus:ring-offset-2"
                  >
                    <span aria-hidden="true">↻</span>
                    Clinic Updates
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* =====================================================
            ADD SERVICES MODAL
        ====================================================== */}
        {serviceClinic && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {
              if (
                event.target === event.currentTarget &&
                !isSavingService
              ) {
                closeServiceModal();
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="service-modal-title"
              className="my-auto max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl sm:p-8"
            >
              <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#247a35]">
                    Clinic Service Management
                  </p>
                  <h2
                    id="service-modal-title"
                    className="mt-2 text-2xl font-extrabold text-[#244a2a] sm:text-3xl"
                  >
                    Add Services
                  </h2>
                  <p className="mt-2 break-words text-sm leading-relaxed text-gray-500">
                    Selected clinic:{" "}
                    <span className="font-bold text-gray-800">
                      {serviceClinic.clinic_name}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Clinic ID: #{serviceClinic.clinic_id}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeServiceModal}
                  disabled={isSavingService}
                  aria-label="Close services modal"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 text-2xl text-gray-500 transition hover:bg-gray-100 disabled:opacity-50"
                >
                  ×
                </button>
              </div>

              {serviceSuccess && (
                <div
                  role="status"
                  className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm leading-relaxed text-green-800"
                >
                  {serviceSuccess}
                </div>
              )}

              {serviceError && (
                <div
                  role="alert"
                  className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-relaxed text-red-700"
                >
                  {serviceError}
                </div>
              )}

              {/* Existing Services */}
              <div className="mt-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-lg font-extrabold text-[#244a2a]">
                      Submitted Services
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Services remain pending until an administrator reviews them.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={fetchClinicServices}
                    disabled={isLoadingServices}
                    className="rounded-lg border border-[#cde8d0] px-4 py-2 text-sm font-semibold text-[#247a35] transition hover:bg-[#f0faf0] disabled:opacity-50"
                  >
                    {isLoadingServices ? "Refreshing..." : "Refresh Services"}
                  </button>
                </div>

                {isLoadingServices ? (
                  <div className="flex flex-col items-center gap-3 py-10">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-[#24A83E]" />
                    <p className="text-sm text-gray-500">
                      Loading submitted services...
                    </p>
                  </div>
                ) : clinicServices.length > 0 ? (
                  <div className="mt-4 space-y-3">
                    {clinicServices.map((service) => (
                      <article
                        key={
                          service.id ??
                          service.service_id ??
                          `${service.title}-${service.created_at}`
                        }
                        className="rounded-xl border border-gray-200 bg-white p-4 transition hover:border-[#cde8d0] hover:bg-[#fbfdfb]"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <h4 className="break-words font-bold text-gray-800">
                              {service.title || "Untitled Service"}
                            </h4>
                            <p className="mt-1 text-xs font-semibold capitalize text-[#247a35]">
                              {String(service.category || "other").replaceAll(
                                "_",
                                " "
                              )}
                            </p>
                          </div>

                          <span
                            className={`inline-flex self-start whitespace-nowrap rounded-full border px-3 py-1 text-xs font-bold ${getServiceStatusStyle(
                              service.status
                            )}`}
                          >
                            {getServiceStatusLabel(service.status)}
                          </span>
                        </div>

                        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-600">
                          {service.description || "No description provided."}
                        </p>

                        {service.rejection_reason && (
                          <div className="mt-3 rounded-lg border border-red-100 bg-red-50 p-3">
                            <p className="text-xs font-bold text-red-800">
                              Administrator feedback
                            </p>
                            <p className="mt-1 whitespace-pre-wrap text-sm text-red-700">
                              {service.rejection_reason}
                            </p>
                          </div>
                        )}

                        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-400">
                          {service.created_at && (
                            <span>
                              Submitted: {formatDate(service.created_at)}
                            </span>
                          )}

                          {Array.isArray(service.documents) &&
                            service.documents.length > 0 && (
                              <span>
                                {service.documents.length} document(s) attached
                              </span>
                            )}
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#e4f7e6] text-2xl text-[#247a35]">
                      +
                    </div>
                    <h4 className="mt-3 font-bold text-gray-800">
                      No services submitted yet
                    </h4>
                    <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-gray-500">
                      Add a clinic service using the form below. Your service
                      will be sent to the administrator for approval.
                    </p>
                  </div>
                )}
              </div>

              {/* Add Service Form Toggle */}
              {!showAddServiceForm && (
                <button
                  type="button"
                  onClick={() => {
                    setServiceForm(emptyServiceForm);
                    setServiceDocuments([]);
                    setServiceError("");
                    setServiceSuccess("");
                    setShowAddServiceForm(true);
                  }}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#24A83E] px-5 py-3 font-bold text-white shadow-sm transition hover:bg-[#198b30] focus:outline-none focus:ring-2 focus:ring-[#24A83E]/40 focus:ring-offset-2"
                >
                  <span className="text-xl leading-none">+</span>
                  Add a New Service
                </button>
              )}

              {/* Service Form */}
              {showAddServiceForm && (
                <form
                  onSubmit={handleServiceSubmit}
                  className="mt-6 rounded-2xl border border-[#d9eedb] bg-[#f8fcf7] p-4 sm:p-6"
                >
                  <div className="mb-5">
                    <h3 className="text-xl font-extrabold text-[#244a2a]">
                      New Clinic Service
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-gray-500">
                      Provide the service information accurately. Fields marked
                      with an asterisk (*) are required.
                    </p>
                  </div>

                  <div className="space-y-5">
                    <div>
                      <label
                        htmlFor="service_title"
                        className="mb-2 block text-sm font-semibold text-gray-700"
                      >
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
                      <label
                        htmlFor="service_category"
                        className="mb-2 block text-sm font-semibold text-gray-700"
                      >
                        Service Category{" "}
                        <span className="text-red-600">*</span>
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
                      <label
                        htmlFor="service_description"
                        className="mb-2 block text-sm font-semibold text-gray-700"
                      >
                        Service Description{" "}
                        <span className="text-red-600">*</span>
                      </label>
                      <textarea
                        id="service_description"
                        name="description"
                        value={serviceForm.description}
                        onChange={handleServiceChange}
                        maxLength={1000}
                        rows={5}
                        placeholder="Describe the service, what patients can expect, and how it supports HIV prevention, testing, or care."
                        required
                        disabled={isSavingService}
                        className={`${inputClass} resize-y`}
                      />
                      <p className="mt-1 text-right text-xs text-gray-400">
                        {serviceForm.description.length}/1000 characters
                      </p>
                    </div>

                    {/* NEW: Supporting Document Upload */}
                    <div>
                      <label
                        htmlFor="service_documents"
                        className="mb-2 block text-sm font-semibold text-gray-700"
                      >
                        Supporting Document Photos{" "}
                        <span className="text-red-600">*</span>
                      </label>

                      <p className="mb-3 text-sm leading-relaxed text-gray-500">
                        Upload at least one supporting photo for this clinic
                        service. JPG, JPEG, and PNG images are accepted, up to
                        5 MB per image.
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
                        className="block w-full rounded-xl border border-gray-300 bg-white p-3 text-sm text-gray-700 file:mr-4 file:rounded-lg file:border-0 file:bg-[#e4f7e6] file:px-4 file:py-2 file:font-semibold file:text-[#247a35] hover:file:bg-[#d2f0d6] disabled:cursor-not-allowed disabled:opacity-60"
                      />

                      {serviceDocuments.length > 0 && (
                        <div className="mt-3 rounded-xl border border-green-200 bg-green-50 p-3">
                          <p className="text-sm font-bold text-green-800">
                            {serviceDocuments.length} file(s) selected
                          </p>

                          <ul className="mt-2 space-y-1">
                            {serviceDocuments.map((file, index) => (
                              <li
                                key={`${file.name}-${index}`}
                                className="break-all text-sm text-green-700"
                              >
                                {file.name} (
                                {(file.size / (1024 * 1024)).toFixed(2)} MB)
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
                    <p className="text-sm font-bold text-amber-800">
                      Administrator review required
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-amber-700">
                      Your service will have a Pending Approval status after
                      submission. It will not become approved automatically.
                    </p>
                  </div>

                  <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddServiceForm(false);
                        setServiceForm(emptyServiceForm);
                        setServiceDocuments([]);
                        setServiceError("");

                        const fileInput = document.getElementById(
                          "service_documents"
                        );

                        if (fileInput) fileInput.value = "";
                      }}
                      disabled={isSavingService}
                      className="rounded-xl border border-gray-300 bg-white px-5 py-3 font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={isSavingService}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#24A83E] px-6 py-3 font-bold text-white shadow-sm transition hover:bg-[#198b30] disabled:cursor-not-allowed disabled:opacity-60"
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
            </section>
          </div>
        )}

        {/* =====================================================
    CLINIC UPDATES MODAL
====================================================== */}
{showClinicUpdatesModal && updateClinic && (
  <div
    className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm sm:p-6"
    onMouseDown={(event) => {
      if (
        event.target === event.currentTarget &&
        !isSavingUpdate
      ) {
        closeClinicUpdates();
      }
    }}
  >
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="clinic-updates-modal-title"
      className="my-auto max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl sm:p-8"
    >
      <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-5">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-[#247a35]">
            Clinic Management
          </p>

          <h2
            id="clinic-updates-modal-title"
            className="mt-2 text-2xl font-extrabold text-[#244a2a] sm:text-3xl"
          >
            Clinic Updates
          </h2>

          <p className="mt-2 break-words text-sm leading-relaxed text-gray-500">
            Submit changes or new information for{" "}
            <span className="font-bold text-gray-800">
              {updateClinic.clinic_name}
            </span>
            .
          </p>

          <p className="mt-1 text-xs text-gray-500">
            Clinic ID: #{updateClinic.clinic_id}
          </p>
        </div>

        <button
          type="button"
          onClick={closeClinicUpdates}
          disabled={isSavingUpdate}
          aria-label="Close Clinic Updates"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 text-2xl text-gray-500 transition hover:bg-gray-100 disabled:opacity-50"
        >
          ×
        </button>
      </div>

      {updateSuccess && (
        <div
          role="status"
          className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm leading-relaxed text-green-800"
        >
          <p className="font-bold">Update submitted</p>
          <p className="mt-1">{updateSuccess}</p>
        </div>
      )}

      {updateError && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-relaxed text-red-700"
        >
          {updateError}
        </div>
      )}

      
<form
  onSubmit={handleSaveClinicDetails}
  className="mt-6 rounded-2xl border border-[#d9eedb] bg-white p-4 sm:p-6"
>
  <h3 className="text-lg font-extrabold text-[#244a2a]">
    Update Clinic Information
  </h3>

  <p className="mt-1 text-sm text-gray-500">
    Edit the details of your existing clinic. Your clinic ID cannot be changed.
  </p>

  <div className="mt-4">
    <label className="mb-2 block text-sm font-semibold text-gray-700">
      Clinic ID
    </label>
    <input
      value={`#${updateClinic.clinic_id}`}
      readOnly
      className={`${inputClass} cursor-not-allowed bg-gray-100`}
    />
  </div>

  {[
    {
      name: "clinic_name",
      label: "Clinic Name",
      type: "text",
      required: true,
    },
    {
      name: "clinic_contact_info",
      label: "Contact Information",
      type: "text",
      required: false,
    },
    {
      name: "clinic_address",
      label: "Clinic Address",
      type: "text",
      required: false,
    },
  ].map((field) => (
    <div className="mt-4" key={field.name}>
      <label
        htmlFor={`edit_${field.name}`}
        className="mb-2 block text-sm font-semibold text-gray-700"
      >
        {field.label}
      </label>

      <input
        id={`edit_${field.name}`}
        type={field.type}
        required={field.required}
        maxLength={field.name === "clinic_name" ? 255 : field.name === "clinic_contact_info" ? 20 : undefined}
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
    <label
      htmlFor="edit_clinic_desc"
      className="mb-2 block text-sm font-semibold text-gray-700"
    >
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
    className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-[#24A83E] px-5 py-3 font-bold text-white transition hover:bg-[#198b30] disabled:cursor-not-allowed disabled:opacity-60"
  >
    {isSavingClinicDetails ? "Saving Changes..." : "Save Clinic Information"}
  </button>
</form>

      {/* Submit a clinic update */}
      <form
        onSubmit={handleClinicUpdateSubmit}
        className="mt-6 rounded-2xl border border-[#d9eedb] bg-[#f8fcf7] p-4 sm:p-6"
      >
        <h3 className="text-lg font-extrabold text-[#244a2a]">
          Submit New Update
        </h3>

        <p className="mt-1 text-sm leading-relaxed text-gray-500">
          Describe what has changed. An administrator must review your
          submission before it is approved.
        </p>

        <div className="mt-5">
          <label
            htmlFor="clinic_update_description"
            className="mb-2 block text-sm font-semibold text-gray-700"
          >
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
          <label
            htmlFor="clinic_update_proof"
            className="mb-2 block text-sm font-semibold text-gray-700"
          >
            Supporting Document <span className="text-gray-400">(Optional)</span>
          </label>

          <p className="mb-3 text-sm leading-relaxed text-gray-500">
            Attach a document or image that supports your update. JPG,
            JPEG, PNG, WEBP, and PDF files are accepted, up to 10 MB.
          </p>

          <input
            id="clinic_update_proof"
            name="proof_document"
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
            onChange={handleUpdateProofChange}
            disabled={isSavingUpdate}
            className="block w-full rounded-xl border border-gray-300 bg-white p-3 text-sm text-gray-700 file:mr-4 file:rounded-lg file:border-0 file:bg-[#e4f7e6] file:px-4 file:py-2 file:font-semibold file:text-[#247a35] hover:file:bg-[#d2f0d6] disabled:cursor-not-allowed disabled:opacity-60"
          />

          {updateProofFile && (
            <div className="mt-3 flex flex-col gap-3 rounded-xl border border-green-200 bg-green-50 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="break-all text-sm font-semibold text-green-800">
                  {updateProofFile.name}
                </p>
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
                  const input = document.getElementById(
                    "clinic_update_proof"
                  );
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
          <p className="text-sm font-bold text-amber-800">
            Administrator review required
          </p>
          <p className="mt-1 text-sm leading-relaxed text-amber-700">
            Submitting an update does not automatically change your
            clinic's registration status.
          </p>
        </div>

        <button
          type="submit"
          disabled={isSavingUpdate}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#24A83E] px-5 py-3 font-bold text-white shadow-sm transition hover:bg-[#198b30] disabled:cursor-not-allowed disabled:opacity-60"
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
            <h3 className="text-lg font-extrabold text-[#244a2a]">
              Update History
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Review the status of your previously submitted updates.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchClinicUpdates(updateClinic)}
            disabled={isLoadingUpdates}
            className="rounded-lg border border-[#cde8d0] px-4 py-2 text-sm font-semibold text-[#247a35] transition hover:bg-[#f0faf0] disabled:opacity-50"
          >
            {isLoadingUpdates ? "Refreshing..." : "Refresh History"}
          </button>
        </div>

        {isLoadingUpdates ? (
          <div className="flex flex-col items-center gap-3 py-10">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-[#24A83E]" />
            <p className="text-sm text-gray-500">
              Loading clinic updates...
            </p>
          </div>
        ) : clinicUpdates.length > 0 ? (
          <div className="mt-4 space-y-3">
            {clinicUpdates.map((update, index) => {
              const status = String(
                update.update_status || "pending"
              ).toLowerCase();

              const statusLabel =
                status === "approved"
                  ? "Approved"
                  : status === "rejected"
                  ? "Rejected"
                  : "Pending Review";

              return (
                <article
                  key={update.update_id ?? index}
                  className="rounded-xl border border-gray-200 bg-white p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-800">
                        {update.update_desc || "No description provided."}
                      </p>

                      <p className="mt-2 text-xs text-gray-500">
                        Submitted:{" "}
                        {formatDate(
                          update.update_created_at || update.created_at
                        )}
                      </p>
                    </div>

                    <span
                      className={`inline-flex self-start whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold ${getServiceStatusStyle(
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
                      className="mt-3 inline-flex text-sm font-semibold text-[#247a35] underline hover:text-[#198b30]"
                    >
                      View supporting document
                    </a>
                  )}

                  {update.reviewed_by_name && (
                    <p className="mt-2 text-xs text-gray-500">
                      Reviewed by: {update.reviewed_by_name}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#e4f7e6] text-2xl text-[#247a35]">
              ↻
            </div>
            <h4 className="mt-3 font-bold text-gray-800">
              No clinic updates yet
            </h4>
            <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-gray-500">
              Updates you submit will appear here with their administrator
              review status.
            </p>
          </div>
        )}
      </div>

      <div className="mt-6 flex justify-end border-t border-gray-100 pt-5">
        <button
          type="button"
          onClick={closeClinicUpdates}
          disabled={isSavingUpdate}
          className="rounded-xl border border-gray-300 bg-white px-5 py-3 font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
        >
          Close
        </button>
      </div>
    </section>
  </div>
)}

        {/* =====================================================
            ADD CLINIC MODAL
        ====================================================== */}
        {showAddClinicModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {
              if (
                event.target === event.currentTarget &&
                !isSubmitting
              ) {
                closeAddClinicModal();
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-clinic-modal-title"
              className="my-auto max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl sm:p-8"
            >
              <div className="mb-6 flex items-start justify-between gap-4 border-b border-gray-100 pb-5">
                <div>
                  <h2
                    id="add-clinic-modal-title"
                    className="text-2xl font-extrabold text-[#244a2a] sm:text-3xl"
                  >
                    Register New Clinic
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-gray-500">
                    Enter accurate clinic details and upload proof of your
                    clinic&apos;s identity or authorization. All fields marked
                    with an asterisk (*) are required.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeAddClinicModal}
                  disabled={isSubmitting}
                  aria-label="Close Add Clinic modal"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 text-2xl text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  ×
                </button>
              </div>

              <form
                onSubmit={handleSubmit}
                className="grid grid-cols-1 gap-5 md:grid-cols-2"
              >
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
                    htmlFor="clinic_contact_info"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Contact Information{" "}
                    <span className="text-red-600">*</span>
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
                    htmlFor="clinic_desc"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Clinic Description{" "}
                    <span className="text-red-600">*</span>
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

                {/* Proof Document Upload */}
                <div className="border-t border-gray-100 pt-5 md:col-span-2">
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
                    className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#a9d9b0] bg-[#f7fcf6] px-5 py-7 text-center transition ${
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
                      {proofFile
                        ? "Choose a different file"
                        : "Upload proof document"}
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
                        <div className="flex max-h-60 justify-center overflow-hidden bg-gray-50 p-3">
                          <img
                            src={proofPreviewUrl}
                            alt="Preview of the uploaded clinic proof"
                            className="max-h-52 max-w-full rounded-lg object-contain"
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
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 md:col-span-2"
                  >
                    {formError}
                  </p>
                )}

                {successMessage && (
                  <p
                    role="status"
                    className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm leading-relaxed text-green-800 md:col-span-2"
                  >
                    {successMessage}
                  </p>
                )}

                <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end md:col-span-2">
                  <button
                    type="button"
                    onClick={clearForm}
                    disabled={isSubmitting}
                    className="rounded-xl border border-gray-300 px-5 py-3 font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Clear Form
                  </button>

                  <button
                    type="button"
                    onClick={closeAddClinicModal}
                    disabled={isSubmitting}
                    className="rounded-xl border border-gray-300 px-5 py-3 font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancel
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
          </div>
        )}
      </main>

      {/* HIVe Footer */}
      <footer className="mt-auto min-h-[320px] w-full border-t-4 border-[#0b7a1b] bg-[#eef8e8] text-[#2f4a2b]">
        <div className="mx-auto max-w-[1600px] px-4 py-10 sm:px-6 lg:px-10">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.8fr_1fr] lg:gap-16">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex h-[50px] w-[50px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#ff3b3b] bg-[#FFCECE] p-1.5">
                  <img
                    src={ribbon}
                    alt="HIVe ribbon icon"
                    className="h-full w-full object-contain"
                  />
                </div>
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

          <div className="mt-10 border-t border-[#0b7a1b] pt-5 text-center text-[0.88rem] text-[#4e694a]">
            © 2026 HIVe Public Health Platform. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default ClinicServices;
