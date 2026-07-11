// Type groupings for display
export const TYPE_GROUP_MAP = {
    clinic_registration:     "Clinic",
    clinic_user_approved:    "Clinic",
    clinic_user_disapproved: "Clinic",
    flagged_content:         "Community",
    user_disabled:           "Community",
    user_enabled:            "Community",
    report_generated:        "Report",
    data_request:            "Data Request",
    feedback_submitted:      "Feedback",
    ai_processing_completed: "System",
    ai_processing_failed:    "System",
};

const TAG_COLORS = {
    Clinic:       "bg-[#dbeafe] text-[#1e40af]",
    Community:    "bg-[#fef9c3] text-[#854d0e]",
    Report:       "bg-[#dcfce7] text-[#166534]",
    "Data Request": "bg-[#f3e8ff] text-[#6b21a8]",
    Feedback:     "bg-[#ffe4e6] text-[#9f1239]",
    System:       "bg-[#f1f5f9] text-[#475569]",
};

function NotificationTypeTag({ notifType }) {
    const group = TYPE_GROUP_MAP[notifType] || "System";
    const colorClass = TAG_COLORS[group] || TAG_COLORS.System;

    return (
        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${colorClass}`}>
            {group}
        </span>
    );
}

export default NotificationTypeTag;