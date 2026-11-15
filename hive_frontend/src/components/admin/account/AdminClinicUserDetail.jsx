import { useState, useEffect } from "react";
import { Search, RotateCcw, Filter, User, Eye, Mail, Phone, MapPin, Calendar } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import ConfirmModal from "../shared/ConfirmModal.jsx";
import ProofViewModal from "./ProofViewModal.jsx";
import userManagementService from "../../../services/admin/userManagementService.js";
import {
    DS, USER_STATUS_DISPLAY, CLINIC_STATUS_DISPLAY, formatDate
} from "../../../styles/adminDesignSystem.js";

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

    if (isLoading) return (
        <p className={DS.tableLoading}>Loading clinic user details...</p>
    );

    if (error) return (
        <div className={DS.cardClinic}>
            <p className="text-sm text-red-500 mb-3">{error}</p>
            <button onClick={fetchUserDetail} className={DS.btnPrimary}>Retry</button>
        </div>
    );

    if (!userData) return null;

    const approvedBy = userData?.approved_by;

    return (
        <>
            {/* User Details Card */}
            <div className={DS.cardClinic}>
                {/* Role badge */}
                <div className="flex items-center justify-end mb-4">
                    <span className={DS.roleBadgeClinic}>Clinic User</span>
                </div>

                {/* Profile header */}
                <div className={`flex items-start gap-4 pt-5 pb-5 ${DS.dividerClinic}`}>
                    <div className={DS.profileAvatar}>
                        {userData.profile_pic ? (
                            <img
                                src={userData.profile_pic}
                                alt="Profile"
                                className="w-full h-full rounded-full object-cover"
                            />
                        ) : (
                            <User className="w-10 h-10 text-[#8A1B1B]" />
                        )}
                    </div>
                    <div className="flex-1 min-w-0">
                        <h2 className={DS.profileName}>
                            {userData.full_name || userData.username}
                        </h2>
                        <p className={DS.profileUsername}>@{userData.username}</p>
                        <span className={`${DS.userStatus[userData.status] || DS.userStatus.disabled} mt-1 inline-block`}>
                            {USER_STATUS_DISPLAY[userData.status] || userData.status}
                        </span>
                    </div>
                </div>

                {/* Personal Information */}
                <div className="py-5">
                    <h3 className={`${DS.sectionHeader} text-[#2d5016] mb-3`}>
                        Personal Information
                    </h3>
                    <div className={DS.infoGrid}>
                        {[
                            { label: "First Name",    value: userData.fname, icon: User },
                            { label: "Sex",           value: userData.sex,   icon: User },
                            { label: "Middle Name",   value: userData.mname, icon: User },
                            { label: "Date of Birth", value: userData.dob,   icon: Calendar },
                            { label: "Last Name",     value: userData.lname, icon: User },
                            
                        ].filter((f) => f.value).map(({ label, value, icon: Icon }) => (
                            <div key={label} className={DS.infoItem}>
                                <Icon className={`${DS.infoIcon} text-[#2d5016]`} />
                                <div className="min-w-0">
                                    <p className={DS.infoLabel}>{label}</p>
                                    <p className={DS.infoValue}>{value}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Contact Information */}
                <div className={`py-5 ${DS.dividerClinic}`}>
                    <h3 className={`${DS.sectionHeader} text-[#2d5016] mb-3`}>
                        Contact Information
                    </h3>
                    <div className={DS.infoGrid}>
                        {[
                            { label: "Email",   value: userData.email,      icon: Mail },
                            { label: "Phone",   value: userData.contact_no, icon: Phone },
                            { label: "Address", value: userData.address,    icon: MapPin },
                        ].filter((f) => f.value).map(({ label, value, icon: Icon }) => (
                            <div key={label} className={DS.infoItem}>
                                <Icon className={`${DS.infoIcon} text-[#2d5016]`} />
                                <div className="min-w-0">
                                    <p className={DS.infoLabel}>{label}</p>
                                    <p className={DS.infoValue}>{value}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Account Timeline */}
                <div className={`py-5 ${DS.dividerClinic}`}>
                    <h3 className={`${DS.sectionHeader} text-[#2d5016] mb-3`}>
                        Account Timeline
                    </h3>
                    <div className={DS.infoGrid}>
                        {[
                            { label: "Date Joined", value: formatDate(userData.date_joined, true) },
                            { label: "Last Login",  value: formatDate(userData.last_login,  true) },
                        ].filter((f) => f.value !== "—").map(({ label, value }) => (
                            <div key={label} className={DS.infoItem}>
                                <Calendar className={`${DS.infoIcon} text-[#2d5016]`} />
                                <div className="min-w-0">
                                    <p className={DS.infoLabel}>{label}</p>
                                    <p className={DS.infoValue}>{value}</p>
                                </div>
                            </div>
                        ))}
                        {approvedBy && (
                            <div className={DS.infoItem}>
                                <Calendar className={`${DS.infoIcon} text-[#2d5016]`} />
                                <div className="min-w-0">
                                    <p className={DS.infoLabel}>Approved by</p>
                                    <p className={DS.infoValue}>
                                        {approvedBy.role}{" "}
                                        <span className="font-semibold">{approvedBy.full_name}</span>
                                    </p>
                                    {approvedBy.reviewed_at && (
                                        <p className="text-xs text-[#666]">
                                            {formatDate(approvedBy.reviewed_at, true)}
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {userData.status === "disabled" && userData.pending_appeal_id && (
                    <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-[#fde68a] bg-[#fef9c3] px-4 py-3">
                        <p className="text-xs text-[#854d0e]">
                            This user has a pending account appeal. Enabling the account will mark the
                            appeal as completed and notify the user by email.
                        </p>
                        <button
                            type="button"
                            onClick={() => navigate(`/admin/submission?tab=appeal&id=${userData.pending_appeal_id}`)}
                            className="whitespace-nowrap text-xs font-semibold text-[#854d0e] underline"
                        >
                            View appeal
                        </button>
                    </div>
                )}

                {/* Action buttons */}
                <div className="pt-4 flex flex-wrap gap-2 justify-end">
                    {userData.status === "active" && (
                        <button
                            onClick={() => setShowDisableModal(true)}
                            disabled={isUpdating}
                            className={DS.btnPrimary}
                        >
                            {isUpdating ? "Disabling..." : "Disable"}
                        </button>
                    )}
                    {userData.status === "disabled" && (
                        <button
                            onClick={handleEnable}
                            disabled={isUpdating}
                            className={DS.btnEnable}
                        >
                            {isUpdating ? "Enabling..." : "Enable"}
                        </button>
                    )}
                    {userData.status === "pending" && !userData.signup_proof?.length && (
                        <>
                            <p className="w-full text-right text-xs text-[#9d5d1a]">
                                No sign-up proof was uploaded for this account, so it can't be verified.
                                You can disapprove it.
                            </p>
                            <button
                                onClick={() => setShowDisapproveModal(true)}
                                disabled={isDisapproving}
                                className={DS.btnPrimary}
                            >
                                {isDisapproving ? "Disapproving..." : "Disapprove"}
                            </button>
                        </>
                    )}
                    <button
                        onClick={() => setShowProofModal(true)}
                        disabled={!userData.signup_proof?.length}
                        className={`${DS.btnOutline} disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                        <Eye className="w-4 h-4" />
                        View Proof {userData.signup_proof?.length > 0 && `(${userData.signup_proof.length})`}
                    </button>
                </div>
            </div>

            {/* Clinics Table Card */}
            <div className={`${DS.cardClinic} mt-4`}>
                <h3 className={`${DS.sectionHeader} text-[#2d5016] mb-4`}>
                    Clinic Management
                </h3>

                {/* Search + count */}
                <div className="space-y-3 mb-4">
                    <div className={DS.searchWrapper}>
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A1B1B] w-5 h-5" />
                        <input
                            type="text"
                            placeholder="Search clinics..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className={DS.searchInput}
                        />
                    </div>
                    <div className={DS.filterRow}>
                        <Filter className={DS.filterIcon} />
                        <div className={DS.countBadge}>
                            Total Clinics: <span className="font-bold">{userData.clinics_count || 0}</span>
                        </div>
                        <button
                            onClick={() => setSearchTerm("")}
                            className={`${DS.btnReset} ml-auto`}
                        >
                            <RotateCcw className="w-4 h-4" /> Reset
                        </button>
                    </div>
                </div>

                {/* Table */}
                <div className={DS.tableScroll}>
                    <table className={DS.table}>
                        <thead>
                            <tr className={DS.tableHeadRow}>
                                {["#", "CLINIC", "ADDRESS", "CREATED DATE", "STATUS", "ACTIONS"].map((h) => (
                                    <th key={h} className={DS.tableHeadCell}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filteredClinics.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className={DS.tableEmpty}>
                                        No clinics found.
                                    </td>
                                </tr>
                            ) : (
                                filteredClinics.map((clinic, index) => {
                                    const displayStatus = getClinicDisplayStatus(clinic);
                                    return (
                                        <tr
                                            key={clinic.clinic_id}
                                            className={index % 2 === 0 ? DS.tableRowEven : DS.tableRowOdd}
                                        >
                                            <td className={DS.tableCell}>{index + 1}</td>
                                            <td className={`${DS.tableCell} font-medium`}>
                                                {clinic.clinic_name}
                                            </td>
                                            <td className={DS.tableCellMuted}>
                                                {clinic.clinic_address || "—"}
                                            </td>
                                            <td className={DS.tableCellMuted}>
                                                {formatDate(clinic.clinic_created_at)}
                                            </td>
                                            <td className={DS.tableCell}>
                                                <span className={DS.clinicStatus[displayStatus] || DS.clinicStatus.pending}>
                                                    {CLINIC_STATUS_DISPLAY[displayStatus] || displayStatus}
                                                </span>
                                            </td>
                                            <td className={DS.tableCell}>
                                                <button
                                                    onClick={() => onViewClinic(clinic.clinic_id, clinic.clinic_name)}
                                                    className={DS.btnView}
                                                >
                                                    View
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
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
                itemName={userData?.full_name || userData?.username}
                confirmLabel="Disable"
                loadingLabel="Disabling..."
            />
            <ProofViewModal
                isOpen={showProofModal}
                onClose={() => setShowProofModal(false)}
                proofs={userData?.signup_proof}
                userStatus={userData?.status}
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
                itemName={userData?.full_name || userData?.username}
                confirmLabel="Disapprove"
                loadingLabel="Disapproving..."
            />
        </>
    );
}

export default AdminClinicUserDetail;