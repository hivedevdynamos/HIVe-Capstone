import React, { useState } from "react";
import { ArrowLeft, Mail, Phone, MapPin, Calendar, User } from "lucide-react";
import communityUserService from "../../services/admin/communityUserService.js";
import { useQueryClient } from "@tanstack/react-query";
import DisableConfirmModal from "./DisableConfirmModal.jsx";

const STATUS_COLORS = {
    active: "bg-[#2d5016] text-white",
    pending: "bg-[#9d5d1a] text-white",
    suspended: "bg-[#8A1B1B] text-white",
    disabled: "bg-[#555555] text-white",
    deactivated: "bg-[#333333] text-white",
};

const STATUS_DISPLAY = {
    active: "Active",
    pending: "Pending",
    suspended: "Suspended",
    disabled: "Disabled",
    deactivated: "Deactivated",
};

function AdminCommUserDetail({ userId, onBack }) {
    const [userData, setUserData] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [showDisableModal, setShowDisableModal] = useState(false);
    const [isUpdating, setIsUpdating] = useState(false);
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
            const response = await communityUserService.getCommunityUserDetail(userId);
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
            await communityUserService.disableCommunityUser(userId);
            setShowDisableModal(false);
            // Refresh the user data
            await fetchUserDetail();
            // Invalidate the community users list query
            queryClient.invalidateQueries({ queryKey: ["communityUsers"] });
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
            await communityUserService.enableCommunityUser(userId);
            // Refresh the user data
            await fetchUserDetail();
            // Invalidate the community users list query
            queryClient.invalidateQueries({ queryKey: ["communityUsers"] });
        } catch (err) {
            console.error("Error enabling user:", err);
            setError("Failed to enable user");
        } finally {
            setIsUpdating(false);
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
            {/* <div className="h-full bg-[#FFF9F9] p-4 md:p-6 pb-32"> */}
            <div className="min-h-full bg-[#FFF9F9] p-4 md:p-6">
                <div className="max-w-7xl mx-auto">
                    {/* Header with Back Button */}
                    <div className="mb-6 flex items-center justify-between">
                        <button
                            onClick={onBack}
                            className="flex items-center gap-2 bg-[#317C40] hover:bg-[#265a32] text-white px-4 py-2 rounded-lg font-semibold transition"
                        >
                            <ArrowLeft className="w-5 h-5" />
                            Back
                        </button>
                        <h1 className="text-lg font-semibold text-white bg-[#8A1B1B] px-6 py-2 rounded-full">Community User</h1>
                    </div>

                    {/* Content */}
                    {/* <div className="bg-white rounded-lg overflow-hidden shadow-md border border-[#ead8d8] mb-6"> */}
                    <div className="bg-white rounded-lg shadow-md border border-[#ead8d8] mb-6">
                        {isLoading ? (
                            <div className="p-6 flex items-center justify-center h-48">
                                <p className="text-[#666]">Loading user details...</p>
                            </div>
                        ) : error ? (
                            <div className="p-6">
                                <p className="text-red-600 mb-4">{error}</p>
                                <button
                                    onClick={fetchUserDetail}
                                    className="px-4 py-2 bg-[#8A1B1B] text-white rounded-lg hover:bg-[#6d1515] transition"
                                >
                                    Retry
                                </button>
                            </div>
                        ) : userData ? (
                            <div className="p-6">
                                <div className="space-y-6">
                                    {/* Profile Header */}
                                    <div className="flex items-start gap-4 pb-6 border-b border-[#ead8d8]">
                                        <div className="w-24 h-24 rounded-full bg-[#f3d3d3] flex items-center justify-center flex-shrink-0">
                                            {userData.profile_pic ? (
                                                <img
                                                    src={userData.profile_pic}
                                                    alt="Profile"
                                                    className="w-full h-full rounded-full object-cover"
                                                />
                                            ) : (
                                                <User className="w-12 h-12 text-[#8A1B1B]" />
                                            )}
                                        </div>
                                        <div className="flex-1">
                                            <h2 className="text-2xl font-bold text-[#333]">
                                                {userData.full_name || userData.username}
                                            </h2>
                                            <p className="text-sm text-[#666] mt-1">
                                                @{userData.username}
                                            </p>
                                            <span
                                                className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[userData.status] || "bg-gray-200 text-gray-800"
                                                    }`}
                                            >
                                                {STATUS_DISPLAY[userData.status] || userData.status}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Personal Information */}
                                    <div>
                                        <h3 className="font-semibold text-[#8A1B1B] mb-3 text-lg">
                                            Personal Information
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {userData.fname && (
                                                <div className="flex items-start gap-3">
                                                    <User className="w-6 h-6 text-[#8A1B1B] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">First Name</p>
                                                        <p className="font-semibold text-[#333]">
                                                            {userData.fname}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                            {userData.mname && (
                                                <div className="flex items-start gap-3">
                                                    <User className="w-6 h-6 text-[#8A1B1B] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">Middle Name</p>
                                                        <p className="font-semibold text-[#333]">
                                                            {userData.mname}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                            {userData.lname && (
                                                <div className="flex items-start gap-3">
                                                    <User className="w-6 h-6 text-[#8A1B1B] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">Last Name</p>
                                                        <p className="font-semibold text-[#333]">
                                                            {userData.lname}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                            {userData.dob && (
                                                <div className="flex items-start gap-3">
                                                    <Calendar className="w-6 h-6 text-[#8A1B1B] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">Date of Birth</p>
                                                        <p className="font-semibold text-[#333]">{userData.dob}</p>
                                                    </div>
                                                </div>
                                            )}
                                            {userData.sex && (
                                                <div className="flex items-start gap-3">
                                                    <User className="w-6 h-6 text-[#8A1B1B] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">Sex</p>
                                                        <p className="font-semibold text-[#333]">
                                                            {userData.sex}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Contact Information */}
                                    <div>
                                        <h3 className="font-semibold text-[#8A1B1B] mb-3 text-lg">
                                            Contact Information
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {userData.email && (
                                                <div className="flex items-start gap-3">
                                                    <Mail className="w-6 h-6 text-[#8A1B1B] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">Email</p>
                                                        <p className="font-semibold text-[#333]">{userData.email}</p>
                                                    </div>
                                                </div>
                                            )}
                                            {userData.contact_no && (
                                                <div className="flex items-start gap-3">
                                                    <Phone className="w-6 h-6 text-[#8A1B1B] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">Phone Number</p>
                                                        <p className="font-semibold text-[#333]">
                                                            {userData.contact_no}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                            {userData.address && (
                                                <div className="flex items-start gap-3">
                                                    <MapPin className="w-6 h-6 text-[#8A1B1B] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">Address</p>
                                                        <p className="font-semibold text-[#333]">
                                                            {userData.address}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Account Timeline */}
                                    <div className="pt-6 border-t border-[#ead8d8]">
                                        <h3 className="font-semibold text-[#8A1B1B] mb-3 text-lg">
                                            Account Timeline
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {userData.date_joined && (
                                                <div className="flex items-start gap-3">
                                                    <Calendar className="w-6 h-6 text-[#8A1B1B] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">Date Joined</p>
                                                        <p className="font-semibold text-[#333]">
                                                            {formatDate(userData.date_joined)}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                            {userData.last_login && (
                                                <div className="flex items-start gap-3">
                                                    <Calendar className="w-6 h-6 text-[#8A1B1B] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">Last Login</p>
                                                        <p className="font-semibold text-[#333]">
                                                            {formatDate(userData.last_login)}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                {/* Action Buttons */}
                                {userData && (
                                    <div className="mt-6 pt-4 border-t border-[#ead8d8] flex justify-end gap-3">
                                        {userData.status === "active" ? (
                                            <button
                                                onClick={() => setShowDisableModal(true)}
                                                disabled={isUpdating}
                                                className="px-6 py-2 bg-[#8A1B1B] text-white rounded-lg hover:bg-[#6d1515] transition disabled:opacity-50 font-semibold"
                                            >
                                                {isUpdating ? "Disabling..." : "Disable"}
                                            </button>
                                        ) : userData.status === "disabled" ? (
                                            <button
                                                onClick={handleEnable}
                                                disabled={isUpdating}
                                                className="px-6 py-2 bg-[#2d5016] text-white rounded-lg hover:bg-[#1f3510] transition disabled:opacity-50 font-semibold"
                                            >
                                                {isUpdating ? "Enabling..." : "Enable"}
                                            </button>
                                        ) : null}
                                    </div>
                                )}
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>

            {/* Disable Confirmation Modal */}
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

export default AdminCommUserDetail;
