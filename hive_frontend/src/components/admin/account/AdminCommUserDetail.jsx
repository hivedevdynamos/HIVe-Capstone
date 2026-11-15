import { useState, useEffect } from "react";
import { Mail, Phone, MapPin, Calendar, User } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import ConfirmModal from "../shared/ConfirmModal.jsx";
import userManagementService from "../../../services/admin/userManagementService.js";
import {
    DS, USER_STATUS_DISPLAY, formatDate
} from "../../../styles/adminDesignSystem.js";

function AdminCommUserDetail({ userId, onBack }) {
    const [userData, setUserData]         = useState(null);
    const [isLoading, setIsLoading]       = useState(false);
    const [error, setError]               = useState(null);
    const [showDisableModal, setShowDisableModal] = useState(false);
    const [isUpdating, setIsUpdating]     = useState(false);
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    useEffect(() => {
        if (userId) fetchUserDetail();
    }, [userId]);

    const fetchUserDetail = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const res = await userManagementService.getUserDetail(userId, "community");
            setUserData(res.data);
        } catch (err) {
            setError("Failed to load user details.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleDisable = async () => {
        setIsUpdating(true);
        try {
            await userManagementService.disableUser(userId, "community");
            setShowDisableModal(false);
            await fetchUserDetail();
            queryClient.invalidateQueries({ queryKey: ["communityUsers"] });
        } catch {
            setError("Failed to disable user.");
        } finally {
            setIsUpdating(false);
        }
    };

    const handleEnable = async () => {
        setIsUpdating(true);
        try {
            await userManagementService.enableUser(userId, "community");
            await fetchUserDetail();
            queryClient.invalidateQueries({ queryKey: ["communityUsers"] });
            queryClient.invalidateQueries({ queryKey: ["submissionsList"] });
        } catch {
            setError("Failed to enable user.");
        } finally {
            setIsUpdating(false);
        }
    };

    if (isLoading) return (
        <p className={DS.tableLoading}>Loading user details...</p>
    );

    if (error) return (
        <div className={DS.cardPadded}>
            <p className="text-sm text-red-500 mb-3">{error}</p>
            <button onClick={fetchUserDetail} className={DS.btnPrimary}>Retry</button>
        </div>
    );

    if (!userData) return null;

    return (
        <>
            <div className={DS.cardPadded}>
                {/* Role badge row */}
                <div className="flex items-center justify-end mb-4">
                    <span className={DS.roleBadgePrimary}>Community User</span>
                </div>

                {/* Profile header */}
                <div className={`flex items-start gap-4 pt-5 pb-5 ${DS.divider}`}>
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
                    <h3 className={`${DS.sectionHeader} text-[#8A1B1B] mb-3`}>
                        Personal Information
                    </h3>
                    <div className={DS.infoGrid}>
                        {[
                            { label: "First Name",  value: userData.fname,  icon: User },
                            { label: "Last Name",   value: userData.lname,  icon: User },
                            { label: "Middle Name", value: userData.mname,  icon: User },
                            { label: "Date of Birth", value: userData.dob,  icon: Calendar },
                            { label: "Sex",         value: userData.sex,    icon: User },
                        ].filter((f) => f.value).map(({ label, value, icon: Icon }) => (
                            <div key={label} className={DS.infoItem}>
                                <Icon className={`${DS.infoIcon} text-[#8A1B1B]`} />
                                <div className="min-w-0">
                                    <p className={DS.infoLabel}>{label}</p>
                                    <p className={DS.infoValue}>{value}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Contact Information */}
                <div className={`py-5 ${DS.divider}`}>
                    <h3 className={`${DS.sectionHeader} text-[#8A1B1B] mb-3`}>
                        Contact Information
                    </h3>
                    <div className={DS.infoGrid}>
                        {[
                            { label: "Email",   value: userData.email,      icon: Mail },
                            { label: "Phone",   value: userData.contact_no, icon: Phone },
                            { label: "Address", value: userData.address,    icon: MapPin },
                        ].filter((f) => f.value).map(({ label, value, icon: Icon }) => (
                            <div key={label} className={DS.infoItem}>
                                <Icon className={`${DS.infoIcon} text-[#8A1B1B]`} />
                                <div className="min-w-0">
                                    <p className={DS.infoLabel}>{label}</p>
                                    <p className={DS.infoValue}>{value}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Account Timeline */}
                <div className={`py-5 ${DS.divider}`}>
                    <h3 className={`${DS.sectionHeader} text-[#8A1B1B] mb-3`}>
                        Account Timeline
                    </h3>
                    <div className={DS.infoGrid}>
                        {[
                            { label: "Date Joined", value: formatDate(userData.date_joined, true) },
                            { label: "Last Login",  value: formatDate(userData.last_login, true) },
                        ].filter((f) => f.value !== "—").map(({ label, value }) => (
                            <div key={label} className={DS.infoItem}>
                                <Calendar className={`${DS.infoIcon} text-[#8A1B1B]`} />
                                <div className="min-w-0">
                                    <p className={DS.infoLabel}>{label}</p>
                                    <p className={DS.infoValue}>{value}</p>
                                </div>
                            </div>
                        ))}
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

                {/* Action Buttons */}
                <div className="pt-4 flex justify-end gap-3">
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
                </div>
            </div>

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
        </>
    );
}

export default AdminCommUserDetail;