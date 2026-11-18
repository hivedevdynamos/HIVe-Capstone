
from urllib.parse import urlencode

from django.contrib.contenttypes.models import ContentType
from rest_framework import serializers

from .models import Notification, ActivityLog


N = Notification.NotifType


# ── Admin frontend routes ──
CLINICS = "/admin/accounts/clinic"
COMMUNITY = "/admin/accounts/community"
PUBLIC_DATA = "/admin/data"
SUBMISSIONS = "/admin/submission"
OFFICIAL_POST = "/admin/post"
REPORTS = "/admin/reports"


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
    N.APPEAL_SUBMITTED: SUBMISSIONS,

    # Reports
    N.REPORT_GENERATED: REPORTS,
    N.REPORT_EXPORTED: REPORTS,
    N.REPORT_INSIGHT_EDITED: REPORTS,
}


# ── Clinic frontend routes ──
CLINIC_DASHBOARD = "/clinic/dashboard"
CLINIC_PROFILE = "/clinic/profile"
CLINIC_SERVICES = "/clinic/services"
CLINIC_APPOINTMENTS = "/clinic/appointments"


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
    
    # Clinic appointments
    N.APPOINTMENT_BOOKED: CLINIC_APPOINTMENTS,
}


# ── Admin notification types that need an object ID ──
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
    N.APPEAL_SUBMITTED,

    N.DOH_DATA_ADDED,
    N.DOH_DATA_UPDATED,
    N.DOH_DATA_ARCHIVED,
    N.DOH_DATA_REACTIVATED,

    N.REPORT_GENERATED,
    N.REPORT_EXPORTED,
    N.REPORT_INSIGHT_EDITED,
}


# ── Clinic update decisions open the clinic's Changes tab ──
CLINIC_CHANGES_TYPES = {
    N.CLINIC_UPDATE_APPROVED,
    N.CLINIC_UPDATE_REJECTED,
}


# ── ContentType.model name -> tab key used by SubmissionList ──
SUBMISSION_TABS = {
    "feedback": "feedback",
    "datarequest": "request",
    "flaggedcontent": "flagged",
    "accountappeal": "appeal",
}


# ── ContentType.model name -> kind used by the DOH data page ──
DOH_KINDS = {
    "casesprovince": "province",
    "casesagegroup": "age_group",
}

OFFICIAL_POST_KINDS = {
    'officialpost':   'official',
    'preventionpost': 'prevention',
}


class NotificationSerializer(serializers.ModelSerializer):
    notif_actor_name = serializers.SerializerMethodField()
    notif_actor_role = serializers.SerializerMethodField()
    notif_link = serializers.SerializerMethodField()
    clinic_notif_link = serializers.SerializerMethodField()

    def get_notif_actor_name(self, obj):
        if obj.notif_actor is None:
            return "System"

        return (
            f"{obj.notif_actor.user_fname} "
            f"{obj.notif_actor.user_lname}"
        )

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
        Resolve the correct Admin clinic record destination.

        UserProfile notifications use the Django User ID.
        Clinic notifications use the Clinic ID.
        ClinicService notifications open the owning clinic account.
        """
        if not obj.notif_content_type_id:
            return None

        target = obj.notif_content_object

        if target is None:
            return None

        model = ContentType.objects.get_for_id(
            obj.notif_content_type_id
        ).model

        if model == "userprofile":
            if not target.user_id_id:
                return None

            return {
                "kind": "user",
                "id": target.user_id_id,
            }

        if model == "clinic":
            params = {
                "kind": "clinic",
                "id": target.pk,
            }

            owner = target.user_profile

            if owner and owner.user_id_id:
                params["user"] = owner.user_id_id

            if obj.notif_type in CLINIC_CHANGES_TYPES:
                params["tab"] = "changes"

            return params

        if model == "clinicservice":
            owner_id = getattr(target, "clinic_id", None)

            if owner_id:
                return {
                    "kind": "user",
                    "id": owner_id,
                }

        return None

    def get_notif_link(self, obj):
        """
        Admin notification destination.
        Admin-only links are not exposed to Clinic recipients.
        """
        base = NOTIF_LINK_MAP.get(obj.notif_type)

        if base is None:
            return None

        recipient = obj.notif_recipient

        if recipient is None or not recipient.is_admin():
            return None

        if (
            obj.notif_type not in DEEP_LINK_TYPES
            or not obj.notif_object_id
        ):
            return base

        if base == CLINICS:
            params = self._clinic_params(obj)
        else:
            params = {
                "id": obj.notif_object_id,
            }

            if obj.notif_content_type_id:
                model = ContentType.objects.get_for_id(
                    obj.notif_content_type_id
                ).model

                if base == SUBMISSIONS and model in SUBMISSION_TABS:
                    params["tab"] = SUBMISSION_TABS[model]

                elif base == PUBLIC_DATA and model in DOH_KINDS:
                    params["kind"] = DOH_KINDS[model]

                elif base == OFFICIAL_POST and model in OFFICIAL_POST_KINDS:
                    params['kind'] = OFFICIAL_POST_KINDS[model]

        if not params:
            return base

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
            "notif_id",
            "notif_type",
            "notif_message",
            "notif_is_read",
            "notif_actor_name",
            "notif_actor_role",
            "notif_link",
            "clinic_notif_link",
            "notif_created_at",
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
            "log_id",
            "log_actor_name",
            "log_actor_avatar",
            "log_action",
            "log_action_display",
            "log_description",
            "log_details",
            "log_created_at",
        ]
