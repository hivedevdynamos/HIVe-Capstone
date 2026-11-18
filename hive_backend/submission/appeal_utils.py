"""
Shared helpers for the two places an account can be re-enabled:

    1. Submissions page  -> "Reactivate Account" on an appeal (submission/views.py)
    2. Accounts page     -> "Enable" on a disabled user      (admin_account/views.py)

Both paths must end the same way: any pending appeal for the account is closed
and the user gets one email. Keeping the logic here avoids two copies drifting
apart.

This module deliberately imports nothing from admin_account, so admin_account
can import it at the top of its views without a circular import.
"""
from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone

from .models import AccountAppeal


def complete_pending_appeals(account, actor=None):
    """
    Mark every pending appeal for this account (a UserProfile) as completed.
    Call it AFTER the account has been re-enabled.
    Returns the list of appeals that were closed (empty if there were none).
    """
    appeals = list(AccountAppeal.objects.filter(user=account, appeal_status="pending"))
    now = timezone.now()

    for appeal in appeals:
        appeal.appeal_status       = "completed"
        appeal.appeal_responded_by = actor
        appeal.appeal_completed_at = now
        appeal.save(update_fields=[
            "appeal_status",
            "appeal_responded_by",
            "appeal_completed_at",
        ])

    return appeals


def send_account_reenabled_email(email):
    """
    Best-effort email. The user can't see the result any other way, but a mail
    failure must never turn a successful re-enable into an error.
    """
    try:
        send_mail(
            subject="Your HIVe account has been re-enabled",
            message="Your appeal was approved and your account is active again. You can now sign in.",
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[email],
            fail_silently=True,
        )
    except Exception:
        pass