function ActivityItem({ log, showId = false }) {
    const {
        log_id,
        log_actor_name,
        log_action,
        log_description,
        log_created_at,
    } = log;

    const ACTION_COLORS = {
        add:        "bg-[#dcfce7] text-[#166534]",
        update:     "bg-[#dbeafe] text-[#1e40af]",
        delete:     "bg-[#fee2e2] text-[#991b1b]",
        activate:   "bg-[#d1fae5] text-[#065f46]",
        deactivate: "bg-[#fef3c7] text-[#92400e]",
        export:     "bg-[#f3e8ff] text-[#6b21a8]",
    };

    const actionColor = ACTION_COLORS[log_action] || "bg-[#f1f5f9] text-[#475569]";

    const formattedDate = new Date(log_created_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });

    return (
        <tr className="border-t border-[#ead8d8] bg-[#E8F5E9]/50 odd:bg-white hover:bg-[#E8F5E9]/70 transition">
            {showId && (
                <td className="px-4 py-3 text-[#333] text-sm">{log_id}</td>
            )}
            <td className="px-4 py-3 text-[#333] text-sm font-medium">
                {log_actor_name}
            </td>
            <td className="px-4 py-3">
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${actionColor}`}>
                    {log_action.charAt(0).toUpperCase() + log_action.slice(1)}
                </span>
            </td>
            <td className="px-4 py-3 text-[#333] text-sm">
                {log_description}
            </td>
            <td className="px-4 py-3 text-[#666] text-sm whitespace-nowrap">
                {formattedDate}
            </td>
        </tr>
    );
}

export default ActivityItem;