// Marks the notification as read (if allowed) and navigates to its link.
// `markRead` is null for superusers, who can't mark notifications as read.
export function goToNotif(navigate, notif, markRead) {
    if (markRead && !notif.notif_is_read) markRead(notif.notif_id);
    if (notif.notif_link) navigate(notif.notif_link);
}

const ROLE_LABELS = {
    admin:     "Admin",
    clinic:    "Clinic User",
    community: "Community User",
};

// Returns { role, name } for a real actor, or null for System
export function getActor(notif) {
    const name = notif.notif_actor_name;
    if (!name || name === "System") return null;
    const role = String(notif.notif_actor_role || "").toLowerCase();
    const key  = Object.keys(ROLE_LABELS).find((k) => role.includes(k));
    return { role: key ? ROLE_LABELS[key] : "", name };
}