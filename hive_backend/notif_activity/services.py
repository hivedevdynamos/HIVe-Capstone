from django.contrib.contenttypes.models import ContentType

from auth_system.models import UserProfile
from .models import Notification, ActivityLog


def create_notification(notif_type, recipient, message, actor=None, obj=None):
    """
    Create a notification for a user.
    """
    content_type = None
    object_id = None

    if obj is not None:
        content_type = ContentType.objects.get_for_model(obj)
        object_id = obj.pk

    Notification.objects.create(
        notif_type=notif_type,
        notif_message=message,
        notif_recipient=recipient,
        notif_actor=actor,
        notif_content_type=content_type,
        notif_object_id=object_id,
    )


def log_activity(action, object_repr, actor=None, obj=None, details=None):
    """
    Create an activity log entry.
    """
    content_type = None
    object_id = None

    if obj is not None:
        content_type = ContentType.objects.get_for_model(obj)
        object_id = obj.pk

    ActivityLog.objects.create(
        log_actor=actor,
        log_action=action,
        log_content_type=content_type,
        log_object_id=object_id,
        log_object_repr=object_repr,
        log_details=details,
    )


def log_activity_and_notify(
    action,
    object_repr,
    notif_type,
    recipients,
    message,
    actor=None,
    obj=None,
    details=None
):
    """
    Log an activity and notify multiple recipients.
    """
    log_activity(
        action=action,
        object_repr=object_repr,
        actor=actor,
        obj=obj,
        details=details,
    )

    for recipient in recipients:
        create_notification(
            notif_type=notif_type,
            recipient=recipient,
            message=message,
            actor=actor,
            obj=obj,
        )


def notify_all_community_users(message, actor=None, obj=None):
    """
    Notify all active Community users.

    The person who triggered the notification will not
    receive their own notification.
    """

    recipients = UserProfile.objects.filter(
        user_id__groups__id=2,
        user_id__is_active=True,
        user_status="active",
    ).distinct()

    for recipient in recipients:

        # Do not notify the person who performed the action.
        if actor and recipient.pk == actor.pk:
            continue

        create_notification(
            notif_type=Notification.NotifType.OFFICIAL_POST_UPDATED,
            recipient=recipient,
            message=message,
            actor=actor,
            obj=obj,
        )