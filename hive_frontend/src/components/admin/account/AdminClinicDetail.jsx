import { useState, useEffect, useCallback } from "react";
import {
    Phone, MapPin, Calendar, AlignLeft, Building2,
    FileText, ChevronLeft, ChevronRight, X, Clock, Eye,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import ConfirmModal from "../shared/ConfirmModal.jsx";
import ProofViewModal from "./ProofViewModal.jsx";
import userManagementService from "../../../services/admin/userManagementService.js";
import {
    DS,
    CLINIC_STATUS_DISPLAY,
    formatDate,
} from "../../../styles/adminDesignSystem.js";

const UPDATE_STATUS_BADGE = {
    pending:  "bg-[#9d5d1a] text-white px-2 py-0.5 rounded-full text-xs font-semibold",
    approved: "bg-[#317C40] text-white px-2 py-0.5 rounded-full text-xs font-semibold",
    rejected: "bg-[#8A1B1B] text-white px-2 py-0.5 rounded-full text-xs font-semibold",
};

const UPDATE_STATUS_LABEL = {
    pending:  "Pending",
    approved: "Approved",
    rejected: "Rejected",
};

const UPDATES_PAGE_SIZE = 5;
const PROOFS_PAGE_SIZE  = 5;

// ─── Clinic Change Modal ──────────────────────────────────────────────────────
// ─── Clinic Change Modal ──────────────────────────────────────────────────────

const REQUEST_TYPE_LABEL = {
    general: "General Clinic Update",
    profile: "Clinic Profile Change",
    service: "New Clinic Service",
    service_edit: "Clinic Service Edit Request",
};

const PROFILE_FIELD_LABELS = {
    clinic_name: "Clinic Name",
    clinic_desc: "Clinic Description",
    clinic_address: "Clinic Address",
    clinic_contact_info: "Contact Number",
};

function ClinicChangeModal({
    isOpen,
    onClose,
    update,
    onApprove,
    onReject,
    isApproving,
    isRejecting,
}) {
    if (!isOpen || !update) return null;

    const isPending = update.update_status === "pending";
    const requestType = update.request_type || "general";
    const proposedData = update.proposed_data || {};
    const service = update.service_details;

    const formatValue = (value) => {
        if (value === null || value === undefined || value === "") {
            return "Not provided";
        }

        return String(value);
    };

    return (
        <div className="fixed inset-0 backdrop-blur-sm bg-black/40 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg border border-[#dae8dd] max-h-[90vh] flex flex-col">

                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 bg-[#2d5016] rounded-t-xl flex-shrink-0">
                    <div>
                        <h2 className="text-base font-semibold text-white">
                            Clinic Change Request
                        </h2>
                        <p className="text-xs text-white/80 mt-0.5">
                            {REQUEST_TYPE_LABEL[requestType] || "Clinic Update"}
                        </p>
                    </div>

                    <button
                        onClick={onClose}
                        className="p-1 hover:bg-[#1f3510] rounded transition"
                    >
                        <X className="w-5 h-5 text-white" />
                    </button>
                </div>

                {/* Content */}
                <div className="px-6 py-5 space-y-4 overflow-y-auto">

                    {/* Status and date */}
                    <div className="flex items-center justify-between gap-2">
                        <span
                            className={
                                UPDATE_STATUS_BADGE[update.update_status] ||
                                UPDATE_STATUS_BADGE.pending
                            }
                        >
                            {UPDATE_STATUS_LABEL[update.update_status] ||
                                update.update_status}
                        </span>

                        <span className="text-xs text-[#666]">
                            Submitted {formatDate(update.update_created_at, true)}
                        </span>
                    </div>

                    {/* Request description */}
                    <div>
                        <p className={DS.infoLabel}>Change Description</p>
                        <p className="text-sm text-[#333] mt-1 leading-relaxed">
                            {update.update_desc || "—"}
                        </p>
                    </div>

                    {/* Clinic profile changes */}
                    {requestType === "profile" && (
                        <div className="space-y-3">
                            <div className="border-t border-[#dae8dd] pt-3">
                                <h3 className="text-sm font-semibold text-[#2d5016]">
                                    Proposed Clinic Information
                                </h3>

                                <p className="text-xs text-[#777] mt-1">
                                    Review the information submitted by the clinic.
                                </p>
                            </div>

                            {Object.entries(PROFILE_FIELD_LABELS)
                                .filter(([field]) =>
                                    Object.prototype.hasOwnProperty.call(
                                        proposedData,
                                        field
                                    )
                                )
                                .map(([field, label]) => (
                                    <div
                                        key={field}
                                        className="bg-[#f9faf9] border border-[#dae8dd] rounded-lg p-3"
                                    >
                                        <p className={DS.infoLabel}>
                                            Proposed {label}
                                        </p>

                                        <p className="text-sm text-[#333] mt-1 whitespace-pre-wrap break-words">
                                            {formatValue(proposedData[field])}
                                        </p>
                                    </div>
                                ))}

                            {Object.keys(proposedData).length === 0 && (
                                <p className="text-sm text-[#888]">
                                    No proposed profile information was provided.
                                </p>
                            )}
                        </div>
                    )}

                    {/* New clinic service */}
                    {requestType === "service" && (
                        <div className="space-y-3">
                            <div className="border-t border-[#dae8dd] pt-3">
                                <h3 className="text-sm font-semibold text-[#2d5016]">
                                    Submitted Clinic Service
                                </h3>
                            </div>

                            {service ? (
                                <>
                                    <div className="bg-[#f9faf9] border border-[#dae8dd] rounded-lg p-3">
                                        <p className={DS.infoLabel}>Service Title</p>
                                        <p className="text-sm font-semibold text-[#333] mt-1">
                                            {service.title || "—"}
                                        </p>
                                    </div>

                                    <div className="bg-[#f9faf9] border border-[#dae8dd] rounded-lg p-3">
                                        <p className={DS.infoLabel}>Category</p>
                                        <p className="text-sm text-[#333] mt-1 capitalize">
                                            {service.category || "—"}
                                        </p>
                                    </div>

                                    <div className="bg-[#f9faf9] border border-[#dae8dd] rounded-lg p-3">
                                        <p className={DS.infoLabel}>Description</p>
                                        <p className="text-sm text-[#333] mt-1 leading-relaxed whitespace-pre-wrap">
                                            {service.description || "—"}
                                        </p>
                                    </div>

                                    <div className="bg-[#f9faf9] border border-[#dae8dd] rounded-lg p-3">
                                        <p className={DS.infoLabel}>Service Status</p>
                                        <p className="text-sm text-[#333] mt-1 capitalize">
                                            {service.status || "pending"}
                                        </p>
                                    </div>
                                </>
                            ) : (
                                <p className="text-sm text-[#888]">
                                    Service details are unavailable. Please check
                                    the linked service record.
                                </p>
                            )}
                        </div>
                    )}
                                        {/* Clinic service edit request */}
                    {requestType === "service_edit" && (
                        <div className="space-y-3">
                            <div className="border-t border-[#dae8dd] pt-3">
                                <h3 className="text-sm font-semibold text-[#2d5016]">
                                    Proposed Service Changes
                                </h3>

                                <p className="text-xs text-[#777] mt-1">
                                    Compare the existing service information with
                                    the changes submitted by the clinic.
                                </p>
                            </div>

                            {/* Service Name */}
                            <div className="bg-[#f9faf9] border border-[#dae8dd] rounded-lg p-3 space-y-3">
                                <p className={DS.infoLabel}>Service Name</p>

                                <div>
                                    <p className="text-xs text-[#888]">
                                        Original Name
                                    </p>
                                    <p className="text-sm text-[#333] mt-1 break-words">
                                        {formatValue(proposedData.title?.old)}
                                    </p>
                                </div>

                                <div className="border-t border-[#dae8dd] pt-2">
                                    <p className="text-xs font-semibold text-[#2d5016]">
                                        Proposed Name
                                    </p>
                                    <p className="text-sm font-semibold text-[#333] mt-1 break-words">
                                        {formatValue(proposedData.title?.new)}
                                    </p>
                                </div>
                            </div>

                            {/* Service Description */}
                            <div className="bg-[#f9faf9] border border-[#dae8dd] rounded-lg p-3 space-y-3">
                                <p className={DS.infoLabel}>
                                    Service Description
                                </p>

                                <div>
                                    <p className="text-xs text-[#888]">
                                        Original Description
                                    </p>
                                    <p className="text-sm text-[#333] mt-1 leading-relaxed whitespace-pre-wrap break-words">
                                        {formatValue(proposedData.description?.old)}
                                    </p>
                                </div>

                                <div className="border-t border-[#dae8dd] pt-2">
                                    <p className="text-xs font-semibold text-[#2d5016]">
                                        Proposed Description
                                    </p>
                                    <p className="text-sm text-[#333] mt-1 leading-relaxed whitespace-pre-wrap break-words">
                                        {formatValue(proposedData.description?.new)}
                                    </p>
                                </div>
                            </div>

                            {/* Unchangeable Service Category */}
                            <div className="bg-[#f9faf9] border border-[#dae8dd] rounded-lg p-3">
                                <p className={DS.infoLabel}>
                                    Service Category
                                </p>
                                <p className="text-sm text-[#333] mt-1 capitalize">
                                    {formatValue(service?.category)}
                                </p>
                                <p className="text-xs text-[#888] mt-1">
                                    Category cannot be changed through this request.
                                </p>
                            </div>

                            {/* Current Service Status */}
                            <div className="bg-[#f9faf9] border border-[#dae8dd] rounded-lg p-3">
                                <p className={DS.infoLabel}>
                                    Current Service Status
                                </p>
                                <p className="text-sm text-[#333] mt-1 capitalize">
                                    {formatValue(service?.status)}
                                </p>
                                <p className="text-xs text-[#888] mt-1">
                                    The service status will remain unchanged.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Attached verification documents */}
                    {(
                        update.proof_documents?.length
                            ? update.proof_documents
                            : update.proof_name
                            ? [{
                                proof_id: update.proof_id,
                                proof_name: update.proof_name,
                                proof_document: update.proof_document,
                                proof_created_at: update.proof_created_at,
                            }]
                            : []
                    ).length > 0 && (
                        <div className="bg-[#f9f9f9] border border-[#dae8dd] rounded-lg p-3">
                            <p className={`${DS.infoLabel} mb-3`}>
                                Attached Verification Documents
                            </p>

                            <div className="space-y-3">
                                {(
                                    update.proof_documents?.length
                                        ? update.proof_documents
                                        : [{
                                            proof_id: update.proof_id,
                                            proof_name: update.proof_name,
                                            proof_document: update.proof_document,
                                            proof_created_at: update.proof_created_at,
                                        }]
                                ).map((proof, index) => (
                                    <div
                                        key={proof.proof_id || index}
                                        className="flex items-start gap-3"
                                    >
                                        <FileText className="w-5 h-5 text-[#2d5016] flex-shrink-0 mt-0.5" />

                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold text-[#666]">
                                                Document {index + 1}
                                            </p>

                                            <p className="text-sm font-semibold text-[#333] break-all">
                                                {proof.proof_name}
                                            </p>

                                            {proof.proof_created_at && (
                                                <p className="text-xs text-[#666] mt-0.5">
                                                    Uploaded {formatDate(proof.proof_created_at)}
                                                </p>
                                            )}

                                            {proof.proof_document && (
                                                <a
                                                    href={
                                                        proof.proof_document.startsWith("http")
                                                            ? proof.proof_document
                                                            : `${import.meta.env.VITE_SUPABASE_STORAGE_URL}/${proof.proof_document}`
                                                    }
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-xs text-[#2d5016] underline mt-1 inline-block"
                                                >
                                                    View document ↗
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Review information */}
                    {!isPending && update.reviewed_by_full_name && (
                        <p className="text-xs text-[#666] border-t border-[#dae8dd] pt-3">
                            {UPDATE_STATUS_LABEL[update.update_status]} by{" "}
                            {update.reviewed_by_role}{" "}
                            <span className="font-semibold text-[#333]">
                                {update.reviewed_by_full_name}
                            </span>

                            {update.update_reviewed_at && (
                                <> on {formatDate(update.update_reviewed_at, true)}</>
                            )}
                        </p>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-[#dae8dd] bg-[#f9faf9] rounded-b-xl flex justify-between items-center gap-3 flex-shrink-0">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg border border-[#ccc] text-sm text-[#555] hover:bg-[#f0f0f0] transition"
                    >
                        Close
                    </button>

                    {isPending && (
                        <div className="flex gap-2">
                            <button
                                onClick={() => onReject(update.update_id)}
                                disabled={isRejecting || isApproving}
                                className={DS.btnPrimary}
                            >
                                {isRejecting ? "Rejecting…" : "Reject"}
                            </button>

                            <button
                                onClick={() => onApprove(update.update_id)}
                                disabled={isApproving || isRejecting}
                                className={DS.btnClinic}
                            >
                                {isApproving ? "Approving…" : "Approve"}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// ─── All Changes sub-view ─────────────────────────────────────────────────────

function AllChangesView({ clinicId, onSelectUpdate }) {
    const [updates, setUpdates]       = useState([]);
    const [isLoading, setIsLoading]   = useState(false);
    const [error, setError]           = useState(null);
    const [statusFilter, setStatus]   = useState("all");
    const [page, setPage]             = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal]           = useState(0);

    const fetchUpdates = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const res = await userManagementService.getClinicUpdates(clinicId, {
                status: statusFilter,
                sort: "newest",
                page,
                page_size: UPDATES_PAGE_SIZE,
            });
            setUpdates(res.results ?? []);
            setTotalPages(res.total_pages ?? 1);
            setTotal(res.count ?? 0);
        } catch {
            setError("Failed to load change history.");
        } finally {
            setIsLoading(false);
        }
    }, [clinicId, statusFilter, page]);

    useEffect(() => { fetchUpdates(); }, [fetchUpdates]);

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                {["all", "pending", "approved", "rejected"].map((s) => (
                    <button
                        key={s}
                        onClick={() => { setStatus(s); setPage(1); }}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition border ${
                            statusFilter === s
                                ? "bg-[#2d5016] text-white border-[#2d5016]"
                                : "bg-white text-[#555] border-[#ccc] hover:border-[#2d5016] hover:text-[#2d5016]"
                        }`}
                    >
                        {s === "all" ? "All" : UPDATE_STATUS_LABEL[s]}
                    </button>
                ))}
                <span className="ml-auto text-xs text-[#666]">{total} record{total !== 1 ? "s" : ""}</span>
            </div>

            {isLoading ? (
                <p className={DS.tableLoading}>Loading changes…</p>
            ) : error ? (
                <p className="text-sm text-red-500">{error}</p>
            ) : updates.length === 0 ? (
                <p className={DS.tableEmpty}>No change records found.</p>
            ) : (
                <div className="space-y-2">
                    {updates.map((u) => (
                        <button
                            key={u.update_id}
                            onClick={() => onSelectUpdate(u)}
                            className="w-full text-left bg-white border border-[#dae8dd] rounded-lg p-3 hover:bg-[#f0f5f1] transition"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <p className="text-sm text-[#333] line-clamp-2 flex-1">{u.update_desc || "—"}</p>
                                <span className={UPDATE_STATUS_BADGE[u.update_status] || UPDATE_STATUS_BADGE.pending}>
                                    {UPDATE_STATUS_LABEL[u.update_status] || u.update_status}
                                </span>
                            </div>
                            <p className="text-xs text-[#666] mt-1">{formatDate(u.update_created_at, true)}</p>
                        </button>
                    ))}
                </div>
            )}

            {totalPages > 1 && (
                <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-[#666]">Page {page} of {totalPages}</span>
                    <div className="flex gap-1">
                        <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className={DS.paginationBtn}>
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className={DS.paginationBtn}>
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Proof Documents table ────────────────────────────────────────────────────

function ProofDocumentsTable({ clinicId, onViewProof }) {
    const [proofs, setProofs]         = useState([]);
    const [isLoading, setIsLoading]   = useState(false);
    const [error, setError]           = useState(null);
    const [page, setPage]             = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal]           = useState(0);

    const fetchProofs = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const res = await userManagementService.getClinicProofs(clinicId, {
                page,
                page_size: PROOFS_PAGE_SIZE,
            });
            setProofs(res.results ?? []);
            setTotalPages(res.total_pages ?? 1);
            setTotal(res.count ?? 0);
        } catch {
            setError("Failed to load proof documents.");
        } finally {
            setIsLoading(false);
        }
    }, [clinicId, page]);

    useEffect(() => { fetchProofs(); }, [fetchProofs]);

    if (isLoading) return <p className={DS.tableLoading}>Loading proof documents…</p>;
    if (error)     return <p className="text-sm text-red-500">{error}</p>;
    if (proofs.length === 0) return <p className={DS.tableEmpty}>No proof documents on file.</p>;

    return (
        <div className="space-y-2">
            <span className="text-xs text-[#666]">{total} document{total !== 1 ? "s" : ""}</span>
            <div className={DS.tableWrapper}>
                <div className={DS.tableScroll}>
                    <table className={DS.table}>
                        <thead>
                            <tr className={DS.tableHeadRow}>
                                <th className={DS.tableHeadCell}>Document Name</th>
                                <th className={DS.tableHeadCell}>Uploaded</th>
                                <th className={DS.tableHeadCell}></th>
                            </tr>
                        </thead>
                        <tbody>
                            {proofs.map((proof, idx) => (
                                <tr key={proof.proof_id} className={idx % 2 === 0 ? DS.tableRowEven : DS.tableRowOdd}>
                                    <td className={DS.tableCell}>
                                        <div className="flex items-center gap-2">
                                            <FileText className="w-4 h-4 text-[#2d5016] flex-shrink-0" />
                                            <span className="font-medium">{proof.proof_name || "—"}</span>
                                        </div>
                                    </td>
                                    <td className={DS.tableCellMuted}>{formatDate(proof.proof_created_at)}</td>
                                    <td className={DS.tableCell}>
                                        <button onClick={() => onViewProof(proof)} className={DS.btnView}>
                                            <Eye className="w-3 h-3 inline mr-1" />
                                            View
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {totalPages > 1 && (
                    <div className={DS.paginationWrapper}>
                        <span className={DS.paginationText}>Page {page} of {totalPages}</span>
                        <div className="flex gap-1">
                            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className={DS.paginationBtn}>
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className={DS.paginationBtn}>
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

const SERVICE_CATEGORY_BADGE = {
    testing:      "bg-[#dbeafe] text-[#1e40af]",
    consultation: "bg-[#f3e8ff] text-[#6b21a8]",
    prevention:   "bg-[#fef9c3] text-[#854d0e]",
    treatment:    "bg-[#dcfce7] text-[#166534]",
    other:        "bg-[#f1f5f9] text-[#475569]",
};

const SERVICE_CATEGORY_LABEL = {
    testing:      "HIV Testing",
    consultation: "Consultation",
    prevention:   "Prevention",
    treatment:    "Treatment and Care",
    other:        "Other Services",
};

function ServicesTab({ clinicId }) {
    const [services, setServices]     = useState([]);
    const [isLoading, setIsLoading]   = useState(false);
    const [error, setError]           = useState(null);
    const [page, setPage]             = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal]           = useState(0);

    const fetchServices = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const res = await userManagementService.getClinicServices(clinicId, {
                page,
                page_size: 10,
            });
            setServices(res.results ?? []);
            setTotalPages(res.total_pages ?? 1);
            setTotal(res.count ?? 0);
        } catch {
            setError("Failed to load services.");
        } finally {
            setIsLoading(false);
        }
    }, [clinicId, page]);

    useEffect(() => { fetchServices(); }, [fetchServices]);

    if (isLoading) return <p className={DS.tableLoading}>Loading services…</p>;
    if (error)     return <p className="text-sm text-red-500">{error}</p>;

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <span className="text-xs text-[#666]">
                    {total} approved service{total !== 1 ? "s" : ""}
                </span>
            </div>

            {services.length === 0 ? (
                <p className={DS.tableEmpty}>No approved services yet.</p>
            ) : (
                <div className="space-y-2">
                    {services.map((service) => (
                        <div
                            key={service.id}
                            className="bg-white border border-[#dae8dd] rounded-lg p-4"
                        >
                            <div className="flex items-start justify-between gap-3 mb-1">
                                <p className="text-sm font-semibold text-[#333]">
                                    {service.title}
                                </p>
                                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                    SERVICE_CATEGORY_BADGE[service.category] || "bg-[#f1f5f9] text-[#475569]"
                                }`}>
                                    {SERVICE_CATEGORY_LABEL[service.category] || service.category}
                                </span>
                            </div>
                            <p className="text-xs text-[#666] leading-relaxed">
                                {service.description}
                            </p>
                            <p className="text-xs text-[#999] mt-2">
                                Added {formatDate(service.created_at)}
                            </p>
                        </div>
                    ))}
                </div>
            )}

            {totalPages > 1 && (
                <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-[#666]">
                        Page {page} of {totalPages}
                    </span>
                    <div className="flex gap-1">
                        <button
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            disabled={page === 1}
                            className={DS.paginationBtn}
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            disabled={page === totalPages}
                            className={DS.paginationBtn}
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Main component ───────────────────────────────────────────────────────────

function AdminClinicDetail({ clinicId, initialTab = "overview", onBack }) {
    const queryClient = useQueryClient();

    const [clinicData, setClinicData] = useState(null);
    const [isLoading, setIsLoading]   = useState(false);
    const [error, setError]           = useState(null);
    const [activeTab, setActiveTab] = useState(initialTab);
    const [selectedUpdate, setSelectedUpdate]   = useState(null);
    const [showChangeModal, setShowChangeModal] = useState(false);
    const [approvingUpdateId, setApprovingUpdateId] = useState(null);
    const [rejectingUpdateId, setRejectingUpdateId] = useState(null);

    const [confirmAction, setConfirmAction]       = useState(null);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [isActioning, setIsActioning]           = useState(false);

    const [proofToView, setProofToView]       = useState(null);
    const [showProofModal, setShowProofModal] = useState(false);

    const [changesRefreshKey, setChangesRefreshKey] = useState(0);

    const fetchClinicDetail = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const res = await userManagementService.getClinicDetail(clinicId);
            setClinicData(res.data);
        } catch {
            setError("Failed to load clinic details.");
        } finally {
            setIsLoading(false);
        }
    }, [clinicId]);

    useEffect(() => {
        if (clinicId) fetchClinicDetail();
    }, [clinicId, fetchClinicDetail]);

    const openApproveConfirm = (updateId) => {
        setConfirmAction({ type: "approve", updateId });
        setShowConfirmModal(true);
    };

    const openRejectConfirm = (updateId) => {
        setConfirmAction({ type: "reject", updateId });
        setShowConfirmModal(true);
    };

    const handleConfirmAction = async () => {
        if (!confirmAction) return;
        const { type, updateId } = confirmAction;

        setIsActioning(true);
        if (type === "approve") setApprovingUpdateId(updateId);
        else                    setRejectingUpdateId(updateId);

        try {
            if (type === "approve") {
                await userManagementService.approveClinicUpdate(updateId);
            } else {
                await userManagementService.rejectClinicUpdate(updateId);
            }
            setShowConfirmModal(false);
            setShowChangeModal(false);
            setSelectedUpdate(null);
            await fetchClinicDetail();
            setChangesRefreshKey((k) => k + 1);
            queryClient.invalidateQueries({ queryKey: ["clinics"] });
        } catch {
            setError(`Failed to ${type} clinic update.`);
        } finally {
            setIsActioning(false);
            setApprovingUpdateId(null);
            setRejectingUpdateId(null);
            setConfirmAction(null);
        }
    };

    const handleSelectUpdate = (update) => {
        setSelectedUpdate(update);
        setShowChangeModal(true);
    };

    const handleViewProof = (proof) => {
        setProofToView(proof);
        setShowProofModal(true);
    };

    if (isLoading) return <p className={DS.tableLoading}>Loading clinic details…</p>;

    if (error) return (
        <div className={DS.cardClinic}>
            <p className="text-sm text-red-500 mb-3">{error}</p>
            <button onClick={fetchClinicDetail} className={DS.btnPrimary}>Retry</button>
        </div>
    );

    if (!clinicData) return null;

    const hasPending = clinicData.has_pending_updates && clinicData.pending_updates?.length > 0;
    const approval   = clinicData.activation_approval;

    const TABS = [
        { key: "overview", label: "Overview" },
        { key: "services",  label: "Services" },
        { key: "changes",  label: `Changes${hasPending ? ` (${clinicData.pending_updates.length} pending)` : ""}` },
        { key: "proofs",   label: "Proof Documents" },
    ];

    return (
        <>
            <div className={DS.cardClinic}>
                <div className="flex items-center justify-end mb-4">
                    <span className={DS.roleBadgeClinic}>Clinic Details</span>
                </div>

                {/* Header */}
                <div className={`flex items-start gap-4 pt-5 pb-5 ${DS.dividerClinic}`}>
                {/* Initials avatar instead of icon */}
                <div className="w-20 h-20 rounded-xl bg-[#e8f3eb] flex items-center justify-center flex-shrink-0">
                    <span className="text-2xl font-bold text-[#2d5016]">
                        {clinicData.clinic_name?.charAt(0).toUpperCase() || "C"}
                    </span>
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                    <h2 className={DS.profileName}>{clinicData.clinic_name}</h2>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className={DS.clinicStatus[clinicData.clinic_status] || DS.clinicStatus.pending}>
                            {CLINIC_STATUS_DISPLAY[clinicData.clinic_status] || clinicData.clinic_status}
                        </span>
                        {hasPending && (
                            <span className="flex items-center gap-1 text-xs font-semibold text-[#9d5d1a]">
                                <Clock className="w-3 h-3" />
                                {clinicData.pending_updates.length} pending change{clinicData.pending_updates.length !== 1 ? "s" : ""}
                            </span>
                        )}
                    </div>
                </div>
            </div>

                {/* Tabs */}
                <div className="flex gap-0 border-b border-[#dae8dd] mt-1 -mx-5 px-5">
                    {TABS.map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key)}
                            className={`px-4 py-2.5 text-sm font-semibold transition border-b-2 -mb-px ${
                                activeTab === tab.key
                                    ? "border-[#2d5016] text-[#2d5016]"
                                    : "border-transparent text-[#666] hover:text-[#2d5016]"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Overview */}
                {activeTab === "overview" && (
                    <div className="space-y-0 mt-1">
                        <div className={`py-5 ${DS.dividerClinic}`}>
                            <h3 className={`${DS.sectionHeader} text-[#2d5016] mb-3`}>Clinic Information</h3>
                            <div className={DS.infoGrid}>
                                {[
                                    { label: "Address",        value: clinicData.clinic_address,      icon: MapPin },
                                    { label: "Contact Number", value: clinicData.clinic_contact_info, icon: Phone },
                                ]
                                    .filter((f) => f.value)
                                    .map(({ label, value, icon: Icon }) => (
                                        <div key={label} className={DS.infoItem}>
                                            <Icon className={`${DS.infoIcon} text-[#2d5016]`} />
                                            <div className="min-w-0">
                                                <p className={DS.infoLabel}>{label}</p>
                                                <p className={DS.infoValue}>{value}</p>
                                            </div>
                                        </div>
                                    ))}
                                {clinicData.clinic_desc && (
                                    <div className={`${DS.infoItem} md:col-span-2`}>
                                        <AlignLeft className={`${DS.infoIcon} text-[#2d5016]`} />
                                        <div className="min-w-0">
                                            <p className={DS.infoLabel}>Description</p>
                                            <p className="text-sm text-[#333]">{clinicData.clinic_desc}</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Timeline */}
                        <div className="py-5">
                            <h3 className={`${DS.sectionHeader} text-[#2d5016] mb-3`}>Timeline</h3>
                            <div className={DS.infoGrid}>
                                {[
                                    { label: "Deactivated Date", value: formatDate(clinicData.clinic_deactivated_at, true) },
                                ].filter((f) => f.value && f.value !== "—").map(({ label, value }) => (
                                    <div key={label} className={DS.infoItem}>
                                        <Calendar className={`${DS.infoIcon} text-[#2d5016]`} />
                                        <div className="min-w-0">
                                            <p className={DS.infoLabel}>{label}</p>
                                            <p className={DS.infoValue}>{value}</p>
                                        </div>
                                    </div>
                                ))}
                                {approval && (
                                    <div className={DS.infoItem}>
                                        <Calendar className={`${DS.infoIcon} text-[#2d5016]`} />
                                        <div className="min-w-0">
                                            <p className={DS.infoLabel}>Approved Date</p>
                                            <p className={DS.infoValue}>{formatDate(approval.reviewed_at, true)}</p>
                                            <p className="text-xs text-[#666] mt-0.5">
                                                by {approval.role}{" "}
                                                <span className="font-semibold text-[#333]">{approval.full_name}</span>
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Services */}
                {activeTab === "services" && (
                    <div className="py-5">
                        <h3 className={`${DS.sectionHeader} text-[#2d5016] mb-3`}>
                            Approved Services
                        </h3>
                        <ServicesTab clinicId={clinicId} />
                    </div>
                )}

                {/* Changes */}
                {activeTab === "changes" && (
                    <div className="py-5 space-y-6">
                        {hasPending && (
                            <div className="space-y-3">
                                <h3 className={`${DS.sectionHeader} text-[#9d5d1a]`}>
                                    Pending Changes ({clinicData.pending_updates.length})
                                </h3>
                                {clinicData.pending_updates.map((update) => (
                                    <div key={update.update_id} className="bg-[#fffbf5] border border-[#f0d5a0] rounded-lg p-4">
                                        <div className="flex items-start justify-between gap-3 mb-2">
                                            <div className="flex-1 min-w-0">
                                                <p className={DS.infoLabel}>Description</p>
                                                <p className="text-sm font-semibold text-[#333] mt-0.5">{update.update_desc}</p>
                                            </div>
                                            <span className={UPDATE_STATUS_BADGE.pending}>Pending</span>
                                        </div>

                                        {(
                                            update.proof_documents?.length ||
                                            (update.proof_name ? 1 : 0)
                                        ) > 0 && (
                                            <div className="flex items-center gap-2 text-xs text-[#666] mb-3">
                                                <FileText className="w-3.5 h-3.5 text-[#2d5016]" />

                                                <span>
                                                    {update.proof_documents?.length ||
                                                        (update.proof_name ? 1 : 0)}{" "}
                                                    verification document(s) attached
                                                </span>
                                            </div>
                                        )}

                                        <div className="flex items-center justify-between">
                                            <p className="text-xs text-[#666]">
                                                Submitted {formatDate(update.update_created_at, true)}
                                            </p>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => handleSelectUpdate(update)}
                                                    className="text-xs text-[#2d5016] underline"
                                                >
                                                    View detail
                                                </button>
                                                <button
                                                    onClick={() => openRejectConfirm(update.update_id)}
                                                    disabled={rejectingUpdateId === update.update_id}
                                                    className={DS.btnPrimary}
                                                    style={{ padding: "4px 12px", fontSize: "0.75rem" }}
                                                >
                                                    {rejectingUpdateId === update.update_id ? "Rejecting…" : "Reject"}
                                                </button>
                                                <button
                                                    onClick={() => openApproveConfirm(update.update_id)}
                                                    disabled={approvingUpdateId === update.update_id}
                                                    className={DS.btnClinic}
                                                    style={{ padding: "4px 12px", fontSize: "0.75rem" }}
                                                >
                                                    {approvingUpdateId === update.update_id ? "Approving…" : "Approve"}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="space-y-3">
                            <h3 className={`${DS.sectionHeader} text-[#2d5016]`}>All Changes</h3>
                            <AllChangesView
                                key={changesRefreshKey}
                                clinicId={clinicId}
                                onSelectUpdate={handleSelectUpdate}
                            />
                        </div>
                    </div>
                )}

                {/* Proofs */}
                {activeTab === "proofs" && (
                    <div className="py-5">
                        <h3 className={`${DS.sectionHeader} text-[#2d5016] mb-3`}>Proof Documents</h3>
                        <ProofDocumentsTable clinicId={clinicId} onViewProof={handleViewProof} />
                    </div>
                )}
            </div>

            <ClinicChangeModal
                isOpen={showChangeModal}
                onClose={() => { setShowChangeModal(false); setSelectedUpdate(null); }}
                update={selectedUpdate}
                onApprove={openApproveConfirm}
                onReject={openRejectConfirm}
                isApproving={isActioning && confirmAction?.type === "approve"}
                isRejecting={isActioning && confirmAction?.type === "reject"}
            />

            <ConfirmModal
                isOpen={showConfirmModal}
                onClose={() => { setShowConfirmModal(false); setConfirmAction(null); }}
                onConfirm={handleConfirmAction}
                isLoading={isActioning}
                title={confirmAction?.type === "approve" ? "Approve this change?" : "Reject this change?"}
                description={
                    confirmAction?.type === "approve"
                        ? ["The clinic's update will be applied immediately.", "This action cannot be undone."]
                        : ["The clinic's change request will be rejected.", "This action cannot be undone."]
                }
                itemLabel="Clinic"
                itemName={clinicData?.clinic_name}
                confirmLabel={confirmAction?.type === "approve" ? "Approve" : "Reject"}
                loadingLabel={confirmAction?.type === "approve" ? "Approving…" : "Rejecting…"}
            />

            {proofToView && (
                <ProofViewModal
                    isOpen={showProofModal}
                    onClose={() => { setShowProofModal(false); setProofToView(null); }}
                    proofs={[proofToView]}
                    userStatus="active"
                    title="Clinic Update Proof"
                    showAccountStatus={false}
                />
            )}
        </>
    );
}

export default AdminClinicDetail;