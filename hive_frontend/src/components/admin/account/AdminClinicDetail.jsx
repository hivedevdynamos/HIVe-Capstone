import { useState, useEffect } from "react";
import { Phone, MapPin, Calendar, Building2, FileText } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
// import ConfirmModal from "../shared/ConfirmModal.jsx";
import userManagementService from "../../../services/admin/userManagementService.js";
import { DS, CLINIC_STATUS_DISPLAY, formatDate } from "../../../styles/adminDesignSystem.js";

const CLINIC_STATUS_COLORS = {
    pending:     "bg-[#9d5d1a] text-white px-3 py-1 rounded-full text-xs font-semibold",
    active:      "bg-[#2d5016] text-white px-3 py-1 rounded-full text-xs font-semibold",
    deactivated: "bg-[#333333] text-white px-3 py-1 rounded-full text-xs font-semibold",
};

function AdminClinicDetail({ clinicId, onBack }) {
    const [clinicData, setClinicData]         = useState(null);
    const [isLoading, setIsLoading]           = useState(false);
    const [error, setError]                   = useState(null);
    // const [showDeactivateModal, setShowDeactivateModal] = useState(false);
    // const [isUpdating, setIsUpdating]         = useState(false);
    const [approvingUpdateId, setApprovingUpdateId] = useState(null);
    const [rejectingUpdateId, setRejectingUpdateId] = useState(null);
    const queryClient = useQueryClient();

    useEffect(() => {
        if (clinicId) fetchClinicDetail();
    }, [clinicId]);

    const fetchClinicDetail = async () => {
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
    };

    // const handleDeactivate = async () => {
    //     setIsUpdating(true);
    //     try {
    //         await userManagementService.deactivateClinic(clinicId);
    //         setShowDeactivateModal(false);
    //         await fetchClinicDetail();
    //         queryClient.invalidateQueries({ queryKey: ["clinics"] });
    //     } catch {
    //         setError("Failed to deactivate clinic.");
    //     } finally {
    //         setIsUpdating(false);
    //     }
    // };

    // const handleReactivate = async () => {
    //     setIsUpdating(true);
    //     try {
    //         await userManagementService.reactivateClinic(clinicId);
    //         await fetchClinicDetail();
    //         queryClient.invalidateQueries({ queryKey: ["clinics"] });
    //     } catch {
    //         setError("Failed to reactivate clinic.");
    //     } finally {
    //         setIsUpdating(false);
    //     }
    // };

    const handleApproveUpdate = async (updateId) => {
        setApprovingUpdateId(updateId);
        try {
            await userManagementService.approveClinicUpdate(updateId);
            await fetchClinicDetail();
            queryClient.invalidateQueries({ queryKey: ["clinics"] });
        } catch {
            setError("Failed to approve clinic update.");
        } finally {
            setApprovingUpdateId(null);
        }
    };

    const handleRejectUpdate = async (updateId) => {
        setRejectingUpdateId(updateId);
        try {
            await userManagementService.rejectClinicUpdate(updateId);
            await fetchClinicDetail();
            queryClient.invalidateQueries({ queryKey: ["clinics"] });
        } catch {
            setError("Failed to reject clinic update.");
        } finally {
            setRejectingUpdateId(null);
        }
    };

    if (isLoading) return (
        <p className={DS.tableLoading}>Loading clinic details...</p>
    );

    if (error) return (
        <div className={DS.cardClinic}>
            <p className="text-sm text-red-500 mb-3">{error}</p>
            <button onClick={fetchClinicDetail} className={DS.btnPrimary}>Retry</button>
        </div>
    );

    if (!clinicData) return null;

    return (
        <>
            <div className={DS.cardClinic}>
                {/* Role badge */}
                <div className="flex items-center justify-end mb-4">
                    <span className={DS.roleBadgeClinic}>Clinic Details</span>
                </div>

                {/* Clinic header */}
                <div className={`flex items-start gap-4 pb-5 ${DS.dividerClinic}`}>
                    <div className={DS.profileAvatarClinic}>
                        <Building2 className="w-10 h-10 text-[#2d5016]" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h2 className={DS.profileName}>{clinicData.clinic_name}</h2>
                        <p className={DS.profileUsername}>ID: {clinicData.clinic_id}</p>
                        <span className={CLINIC_STATUS_COLORS[clinicData.clinic_status] || CLINIC_STATUS_COLORS.pending}>
                            {CLINIC_STATUS_DISPLAY[clinicData.clinic_status] || clinicData.clinic_status}
                        </span>
                    </div>
                </div>

                {/* Clinic Owner */}
                <div className="py-5">
                    <h3 className={`${DS.sectionHeader} text-[#2d5016] mb-3`}>
                        Clinic Owner
                    </h3>
                    <div className={DS.infoGrid}>
                        {[
                            { label: "Owner Name",  value: clinicData.user_name,  icon: Building2 },
                            { label: "Owner Email", value: clinicData.user_email, icon: Phone },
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

                {/* Clinic Information */}
                <div className={`py-5 ${DS.dividerClinic}`}>
                    <h3 className={`${DS.sectionHeader} text-[#2d5016] mb-3`}>
                        Clinic Information
                    </h3>
                    <div className={DS.infoGrid}>
                        {[
                            { label: "Address",        value: clinicData.clinic_address,      icon: MapPin },
                            { label: "Contact Number", value: clinicData.clinic_contact_info, icon: Phone },
                        ].filter((f) => f.value).map(({ label, value, icon: Icon }) => (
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
                                <FileText className={`${DS.infoIcon} text-[#2d5016]`} />
                                <div className="min-w-0">
                                    <p className={DS.infoLabel}>Description</p>
                                    <p className="text-sm text-[#333]">{clinicData.clinic_desc}</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Timeline */}
                <div className={`py-5 ${DS.dividerClinic}`}>
                    <h3 className={`${DS.sectionHeader} text-[#2d5016] mb-3`}>
                        Timeline
                    </h3>
                    <div className={DS.infoGrid}>
                        {[
                            { label: "Created Date",     value: formatDate(clinicData.clinic_created_at, true) },
                            { label: "Deactivated Date", value: formatDate(clinicData.clinic_deactivated_at, true) },
                        ].filter((f) => f.value !== "—").map(({ label, value }) => (
                            <div key={label} className={DS.infoItem}>
                                <Calendar className={`${DS.infoIcon} text-[#2d5016]`} />
                                <div className="min-w-0">
                                    <p className={DS.infoLabel}>{label}</p>
                                    <p className={DS.infoValue}>{value}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Pending Updates */}
                {clinicData.has_pending_updates && clinicData.pending_updates?.length > 0 && (
                    <div className={`py-5 ${DS.dividerClinic}`}>
                        <h3 className={`${DS.sectionHeader} text-[#2d5016] mb-3`}>
                            Pending Updates ({clinicData.pending_updates.length})
                        </h3>
                        <div className="space-y-3">
                            {clinicData.pending_updates.map((update) => (
                                <div
                                    key={update.update_id}
                                    className="bg-[#f9f9f9] border border-[#dae8dd] rounded-lg p-4"
                                >
                                    <div className="mb-2">
                                        <p className={DS.infoLabel}>Description</p>
                                        <p className="text-sm font-semibold text-[#333]">
                                            {update.update_desc}
                                        </p>
                                    </div>
                                    <div className="mb-3">
                                        <p className={DS.infoLabel}>Submitted</p>
                                        <p className="text-sm font-semibold text-[#333]">
                                            {formatDate(update.update_created_at, true)}
                                        </p>
                                    </div>
                                    <div className="flex gap-2 justify-end">
                                        <button
                                            onClick={() => handleRejectUpdate(update.update_id)}
                                            disabled={rejectingUpdateId === update.update_id}
                                            className={DS.btnPrimary}
                                        >
                                            {rejectingUpdateId === update.update_id ? "Rejecting..." : "Reject"}
                                        </button>
                                        <button
                                            onClick={() => handleApproveUpdate(update.update_id)}
                                            disabled={approvingUpdateId === update.update_id}
                                            className={DS.btnClinic}
                                        >
                                            {approvingUpdateId === update.update_id ? "Approving..." : "Approve"}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Deactivate / Reactivate action */}
                {/* <div className="pt-4 flex justify-end">
                    {clinicData.clinic_status !== "deactivated" ? (
                        <button
                            onClick={() => setShowDeactivateModal(true)}
                            disabled={isUpdating}
                            className={DS.btnPrimary}
                        >
                            {isUpdating ? "Deactivating..." : "Deactivate Clinic"}
                        </button>
                    ) : (
                        <button
                            onClick={handleReactivate}
                            disabled={isUpdating}
                            className={DS.btnEnable}
                        >
                            {isUpdating ? "Reactivating..." : "Reactivate Clinic"}
                        </button>
                    )}
                </div> */}
            </div> 

            {/* <ConfirmModal
                isOpen={showDeactivateModal}
                onClose={() => setShowDeactivateModal(false)}
                onConfirm={handleDeactivate}
                isLoading={isUpdating}
                title="Deactivate this clinic?"
                description={[
                    "This action will deactivate the clinic.",
                    "Users will no longer be able to access it.",
                ]}
                note="You can reactivate the clinic at any time."
                itemLabel="Clinic"
                itemName={clinicData?.clinic_name}
                confirmLabel="Deactivate"
                loadingLabel="Deactivating..."
            /> */}

        </>
    );
}

export default AdminClinicDetail;