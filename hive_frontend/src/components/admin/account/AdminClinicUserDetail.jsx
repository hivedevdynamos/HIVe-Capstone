import React, { useState } from "react";
import { ArrowLeft, Search, RotateCcw, Filter, User, Eye, X, Check, Mail, Phone, MapPin, Calendar } from "lucide-react";
import userManagementService from "../../../services/admin/userManagementService.js";
import { useQueryClient } from "@tanstack/react-query";
import DisableConfirmModal from "./DisableConfirmModal.jsx";
import ProofViewModal from "./ProofViewModal.jsx";

const STATUS_COLORS = {
    active: "bg-[#317C40] text-white",
    pending: "bg-[#9d5d1a] text-white",
    disabled: "bg-[#555555] text-white",
    deactivated: "bg-[#333333] text-white",
};

// Display labels for user statuses
const STATUS_DISPLAY = {
    active: "Active",
    pending: "Pending",
    disabled: "Disabled",
    deactivated: "Deactivated",
};

const CLINIC_STATUS_COLORS = {
    // Clinic waiting for initial approval/review
    pending: "bg-[#0891B2] text-white",
    // Clinic is active with no pending changes
    active: "bg-[#317C40] text-white",
    // Clinic is active but has pending updates awaiting review
    pending_changes: "bg-[#F59E0B] text-white",
    // Clinic has been deactivated by admin
    deactivated: "bg-[#555555] text-white",
};

// Display labels for clinic statuses
const CLINIC_STATUS_DISPLAY = {
    pending: "Pending Approval",
    active: "Active",
    pending_changes: "Pending Changes",
    deactivated: "Deactivated",
};

