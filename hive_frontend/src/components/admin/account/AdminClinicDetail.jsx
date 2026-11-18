import { useState, useEffect, useCallback } from "react";
import {
    Phone, MapPin, Calendar, AlignLeft, Building2,
    FileText, ChevronLeft, ChevronRight, Clock, SearchX, ClipboardList,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import ConfirmModal from "../shared/ConfirmModal.jsx";
import ProofViewModal from "./ProofViewModal.jsx";
import { Section, Field, DetailSkeleton } from "../shared/DetailParts.jsx";
import ResponsiveTable from "../shared/ResponsiveTable.jsx";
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

// Small shared pieces for the tabs below

function Pager({ page, totalPages, onPage }) {
    if (totalPages <= 1) return null;
    return (
        <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-ink-muted">Page {page} of {totalPages}</span>
            <div className="flex gap-2">
                <button
                    onClick={() => onPage(Math.max(1, page - 1))}
                    disabled={page === 1}
                    className={DS.paginationBtn}
                    aria-label="Previous page"
                >
                    <ChevronLeft className="w-5 h-5 text-[#2d5016]" />
                </button>
                <button
                    onClick={() => onPage(Math.min(totalPages, page + 1))}
                    disabled={page === totalPages}
                    className={DS.paginationBtn}
                    aria-label="Next page"
                >
                    <ChevronRight className="w-5 h-5 text-[#2d5016]" />
                </button>
            </div>
        </div>
    );
}

function EmptyState({ title, text }) {
    return (
        <div className="border border-[#dae8dd] rounded-2xl p-8 bg-white text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[#e8f3eb] text-[#2d5016]
                flex items-center justify-center">
                <SearchX className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-[#2d5016] mb-1">{title}</p>
            {text && <p className="text-xs text-ink-faint">{text}</p>}
        </div>
    );
}

function InfoBlock({ label, children }) {
    return (
        <div className="rounded-lg border border-[#dae8dd] bg-[#f9faf9] px-3.5 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">{label}</p>
            <div className="text-sm text-ink mt-1 whitespace-pre-wrap break-words leading-relaxed">{children}</div>
        </div>
    );
}

function ClinicChangeModal({
    isOpen,
    onClose,
    update,
    onApprove,
    onReject,
    isApproving,
    isRejecting,
}) {
    const busy = Boolean(isApproving || isRejecting);

    // Lock page scroll + close on Esc while open
    useEffect(() => {
        if (!isOpen) return;
        document.body.style.overflow = "hidden";
        const onKey = (e) => e.key === "Escape" && !busy && onClose();
        document.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = "";
            document.removeEventListener("keydown", onKey);
        };
    }, [isOpen, busy, onClose]);

    if (!isOpen || !update) return null;

    const isPending = update.update_status === "pending";
    const requestType = update.request_type || "general";
    const proposedData = update.proposed_data || {};
    const service = update.service_details;

    const formatValue = (value) =>
        value === null || value === undefined || value === "" ? "Not provided" : String(value);

    const getProofHref = (doc) =>
        !doc ? null
        : doc.startsWith("http") ? doc
        : `${import.meta.env.VITE_SUPABASE_STORAGE_URL}/${doc}`;

    const proofList = update.proof_documents?.length
        ? update.proof_documents
        : update.proof_name
        ? [{
            proof_id: update.proof_id,
            proof_name: update.proof_name,
            proof_document: update.proof_document,
            proof_created_at: update.proof_created_at,
        }]
        : [];

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center
                bg-black/50 backdrop-blur-sm px-3 pt-3 pb-6 sm:p-4"
            onClick={busy ? undefined : onClose}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white w-full sm:max-w-2xl max-h-[92dvh] sm:max-h-[90vh] flex flex-col
                    rounded-2xl shadow-2xl overflow-hidden"
            >
                {/* Header (fixed) */}
                <div className="bg-linear-to-br from-[#3d6b1f] via-[#2d5016] to-[#1f3510] text-white px-6 py-5 shrink-0">
                    <div className="flex items-center gap-3">
                        <span className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                            <ClipboardList className="w-5 h-5" />
                        </span>
                        <div className="min-w-0">
                            <h2 className="text-lg font-bold leading-tight">Clinic Change Request</h2>
                            <p className="text-xs text-white/75 mt-0.5">
                                {REQUEST_TYPE_LABEL[requestType] || "Clinic Update"}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Content (scrolls) */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">

                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={UPDATE_STATUS_BADGE[update.update_status] || UPDATE_STATUS_BADGE.pending}>
                            {UPDATE_STATUS_LABEL[update.update_status] || update.update_status}
                        </span>
                        <span className="text-xs text-ink-muted">
                            Submitted {formatDate(update.update_created_at, true)}
                        </span>
                    </div>

                    <InfoBlock label="Change Description">{update.update_desc || "—"}</InfoBlock>

                    {requestType === "profile" && (
                        <div className="space-y-3">
                            <div>
                                <p className="text-[11px] font-bold text-[#2d5016] uppercase tracking-widest">
                                    Proposed Clinic Information
                                </p>
                                <p className="text-xs text-ink-muted mt-0.5">
                                    Review the information submitted by the clinic.
                                </p>
                            </div>

                            {Object.entries(PROFILE_FIELD_LABELS)
                                .filter(([field]) => Object.prototype.hasOwnProperty.call(proposedData, field))
                                .map(([field, label]) => (
                                    <InfoBlock key={field} label={`Proposed ${label}`}>
                                        {formatValue(proposedData[field])}
                                    </InfoBlock>
                                ))}

                            {Object.keys(proposedData).length === 0 && (
                                <p className="text-sm text-ink-faint">
                                    No proposed profile information was provided.
                                </p>
                            )}
                        </div>
                    )}

                    {requestType === "service" && (
                        <div className="space-y-3">
                            <p className="text-[11px] font-bold text-[#2d5016] uppercase tracking-widest">
                                Submitted Clinic Service
                            </p>

                            {service ? (
                                <>
                                    <InfoBlock label="Service Title">
                                        <span className="font-semibold">{service.title || "—"}</span>
                                    </InfoBlock>
                                    <InfoBlock label="Category">
                                        <span className="capitalize">{service.category || "—"}</span>
                                    </InfoBlock>
                                    <InfoBlock label="Description">{service.description || "—"}</InfoBlock>
                                    <InfoBlock label="Service Status">
                                        <span className="capitalize">{service.status || "pending"}</span>
                                    </InfoBlock>
                                </>
                            ) : (
                                <p className="text-sm text-ink-faint">
                                    Service details are unavailable. Please check the linked service record.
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
                    {proofList.length > 0 && (
                        <div className="rounded-xl border border-[#dae8dd] bg-[#e8f3eb]/50 p-4 space-y-3">
                            <p className="text-[11px] font-bold text-[#2d5016] uppercase tracking-widest">
                                Attached Verification Documents
                            </p>

                            <div className="space-y-3">
                                {proofList.map((proof, index) => {
                                    const href = getProofHref(proof.proof_document);
                                    return (
                                        <div key={proof.proof_id || index} className="flex items-start gap-3">
                                            <FileText className="w-5 h-5 text-[#2d5016] shrink-0 mt-0.5" />
                                            <div className="min-w-0">
                                                <p className="text-xs font-semibold text-ink-muted">
                                                    Document {index + 1}
                                                </p>
                                                <p className="text-sm font-semibold text-ink break-all">
                                                    {proof.proof_name}
                                                </p>
                                                {proof.proof_created_at && (
                                                    <p className="text-xs text-ink-muted mt-0.5">
                                                        Uploaded {formatDate(proof.proof_created_at)}
                                                    </p>
                                                )}
                                                {href && (
                                                    <a
                                                        href={href}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-xs font-semibold text-[#2d5016] hover:underline
                                                            underline-offset-4 mt-1 inline-block"
                                                    >
                                                        View document ↗
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {!isPending && update.reviewed_by_full_name && (
                        <p className="text-xs text-ink-muted border-t border-[#dae8dd] pt-3">
                            {UPDATE_STATUS_LABEL[update.update_status]} by {update.reviewed_by_role}{" "}
                            <span className="font-semibold text-ink">{update.reviewed_by_full_name}</span>
                            {update.update_reviewed_at && <> on {formatDate(update.update_reviewed_at, true)}</>}
                        </p>
                    )}
                </div>

                {/* Footer (fixed) */}
                <div className="shrink-0 border-t border-[#dae8dd] bg-[#f9faf9] px-5 sm:px-6 py-4
                    flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <button
                        onClick={onClose}
                        disabled={busy}
                        className="h-10 px-5 rounded-lg border border-line bg-white text-ink-muted text-sm
                            font-semibold hover:bg-[#e8f3eb] hover:text-[#2d5016] hover:border-[#2d5016]
                            transition disabled:opacity-50"
                    >
                        Close
                    </button>

                    {isPending && (
                        <div className="grid grid-cols-2 gap-2 sm:flex">
                            <button
                                onClick={() => onReject(update.update_id)}
                                disabled={busy}
                                className={`${DS.btnPrimary} h-10 justify-center px-5`}
                            >
                                {isRejecting ? "Rejecting…" : "Reject"}
                            </button>
                            <button
                                onClick={() => onApprove(update.update_id)}
                                disabled={busy}
                                className={`${DS.btnClinic} h-10 justify-center px-5`}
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
                        aria-pressed={statusFilter === s}
                        className={`h-8 px-3.5 rounded-full text-xs font-semibold transition border ${
                            statusFilter === s
                                ? "bg-[#2d5016] text-white border-[#2d5016]"
                                : "bg-white text-ink-muted border-line hover:border-[#2d5016] hover:text-[#2d5016]"
                        }`}
                    >
                        {s === "all" ? "All" : UPDATE_STATUS_LABEL[s]}
                    </button>
                ))}
                <span className="ml-auto text-xs text-ink-muted">{total} record{total !== 1 ? "s" : ""}</span>
            </div>

            {isLoading ? (
                <p className={DS.tableLoading}>Loading changes…</p>
            ) : error ? (
                <p className={DS.tableError}>{error}</p>
            ) : updates.length === 0 ? (
                <EmptyState title="No change records found" text="Requests from this clinic will show up here." />
            ) : (
                <div className="space-y-2">
                    {updates.map((u) => (
                        <button
                            key={u.update_id}
                            onClick={() => onSelectUpdate(u)}
                            className="w-full text-left bg-white border border-[#dae8dd] rounded-xl p-4
                                hover:bg-[#f0f5f1] hover:border-[#2d5016]/40 transition"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                    <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">
                                        {REQUEST_TYPE_LABEL[u.request_type] || "Clinic Update"}
                                    </p>
                                    <p className="text-sm font-semibold text-ink line-clamp-2 mt-0.5">
                                        {u.update_desc || "—"}
                                    </p>
                                </div>
                                <span className={`shrink-0 ${UPDATE_STATUS_BADGE[u.update_status] || UPDATE_STATUS_BADGE.pending}`}>
                                    {UPDATE_STATUS_LABEL[u.update_status] || u.update_status}
                                </span>
                            </div>
                            <p className="text-xs text-ink-muted mt-2">{formatDate(u.update_created_at, true)}</p>
                        </button>
                    ))}
                </div>
            )}

            <Pager page={page} totalPages={totalPages} onPage={setPage} />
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
    if (error)     return <p className={DS.tableError}>{error}</p>;
    if (proofs.length === 0) {
        return <EmptyState title="No proof documents on file" text="Uploaded proofs will appear here." />;
    }

    const nameCell = (proof) => (
        <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-[#2d5016] shrink-0" />
            <span className="font-medium truncate">{proof.proof_name || "—"}</span>
        </div>
    );

    return (
        <div className="space-y-2">
            <span className="text-xs text-ink-muted">{total} document{total !== 1 ? "s" : ""}</span>
            <ResponsiveTable
                rows={proofs}
                getRowKey={(p) => p.proof_id}
                startIndex={(page - 1) * PROOFS_PAGE_SIZE}
                columns={[
                    { header: "DOCUMENT NAME", cell: nameCell },
                    { header: "UPLOADED",      muted: true, cell: (p) => formatDate(p.proof_created_at) },
                ]}
                action={{ label: "View", mobileLabel: "View Document", onClick: onViewProof }}
                card={{
                    title: nameCell,
                    meta: [{ label: "Uploaded", render: (p) => formatDate(p.proof_created_at) }],
                    metaCols: 2,
                }}
                footer={
                    totalPages > 1 ? (
                        <div className={DS.paginationWrapper}>
                            <Pager page={page} totalPages={totalPages} onPage={setPage} />
                        </div>
                    ) : null
                }
            />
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
    if (error)     return <p className={DS.tableError}>{error}</p>;

    return (
        <div className="space-y-3">
            <span className="text-xs text-ink-muted">
                {total} approved service{total !== 1 ? "s" : ""}
            </span>

            {services.length === 0 ? (
                <EmptyState title="No approved services yet" text="Approved services will appear here." />
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {services.map((service) => (
                        <div
                            key={service.id}
                            className="bg-white border border-[#dae8dd] rounded-xl p-4 flex flex-col"
                        >
                            <div className="flex items-start justify-between gap-3 mb-2">
                                <p className="text-sm font-bold text-ink leading-snug">{service.title}</p>
                                <span className={`shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                    SERVICE_CATEGORY_BADGE[service.category] || "bg-[#f1f5f9] text-[#475569]"
                                }`}>
                                    {SERVICE_CATEGORY_LABEL[service.category] || service.category}
                                </span>
                            </div>
                            <p className="text-xs text-ink-muted leading-relaxed flex-1">
                                {service.description}
                            </p>
                            <p className="text-[11px] text-ink-faint mt-3">
                                Added {formatDate(service.created_at)}
                            </p>
                        </div>
                    ))}
                </div>
            )}

            <Pager page={page} totalPages={totalPages} onPage={setPage} />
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

    if (isLoading) return <DetailSkeleton tone="clinic" />;

    if (error) return (
        <div className="bg-white rounded-xl border border-[#dae8dd] shadow-sm p-5 text-center py-10">
            <p className="text-sm text-red-600 mb-4">{error}</p>
            <button onClick={fetchClinicDetail} className={`${DS.btnPrimary} mx-auto`}>Retry</button>
        </div>
    );

    if (!clinicData) return null;

    const hasPending = clinicData.has_pending_updates && clinicData.pending_updates?.length > 0;
    const approval   = clinicData.activation_approval;
    const pendingCount = clinicData.pending_updates?.length || 0;

    const TABS = [
        { key: "overview", label: "Overview" },
        { key: "services",  label: "Services" },
        { key: "changes",  label: "Changes", badge: hasPending ? pendingCount : 0 },
        { key: "proofs",   label: "Proof Documents" },
    ];

    const infoFields = [
        { label: "Address",        value: clinicData.clinic_address,      icon: MapPin },
        { label: "Contact Number", value: clinicData.clinic_contact_info, icon: Phone },
    ].filter((f) => f.value);

    const deactivated = formatDate(clinicData.clinic_deactivated_at, true);

    return (
        <>
            <div className="bg-white rounded-xl border border-[#dae8dd] shadow-sm overflow-hidden">

                {/* Header */}
                <div className="bg-[#e8f3eb]/60 border-b border-[#dae8dd] px-5 sm:px-6 py-5">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                        <div className="w-20 h-20 rounded-xl bg-white border border-[#dae8dd] ring-4 ring-white
                            shadow-sm flex items-center justify-center shrink-0 self-start sm:self-center">
                            <span className="text-3xl font-bold text-[#2d5016]">
                                {clinicData.clinic_name?.charAt(0).toUpperCase() || "C"}
                            </span>
                        </div>

                        <div className="flex-1 min-w-0">
                            <h2 className="text-xl font-bold text-ink break-words">{clinicData.clinic_name}</h2>
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                                <span className={DS.clinicStatus[clinicData.clinic_status] || DS.clinicStatus.pending}>
                                    {CLINIC_STATUS_DISPLAY[clinicData.clinic_status] || clinicData.clinic_status}
                                </span>
                                {hasPending && (
                                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#9d5d1a]">
                                        <Clock className="w-3.5 h-3.5" />
                                        {pendingCount} pending change{pendingCount !== 1 ? "s" : ""}
                                    </span>
                                )}
                            </div>
                        </div>

                        <span className={`${DS.roleBadgeClinic} order-first sm:order-last self-start sm:self-center whitespace-nowrap`}>
                            Clinic Details
                        </span>
                    </div>
                </div>

                {/* Tabs (scroll sideways on phones) */}
                <div className="flex overflow-x-auto border-b border-[#dae8dd] px-2 sm:px-4 bg-white">
                    {TABS.map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key)}
                            className={`px-4 py-3 text-sm font-semibold whitespace-nowrap transition border-b-2 -mb-px
                                inline-flex items-center gap-2 ${
                                activeTab === tab.key
                                    ? "border-[#2d5016] text-[#2d5016]"
                                    : "border-transparent text-ink-muted hover:text-[#2d5016]"
                            }`}
                        >
                            {tab.label}
                            {tab.badge > 0 && (
                                <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#9d5d1a] text-white
                                    text-[10px] font-bold inline-flex items-center justify-center">
                                    {tab.badge}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                <div className="px-4 sm:px-6">

                {/* Overview */}
                {activeTab === "overview" && (
                    <div className="py-5 space-y-4">
                        {(infoFields.length > 0 || clinicData.clinic_desc) && (
                            <Section tone="clinic" icon={Building2} title="Clinic Information">
                                {infoFields.map((f) => <Field key={f.label} tone="clinic" {...f} />)}
                                {clinicData.clinic_desc && (
                                    <Field
                                        tone="clinic"
                                        wide
                                        icon={AlignLeft}
                                        label="Description"
                                        value={clinicData.clinic_desc}
                                    />
                                )}
                            </Section>
                        )}

                        {(approval || deactivated !== "—") && (
                            <Section tone="clinic" icon={Clock} title="Timeline">
                                {approval && (
                                    <Field
                                        tone="clinic"
                                        icon={Calendar}
                                        label="Approved Date"
                                        value={formatDate(approval.reviewed_at, true)}
                                        sub={`by ${approval.role} ${approval.full_name}`}
                                    />
                                )}
                                {deactivated !== "—" && (
                                    <Field tone="clinic" icon={Calendar} label="Deactivated Date" value={deactivated} />
                                )}
                            </Section>
                        )}
                    </div>
                )}

                {/* Services */}
                {activeTab === "services" && (
                    <div className="py-5">
                        <h3 className="text-sm font-bold uppercase tracking-wide text-[#2d5016] mb-3">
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
                                <h3 className="text-sm font-bold uppercase tracking-wide text-[#9d5d1a]">
                                    Pending Changes ({clinicData.pending_updates.length})
                                </h3>
                                {clinicData.pending_updates.map((update) => (
                                    <div key={update.update_id} className="bg-[#fffbf5] border border-[#f0d5a0] rounded-xl p-4 space-y-3">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0 flex-1">
                                                <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">
                                                    {REQUEST_TYPE_LABEL[update.request_type] || "Clinic Update"}
                                                </p>
                                                <p className="text-sm font-semibold text-ink mt-0.5">{update.update_desc}</p>
                                            </div>
                                            <span className={`shrink-0 ${UPDATE_STATUS_BADGE.pending}`}>Pending</span>
                                        </div>

                                        {(update.proof_documents?.length || (update.proof_name ? 1 : 0)) > 0 && (
                                            <div className="flex items-center gap-2 text-xs text-ink-muted">
                                                <FileText className="w-3.5 h-3.5 text-[#2d5016] shrink-0" />
                                                <span>
                                                    {update.proof_documents?.length || 1} verification document(s) attached
                                                </span>
                                            </div>
                                        )}

                                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                            <p className="text-xs text-ink-muted">
                                                Submitted {formatDate(update.update_created_at, true)}
                                            </p>
                                            <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center">
                                                <button
                                                    onClick={() => handleSelectUpdate(update)}
                                                    className="h-9 px-3 rounded-lg border border-[#2d5016] text-[#2d5016]
                                                        text-xs font-semibold hover:bg-[#e8f3eb] transition"
                                                >
                                                    View detail
                                                </button>
                                                <button
                                                    onClick={() => openRejectConfirm(update.update_id)}
                                                    disabled={rejectingUpdateId === update.update_id}
                                                    className={`${DS.btnPrimary} h-9 justify-center !px-3 !py-0 !text-xs`}
                                                >
                                                    {rejectingUpdateId === update.update_id ? "Rejecting…" : "Reject"}
                                                </button>
                                                <button
                                                    onClick={() => openApproveConfirm(update.update_id)}
                                                    disabled={approvingUpdateId === update.update_id}
                                                    className={`${DS.btnClinic} h-9 justify-center !px-3 !py-0 !text-xs`}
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
                            <h3 className="text-sm font-bold uppercase tracking-wide text-[#2d5016]">All Changes</h3>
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
                        <h3 className="text-sm font-bold uppercase tracking-wide text-[#2d5016] mb-3">Proof Documents</h3>
                        <ProofDocumentsTable clinicId={clinicId} onViewProof={handleViewProof} />
                    </div>
                )}
                </div>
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