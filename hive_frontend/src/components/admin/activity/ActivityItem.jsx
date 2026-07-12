import { DS, formatDate } from "../../../styles/adminDesignSystem.js";

function ActivityItem({ log, showId = false }) {
    const { log_id, log_actor_name, log_action, log_description, log_created_at } = log;

    return (
        <tr className={DS.tableRowEven}>
            {showId && <td className={DS.tableCell}>{log_id}</td>}
            <td className={`${DS.tableCell} font-medium`}>{log_actor_name}</td>
            <td className={DS.tableCell}>
                <span className={DS.activityAction[log_action] || DS.activityAction.update}>
                    {log_action.charAt(0).toUpperCase() + log_action.slice(1)}
                </span>
            </td>
            <td className={DS.tableCell}>{log_description}</td>
            <td className={`${DS.tableCellMuted} whitespace-nowrap`}>
                {formatDate(log_created_at, true)}
            </td>
        </tr>
    );
}

export default ActivityItem;