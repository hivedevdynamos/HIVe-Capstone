from urllib.parse import urlencode
from django.contrib.contenttypes.models import ContentType
from rest_framework import serializers
from .models import Notification, ActivityLog

N = Notification.NotifType

# ── Frontend routes (from App.jsx) ──
CLINICS       = '/admin/accounts/clinic'
COMMUNITY     = '/admin/accounts/community'
PUBLIC_DATA   = '/admin/data'
SUBMISSIONS   = '/admin/submission'
OFFICIAL_POST = '/admin/post'
REPORTS       = '/admin/reports'

# Types missing here (report_*, ai_processing_*) return None = not clickable.
NOTIF_LINK_MAP = {
    # Clinic account decisions
    N.CLINIC_REGISTRATION:      CLINICS,
    N.CLINIC_USER_APPROVED:     CLINICS,
    N.CLINIC_USER_DISAPPROVED:  CLINICS,
    N.CLINIC_USER_VERIFIED:     CLINICS,

    # Clinic updates / services / status
    N.CLINIC_UPDATE_APPROVED:   CLINICS,
    N.CLINIC_UPDATE_REJECTED:   CLINICS,
    N.CLINIC_SERVICE_SUBMITTED: CLINICS,
    N.CLINIC_SERVICE_APPROVED:  CLINICS,
    N.CLINIC_SERVICE_REJECTED:  CLINICS,
    N.CLINIC_DEACTIVATED:       CLINICS,
    N.CLINIC_REACTIVATED:       CLINICS,

    # Account (goes to the enabled user only, so admins never see it)
    N.USER_ENABLED:             COMMUNITY,

    # DOH public data
    N.DOH_DATA_ADDED:           PUBLIC_DATA,
    N.DOH_DATA_UPDATED:         PUBLIC_DATA,
    N.DOH_DATA_ARCHIVED:        PUBLIC_DATA,
    N.DOH_DATA_REACTIVATED:     PUBLIC_DATA,

    # Submissions / official posts
    N.FEEDBACK_SUBMITTED:       SUBMISSIONS,
    N.DATA_REQUEST:             SUBMISSIONS,
    N.FLAGGED_CONTENT:          SUBMISSIONS,
    N.SUBMISSION_UPDATED:       SUBMISSIONS,

    N.OFFICIAL_POST_UPDATED:    OFFICIAL_POST,
    
    N.REPORT_GENERATED:         REPORTS,
    N.REPORT_EXPORTED:          REPORTS,
    N.REPORT_INSIGHT_EDITED:    REPORTS,
}

# Types that deep-link to a specific record
DEEP_LINK_TYPES = {
    N.CLINIC_REGISTRATION,
    N.CLINIC_USER_APPROVED,
    N.CLINIC_USER_DISAPPROVED,
    N.CLINIC_USER_VERIFIED,
    N.CLINIC_UPDATE_APPROVED,
    N.CLINIC_UPDATE_REJECTED,
    N.CLINIC_SERVICE_SUBMITTED,
    N.CLINIC_SERVICE_APPROVED,
    N.CLINIC_SERVICE_REJECTED,
    N.CLINIC_DEACTIVATED,
    N.CLINIC_REACTIVATED,
    N.FEEDBACK_SUBMITTED,
    N.DATA_REQUEST,
    N.FLAGGED_CONTENT,
    N.SUBMISSION_UPDATED,
    N.OFFICIAL_POST_UPDATED,
    N.DOH_DATA_ADDED,
    N.DOH_DATA_UPDATED,
    N.DOH_DATA_ARCHIVED,
    N.DOH_DATA_REACTIVATED,
    N.REPORT_GENERATED,
    N.REPORT_EXPORTED,
    N.REPORT_INSIGHT_EDITED,
}

# Clinic update decisions open the clinic's "Changes" tab
CLINIC_CHANGES_TYPES = {N.CLINIC_UPDATE_APPROVED, N.CLINIC_UPDATE_REJECTED}

# ContentType.model name -> tab key used by SubmissionList
SUBMISSION_TABS = {
    'feedback':       'feedback',
    'datarequest':    'request',
    'flaggedcontent': 'flagged',
}

# ContentType.model name -> kind used by the DOH data page
DOH_KINDS = {
    'casesprovince': 'province',
    'casesagegroup': 'age_group',
}


class NotificationSerializer(serializers.ModelSerializer):
    notif_actor_name = serializers.SerializerMethodField()
    notif_actor_role = serializers.SerializerMethodField()
    notif_link       = serializers.SerializerMethodField()

    def get_notif_actor_name(self, obj):
        if obj.notif_actor is None:
            return "System"
        return f"{obj.notif_actor.user_fname} {obj.notif_actor.user_lname}"

    def get_notif_actor_role(self, obj):
        actor = obj.notif_actor
        if actor is None:
            return None
        if actor.is_admin():
            return "admin"
        if actor.is_clinic():
            return "clinic"
        if actor.is_community():
            return "community"
        return ""

    def _clinic_params(self, obj):
        """
        The admin clinic page opens records by Django User.id (users) and
        clinic_id (clinics), but notifications store the model's own pk,
        so translate here. Returns None if the target can't be resolved.
        """
        if not obj.notif_content_type_id:
            return None

        target = obj.notif_content_object          # None if deleted
        if target is None:
            return None

        model = ContentType.objects.get_for_id(obj.notif_content_type_id).model

        if model == 'userprofile':
            if not target.user_id_id:
                return None
            return {'kind': 'user', 'id': target.user_id_id}

        if model == 'clinic':
            params = {'kind': 'clinic', 'id': target.pk}
            owner = target.user_profile
            if owner and owner.user_id_id:
                params['user'] = owner.user_id_id   # for the breadcrumb / back button
            if obj.notif_type in CLINIC_CHANGES_TYPES:
                params['tab'] = 'changes'
            return params

        if model == 'clinicservice':               # services belong to the owner User
            owner_id = getattr(target, 'clinic_id', None)
            if owner_id:
                return {'kind': 'user', 'id': owner_id}

        return None

    def get_notif_link(self, obj):
        base = NOTIF_LINK_MAP.get(obj.notif_type)
        if base is None:
            return None

        # Links point at admin pages, so only admin recipients get them
        # (clinic owners also receive copies of update decisions).
        if not obj.notif_recipient.is_admin():
            return None

        if obj.notif_type not in DEEP_LINK_TYPES or not obj.notif_object_id:
            return base

        if base == CLINICS:
            params = self._clinic_params(obj)
        else:
            params = {'id': obj.notif_object_id}
            if obj.notif_content_type_id:
                model = ContentType.objects.get_for_id(obj.notif_content_type_id).model
                if base == SUBMISSIONS and model in SUBMISSION_TABS:
                    params['tab'] = SUBMISSION_TABS[model]
                elif base == PUBLIC_DATA and model in DOH_KINDS:
                    params['kind'] = DOH_KINDS[model]

        return f"{base}?{urlencode(params)}" if params else base

    class Meta:
        model = Notification
        fields = [
            'notif_id',
            'notif_type',
            'notif_message',
            'notif_is_read',
            'notif_actor_name',
            'notif_actor_role',
            'notif_link',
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