from django.contrib.contenttypes.models import ContentType
from .models import Notification, ActivityLog

def create_notification(notif_type, recipient, message, actor=None, obj=None):
    """
    Create a notification for a user.
    
    Args:
        notif_type  : Notification.NotifType choice
        recipient   : UserProfile instance of who receives the notification
        message     : str — the notification message
        actor       : UserProfile instance of who triggered it (None = system)
        obj         : the related object (Clinic, Report, etc.) or None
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

    Args:
        action      : ActivityLog.Action choice
        object_repr : str — human-readable name of the target object
        actor       : UserProfile instance of who did it (None = system)
        obj         : the actual object being acted upon or None
        details     : dict — optional extra context (e.g. changed fields)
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
    action, object_repr, notif_type, recipients,
    message, actor=None, obj=None, details=None
):
    """
    Convenience function — logs activity AND notifies multiple recipients
    in one call. Use this for events that need both.

    Args:
        recipients  : list of UserProfile instances to notify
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