import { DS } from "../../../styles/adminDesignSystem.js";

export const TYPE_GROUP_MAP = {
    clinic_registration:     "Clinic",
    clinic_user_approved:    "Clinic",
    clinic_user_disapproved: "Clinic",
    clinic_user_verified:    "Clinic",
    clinic_update_approved:  "Clinic",   // new
    clinic_update_rejected:  "Clinic",   // new
    clinic_deactivated:      "Clinic",   // new
    clinic_reactivated:      "Clinic",   // new
    flagged_content:         "Community",
    user_disabled:           "Community",
    user_enabled:            "Community",
    report_generated:        "Report",
    data_request:            "Data Request",
    feedback_submitted:      "Feedback",
    ai_processing_completed: "System",
    ai_processing_failed:    "System",
    doh_data_added:          "Public Data",
    doh_data_updated:        "Public Data",
    doh_data_archived:       "Public Data",
    doh_data_reactivated:    "Public Data",
    report_exported:     "Report",
    flagged_content:       "Community",
    data_request:          "Data Request",
    feedback_submitted:    "Feedback",
    submission_updated:    "Submission",
    official_post_updated: "Official Post",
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