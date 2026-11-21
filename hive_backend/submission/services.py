from notif_activity.models import Notification
from notif_activity.services import create_notification
from admin_account.views import get_all_admins

from .models import FlaggedContent

FLAG_THRESHOLD = 2


def notify_admins(notif_type, message, actor=None, obj=None):
    """
    Notify every admin. One failure must never block the others
    or the request that triggered it.
    """
    try:
        admins = list(get_all_admins())
    except Exception as error:
        print(f"Could not retrieve admins for notification: {error}")
        return

    for admin in admins:
        try:
            create_notification(
                notif_type = notif_type,
                recipient  = admin,
                message    = message,
                actor      = actor,
                obj        = obj,
            )
        except Exception as error:
            print(f"Admin notification failed: {error}")


def escalate_if_threshold(content_type, obj, actor=None):
    """
    Call after a report is saved and obj.flagged_count has been refreshed.

    content_type: "post" | "comment"
    obj:          CommunityPost or CommunityComment instance

    Creates one FlaggedContent per item the first time the threshold is
    reached and notifies admins. Later calls only keep flag_count in sync,
    so it is safe to call after every report.
    """
    if obj.flagged_count < FLAG_THRESHOLD:
        return None

    owner        = obj.author  # may be None (SET_NULL)
    content_by   = (getattr(owner, "email", "") or "") if owner else ""
    display_name = (getattr(owner, "username", "") or "") if owner else ""

    flagged, created = FlaggedContent.objects.get_or_create(
        flag_content_type = content_type,
        flag_object_id    = obj.pk,
        defaults={
            "flag_count":        obj.flagged_count,
            "flag_content_by":   content_by,
            "flag_display_name": display_name,
        },
    )

    if not created:
        if flagged.flag_count != obj.flagged_count:
            flagged.flag_count = obj.flagged_count
            flagged.save(update_fields=["flag_count"])
        return flagged

    # Community posts already notify admins on the first report.
    # Keep threshold notifications for other content types.
    if content_type != "post":
        notify_admins(
            notif_type=Notification.NotifType.FLAGGED_CONTENT,
            message=(
                f'{content_type.capitalize()} #{obj.pk} by '
                f'"{display_name or "unknown"}" reached '
                f'{obj.flagged_count} flags and needs review.'
            ),
            actor=None,
            obj=flagged,
        )

    return flagged