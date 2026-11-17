import { useState, useEffect } from "react";
import {
    Search, RotateCcw, Eye, Mail, Phone, MapPin, Calendar, Clock,
    IdCard, User, UserCheck, ShieldAlert, SearchX,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import ConfirmModal from "../shared/ConfirmModal.jsx";
import ResponsiveTable from "../shared/ResponsiveTable.jsx";
import UserAvatar from "../shared/UserAvatar.jsx";
import { Section, Field, DetailSkeleton } from "../shared/DetailParts.jsx";
import ProofViewModal from "./ProofViewModal.jsx";
import userManagementService from "../../../services/admin/userManagementService.js";
import {
    DS, USER_STATUS_DISPLAY, CLINIC_STATUS_DISPLAY, formatDate
} from "../../../styles/adminDesignSystem.js";

const CARD = "bg-white rounded-xl border border-[#dae8dd] shadow-sm overflow-hidden";

function AdminClinicUserDetail({ userId, onBack, onViewClinic }) {
    const [userData, setUserData]             = useState(null);
    const [isLoading, setIsLoading]           = useState(false);
    const [error, setError]                   = useState(null);
    const [showDisableModal, setShowDisableModal] = useState(false);
    const [isUpdating, setIsUpdating]         = useState(false);
    const [searchTerm, setSearchTerm]         = useState("");
    const [showProofModal, setShowProofModal] = useState(false);
    const [isApproving, setIsApproving]       = useState(false);
    const [isDisapproving, setIsDisapproving] = useState(false);
    const [showDisapproveModal, setShowDisapproveModal] = useState(false);
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    useEffect(() => {
        if (userId) fetchUserDetail();
    }, [userId]);

    const fetchUserDetail = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const res = await userManagementService.getUserDetail(userId, "clinic");
            setUserData(res.data);
        } catch {
            setError("Failed to load user details.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleDisable = async () => {
        setIsUpdating(true);
        try {
            await userManagementService.disableUser(userId, "clinic");
            setShowDisableModal(false);
            await fetchUserDetail();
            queryClient.invalidateQueries({ queryKey: ["clinicUsers"] });
        } catch {
            setError("Failed to disable user.");
        } finally {
            setIsUpdating(false);
        }
    };

    const handleEnable = async () => {
        setIsUpdating(true);
        try {
            await userManagementService.enableUser(userId, "clinic");
            await fetchUserDetail();
            queryClient.invalidateQueries({ queryKey: ["clinicUsers"] });
            queryClient.invalidateQueries({ queryKey: ["submissionsList"] });
        } catch {
            setError("Failed to enable user.");
        } finally {
            setIsUpdating(false);
        }
    };

    const handleApproveProof = async () => {
        setIsApproving(true);
        try {
            await userManagementService.approveClinicUser(userId);
            setShowProofModal(false);
            await fetchUserDetail();
            queryClient.invalidateQueries({ queryKey: ["clinicUsers"] });
        } catch {
            setError("Failed to approve user.");
        } finally {
            setIsApproving(false);
        }
    };

    const handleDisapproveProof = async () => {
        setIsDisapproving(true);
        try {
            await userManagementService.disapproveClinicUser(userId);
            setShowProofModal(false);
            await fetchUserDetail();
            queryClient.invalidateQueries({ queryKey: ["clinicUsers"] });
        } catch {
            setError("Failed to disapprove user.");
        } finally {
            setIsDisapproving(false);
        }
    };

    const getClinicDisplayStatus = (clinic) => {
        if (clinic.clinic_status === "active" && clinic.has_pending_updates) {
            return "pending_changes";
        }
        return clinic.clinic_status;
    };

    const filteredClinics = (userData?.clinics || []).filter((c) =>
        c.clinic_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.clinic_address?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (isLoading) return <DetailSkeleton tone="clinic" />;

    if (error) return (
        <div className={`${CARD} p-5 text-center py-10`}>
            <p className="text-sm text-red-600 mb-4">{error}</p>
            <button onClick={fetchUserDetail} className={`${DS.btnPrimary} mx-auto`}>Retry</button>
        </div>
    );

    if (!userData) return null;

    const approvedBy = userData.approved_by;
    const name = userData.full_name || userData.username;
    const hasProof = Boolean(userData.signup_proof?.length);
    const hasPendingAppeal = userData.status === "disabled" && userData.pending_appeal_id;
    const needsDisapproveOnly = userData.status === "pending" && !hasProof;

    const personalFields = [
        { label: "First Name",    value: userData.fname,                           icon: User },
        { label: "Middle Name",   value: userData.mname,                           icon: User },
        { label: "Last Name",     value: userData.lname,                           icon: User },
        { label: "Date of Birth", value: userData.dob && formatDate(userData.dob), icon: Calendar },
        { label: "Sex",           value: userData.sex,                             icon: User },
    ].filter((f) => f.value);

    const contactFields = [
        { label: "Email",   value: userData.email,      icon: Mail },
        { label: "Phone",   value: userData.contact_no, icon: Phone },
        { label: "Address", value: userData.address,    icon: MapPin },
    ].filter((f) => f.value);

    const timelineFields = [
        { label: "Date Joined", value: formatDate(userData.date_joined, true), icon: Calendar },
        { label: "Last Login",  value: formatDate(userData.last_login,  true), icon: Clock },
    ].filter((f) => f.value !== "—");

    const clinicStatusBadge = (c) => {
        const s = getClinicDisplayStatus(c);
        return (
            <span className={DS.clinicStatus[s] || DS.clinicStatus.pending}>
                {CLINIC_STATUS_DISPLAY[s] || s}
            </span>
        );
    };

    return (
        <>
            {/* User details card */}
            <div className={CARD}>

                {/* Profile header */}
                <div className="bg-[#e8f3eb]/60 border-b border-[#dae8dd] px-5 sm:px-6 py-5">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                        <div className="ring-4 ring-white shadow-sm rounded-full self-start sm:self-center">
                            <UserAvatar name={name} src={userData.profile_pic} size="lg" tone="clinic" />
                        </div>

                        <div className="flex-1 min-w-0">
                            <h2 className="text-xl font-bold text-ink break-words">{name}</h2>
                            <p className="text-sm text-ink-muted mt-0.5">@{userData.username}</p>
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                                <span className={DS.userStatus[userData.status] || DS.userStatus.disabled}>
                                    {USER_STATUS_DISPLAY[userData.status] || userData.status}
                                </span>
                                <span className="text-xs font-semibold text-[#2d5016]">
                                    {userData.clinics_count || 0} active clinic{userData.clinics_count === 1 ? "" : "s"}
                                </span>
                            </div>
                        </div>

                        <span className={`${DS.roleBadgeClinic} order-first sm:order-last self-start sm:self-center whitespace-nowrap`}>
                            Clinic User
                        </span>
                    </div>
                </div>

                {/* Body */}
                <div className="p-4 sm:p-6 space-y-4">

                    {hasPendingAppeal && (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3
                            rounded-xl border border-[#fde68a] bg-[#fef9c3] px-4 py-3">
                            <div className="flex items-start gap-3">
                                <ShieldAlert className="w-5 h-5 text-[#854d0e] shrink-0 mt-0.5" />
                                <p className="text-xs text-[#854d0e] leading-relaxed">
                                    This user has a pending account appeal. Enabling the account will mark
                                    the appeal as completed and notify the user by email.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => navigate(`/admin/submission?tab=appeal&id=${userData.pending_appeal_id}`)}
                                className="h-9 px-4 rounded-lg bg-white border border-[#fde68a] text-xs
                                    font-semibold text-[#854d0e] hover:bg-[#fef3c7] transition whitespace-nowrap"
                            >
                                View appeal
                            </button>
                        </div>
                    )}

                    {personalFields.length > 0 && (
                        <Section tone="clinic" icon={IdCard} title="Personal Information">
                            {personalFields.map((f) => <Field key={f.label} tone="clinic" {...f} />)}
                        </Section>
                    )}

                    {contactFields.length > 0 && (
                        <Section tone="clinic" icon={Mail} title="Contact Information">
                            {contactFields.map((f) => <Field key={f.label} tone="clinic" {...f} />)}
                        </Section>
                    )}

                    {(timelineFields.length > 0 || approvedBy) && (
                        <Section tone="clinic" icon={Clock} title="Account Timeline">
                            {timelineFields.map((f) => <Field key={f.label} tone="clinic" {...f} />)}
                            {approvedBy && (
                                <Field
                                    tone="clinic"
                                    icon={UserCheck}
                                    label="Approved by"
                                    value={`${approvedBy.role} ${approvedBy.full_name}`}
                                    sub={approvedBy.reviewed_at ? formatDate(approvedBy.reviewed_at, true) : undefined}
                                />
                            )}
                        </Section>
                    )}
                </div>

                {/* Action bar */}
                <div className="border-t border-[#dae8dd] bg-[#f9faf9] px-4 sm:px-6 py-4 space-y-3">
                    {needsDisapproveOnly && (
                        <p className="text-xs text-[#9d5d1a] sm:text-right">
                            No sign-up proof was uploaded for this account, so it can't be verified.
                            You can disapprove it.
                        </p>
                    )}
                    <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap sm:justify-end gap-2.5">
                        {userData.status === "active" && (
                            <button
                                onClick={() => setShowDisableModal(true)}
                                disabled={isUpdating}
                                className="h-10 px-6 rounded-lg border border-brand text-brand text-sm
                                    font-semibold hover:bg-tint transition disabled:opacity-50
                                    disabled:cursor-not-allowed"
                            >
                                {isUpdating ? "Disabling..." : "Disable Account"}
                            </button>
                        )}
                        {userData.status === "disabled" && (
                            <button
                                onClick={handleEnable}
                                disabled={isUpdating}
                                className={`${DS.btnEnable} h-10 justify-center px-6`}
                            >
                                {isUpdating ? "Enabling..." : "Enable Account"}
                            </button>
                        )}
                        {needsDisapproveOnly && (
                            <button
                                onClick={() => setShowDisapproveModal(true)}
                                disabled={isDisapproving}
                                className={`${DS.btnPrimary} h-10 justify-center px-6`}
                            >
                                {isDisapproving ? "Disapproving..." : "Disapprove"}
                            </button>
                        )}
                        <button
                            onClick={() => setShowProofModal(true)}
                            disabled={!hasProof}
                            className="h-10 px-5 rounded-lg border border-[#2d5016] text-[#2d5016] text-sm
                                font-semibold hover:bg-[#e8f3eb] transition inline-flex items-center
                                justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Eye className="w-4 h-4" />
                            View Proof{hasProof ? ` (${userData.signup_proof.length})` : ""}
                        </button>
                    </div>
                </div>
            </div>

            {/* Clinics card */}
            <div className={`${CARD} mt-4`}>
                <div className="px-4 sm:px-6 pt-5 pb-4 border-b border-[#dae8dd]">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                        <h3 className="text-sm font-bold uppercase tracking-wide text-[#2d5016]">
                            Clinic Management
                        </h3>
                        <div className={DS.countBadge}>
                            Total Clinics: <span className="font-bold">{userData.clinics_count || 0}</span>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-brand w-4 h-4" />
                            <input
                                type="text"
                                placeholder="Search clinics by name or address..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full h-10 pl-9 pr-3 rounded-lg border border-line bg-white text-sm
                                    text-ink focus:outline-none focus:ring-2 focus:ring-brand/30
                                    focus:border-brand transition"
                                aria-label="Search clinics"
                            />
                        </div>
                        <button
                            onClick={() => setSearchTerm("")}
                            className="h-10 px-4 rounded-lg border border-brand text-brand text-sm
                                font-semibold hover:bg-tint transition inline-flex items-center
                                justify-center gap-1.5"
                        >
                            <RotateCcw className="w-4 h-4" /> Reset
                        </button>
                    </div>
                </div>

                <div className="p-4 sm:p-6">
                    {filteredClinics.length === 0 ? (
                        <div className="border border-line rounded-2xl p-8 bg-white text-center">
                            <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-tint text-brand
                                flex items-center justify-center">
                                <SearchX className="w-6 h-6" />
                            </div>
                            <p className="text-sm font-semibold text-brand mb-1">No clinics found</p>
                            <p className="text-xs text-ink-faint">
                                {searchTerm ? "Try a different search or reset it." : "This user has no clinics yet."}
                            </p>
                        </div>
                    ) : (
                        <ResponsiveTable
                            rows={filteredClinics}
                            getRowKey={(c) => c.clinic_id}
                            columns={[
                                { header: "#",            cell: (_, n) => n },
                                { header: "CLINIC",       cell: (c) => <span className="font-medium">{c.clinic_name}</span> },
                                { header: "ADDRESS",      muted: true, cell: (c) => c.clinic_address || "—" },
                                { header: "CREATED DATE", muted: true, cell: (c) => formatDate(c.clinic_created_at) },
                                { header: "STATUS",       cell: clinicStatusBadge },
                            ]}
                            action={{
                                label: "View",
                                mobileLabel: "View Clinic",
                                onClick: (c) => onViewClinic(c.clinic_id, c.clinic_name),
                            }}
                            card={{
                                eyebrow:  (_, n) => `#${n}`,
                                title:    (c) => c.clinic_name,
                                badge:    clinicStatusBadge,
                                metaCols: 2,
                                meta: [
                                    { label: "Created", render: (c) => formatDate(c.clinic_created_at) },
                                    { label: "Address", render: (c) => c.clinic_address || "—", full: true },
                                ],
                            }}
                        />
                    )}
                </div>
            </div>

            {/* Modals */}
            <ConfirmModal
                isOpen={showDisableModal}
                onClose={() => setShowDisableModal(false)}
                onConfirm={handleDisable}
                isLoading={isUpdating}
                title="Disable this user?"
                description={[
                    "This action will disable the user's account.",
                    "They will lose access to the system immediately.",
                ]}
                note="You can enable the account at any time."
                itemLabel="User"
                itemName={name}
                confirmLabel="Disable"
                loadingLabel="Disabling..."
            />
            <ProofViewModal
                isOpen={showProofModal}
                onClose={() => setShowProofModal(false)}
                proofs={userData.signup_proof}
                userStatus={userData.status}
                onApprove={handleApproveProof}
                onDisapprove={handleDisapproveProof}
                isApproving={isApproving}
                isDisapproving={isDisapproving}
            />
            <ConfirmModal
                isOpen={showDisapproveModal}
                onClose={() => setShowDisapproveModal(false)}
                onConfirm={async () => {
                    await handleDisapproveProof();
                    setShowDisapproveModal(false);
                }}
                isLoading={isDisapproving}
                title="Disapprove this account?"
                description={["The clinic user will be notified by email that the application was not approved."]}
                itemLabel="User"
                itemName={name}
                confirmLabel="Disapprove"
                loadingLabel="Disapproving..."
            />
        </>
    );
}

export default AdminClinicUserDetail;