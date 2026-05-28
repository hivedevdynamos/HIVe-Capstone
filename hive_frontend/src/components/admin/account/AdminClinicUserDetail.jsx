import React, { useState } from "react";
import { ArrowLeft, Search, RotateCcw, Filter, User, Eye } from "lucide-react";
import userManagementService from "../../../services/admin/userManagementService.js";
import { useQueryClient } from "@tanstack/react-query";
import DisableConfirmModal from "./DisableConfirmModal.jsx";

const STATUS_COLORS = {
    active: "bg-[#317C40] text-white",
    pending: "bg-[#9d5d1a] text-white",
    disabled: "bg-[#555555] text-white",
    deactivated: "bg-[#333333] text-white",
};

const CLINIC_STATUS_COLORS = {
    active: "bg-[#317C40] text-white",
    pending: "bg-[#9d5d1a] text-white",
    deactivated: "bg-[#333333] text-white",
};

const STATUS_DISPLAY = {
    active: "Active",
    pending: "Pending",
    disabled: "Disabled",
    deactivated: "Deactivated",
};

const CLINIC_STATUS_DISPLAY = {
    active: "Active",
    pending: "Pending Changes",
    deactivated: "Deactivated",
};

function AdminClinicUserDetail({ userId, onBack, onViewClinic }) {
    const [userData, setUserData] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [showDisableModal, setShowDisableModal] = useState(false);
    const [isUpdating, setIsUpdating] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [showProofModal, setShowProofModal] = useState(false);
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

    const formatDate = (dateString) => {
        if (!dateString) return "-";
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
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
                        className="flex items-center gap-2 bg-[#2d5016] hover:bg-[#1f3510] text-white px-4 py-2 rounded-lg font-semibold transition mb-6"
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
                        <h1 className="text-lg font-semibold text-white bg-[#8BEB9E] text-black px-6 py-2 rounded-full">Clinic User</h1>
                    </div>

                    {/* User Details Card */}
                    <div className="bg-white rounded-lg shadow-md border border-[#dae8dd] mb-6 p-6">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Left: User Avatar & Basic Info */}
                            <div className="flex flex-col items-center md:items-start">
                                <div className="w-32 h-32 rounded-full bg-[#e8f3eb] flex items-center justify-center mb-4 flex-shrink-0">
                                    <span className="text-3xl text-[#2d5016]">👤</span>
                                </div>
                                <p className="text-sm text-[#333]">@{userData.username}</p>
                                <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[userData.status]}`}>
                                    {STATUS_DISPLAY[userData.status]}
                                </span>
                                <p className="text-xs text-[#666] mt-2 text-center md:text-left">
                                    Approved by Rosheen<br />on {formatDate(userData.date_joined)}
                                </p>
                            </div>

                            {/* Right: User Details */}
                            <div className="md:col-span-2">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-sm font-semibold text-[#8A1B1B]">First Name</label>
                                        <input type="text" value={userData.fname || ""} readOnly className="w-full px-3 py-2 border border-[#dae8dd] rounded-lg bg-gray-50 text-[#333]" />
                                    </div>
                                    <div>
                                        <label className="text-sm font-semibold text-[#8A1B1B]">Sex</label>
                                        <input type="text" value={userData.sex || ""} readOnly className="w-full px-3 py-2 border border-[#dae8dd] rounded-lg bg-gray-50 text-[#333]" />
                                    </div>
                                    <div>
                                        <label className="text-sm font-semibold text-[#8A1B1B]">Middle Name</label>
                                        <input type="text" value={userData.mname || ""} readOnly className="w-full px-3 py-2 border border-[#dae8dd] rounded-lg bg-gray-50 text-[#333]" />
                                    </div>
                                    <div>
                                        <label className="text-sm font-semibold text-[#8A1B1B]">Date of Birth</label>
                                        <input type="date" value={userData.dob || ""} readOnly className="w-full px-3 py-2 border border-[#dae8dd] rounded-lg bg-gray-50 text-[#333]" />
                                    </div>
                                    <div>
                                        <label className="text-sm font-semibold text-[#8A1B1B]">Last Name</label>
                                        <input type="text" value={userData.lname || ""} readOnly className="w-full px-3 py-2 border border-[#dae8dd] rounded-lg bg-gray-50 text-[#333]" />
                                    </div>
                                    <div>
                                        <label className="text-sm font-semibold text-[#8A1B1B]">Email</label>
                                        <input type="email" value={userData.email || ""} readOnly className="w-full px-3 py-2 border border-[#dae8dd] rounded-lg bg-gray-50 text-[#333]" />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="text-sm font-semibold text-[#8A1B1B]">Address</label>
                                        <input type="text" value={userData.address || ""} readOnly className="w-full px-3 py-2 border border-[#dae8dd] rounded-lg bg-gray-50 text-[#333]" />
                                    </div>
                                </div>
                                {userData.status === "active" ? (
                                    <button
                                        onClick={() => setShowDisableModal(true)}
                                        disabled={isUpdating}
                                        className="mt-4 px-6 py-2 bg-[#8A1B1B] text-white rounded-lg hover:bg-[#6d1515] transition disabled:opacity-50 font-semibold"
                                    >
                                        {isUpdating ? "Disabling..." : "Deactivate"}
                                    </button>
                                ) : userData.status === "disabled" ? (
                                    <button
                                        onClick={handleEnable}
                                        disabled={isUpdating}
                                        className="mt-4 px-6 py-2 bg-[#2d5016] text-white rounded-lg hover:bg-[#1f3510] transition disabled:opacity-50 font-semibold"
                                    >
                                        {isUpdating ? "Enabling..." : "Enable"}
                                    </button>
                                ) : null}
                            </div>
                        </div>
                    </div>

                    {/* Clinics Section */}
                    {userData.clinics_count > 0 && (
                        <div className="bg-white rounded-lg shadow-md border border-[#dae8dd] p-6">
                            {/* Search & Filter */}
                            <div className="mb-4 space-y-4">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#2d5016] w-5 h-5" />
                                    <input
                                        type="text"
                                        placeholder="Search clinics..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#dae8dd] bg-white text-[#333] placeholder-[#999] focus:outline-none focus:ring-2 focus:ring-[#2d5016]"
                                    />
                                </div>

                                <div className="flex items-center gap-3">
                                    <Filter className="text-[#2d5016] w-5 h-5" />
                                    <div className="bg-[#e8f3eb] border border-[#dae8dd] px-4 py-2 rounded-lg">
                                        <span className="text-[#2d5016] font-semibold">
                                            Total Clinics: <span className="font-bold">{userData.clinics_count}</span>
                                        </span>
                                    </div>
                                    <button className="ml-auto flex items-center gap-2 bg-[#2d5016] hover:bg-[#1f3510] text-white px-4 py-2 rounded-lg font-semibold transition">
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
                                            filteredClinics.map((clinic, index) => (
                                                <tr
                                                    key={clinic.clinic_id}
                                                    className={`border-t border-[#dae8dd] ${index % 2 === 0 ? "bg-[#E8F5E9]/50" : "bg-white"}`}
                                                >
                                                    <td className="px-4 py-3 text-[#333]">{clinic.clinic_id}</td>
                                                    <td className="px-4 py-3 text-[#333] font-medium">{clinic.clinic_name}</td>
                                                    <td className="px-4 py-3 text-[#666]">{clinic.clinic_address || "-"}</td>
                                                    <td className="px-4 py-3 text-[#666]">{formatDate(clinic.clinic_created_at)}</td>
                                                    <td className="px-4 py-3">
                                                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${CLINIC_STATUS_COLORS[clinic.clinic_status] || "bg-gray-200 text-gray-800"}`}>
                                                            {CLINIC_STATUS_DISPLAY[clinic.clinic_status] || clinic.clinic_status}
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
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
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
        </>
    );
}

export default AdminClinicUserDetail;
