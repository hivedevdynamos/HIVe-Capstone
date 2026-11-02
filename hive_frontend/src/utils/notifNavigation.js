// Marks the notification as read (if allowed) and navigates to its link.
// `markRead` is null for superusers, who can't mark notifications as read.
export function goToNotif(navigate, notif, markRead) {
    if (markRead && !notif.notif_is_read) markRead(notif.notif_id);
    if (notif.notif_link) navigate(notif.notif_link);
}