from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from notif_activity.models import Notification


class Command(BaseCommand):
    help = "Delete read notifications after 20 days."

    def handle(self, *args, **options):
        expiration_date = timezone.now() - timedelta(days=20)

        expired_notifications = Notification.objects.filter(
            notif_is_read=True,
            notif_read_at__isnull=False,
            notif_read_at__lte=expiration_date,
        )

        deleted_count, details = expired_notifications.delete()

        self.stdout.write(
            self.style.SUCCESS(
                f"Successfully deleted {deleted_count} expired "
                "notification-related records."
            )
        )