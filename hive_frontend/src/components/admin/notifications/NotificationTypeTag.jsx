import { DS } from "../../../styles/adminDesignSystem.js";

export const TYPE_GROUP_MAP = {
    clinic_registration:     "Clinic",
    clinic_user_approved:    "Clinic",
    clinic_user_disapproved: "Clinic",
    clinic_user_verified:    "Clinic",
    flagged_content:         "Community",
    user_disabled:           "Community",
    user_enabled:            "Community",
    report_generated:        "Report",
    data_request:            "Data Request",
    feedback_submitted:      "Feedback",
    ai_processing_completed: "System",
    ai_processing_failed:    "System",
};

function NotificationTypeTag({ notifType }) {
    const group = TYPE_GROUP_MAP[notifType] || "System";
    return (
        <span className={DS.notifTag[group] || DS.notifTag.System}>
            {group}
        </span>
    );
}

export default NotificationTypeTag;