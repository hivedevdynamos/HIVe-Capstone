import React, { useState } from "react";
import { ArrowLeft, Phone, MapPin, Calendar, Building2, FileText } from "lucide-react";
import userManagementService from "../../../services/admin/userManagementService.js";
import { useQueryClient } from "@tanstack/react-query";
import DeactivateConfirmModal from "./DeactivateConfirmModal.jsx";

const STATUS_COLORS = {
    pending: "bg-[#9d5d1a] text-white",
    active: "bg-[#2d5016] text-white",
    deactivated: "bg-[#333333] text-white",
};

const STATUS_DISPLAY = {
    pending: "Pending Approval",
    active: "Active",
    deactivated: "Deactivated",
};

function AdminClinicDetail({ clinicId, onBack }) {
    const [clinicData, setClinicData] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [showDeactivateModal, setShowDeactivateModal] = useState(false);
    const [isUpdating, setIsUpdating] = useState(false);
    const [selectedUpdateId, setSelectedUpdateId] = useState(null);
    const [approvingUpdateId, setApprovingUpdateId] = useState(null);
    const [rejectingUpdateId, setRejectingUpdateId] = useState(null);
    const queryClient = useQueryClient();

    React.useEffect(() => {
        if (clinicId) {
            fetchClinicDetail();
        }
    }, [clinicId]);

    const fetchClinicDetail = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await userManagementService.getClinicDetail(clinicId);
            setClinicData(response.data);
        } catch (err) {
            setError("Failed to load clinic details");
            console.error("Error fetching clinic detail:", err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDeactivate = async () => {
        if (!clinicData) return;

        setIsUpdating(true);
        try {
            await userManagementService.deactivateClinic(clinicId);
            setShowDeactivateModal(false);
            // Refresh the clinic data
            await fetchClinicDetail();
            // Invalidate the clinics list query
            queryClient.invalidateQueries({ queryKey: ["clinics"] });
        } catch (err) {
            console.error("Error deactivating clinic:", err);
            setError("Failed to deactivate clinic");
        } finally {
            setIsUpdating(false);
        }
    };

    const handleApproveUpdate = async (updateId) => {
        setApprovingUpdateId(updateId);
        try {
            await userManagementService.approveClinicUpdate(updateId);
            // Refresh the clinic data
            await fetchClinicDetail();
            queryClient.invalidateQueries({ queryKey: ["clinics"] });
        } catch (err) {
            console.error("Error approving clinic update:", err);
            setError("Failed to approve clinic update");
        } finally {
            setApprovingUpdateId(null);
        }
    };

    const handleRejectUpdate = async (updateId) => {
        setRejectingUpdateId(updateId);
        try {
            await userManagementService.rejectClinicUpdate(updateId);
            // Refresh the clinic data
            await fetchClinicDetail();
            queryClient.invalidateQueries({ queryKey: ["clinics"] });
        } catch (err) {
            console.error("Error rejecting clinic update:", err);
            setError("Failed to reject clinic update");
        } finally {
            setRejectingUpdateId(null);
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return "-";
        const date = new Date(dateString);
        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    return (
        <>
            <div className="min-h-full bg-[#FFF9F9] p-4 md:p-6">
                <div className="max-w-7xl mx-auto">
                    {/* Header with Back Button */}
                    <div className="mb-6 flex items-center justify-between">
                        <button
                            onClick={onBack}
                            className="flex items-center gap-2 bg-[#2d5016] hover:bg-[#1f3510] text-white px-4 py-2 rounded-lg font-semibold transition"
                        >
                            <ArrowLeft className="w-5 h-5" />
                            Back
                        </button>
                        <h1 className="text-lg font-semibold text-white bg-[#8BEB9E] text-black px-6 py-2 rounded-full">Clinic Details</h1>
                    </div>

                    {/* Content */}
                    <div className="bg-white rounded-lg shadow-md border border-[#dae8dd] mb-6">
                        {isLoading ? (
                            <div className="p-6 flex items-center justify-center h-48">
                                <p className="text-[#666]">Loading clinic details...</p>
                            </div>
                        ) : error ? (
                            <div className="p-6">
                                <p className="text-red-600 mb-4">{error}</p>
                                <button
                                    onClick={fetchClinicDetail}
                                    className="px-4 py-2 bg-[#8A1B1B] text-white rounded-lg hover:bg-[#6d1515] transition"
                                >
                                    Retry
                                </button>
                            </div>
                        ) : clinicData ? (
                            <div className="p-6">
                                <div className="space-y-6">
                                    {/* Clinic Header */}
                                    <div className="flex items-start gap-4 pb-6 border-b border-[#dae8dd]">
                                        <div className="w-24 h-24 rounded-lg bg-[#e8f3eb] flex items-center justify-center flex-shrink-0">
                                            <Building2 className="w-12 h-12 text-[#2d5016]" />
                                        </div>
                                        <div className="flex-1">
                                            <h2 className="text-2xl font-bold text-[#333]">
                                                {clinicData.clinic_name}
                                            </h2>
                                            <p className="text-sm text-[#666] mt-1">
                                                ID: {clinicData.clinic_id}
                                            </p>
                                            <span
                                                className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[clinicData.clinic_status] || "bg-gray-200 text-gray-800"
                                                    }`}
                                            >
                                                {STATUS_DISPLAY[clinicData.clinic_status] || clinicData.clinic_status}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Clinic Owner Information */}
                                    <div>
                                        <h3 className="font-semibold text-[#2d5016] mb-3 text-lg">
                                            Clinic Owner
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="flex items-start gap-3">
                                                <Building2 className="w-6 h-6 text-[#2d5016] mt-1 flex-shrink-0" />
                                                <div>
                                                    <p className="text-sm text-[#666]">Owner Name</p>
                                                    <p className="font-semibold text-[#333]">
                                                        {clinicData.user_name || "-"}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-start gap-3">
                                                <Phone className="w-6 h-6 text-[#2d5016] mt-1 flex-shrink-0" />
                                                <div>
                                                    <p className="text-sm text-[#666]">Owner Email</p>
                                                    <p className="font-semibold text-[#333]">
                                                        {clinicData.user_email || "-"}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Clinic Information */}
                                    <div>
                                        <h3 className="font-semibold text-[#2d5016] mb-3 text-lg">
                                            Clinic Information
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {clinicData.clinic_address && (
                                                <div className="flex items-start gap-3">
                                                    <MapPin className="w-6 h-6 text-[#2d5016] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">Address</p>
                                                        <p className="font-semibold text-[#333]">
                                                            {clinicData.clinic_address}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                            {clinicData.clinic_contact_info && (
                                                <div className="flex items-start gap-3">
                                                    <Phone className="w-6 h-6 text-[#2d5016] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">Contact Number</p>
                                                        <p className="font-semibold text-[#333]">
                                                            {clinicData.clinic_contact_info}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                            {clinicData.clinic_desc && (
                                                <div className="flex items-start gap-3 md:col-span-2">
                                                    <FileText className="w-6 h-6 text-[#2d5016] mt-1 flex-shrink-0" />
                                                    <div className="flex-1">
                                                        <p className="text-sm text-[#666]">Description</p>
                                                        <p className="font-semibold text-[#333]">
                                                            {clinicData.clinic_desc}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Timeline */}
                                    <div className="pt-6 border-t border-[#dae8dd]">
                                        <h3 className="font-semibold text-[#2d5016] mb-3 text-lg">
                                            Timeline
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {clinicData.clinic_created_at && (
                                                <div className="flex items-start gap-3">
                                                    <Calendar className="w-6 h-6 text-[#2d5016] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">Created Date</p>
                                                        <p className="font-semibold text-[#333]">
                                                            {formatDate(clinicData.clinic_created_at)}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                            {clinicData.clinic_deactivated_at && (
                                                <div className="flex items-start gap-3">
                                                    <Calendar className="w-6 h-6 text-[#2d5016] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">Deactivated Date</p>
                                                        <p className="font-semibold text-[#333]">
                                                            {formatDate(clinicData.clinic_deactivated_at)}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Pending Updates */}
                                    {clinicData.has_pending_updates && clinicData.pending_updates && clinicData.pending_updates.length > 0 && (
                                        <div className="pt-6 border-t border-[#dae8dd]">
                                            <h3 className="font-semibold text-[#2d5016] mb-3 text-lg">
                                                Pending Updates ({clinicData.pending_updates.length})
                                            </h3>
                                            <div className="space-y-4">
                                                {clinicData.pending_updates.map((update) => (
                                                    <div
                                                        key={update.update_id}
                                                        className="bg-[#f9f9f9] border border-[#dae8dd] rounded-lg p-4"
                                                    >
                                                        <div className="mb-3">
                                                            <p className="text-sm text-[#666]">Update Description</p>
                                                            <p className="font-semibold text-[#333]">
                                                                {update.update_desc}
                                                            </p>
                                                        </div>
                                                        <div className="mb-3">
                                                            <p className="text-sm text-[#666]">Created Date</p>
                                                            <p className="font-semibold text-[#333]">
                                                                {formatDate(update.update_created_at)}
                                                            </p>
                                                        </div>
                                                        <div className="flex gap-3 justify-end">
                                                            <button
                                                                onClick={() => handleRejectUpdate(update.update_id)}
                                                                disabled={rejectingUpdateId === update.update_id}
                                                                className="px-4 py-2 bg-[#8A1B1B] text-white rounded-lg hover:bg-[#6d1515] transition disabled:opacity-50 font-semibold"
                                                            >
                                                                {rejectingUpdateId === update.update_id ? "Rejecting..." : "Reject"}
                                                            </button>
                                                            <button
                                                                onClick={() => handleApproveUpdate(update.update_id)}
                                                                disabled={approvingUpdateId === update.update_id}
                                                                className="px-4 py-2 bg-[#2d5016] text-white rounded-lg hover:bg-[#1f3510] transition disabled:opacity-50 font-semibold"
                                                            >
                                                                {approvingUpdateId === update.update_id ? "Approving..." : "Approve"}
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Action Buttons */}
                                {clinicData && clinicData.clinic_status !== "deactivated" && (
                                    <div className="mt-6 pt-4 border-t border-[#dae8dd] flex justify-end gap-3">
                                        <button
                                            onClick={() => setShowDeactivateModal(true)}
                                            disabled={isUpdating}
                                            className="px-6 py-2 bg-[#8A1B1B] text-white rounded-lg hover:bg-[#6d1515] transition disabled:opacity-50 font-semibold"
                                        >
                                            {isUpdating ? "Deactivating..." : "Deactivate Clinic"}
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>

            {/* Deactivate Confirmation Modal */}
            <DeactivateConfirmModal
                isOpen={showDeactivateModal}
                onClose={() => setShowDeactivateModal(false)}
                onConfirm={handleDeactivate}
                isLoading={isUpdating}
                itemName={clinicData?.clinic_name}
                itemType="Clinic"
            />
        </>
    );
}

export default AdminClinicDetail;