function AdminClinicUserDetail({ userId, onBack, onViewClinic }) {
    const [userData, setUserData] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [showDisableModal, setShowDisableModal] = useState(false);
    const [isUpdating, setIsUpdating] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    // State for proof viewing modal
    const [showProofModal, setShowProofModal] = useState(false);
    const [selectedProof, setSelectedProof] = useState(null);
    const [isApprovingProof, setIsApprovingProof] = useState(false);
    const queryClient = useQueryClient();

    React.useEffect(() => {
        if (userId) {
            fetchUserDetail();
        }
    }, [userId]);

    const fetchUserDetail = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await userManagementService.getUserDetail(userId, 'clinic');
            setUserData(response.data);
        } catch (err) {
            setError("Failed to load user details");
            console.error("Error fetching user detail:", err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDisable = async () => {
        if (!userData) return;
        setIsUpdating(true);
        try {
            await userManagementService.disableUser(userId, 'clinic');
            setShowDisableModal(false);
            await fetchUserDetail();
            queryClient.invalidateQueries({ queryKey: ["clinicUsers"] });
        } catch (err) {
            console.error("Error disabling user:", err);
            setError("Failed to disable user");
        } finally {
            setIsUpdating(false);
        }
    };

    const handleEnable = async () => {
        if (!userData) return;
        setIsUpdating(true);
        try {
            await userManagementService.enableUser(userId, 'clinic');
            await fetchUserDetail();
            queryClient.invalidateQueries({ queryKey: ["clinicUsers"] });
        } catch (err) {
            console.error("Error enabling user:", err);
            setError("Failed to enable user");
        } finally {
            setIsUpdating(false);
        }
    };

    const handleApproveProof = async (proofId) => {
        setIsApprovingProof(true);
        try {
            await userManagementService.approveClinicUser(userId);
            setShowProofModal(false);
            setSelectedProof(null);
            await fetchUserDetail();
            queryClient.invalidateQueries({ queryKey: ["clinicUsers"] });
        } catch (err) {
            console.error("Error approving user:", err);
            setError("Failed to approve user");
        } finally {
            setIsApprovingProof(false);
        }
    };

    const handleDisapproveProof = async (proofId) => {
        setIsApprovingProof(true);
        try {
            await userManagementService.disapproveClinicUser(userId);
            setShowProofModal(false);
            setSelectedProof(null);
            await fetchUserDetail();
            queryClient.invalidateQueries({ queryKey: ["clinicUsers"] });
        } catch (err) {
            console.error("Error disapproving user:", err);
            setError("Failed to disapprove user");
        } finally {
            setIsApprovingProof(false);
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return "-";
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    };

    /**
     * Determines the display status of a clinic based on its status and pending updates
     * - Pending Approval: clinic_status = 'pending' (not yet approved by admin)
     * - Active: clinic_status = 'active' AND no pending updates
     * - Pending Changes: clinic_status = 'active' AND has pending updates (needs review)
     * - Deactivated: clinic_status = 'deactivated' (cascade disabled when user is disabled)
     */
    const getClinicDisplayStatus = (clinic) => {
        if (clinic.clinic_status === 'active' && clinic.has_pending_updates) {
            return 'pending_changes';
        }
        return clinic.clinic_status;
    };

    /**
     * Gets approval information for the clinic user
     * Returns { reviewedBy, reviewedAt } if account has been reviewed, otherwise returns null
     * This checks the user's proofs for approval information
     */
    const getApprovalInfo = () => {
        if (!userData) return null;

        // Check if user has proofs with approval info
        const proofs = userData.proofs || [];
        if (proofs.length > 0 && proofs[0].clinic_updates && proofs[0].clinic_updates.length > 0) {
            const clinicUpdate = proofs[0].clinic_updates[0];
            if (clinicUpdate.update_status === 'approved') {
                return {
                    reviewedBy: clinicUpdate.reviewed_by_username || 'Admin',
                    reviewedAt: formatDate(clinicUpdate.update_reviewed_at)
                };
            }
        }
        return null;
    };

    const clinics = userData?.clinics || [];
    const filteredClinics = clinics.filter(clinic =>
        clinic.clinic_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        clinic.clinic_address?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (isLoading) {
        return (
            <div className="min-h-full bg-[#FFF9F9] p-4 md:p-6">
                <div className="flex items-center justify-center h-screen">
                    <p className="text-[#666]">Loading clinic user details...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-full bg-[#FFF9F9] p-4 md:p-6">
                <div className="max-w-7xl mx-auto">
                    <button
                        onClick={onBack}
                        className="flex items-center gap-2 bg-[#8A1B1B] hover:bg-[#6d1515] text-white px-4 py-2 rounded-lg font-semibold transition"
                    >
                        <ArrowLeft className="w-5 h-5" />
                        Back
                    </button>
                    <div className="bg-white rounded-lg p-6 text-center">
                        <p className="text-red-600 mb-4">{error}</p>
                        <button
                            onClick={fetchUserDetail}
                            className="px-4 py-2 bg-[#8A1B1B] text-white rounded-lg hover:bg-[#6d1515] transition"
                        >
                            Retry
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (!userData) return null;

    return (
        <>
            <div className="min-h-full bg-[#FFF9F9] p-4 md:p-6">
                <div className="max-w-7xl mx-auto">
                    {/* Header */}
                    <div className="mb-6 flex items-center justify-between">
                        <button
                            onClick={onBack}
                            className="flex items-center gap-2 bg-[#2d5016] hover:bg-[#1f3510] text-white px-4 py-2 rounded-lg font-semibold transition"
                        >
                            <ArrowLeft className="w-5 h-5" />
                            Back
                        </button>
                        <h1 className="text-lg font-semibold text-white bg-[#8A1B1B] px-6 py-2 rounded-full">Clinic User</h1>
                    </div>

                    {/* User Details Card */}
                    <div className="bg-white rounded-lg shadow-md border border-[#dae8dd] mb-6 p-6">
                        {/* Profile Header */}
                        <div className="flex items-start gap-4 pb-6 border-b border-[#dae8dd]">
                            <div className="w-24 h-24 rounded-full bg-[#f3d3d3] flex items-center justify-center flex-shrink-0">
                                <User className="w-12 h-12 text-[#8A1B1B]" />
                            </div>
                            <div className="flex-1">
                                <h2 className="text-2xl font-bold text-[#333]">
                                    {userData.full_name || userData.username}
                                </h2>
                                <p className="text-sm text-[#666] mt-1">
                                    @{userData.username}
                                </p>
                                <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[userData.status]}`}>
                                    {STATUS_DISPLAY[userData.status]}
                                </span>
                            </div>
                        </div>

                        {/* Information Grid - Compact */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
                            {/* Personal Information */}
                            {userData.fname && (
                                <div className="flex items-start gap-3">
                                    <User className="w-5 h-5 text-[#8A1B1B] mt-0.5 flex-shrink-0" />
                                    <div className="min-w-0">
                                        <p className="text-xs text-[#666]">First Name</p>
                                        <p className="font-semibold text-[#333] truncate">{userData.fname}</p>
                                    </div>
                                </div>
                            )}
                            {userData.lname && (
                                <div className="flex items-start gap-3">
                                    <User className="w-5 h-5 text-[#8A1B1B] mt-0.5 flex-shrink-0" />
                                    <div className="min-w-0">
                                        <p className="text-xs text-[#666]">Last Name</p>
                                        <p className="font-semibold text-[#333] truncate">{userData.lname}</p>
                                    </div>
                                </div>
                            )}
                            {userData.mname && (
                                <div className="flex items-start gap-3">
                                    <User className="w-5 h-5 text-[#8A1B1B] mt-0.5 flex-shrink-0" />
                                    <div className="min-w-0">
                                        <p className="text-xs text-[#666]">Middle Name</p>
                                        <p className="font-semibold text-[#333] truncate">{userData.mname}</p>
                                    </div>
                                </div>
                            )}
                            {userData.dob && (
                                <div className="flex items-start gap-3">
                                    <Calendar className="w-5 h-5 text-[#8A1B1B] mt-0.5 flex-shrink-0" />
                                    <div className="min-w-0">
                                        <p className="text-xs text-[#666]">Date of Birth</p>
                                        <p className="font-semibold text-[#333] truncate">{userData.dob}</p>
                                    </div>
                                </div>
                            )}
                            {userData.sex && (
                                <div className="flex items-start gap-3">
                                    <User className="w-5 h-5 text-[#8A1B1B] mt-0.5 flex-shrink-0" />
                                    <div className="min-w-0">
                                        <p className="text-xs text-[#666]">Sex</p>
                                        <p className="font-semibold text-[#333] truncate">{userData.sex}</p>
                                    </div>
                                </div>
                            )}
                            {userData.email && (
                                <div className="flex items-start gap-3">
                                    <Mail className="w-5 h-5 text-[#8A1B1B] mt-0.5 flex-shrink-0" />
                                    <div className="min-w-0">
                                        <p className="text-xs text-[#666]">Email</p>
                                        <p className="font-semibold text-[#333] truncate">{userData.email}</p>
                                    </div>
                                </div>
                            )}
                            {userData.address && (
                                <div className="flex items-start gap-3">
                                    <MapPin className="w-5 h-5 text-[#8A1B1B] mt-0.5 flex-shrink-0" />
                                    <div className="min-w-0">
                                        <p className="text-xs text-[#666]">Address</p>
                                        <p className="font-semibold text-[#333] truncate">{userData.address}</p>
                                    </div>
                                </div>
                            )}
                            {/* Dynamic Approval Status */}
                            {getApprovalInfo() && (
                                <div className="flex items-start gap-3">
                                    <Calendar className="w-5 h-5 text-[#8A1B1B] mt-0.5 flex-shrink-0" />
                                    <div className="min-w-0">
                                        <p className="text-xs text-[#666]">Approved</p>
                                        <p className="font-semibold text-[#333] text-xs">
                                            {getApprovalInfo().reviewedBy} on {getApprovalInfo().reviewedAt}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Action Buttons */}
                        <div className="pt-4 border-t border-[#dae8dd] flex flex-wrap gap-2">
                            {userData.status === "active" ? (
                                <button
                                    onClick={() => setShowDisableModal(true)}
                                    disabled={isUpdating}
                                    className="px-4 py-2 bg-[#8A1B1B] text-white rounded-lg hover:bg-[#6d1515] transition disabled:opacity-50 font-semibold text-sm"
                                >
                                    {isUpdating ? "Disabling..." : "Deactivate"}
                                </button>
                            ) : userData.status === "disabled" ? (
                                <button
                                    onClick={handleEnable}
                                    disabled={isUpdating}
                                    className="px-4 py-2 bg-[#317C40] text-white rounded-lg hover:bg-[#265a32] transition disabled:opacity-50 font-semibold text-sm"
                                >
                                    {isUpdating ? "Enabling..." : "Enable"}
                                </button>
                            ) : null}
                            <button
                                onClick={() => {
                                    if (userData.proofs && userData.proofs.length > 0) {
                                        setSelectedProof(userData.proofs[0]);
                                        setShowProofModal(true);
                                    }
                                }}
                                disabled={!userData.proofs || userData.proofs.length === 0}
                                className="px-4 py-2 bg-[#8A1B1B] text-white rounded-lg hover:bg-[#6d1515] transition disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-sm flex items-center gap-2"
                            >
                                <Eye className="w-4 h-4" />
                                View Proof
                            </button>
                        </div>
                    </div>
                </div>

                {/* Clinics Section */}
                <div className="bg-white rounded-lg shadow-md border border-[#dae8dd] p-6">
                    {/* Search & Filter */}
                    <div className="mb-4 space-y-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#8A1B1B] w-5 h-5" />
                            <input
                                type="text"
                                placeholder="Search clinics..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#ead8d8] bg-white text-[#333] placeholder-[#999] focus:outline-none focus:ring-2 focus:ring-[#8A1B1B]"
                            />
                        </div>

                        <div className="flex items-center gap-3">
                            <Filter className="text-[#8A1B1B] w-5 h-5" />
                            <div className="bg-[#f3d3d3] border border-[#ead8d8] px-4 py-2 rounded-lg">
                                <span className="text-[#8A1B1B] font-semibold">
                                    Total Clinics: <span className="font-bold">{userData.clinics_count}</span>
                                </span>
                            </div>
                            <button className="ml-auto flex items-center gap-2 bg-[#8A1B1B] hover:bg-[#6d1515] text-white px-4 py-2 rounded-lg font-semibold transition">
                                <RotateCcw className="w-4 h-4" />
                                Reset
                            </button>
                        </div>
                    </div>

                    {/* Clinics Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-[#8BEB9E] text-[#333]">
                                    <th className="px-4 py-3 text-left font-semibold">ID</th>
                                    <th className="px-4 py-3 text-left font-semibold">CLINIC</th>
                                    <th className="px-4 py-3 text-left font-semibold">ADDRESS</th>
                                    <th className="px-4 py-3 text-left font-semibold">APPROVED DATE</th>
                                    <th className="px-4 py-3 text-left font-semibold">STATUS</th>
                                    <th className="px-4 py-3 text-left font-semibold">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredClinics.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="px-4 py-4 text-center text-[#666]">
                                            No clinics found
                                        </td>
                                    </tr>
                                ) : (
                                    filteredClinics.map((clinic, index) => {
                                        // Determine the display status based on clinic status and pending updates
                                        const displayStatus = getClinicDisplayStatus(clinic);
                                        const statusColor = CLINIC_STATUS_COLORS[displayStatus];
                                        const statusLabel = CLINIC_STATUS_DISPLAY[displayStatus];

                                        return (
                                            <tr
                                                key={clinic.clinic_id}
                                                className={`border-t border-[#ead8d8] ${index % 2 === 0 ? "bg-[#E8F5E9]/50" : "bg-white"}`}
                                            >
                                                <td className="px-4 py-3 text-[#333]">{clinic.clinic_id}</td>
                                                <td className="px-4 py-3 text-[#333] font-medium">{clinic.clinic_name}</td>
                                                <td className="px-4 py-3 text-[#666]">{clinic.clinic_address || "-"}</td>
                                                <td className="px-4 py-3 text-[#666]">{formatDate(clinic.clinic_created_at)}</td>
                                                <td className="px-4 py-3">
                                                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusColor || "bg-gray-200 text-gray-800"}`}>
                                                        {statusLabel || clinic.clinic_status}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <button
                                                        onClick={() => onViewClinic && onViewClinic(clinic.clinic_id)}
                                                        className="bg-[#FF6B6B] hover:bg-[#ff5252] text-white px-3 py-1 rounded-full font-semibold text-xs transition"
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
            </div>

            {/* Disable Modal */}
            <DisableConfirmModal
                isOpen={showDisableModal}
                onClose={() => setShowDisableModal(false)}
                onConfirm={handleDisable}
                isLoading={isUpdating}
                userName={userData?.full_name || userData?.username}
            />

            {/* Proof View Modal */}
            <ProofViewModal
                isOpen={showProofModal}
                onClose={() => {
                    setShowProofModal(false);
                    setSelectedProof(null);
                }}
                proof={selectedProof}
                onApprove={handleApproveProof}
                onDisapprove={handleDisapproveProof}
                isLoading={isApprovingProof}
            />
        </>
    );
}

export default AdminClinicUserDetail;
