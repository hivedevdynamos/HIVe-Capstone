
from urllib.parse import urlencode

from django.contrib.contenttypes.models import ContentType
from rest_framework import serializers

from .models import Notification, ActivityLog


N = Notification.NotifType


# ── Admin frontend routes ──
CLINICS = '/admin/accounts/clinic'
COMMUNITY = '/admin/accounts/community'
PUBLIC_DATA = '/admin/data'
SUBMISSIONS = '/admin/submission'
OFFICIAL_POST = '/admin/post'


# ── Existing Admin notification destinations ──
NOTIF_LINK_MAP = {
    # Clinic account decisions
    N.CLINIC_REGISTRATION: CLINICS,
    N.CLINIC_USER_APPROVED: CLINICS,
    N.CLINIC_USER_DISAPPROVED: CLINICS,
    N.CLINIC_USER_VERIFIED: CLINICS,

    # Clinic updates / services / status
    N.CLINIC_UPDATE_APPROVED: CLINICS,
    N.CLINIC_UPDATE_REJECTED: CLINICS,
    N.CLINIC_SERVICE_SUBMITTED: CLINICS,
    N.CLINIC_SERVICE_APPROVED: CLINICS,
    N.CLINIC_SERVICE_REJECTED: CLINICS,
    N.CLINIC_DEACTIVATED: CLINICS,
    N.CLINIC_REACTIVATED: CLINICS,

    # Account
    N.USER_ENABLED: COMMUNITY,

    # DOH public data
    N.DOH_DATA_ADDED: PUBLIC_DATA,
    N.DOH_DATA_UPDATED: PUBLIC_DATA,
    N.DOH_DATA_ARCHIVED: PUBLIC_DATA,
    N.DOH_DATA_REACTIVATED: PUBLIC_DATA,

    # Submissions / official posts
    N.FEEDBACK_SUBMITTED: SUBMISSIONS,
    N.DATA_REQUEST: SUBMISSIONS,
    N.FLAGGED_CONTENT: SUBMISSIONS,
    N.SUBMISSION_UPDATED: SUBMISSIONS,
    N.OFFICIAL_POST_UPDATED: OFFICIAL_POST,
}


# ── Clinic frontend routes ──
CLINIC_DASHBOARD = '/clinic/dashboard'
CLINIC_PROFILE = '/clinic/profile'
CLINIC_SERVICES = '/clinic/services'


# ── Clinic-specific notification destinations ──
CLINIC_NOTIF_LINK_MAP = {
    # Clinic account decisions
    N.CLINIC_USER_APPROVED: CLINIC_DASHBOARD,
    N.CLINIC_USER_DISAPPROVED: CLINIC_DASHBOARD,
    N.CLINIC_USER_VERIFIED: CLINIC_DASHBOARD,

    # Clinic profile updates
    N.CLINIC_UPDATE_APPROVED: CLINIC_PROFILE,
    N.CLINIC_UPDATE_REJECTED: CLINIC_PROFILE,

    # Clinic services
    N.CLINIC_SERVICE_APPROVED: CLINIC_SERVICES,
    N.CLINIC_SERVICE_REJECTED: CLINIC_SERVICES,

    # Clinic account status
    N.CLINIC_DEACTIVATED: CLINIC_DASHBOARD,
    N.CLINIC_REACTIVATED: CLINIC_DASHBOARD,
}


# ── Admin notification types that need an object ID ──
DEEP_LINK_TYPES = {
    N.CLINIC_REGISTRATION,
    N.CLINIC_SERVICE_SUBMITTED,
    N.FEEDBACK_SUBMITTED,
    N.DATA_REQUEST,
    N.FLAGGED_CONTENT,
    N.SUBMISSION_UPDATED,
    N.OFFICIAL_POST_UPDATED,
}


# ── Submission notification tabs ──
SUBMISSION_TABS = {
    'feedback': 'feedback',
    'datarequest': 'data-request',
    'flaggedcontent': 'flagged',
}


class NotificationSerializer(serializers.ModelSerializer):
    notif_actor_name = serializers.SerializerMethodField()
    notif_link = serializers.SerializerMethodField()
    clinic_notif_link = serializers.SerializerMethodField()

    def get_notif_actor_name(self, obj):
        if obj.notif_actor is None:
            return "System"

        return (
            f"{obj.notif_actor.user_fname} "
            f"{obj.notif_actor.user_lname}"
        )

    def get_notif_link(self, obj):
        """
        Existing Admin notification destination.
        Preserved for the Admin notification interface.
        """
        base = NOTIF_LINK_MAP.get(obj.notif_type)

        if base is None:
            return None

        if obj.notif_type not in DEEP_LINK_TYPES or not obj.notif_object_id:
            return base

        params = {'id': obj.notif_object_id}

        if base == SUBMISSIONS and obj.notif_content_type_id:
            model = ContentType.objects.get_for_id(
                obj.notif_content_type_id
            ).model

            if model in SUBMISSION_TABS:
                params['tab'] = SUBMISSION_TABS[model]

        return f"{base}?{urlencode(params)}"

    def get_clinic_notif_link(self, obj):
        """
        Clinic-specific destination.
        Does not expose Admin-only notification routes.
        """
        return CLINIC_NOTIF_LINK_MAP.get(obj.notif_type)

    class Meta:
        model = Notification
        fields = [
            'notif_id',
            'notif_type',
            'notif_message',
            'notif_is_read',
            'notif_actor_name',
            'notif_link',
            'clinic_notif_link',
            'notif_created_at',
        ]


class ActivityLogSerializer(serializers.ModelSerializer):
    log_actor_name = serializers.SerializerMethodField()
    log_actor_avatar = serializers.SerializerMethodField()
    log_action_display = serializers.SerializerMethodField()
    log_description = serializers.SerializerMethodField()

    def get_log_actor_name(self, obj):
        if obj.log_actor is None:
            return "System"

        return str(obj.log_actor)

    def get_log_actor_avatar(self, obj):
        if obj.log_actor is None:
            return None

        return obj.log_actor.user_profile_pic or None

    def get_log_action_display(self, obj):
        return obj.get_log_action_display()

    def get_log_description(self, obj):
        if obj.log_actor is None:
            actor = "System"
        else:
            role = obj.log_actor.get_primary_role() or ""
            name = str(obj.log_actor)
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
