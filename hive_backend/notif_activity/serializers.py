from rest_framework import serializers
from .models import Notification, ActivityLog

class NotificationSerializer(serializers.ModelSerializer):
    notif_actor_name = serializers.SerializerMethodField()

    def get_notif_actor_name(self, obj):
        if obj.notif_actor is None:
            return "System"
        return f"{obj.notif_actor.user_fname} {obj.notif_actor.user_lname}"

    class Meta:
        model = Notification
        fields = [
            'notif_id',
            'notif_type',
            'notif_message',
            'notif_is_read',
            'notif_actor_name',
            'notif_created_at',
        ]


class ActivityLogSerializer(serializers.ModelSerializer):
    log_actor_name = serializers.SerializerMethodField()
    log_description = serializers.SerializerMethodField()

    def get_log_actor_name(self, obj):
        if obj.log_actor is None:
            return "System"
        return f"{obj.log_actor.user_fname} {obj.log_actor.user_lname}"

    def get_log_description(self, obj):
        actor = str(obj.log_actor) if obj.log_actor else "System"
        action = obj.get_log_action_display().lower()  # "activated", "deactivated" etc.
        return f"{actor} {action} '{obj.log_object_repr}'"

    class Meta:
        model = ActivityLog
        fields = [
            'log_id',
            'log_actor_name',
            'log_action',
            'log_description',
            'log_created_at',
        ]