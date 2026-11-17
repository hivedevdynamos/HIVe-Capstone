import { useState, useEffect } from "react";
import { Mail, Phone, MapPin, Calendar, User, Clock, IdCard, ShieldAlert } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import ConfirmModal from "../shared/ConfirmModal.jsx";
import userManagementService from "../../../services/admin/userManagementService.js";
import {
    DS, USER_STATUS_DISPLAY, formatDate
} from "../../../styles/adminDesignSystem.js";

// ── Small presentational helpers ──────────────────────────────────────────────

function Section({ icon: Icon, title, children }) {
    return (
        <section className="rounded-xl border border-line bg-surface/60 p-4 sm:p-5">
            <div className="flex items-center gap-2.5 mb-4">
                <span className="w-8 h-8 rounded-lg bg-tint text-brand flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                </span>
                <h3 className="text-sm font-bold uppercase tracking-wide text-brand">{title}</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{children}</div>
        </section>
    );
}

function Field({ icon: Icon, label, value }) {
    return (
        <div className="flex items-start gap-3 rounded-lg bg-white border border-line px-3.5 py-3">
            <Icon className="w-4 h-4 mt-0.5 text-brand shrink-0" />
            <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">{label}</p>
                <p className="text-sm font-semibold text-ink break-words">{value}</p>
            </div>
        </div>
    );
}

function DetailSkeleton() {
    return (
        <div className={`${DS.cardPadded} animate-pulse space-y-5`} aria-busy="true">
            <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-full bg-tint" />
                <div className="space-y-2 flex-1">
                    <div className="h-5 w-48 rounded bg-tint" />
                    <div className="h-3 w-28 rounded bg-tint" />
                </div>
            </div>
            <div className="h-32 rounded-xl bg-tint/60" />
            <div className="h-24 rounded-xl bg-tint/60" />
        </div>
    );
}

// ── Component ─────────────────────────────────────────────────────────────────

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

    if (isLoading) return <DetailSkeleton />;

    if (error) return (
        <div className={`${DS.cardPadded} text-center py-10`}>
            <p className="text-sm text-red-600 mb-4">{error}</p>
            <button onClick={fetchUserDetail} className={`${DS.btnPrimary} mx-auto`}>Retry</button>
        </div>
    );

    if (!userData) return null;

    const personalFields = [
        { label: "First Name",    value: userData.fname,                         icon: User },
        { label: "Middle Name",   value: userData.mname,                         icon: User },
        { label: "Last Name",     value: userData.lname,                         icon: User },
        { label: "Date of Birth", value: userData.dob && formatDate(userData.dob), icon: Calendar },
        { label: "Sex",           value: userData.sex,                           icon: User },
    ].filter((f) => f.value);

    const contactFields = [
        { label: "Email",   value: userData.email,      icon: Mail },
        { label: "Phone",   value: userData.contact_no, icon: Phone },
        { label: "Address", value: userData.address,    icon: MapPin },
    ].filter((f) => f.value);

    const timelineFields = [
        { label: "Date Joined", value: formatDate(userData.date_joined, true), icon: Calendar },
        { label: "Last Login",  value: formatDate(userData.last_login, true),  icon: Clock },
    ].filter((f) => f.value !== "—");

    const hasPendingAppeal = userData.status === "disabled" && userData.pending_appeal_id;

    return (
        <>
            <div className="bg-white rounded-xl border border-line shadow-sm overflow-hidden">

                {/* Profile header */}
                <div className="bg-tint/50 border-b border-line px-5 sm:px-6 py-5">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                        <div className={`${DS.profileAvatar} ring-4 ring-white shadow-sm`}>
                            {userData.profile_pic ? (
                                <img
                                    src={userData.profile_pic}
                                    alt="Profile"
                                    className="w-full h-full rounded-full object-cover"
                                />
                            ) : (
                                <User className="w-10 h-10 text-brand" />
                            )}
                        </div>

                        <div className="flex-1 min-w-0">
                            <h2 className="text-xl font-bold text-ink break-words">
                                {userData.full_name || userData.username}
                            </h2>
                            <p className="text-sm text-ink-muted mt-0.5">@{userData.username}</p>
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                                <span className={DS.userStatus[userData.status] || DS.userStatus.disabled}>
                                    {USER_STATUS_DISPLAY[userData.status] || userData.status}
                                </span>
                            </div>
                        </div>

                        <span className={`${DS.roleBadgePrimary} order-first sm:order-last self-start sm:self-center whitespace-nowrap`}>
                            Community User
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
                        <Section icon={IdCard} title="Personal Information">
                            {personalFields.map((f) => <Field key={f.label} {...f} />)}
                        </Section>
                    )}

                    {contactFields.length > 0 && (
                        <Section icon={Mail} title="Contact Information">
                            {contactFields.map((f) => <Field key={f.label} {...f} />)}
                        </Section>
                    )}

                    {timelineFields.length > 0 && (
                        <Section icon={Clock} title="Account Timeline">
                            {timelineFields.map((f) => <Field key={f.label} {...f} />)}
                        </Section>
                    )}
                </div>

                {/* Action bar */}
                {(userData.status === "active" || userData.status === "disabled") && (
                    <div className="border-t border-line bg-surface px-4 sm:px-6 py-4
                        flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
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
                    </div>
                )}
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