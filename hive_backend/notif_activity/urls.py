from django.urls import path
from . import views

urlpatterns = [
    # ─── NOTIFICATIONS (all users) ────────────────────────────
    path('admin/notifications/bell/', views.notification_bell, name='notification-bell'),
    path('admin/notifications/', views.notification_list, name='notification-list'),
    path('admin/notifications/<int:notif_id>/read/', views.mark_notification_read, name='notification-mark-read'),
    path('admin/notifications/read-all/', views.mark_all_notifications_read, name='notification-mark-all-read'),

    # ─── ACTIVITY LOGS (admin only) ───────────────────────────
    path('admin/activity-logs/', views.activity_log_list, name='activity-log-list'),
]