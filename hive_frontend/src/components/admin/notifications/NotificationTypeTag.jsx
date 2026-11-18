import { DS } from "../../../styles/adminDesignSystem.js";

export const TYPE_GROUP_MAP = {
    // Clinic
    clinic_registration:      "Clinic",
    clinic_user_approved:     "Clinic",
    clinic_user_disapproved:  "Clinic",
    clinic_user_verified:     "Clinic",
    clinic_update_approved:   "Clinic",
    clinic_update_rejected:   "Clinic",
    clinic_deactivated:       "Clinic",
    clinic_reactivated:       "Clinic",
    clinic_service_submitted: "Clinic",
    clinic_service_approved:  "Clinic",
    clinic_service_rejected:  "Clinic",

    // Community
    flagged_content:          "Community",
    user_disabled:            "Community",
    user_enabled:             "Community",
    community_post_created:  "Community",
    community_post_comment:  "Community",
    community_post_like:     "Community",
    community_comment_reply: "Community",
    community_comment_like:  "Community",

    // Public Data
    doh_data_added:           "Public Data",
    doh_data_updated:         "Public Data",
    doh_data_archived:        "Public Data",
    doh_data_reactivated:     "Public Data",

    // Reports / submissions / posts
    report_generated:         "Report",
    report_exported:          "Report",
    report_insight_edited:    "Report",
    data_request:             "Data Request",
    feedback_submitted:       "Feedback",
    submission_updated:       "Submission",
    official_post_updated:    "Official Post",
    appeal_submitted: "Submission",

    // System
    ai_processing_completed:  "System",
    ai_processing_failed:     "System",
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