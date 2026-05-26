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
            <div className="h-full bg-[#FFF9F9] p-4 md:p-6">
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
                        <h1 className="text-3xl font-bold text-[#8A1B1B]">Community User Details</h1>
                        <div className="w-24"></div>
                    </div>

                    {/* Content */}
                    <div className="bg-white rounded-lg overflow-hidden shadow-md border border-[#ead8d8]">
                        {isLoading ? (
                            <div className="p-12 flex items-center justify-center h-64">
                                <p className="text-[#666] text-lg">Loading user details...</p>
                            </div>
                        ) : error ? (
                            <div className="p-12">
                                <p className="text-red-600 text-lg mb-4">{error}</p>
                                <button
                                    onClick={fetchUserDetail}
                                    className="px-4 py-2 bg-[#8A1B1B] text-white rounded-lg hover:bg-[#6d1515] transition"
                                >
                                    Retry
                                </button>
                            </div>
                        ) : userData ? (
                            <div className="p-8">
                                <div className="space-y-8">
                                    {/* Profile Header */}
                                    <div className="flex items-start gap-6 pb-8 border-b border-[#ead8d8]">
                                        <div className="w-32 h-32 rounded-full bg-[#f3d3d3] flex items-center justify-center flex-shrink-0">
                                            {userData.profile_pic ? (
                                                <img
                                                    src={userData.profile_pic}
                                                    alt="Profile"
                                                    className="w-full h-full rounded-full object-cover"
                                                />
                                            ) : (
                                                <User className="w-16 h-16 text-[#8A1B1B]" />
                                            )}
                                        </div>
                                        <div className="flex-1">
                                            <h2 className="text-4xl font-bold text-[#333]">
                                                {userData.full_name || userData.username}
                                            </h2>
                                            <p className="text-lg text-[#666] mt-2">
                                                @{userData.username}
                                            </p>
                                            <span
                                                className={`inline-block mt-3 px-4 py-2 rounded-full text-sm font-semibold ${STATUS_COLORS[userData.status] || "bg-gray-200 text-gray-800"
                                                    }`}
                                            >
                                                {STATUS_DISPLAY[userData.status] || userData.status}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Personal Information */}
                                    <div>
                                        <h3 className="font-semibold text-[#8A1B1B] mb-4 text-2xl">
                                            Personal Information
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            {userData.fname && (
                                                <div className="flex items-start gap-3">
                                                    <User className="w-6 h-6 text-[#8A1B1B] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">First Name</p>
                                                        <p className="font-semibold text-[#333] text-lg">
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
                                                        <p className="font-semibold text-[#333] text-lg">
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
                                                        <p className="font-semibold text-[#333] text-lg">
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
                                                        <p className="font-semibold text-[#333] text-lg">{userData.dob}</p>
                                                    </div>
                                                </div>
                                            )}
                                            {userData.sex && (
                                                <div className="flex items-start gap-3">
                                                    <User className="w-6 h-6 text-[#8A1B1B] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">Sex</p>
                                                        <p className="font-semibold text-[#333] text-lg">
                                                            {userData.sex}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Contact Information */}
                                    <div>
                                        <h3 className="font-semibold text-[#8A1B1B] mb-4 text-2xl">
                                            Contact Information
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            {userData.email && (
                                                <div className="flex items-start gap-3">
                                                    <Mail className="w-6 h-6 text-[#8A1B1B] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">Email</p>
                                                        <p className="font-semibold text-[#333] text-lg">{userData.email}</p>
                                                    </div>
                                                </div>
                                            )}
                                            {userData.contact_no && (
                                                <div className="flex items-start gap-3">
                                                    <Phone className="w-6 h-6 text-[#8A1B1B] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">Phone Number</p>
                                                        <p className="font-semibold text-[#333] text-lg">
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
                                                        <p className="font-semibold text-[#333] text-lg">
                                                            {userData.address}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Account Timeline */}
                                    <div className="pt-8 border-t border-[#ead8d8]">
                                        <h3 className="font-semibold text-[#8A1B1B] mb-4 text-2xl">
                                            Account Timeline
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            {userData.date_joined && (
                                                <div className="flex items-start gap-3">
                                                    <Calendar className="w-6 h-6 text-[#8A1B1B] mt-1 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm text-[#666]">Date Joined</p>
                                                        <p className="font-semibold text-[#333] text-lg">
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
                                                        <p className="font-semibold text-[#333] text-lg">
                                                            {formatDate(userData.last_login)}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : null}

                        {/* Footer / Action Buttons */}
                        {userData && (
                            <div className="bg-[#FFF9F9] px-8 py-6 border-t border-[#ead8d8] flex justify-between items-center gap-4">
                                <button
                                    onClick={onBack}
                                    className="px-6 py-2 rounded-lg border border-[#ead8d8] text-[#8A1B1B] hover:bg-[#f3d3d3] transition font-semibold"
                                >
                                    Back to List
                                </button>
                                <div className="flex gap-3">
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
                            </div>
                        )}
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
