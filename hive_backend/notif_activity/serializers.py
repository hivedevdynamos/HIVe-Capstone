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
    log_actor_name     = serializers.SerializerMethodField()
    log_actor_avatar   = serializers.SerializerMethodField()
    log_action_display = serializers.SerializerMethodField()
    log_description    = serializers.SerializerMethodField()

    def get_log_actor_name(self, obj):
        if obj.log_actor is None:
            return "System"
        return str(obj.log_actor)  # uses UserProfile.__str__ — never returns "None None"

    def get_log_actor_avatar(self, obj):
        if obj.log_actor is None:
            return None
        return obj.log_actor.user_profile_pic or None

    def get_log_action_display(self, obj):
        return obj.get_log_action_display()  # 'Activated', 'Deactivated' etc.

    def get_log_description(self, obj):
        if obj.log_actor is None:
            actor = "System"
        else:
            role = obj.log_actor.get_primary_role() or ""
            name = str(obj.log_actor)  # same __str__ — safe fallback
            actor = f"{role.capitalize()} {name}".strip()
        action = obj.get_log_action_display().lower()
        return f"{actor} {action} '{obj.log_object_repr}'."

    class Meta:
        model = ActivityLog
        fields = [
            'log_id',
            'log_actor_name',
            'log_actor_avatar',
            'log_action',
            'log_action_display',
            'log_description',
            'log_details',
            'log_created_at',
        ]