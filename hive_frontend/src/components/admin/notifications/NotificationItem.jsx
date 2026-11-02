import { useContext } from "react";
import { CheckCheck } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem.js";
import NotificationTypeTag from "./NotificationTypeTag.jsx";
import UserContext from "../../../UserContext.jsx";
import { getActor } from "../../../utils/notifNavigation.js";

function NotificationItem({ notification, index, startIndex, onMarkRead, onNavigate, showId = false }) {
    const { user } = useContext(UserContext);
    const isSuperuser = Boolean(user?.is_superuser) &&
    (!user?.roles || user.roles.length === 0);

    const {
        notif_id,
        notif_type,
        notif_message,
        notif_is_read,
        notif_link,
        notif_created_at,
    } = notification;

    const clickable = Boolean(notif_link);
    const actor     = getActor(notification);

    return (
        <tr
            onClick={() => onNavigate?.(notification)}
            className={`border-t border-[#ead8d8] transition
                ${notif_is_read
                    ? "bg-white hover:bg-[#FFF9F9]"
                    : "bg-[#F7DCDC]/60 hover:bg-[#F7DCDC]"}
                ${clickable ? "cursor-pointer" : ""}`}
        >
            {showId && (
                <td className={DS.tableCell}>{startIndex + index + 1}</td>
            )}
            <td className={DS.tableCell}>
                <NotificationTypeTag notifType={notif_type} />
            </td>
            <td className={DS.tableCell}>
                <div className="flex items-start gap-2">
                    {!notif_is_read && (
                        <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-[#8A1B1B]" />
                    )}
                    <span className="text-[#333]">{notif_message}</span>
                </div>
            </td>
            <td className={DS.tableCell}>
                {actor ? (
                    <span className="font-medium text-[#8A1B1B]">
                        {actor.role && `${actor.role} `}{actor.name}
                    </span>
                ) : (
                    <span className="text-[#999] italic">System</span>
                )}
            </td>
            <td className={`${DS.tableCellMuted} whitespace-nowrap`}>
                {formatDate(notif_created_at, true)}
            </td>
            {/* Hide mark read column for superuser */}
            {onMarkRead && (
                <td className={DS.tableCell}>
                    {!notif_is_read && !isSuperuser && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation(); // don't trigger row navigation
                                onMarkRead(notif_id);
                            }}
                            className="flex-shrink-0 rounded-md p-1.5 text-[#8A1B1B] hover:bg-[#F7DCDC] transition"
                            title="Mark as read"
                        >
                            <CheckCheck className="h-4 w-4" />
                        </button>
                    )}
                </td>
            )}
        </tr>
    );
}

export default NotificationItem;