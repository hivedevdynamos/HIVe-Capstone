import { DS, formatDate } from "../../../styles/adminDesignSystem.js";

function ActivityItem({ log, index, startIndex, showId = false }) {
    const {
        log_actor_name,
        log_actor_avatar,
        log_action,
        log_action_display,
        log_description,
        log_details,
        log_created_at,
    } = log;

    return (
        <tr className={index % 2 === 0 ? DS.tableRowEven : DS.tableRowOdd}>
            {showId && (
                <td className={DS.tableCell}>
                    {startIndex + index + 1}
                </td>
            )}
            {/* Actor with avatar */}
            <td className={DS.tableCell}>
                <div className="flex items-center gap-2">
                    <div className="h-7 w-7 flex-shrink-0 rounded-full bg-[#F7DCDC] overflow-hidden flex items-center justify-center">
                        {log_actor_avatar ? (
                            <img
                                src={log_actor_avatar}
                                alt={log_actor_name}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <span className="text-xs font-bold text-[#8A1B1B]">
                                {log_actor_name?.[0] || "S"}
                            </span>
                        )}
                    </div>
                    <span className="font-medium text-sm text-[#333]">
                        {log_actor_name}
                    </span>
                </div>
            </td>
            {/* Action badge */}
            <td className={DS.tableCell}>
                <span className={DS.activityAction[log_action] || DS.activityAction.update}>
                    {log_action_display}
                </span>
            </td>
            {/* Description + details sub-line */}
            <td className={DS.tableCell}>
                <p>{log_description}</p>
                {log_details && (
                    <p className="mt-0.5 text-xs text-[#999]">
                        {[
                            log_details.entity_type
                                ? `${log_details.entity_type.charAt(0).toUpperCase() + log_details.entity_type.slice(1)} user`
                                : null,
                            log_details.reason,
                            log_details.email_sent !== undefined
                                ? `Email ${log_details.email_sent ? "sent" : "not sent"}`
                                : null,
                        ].filter(Boolean).join(" · ")}
                    </p>
                )}
            </td>
            {/* Timestamp */}
            <td className={`${DS.tableCellMuted} whitespace-nowrap`}>
                {formatDate(log_created_at, true)}
            </td>
        </tr>
    );
}

export default ActivityItem;