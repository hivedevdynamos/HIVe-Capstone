
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import dataRequestService from "../../services/public/dataRequestService.js";

const INITIAL_FORM = {
    request_title: "",
    request_email: "",
    requested_data: "",
    location: "",
    date_coverage: "",
    purpose: "",
    description: "",
};

const inputClass =
    "mt-2 w-full rounded-[14px] border-2 border-[#EFAD32] bg-white px-4 py-3 text-sm font-medium text-[#481706] outline-none transition focus:border-[#B2200F] focus:ring-2 focus:ring-[#F7CA60]";

const labelClass = "block text-sm font-bold text-[#B2200F]";

function getApiErrorMessage(error) {
    const data = error.response?.data;

    if (!data) {
        return "Unable to connect to the server. Please check your internet connection and try again.";
    }

    if (data.detail) {
        return data.detail;
    }

    if (data.error) {
        return data.error;
    }

    if (data.non_field_errors) {
        return data.non_field_errors.join(" ");
    }

    return "Something went wrong while submitting your request. Please try again.";
}

function RequestDataModal({ isOpen, onClose }) {
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [errors, setErrors] = useState({});
    const [showConfirmation, setShowConfirmation] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");

    // Lock page scroll while the modal is open, and close on Escape.
    useEffect(() => {
        if (!isOpen) return undefined;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const onKeyDown = (event) => {
            if (event.key === "Escape" && !isSubmitting) {
                handleClose();
            }
        };

        window.addEventListener("keydown", onKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [isOpen, isSubmitting]);

    if (!isOpen) return null;

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((current) => ({
            ...current,
            [name]: value,
        }));

        setErrors((current) => ({
            ...current,
            [name]: "",
        }));

        setSubmitError("");
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.request_title.trim()) {
            newErrors.request_title = "Please enter a request title.";
        }

        if (!formData.request_email.trim()) {
            newErrors.request_email =
                "Please enter your email address so the Admin can reply.";
        } else {
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (!emailPattern.test(formData.request_email.trim())) {
                newErrors.request_email =
                    "Please enter a valid email address.";
            }
        }

        if (!formData.requested_data.trim()) {
            newErrors.requested_data =
                "Please describe the data you are requesting.";
        }

        if (!formData.location.trim()) {
            newErrors.location = "Please enter the requested location.";
        }

        if (!formData.date_coverage.trim()) {
            newErrors.date_coverage =
                "Please specify the requested data period.";
        }

        if (!formData.purpose.trim()) {
            newErrors.purpose =
                "Please explain the purpose of your request.";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    // SUBMIT REQUEST TO DJANGO AND DATABASE
    const handleSubmit = async (event) => {
        event.preventDefault();

        if (isSubmitting) return;

        if (!validateForm()) return;

        setIsSubmitting(true);
        setSubmitError("");

        try {
            const requestPayload = {
                request_title: formData.request_title.trim(),
                request_email: formData.request_email.trim().toLowerCase(),
                requested_data: formData.requested_data.trim(),
                location: formData.location.trim(),
                date_coverage: formData.date_coverage.trim(),
                purpose: formData.purpose.trim(),
                description: formData.description.trim(),
            };

            // Send request to the Django API.
            // Django saves the request in PostgreSQL.
            await dataRequestService.createRequest(requestPayload);

            // Only show success after the API successfully responds.
            setShowConfirmation(true);
            setSubmitError("");
        } catch (error) {
            console.error("DOH data request submission failed:", error);

            const responseData = error.response?.data || {};
            const backendErrors = {};

            // Display Django serializer validation errors.
            Object.keys(INITIAL_FORM).forEach((field) => {
                if (responseData[field]) {
                    backendErrors[field] = Array.isArray(responseData[field])
                        ? responseData[field].join(" ")
                        : responseData[field];
                }
            });

            setErrors(backendErrors);
            setSubmitError(getApiErrorMessage(error));
        } finally {
            setIsSubmitting(false);
        }
    };

    function handleClose() {
        if (isSubmitting) return;

        setFormData(INITIAL_FORM);
        setErrors({});
        setShowConfirmation(false);
        setSubmitError("");
        onClose?.();
    }

    return createPortal(
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-[#481706]/75 px-4 py-6 backdrop-blur-sm"
            style={{
                position: "fixed",
                top: 0,
                right: 0,
                bottom: 0,
                left: 0,
                zIndex: 2147483647,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflowY: "auto",
                padding: "24px 16px",
                backgroundColor: "rgba(72, 23, 6, 0.75)",
            }}
            onMouseDown={(event) => {
                if (
                    event.target === event.currentTarget &&
                    !isSubmitting
                ) {
                    handleClose();
                }
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="request-data-title"
                className="relative my-auto max-h-[92vh] w-full max-w-[650px] overflow-y-auto rounded-[28px] border-4 border-white bg-gradient-to-b from-[#FFF8E6] to-[#EFD8A5] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.4)] sm:p-7"
                style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
            >
                {/* CLOSE BUTTON */}
                <button
                    type="button"
                    onClick={handleClose}
                    disabled={isSubmitting}
                    aria-label="Close request data modal"
                    className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#CA571F] to-[#B2200F] text-2xl text-white shadow-md transition hover:rotate-90 hover:scale-110 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    ×
                </button>

                {/* HEADER */}
                <div className="pr-10 text-center">
                    <h2
                        id="request-data-title"
                        className="f-head text-3xl uppercase tracking-wide text-[#B2200F] sm:text-4xl"
                    >
                        Request Data from DOH
                    </h2>

                    <p className="mt-2 text-xs font-semibold tracking-wide text-[#5F2609]">
                        HIVe • Community Data Request
                    </p>

                    <div className="mx-auto mt-3 h-1.5 w-20 rounded-full bg-[#EFAD32]" />
                </div>

                {/* SUCCESS CONFIRMATION */}
                {showConfirmation ? (
                    <div className="mt-8 rounded-2xl border-2 border-[#EFAD32] bg-white p-6 text-center">
                        <div className="text-4xl">✓</div>

                        <h3 className="f-head mt-3 text-2xl text-[#B2200F]">
                            Request Submitted!
                        </h3>

                        <p className="mt-3 text-sm leading-relaxed text-[#5F2609]">
                            Your DOH data request has been successfully
                            submitted and saved. The Admin will review
                            your request and may contact you through
                            the email address you provided.
                        </p>

                        <p className="mt-3 text-xs text-[#5F2609]/80">
                            Please remember that all requests are subject
                            to review and data availability.
                        </p>

                        <button
                            type="button"
                            onClick={handleClose}
                            className="f-head mt-6 rounded-full bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-8 py-3 text-white shadow-[0_4px_0_#481706] transition hover:scale-105"
                        >
                            Close
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="mt-7 space-y-5">
                        {/* REQUEST TITLE */}
                        <div>
                            <label htmlFor="request_title" className={labelClass}>
                                Request Title <span className="text-[#B2200F]">*</span>
                            </label>

                            <input
                                id="request_title"
                                name="request_title"
                                type="text"
                                maxLength={200}
                                value={formData.request_title}
                                onChange={handleChange}
                                placeholder="Enter your request title"
                                className={inputClass}
                            />

                            {errors.request_title && (
                                <p className="mt-1 text-xs font-semibold text-[#B2200F]">
                                    {errors.request_title}
                                </p>
                            )}
                        </div>

                        {/* EMAIL ADDRESS */}
                        <div>
                            <label htmlFor="request_email" className={labelClass}>
                                Email Address <span className="text-[#B2200F]">*</span>
                            </label>

                            <input
                                id="request_email"
                                name="request_email"
                                type="email"
                                maxLength={254}
                                value={formData.request_email}
                                onChange={handleChange}
                                placeholder="Enter your email address"
                                autoComplete="email"
                                className={inputClass}
                            />

                            {errors.request_email && (
                                <p className="mt-1 text-xs font-semibold text-[#B2200F]">
                                    {errors.request_email}
                                </p>
                            )}

                            <p className="mt-1 text-xs text-[#5F2609]/80">
                                Please provide an active email address where
                                the Admin can contact you regarding your request.
                            </p>
                        </div>

                        {/* REQUESTED DATA */}
                        <div>
                            <label htmlFor="requested_data" className={labelClass}>
                                Requested Data <span className="text-[#B2200F]">*</span>
                            </label>

                            <textarea
                                id="requested_data"
                                name="requested_data"
                                rows={4}
                                value={formData.requested_data}
                                onChange={handleChange}
                                placeholder="Describe the specific data you are requesting..."
                                className={inputClass}
                            />

                            {errors.requested_data && (
                                <p className="mt-1 text-xs font-semibold text-[#B2200F]">
                                    {errors.requested_data}
                                </p>
                            )}
                        </div>

                        {/* REQUESTED LOCATION */}
                        <div>
                            <label htmlFor="location" className={labelClass}>
                                Requested Location <span className="text-[#B2200F]">*</span>
                            </label>

                            <input
                                id="location"
                                name="location"
                                type="text"
                                value={formData.location}
                                onChange={handleChange}
                                placeholder="Specify the requested location"
                                className={inputClass}
                            />

                            {errors.location && (
                                <p className="mt-1 text-xs font-semibold text-[#B2200F]">
                                    {errors.location}
                                </p>
                            )}
                        </div>

                        {/* REQUESTED DATA PERIOD */}
                        <div>
                            <label htmlFor="date_coverage" className={labelClass}>
                                Requested Data Period{" "}
                                <span className="text-[#B2200F]">*</span>
                            </label>

                            <input
                                id="date_coverage"
                                name="date_coverage"
                                type="text"
                                value={formData.date_coverage}
                                onChange={handleChange}
                                placeholder="Specify the requested period"
                                className={inputClass}
                            />

                            {errors.date_coverage && (
                                <p className="mt-1 text-xs font-semibold text-[#B2200F]">
                                    {errors.date_coverage}
                                </p>
                            )}
                        </div>

                        {/* PURPOSE */}
                        <div>
                            <label htmlFor="purpose" className={labelClass}>
                                Purpose of Request{" "}
                                <span className="text-[#B2200F]">*</span>
                            </label>

                            <textarea
                                id="purpose"
                                name="purpose"
                                rows={3}
                                value={formData.purpose}
                                onChange={handleChange}
                                placeholder="Explain the purpose of your request..."
                                className={inputClass}
                            />

                            {errors.purpose && (
                                <p className="mt-1 text-xs font-semibold text-[#B2200F]">
                                    {errors.purpose}
                                </p>
                            )}
                        </div>

                        {/* ADDITIONAL DETAILS */}
                        <div>
                            <label htmlFor="description" className={labelClass}>
                                Additional Details{" "}
                                <span className="font-normal text-[#5F2609]/70">
                                    (Optional)
                                </span>
                            </label>

                            <textarea
                                id="description"
                                name="description"
                                rows={4}
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Provide any additional information that may help the Admin review your request..."
                                className={inputClass}
                            />
                        </div>

                        {/* IMPORTANT REMINDER */}
                        <div className="rounded-2xl border-2 border-[#EFAD32] bg-white/80 p-4">
                            <div className="flex items-start gap-3">
                                <span className="text-xl">ⓘ</span>

                                <div>
                                    <h4 className="text-sm font-bold text-[#B2200F]">
                                        Important Reminder
                                    </h4>

                                    <p className="mt-2 text-xs leading-relaxed text-[#5F2609]">
                                        Submitting a request does not guarantee
                                        that the requested data is available.
                                        All requests are subject to Admin review
                                        and data availability. HIVe only provides
                                        aggregated and anonymized data. Do not
                                        submit patient names, identifiers, or
                                        personal health records.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* SERVER ERROR MESSAGE */}
                        {submitError && (
                            <div
                                role="alert"
                                className="rounded-xl border-2 border-[#B2200F] bg-white p-4 text-sm font-semibold text-[#B2200F]"
                            >
                                {submitError}
                            </div>
                        )}

                        {/* ACTION BUTTONS */}
                        <div className="flex flex-col-reverse justify-end gap-3 pt-2 sm:flex-row">
                            <button
                                type="button"
                                onClick={handleClose}
                                disabled={isSubmitting}
                                className="rounded-full border-2 border-[#EFAD32] px-7 py-3 text-sm font-bold text-[#5F2609] transition hover:bg-[#F7CA60]/50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="f-head rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-8 py-3 text-base uppercase tracking-wide text-white shadow-[0_4px_0_#481706] transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100"
                            >
                                {isSubmitting
                                    ? "Submitting..."
                                    : "Submit Request"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>,
        document.body
    );
}

export default RequestDataModal;
