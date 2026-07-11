import NotificationTypeTag from "./NotificationTypeTag.jsx";

function NotificationItem({ notification, onMarkRead, showId = false }) {
    const {
        notif_id,
        notif_type,
        notif_message,
        notif_is_read,
        notif_actor_name,
        notif_created_at,
    } = notification;

    const formattedDate = new Date(notif_created_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });

    return (
        <tr
            className={`border-t border-[#ead8d8] transition hover:bg-[#E8F5E9]/70
                ${notif_is_read ? "bg-white" : "bg-[#E8F5E9]/50"}`}
        >
            {showId && (
                <td className="px-4 py-3 text-[#333] text-sm">{notif_id}</td>
            )}
            <td className="px-4 py-3">
                <NotificationTypeTag notifType={notif_type} />
            </td>
            <td className="px-4 py-3 text-[#333] text-sm">
                <div className="flex items-start gap-2">
                    {!notif_is_read && (
                        <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-[#8A1B1B]" />
                    )}
                    <div>
                        {notif_actor_name && (
                            <span className="font-semibold text-[#8A1B1B]">
                                {notif_actor_name}{" "}
                            </span>
                        )}
                        {notif_message}
                    </div>
                </div>
            </td>
            <td className="px-4 py-3 text-[#666] text-sm whitespace-nowrap">
                {formattedDate}
            </td>
            {onMarkRead && !notif_is_read && (
                <td className="px-4 py-3">
                    <button
                        onClick={() => onMarkRead(notif_id)}
                        className="text-xs text-[#8A1B1B] underline hover:text-[#6d1515] transition"
                    >
                        Mark read
                    </button>
                </td>
            )}
        </tr>
    );
}

export default NotificationItem;