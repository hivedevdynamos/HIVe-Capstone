import math

from django.utils import timezone

from public_hive.models import CommunityPostReport

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import DataRequestType, DataRequest, Feedback, FlaggedContent
from .serializers import (
    DataRequestTypeSerializer,
    DataRequestSerializer,
    FeedbackSerializer,
    FlaggedContentSerializer,
)
from notif_activity.services import log_activity_and_notify, create_notification
from notif_activity.models import Notification, ActivityLog
from admin_account.views import get_all_admins

# ── Constants ─────────────────────────────────────────────────────────────────

ADMIN_GROUP_ID    = 1
FLAG_THRESHOLD    = 5   # flag count that triggers admin notification

# ── Permission ────────────────────────────────────────────────────────────────

class IsAdminUser(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        return request.user.is_superuser or request.user.groups.filter(id=ADMIN_GROUP_ID).exists()

# ── Helpers ───────────────────────────────────────────────────────────────────

def get_actor(request):
    return getattr(request.user, 'userprofile', None)


def _paginate(queryset_list, request):
    """Shared pagination helper. Accepts an already-evaluated list."""
    try:
        page      = max(1, int(request.query_params.get("page", 1)))
        page_size = min(100, max(1, int(request.query_params.get("page_size", 10))))
    except (ValueError, TypeError):
        return None, None, None, None, "page and page_size must be valid integers"

    total_count = len(queryset_list)
    total_pages = math.ceil(total_count / page_size) if total_count > 0 else 1
    page        = min(page, total_pages)
    offset      = (page - 1) * page_size

    return queryset_list[offset: offset + page_size], total_count, total_pages, page, None


# ─────────────────────────────────────────────────────────────────────────────
# DATA REQUEST TYPES  (admin reference list)
# ─────────────────────────────────────────────────────────────────────────────

@api_view(["GET"])
@permission_classes([IsAdminUser])
def get_request_types(request):
    """Returns all data request types (used to populate dropdowns)."""
    try:
        types = DataRequestType.objects.all().order_by("req_desc")
        return Response(
            {
                "data":    DataRequestTypeSerializer(types, many=True).data,
                "success": True,
            },
            status=status.HTTP_200_OK,
        )
    except Exception as e:
        return Response(
            {"error": f"An error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


# ─────────────────────────────────────────────────────────────────────────────
# COMBINED SUBMISSIONS LIST  (admin)
# ─────────────────────────────────────────────────────────────────────────────


@api_view(["GET"])
@permission_classes([IsAdminUser])
def get_submissions_list(request):
    """
    Returns a unified paginated list of all submission types.

    Flagged Content is retrieved from CommunityPostReport,
    not from the separate FlaggedContent table.
    """
    try:
        search = request.query_params.get("search", "").strip()
        type_filter = request.query_params.get("type", "").strip().lower()
        status_filter = request.query_params.get("status", "").strip().lower()
        date_filter = request.query_params.get("date", "").strip()

        VALID_TYPES = ["feedback", "request", "flagged"]
        VALID_STATUSES = ["pending", "completed", "reviewed", "resolved", "dismissed"]

        if type_filter and type_filter not in VALID_TYPES:
            return Response(
                {"error": f"Invalid type. Must be one of: {', '.join(VALID_TYPES)}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if status_filter and status_filter not in VALID_STATUSES:
            return Response(
                {"error": f"Invalid status. Must be one of: {', '.join(VALID_STATUSES)}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        combined = []

        # FEEDBACK
        if not type_filter or type_filter == "feedback":
            fd_qs = Feedback.objects.all()

            if search:
                fd_qs = fd_qs.filter(fd_email__icontains=search)
            if status_filter:
                fd_qs = fd_qs.filter(fd_status=status_filter)
            if date_filter:
                fd_qs = fd_qs.filter(fd_created_at__date=date_filter)

            for obj in fd_qs:
                combined.append({
                    **FeedbackSerializer(obj).data,
                    "type": "feedback",
                    "email": obj.fd_email,
                    "fd_rating": obj.fd_rating,
                    "_sort": obj.fd_created_at,
                })

        # DATA REQUEST
        if not type_filter or type_filter == "request":
            req_qs = DataRequest.objects.select_related("req_type").all()

            if search:
                req_qs = req_qs.filter(req_email__icontains=search)
            if status_filter:
                req_qs = req_qs.filter(req_status=status_filter)
            if date_filter:
                req_qs = req_qs.filter(req_created_at__date=date_filter)

            for obj in req_qs:
                combined.append({
                    **DataRequestSerializer(obj).data,
                    "type": "request",
                    "email": obj.req_email,
                    "_sort": obj.req_created_at,
                })

        # FLAGGED CONTENT — READ COMMUNITY REPORTS
        if not type_filter or type_filter == "flagged":
            report_qs = CommunityPostReport.objects.select_related(
                "post",
                "reported_by",
                "reviewed_by",
            ).all()

            if search:
                from django.db.models import Q

                report_qs = report_qs.filter(
                    Q(reported_by__username__icontains=search)
                    | Q(reason__icontains=search)
                    | Q(details__icontains=search)
                )

            if status_filter:
                report_qs = report_qs.filter(status=status_filter)

            if date_filter:
                report_qs = report_qs.filter(created_at__date=date_filter)

            for report in report_qs:
                reporter = report.reported_by

                combined.append({
                    # IDs used by the Admin list and modal
                    "id": report.id,
                    "flag_id": report.id,
                    "type": "flagged",
                    "content_type": "Community Post",
                    "flag_content_type": "post",
                    "post_id": report.post_id,

                    # Existing Admin table fields
                    "submitted_by": (
                        getattr(reporter, "username", None)
                        or str(report.reported_by_id)
                    ),
                    "email": getattr(reporter, "email", "") or "",
                    "submitted_at": report.created_at,
                    "completed_at": report.reviewed_at,
                    "status": report.status,

                    # Fields for the report detail modal
                    "reason": report.reason,
                    "details": report.details,
                    "post_title": getattr(report.post, "title", ""),
                    "post_content": getattr(report.post, "content", ""),
                    "flag_content_by": (
                        getattr(reporter, "username", None)
                        or str(report.reported_by_id)
                    ),
                    "flag_display_name": (
                        getattr(reporter, "username", None)
                        or str(report.reported_by_id)
                    ),
                    "flag_status": report.status,
                    "flag_created_at": report.created_at,
                    "flag_completed_at": report.reviewed_at,
                    "reviewed_by": (
                        getattr(report.reviewed_by, "username", None)
                        if report.reviewed_by else None
                    ),
                    "_sort": report.created_at,
                })

        # SORT AND PAGINATE
        combined.sort(key=lambda item: item["_sort"], reverse=True)

        for item in combined:
            item.pop("_sort", None)

        page_data, total_count, total_pages, page, err = _paginate(
            combined, request
        )

        if err:
            return Response(
                {"error": err},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # SUMMARY COUNTS
        summary = {
            "feedback": {
                "total": Feedback.objects.count(),
                "pending": Feedback.objects.filter(
                    fd_status="pending"
                ).count(),
            },
            "request": {
                "total": DataRequest.objects.count(),
                "pending": DataRequest.objects.filter(
                    req_status="pending"
                ).count(),
            },
            "flagged": {
                "total": CommunityPostReport.objects.count(),
                "pending": CommunityPostReport.objects.filter(
                    status="pending"
                ).count(),
            },
        }

        return Response(
            {
                "count": total_count,
                "total_pages": total_pages,
                "current_page": page,
                "page_size": int(
                    request.query_params.get("page_size", 10)
                ),
                "results": page_data,
                "summary": summary,
                "success": True,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {
                "error": (
                    "An error occurred while retrieving submissions: "
                    f"{str(e)}"
                )
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


# ─────────────────────────────────────────────────────────────────────────────
# FEEDBACK  (public + community submit / admin update)
# ─────────────────────────────────────────────────────────────────────────────
@api_view(["POST"])
@permission_classes([])
def submit_feedback(request):
    """
    Submit feedback. Open to public and community users.

    Body (JSON):
        - message: str (required)
        - email: str (optional)
        - rating: int from 1 to 5 (required)
    """
    message = request.data.get("message", "").strip()
    email = request.data.get("email", "").strip()
    rating = request.data.get("rating")

    if not message:
        return Response(
            {"error": "message is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if rating is None:
        return Response(
            {"error": "Please select a star rating."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        rating = int(rating)
    except (TypeError, ValueError):
        return Response(
            {"error": "Rating must be a number from 1 to 5."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if rating < 1 or rating > 5:
        return Response(
            {"error": "Rating must be between 1 and 5."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        actor = get_actor(request)

        feedback = Feedback.objects.create(
            fd_message=message,
            fd_email=email,
            fd_rating=rating,
            user=actor,
        )

    except Exception as e:
        return Response(
            {"error": f"Unable to save feedback: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    # Notification failure must not make a saved feedback submission fail.
    try:
        create_notification(
            notif_type=Notification.NotifType.FEEDBACK_SUBMITTED,
            recipients=get_all_admins(),
            message=f'New feedback received from {email or "anonymous"}.',
            actor=actor,
            obj=feedback,
        )
    except Exception as e:
        print(f"Feedback saved, but admin notification failed: {e}")

    return Response(
        {
            "data": FeedbackSerializer(feedback).data,
            "message": "Feedback submitted successfully.",
            "success": True,
        },
        status=status.HTTP_201_CREATED,
    )
    
    
@api_view(["POST"])
@permission_classes([IsAdminUser])
def update_feedback_status(request, fd_id):
    """
    Admin updates feedback status to completed.

    Body (JSON):
        - status: "pending" | "completed"
    """
    try:
        try:
            feedback = Feedback.objects.get(fd_id=fd_id)
        except Feedback.DoesNotExist:
            return Response(
                {"error": "Feedback not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        new_status = request.data.get("status", "").strip().lower()
        if new_status not in ["pending", "completed"]:
            return Response(
                {"error": "Invalid status. Must be 'pending' or 'completed'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        actor              = get_actor(request)
        feedback.fd_status = new_status
        feedback.fd_responded_by = actor
        if new_status == "completed":
            feedback.fd_completed_at = timezone.now()
        else:
            feedback.fd_completed_at = None
        feedback.save()

        log_activity_and_notify(
            action      = ActivityLog.Action.UPDATE,
            object_repr = f"Feedback #{feedback.fd_id}",
            notif_type  = Notification.NotifType.SUBMISSION_UPDATED,
            recipients  = get_all_admins(),
            message     = f'Feedback #{feedback.fd_id} marked as {new_status}.',
            actor       = actor,
            obj         = feedback,
        )

        return Response(
            {
                "data":    FeedbackSerializer(feedback).data,
                "message": f"Feedback status updated to {new_status}.",
                "success": True,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"An error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

@api_view(["GET"])
@permission_classes([])
def get_public_feedback(request):
    """
    Return recent feedback for display in the Community game feedback panel.
    Does not expose email addresses or admin-only information.
    """
    try:
        feedback_items = Feedback.objects.order_by("-fd_created_at")[:50]

        results = [
            {
                "id": item.fd_id,
                "message": item.fd_message,
                "rating": item.fd_rating,
                "created_at": item.fd_created_at,
            }
            for item in feedback_items
        ]

        return Response(
            {
                "results": results,
                "success": True,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"Unable to load feedback: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
        
# ─────────────────────────────────────────────────────────────────────────────
# DATA REQUEST  (public + community submit / admin update)
# ─────────────────────────────────────────────────────────────────────────────

@api_view(["POST"])
@permission_classes([])
def submit_data_request(request):
    """
    Submit a data request. Open to public and community users.

    Body (JSON):
        - purpose:      str  (required)
        - email:        str  (required)
        - req_type_id:  int  (optional)
    """
    try:
        purpose     = request.data.get("purpose",     "").strip()
        email       = request.data.get("email",       "").strip()
        req_type_id = request.data.get("req_type_id")

        if not purpose or not email:
            return Response(
                {"error": "purpose and email are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        req_type = None
        if req_type_id:
            try:
                req_type = DataRequestType.objects.get(req_type_id=req_type_id)
            except DataRequestType.DoesNotExist:
                return Response(
                    {"error": "Invalid req_type_id."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        actor = get_actor(request)

        data_request = DataRequest.objects.create(
            req_purpose = purpose,
            req_email   = email,
            req_type    = req_type,
            user        = actor,
        )

        create_notification(
            notif_type = Notification.NotifType.DATA_REQUEST_SUBMITTED,
            recipients = get_all_admins(),
            message    = f'New data request received from {email}.',
            actor      = actor,
            obj        = data_request,
        )

        return Response(
            {
                "data":    DataRequestSerializer(data_request).data,
                "message": "Data request submitted successfully.",
                "success": True,
            },
            status=status.HTTP_201_CREATED,
        )

    except Exception as e:
        return Response(
            {"error": f"An error occurred while submitting the data request: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(["POST"])
@permission_classes([IsAdminUser])
def update_data_request_status(request, req_id):
    """
    Admin updates data request status.

    Body (JSON):
        - status: "pending" | "completed"
    """
    try:
        try:
            data_request = DataRequest.objects.select_related("req_type").get(req_id=req_id)
        except DataRequest.DoesNotExist:
            return Response(
                {"error": "Data request not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        new_status = request.data.get("status", "").strip().lower()
        if new_status not in ["pending", "completed"]:
            return Response(
                {"error": "Invalid status. Must be 'pending' or 'completed'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        actor                        = get_actor(request)
        data_request.req_status      = new_status
        data_request.req_responded_by = actor
        if new_status == "completed":
            data_request.req_completed_at = timezone.now()
        else:
            data_request.req_completed_at = None
        data_request.save()

        log_activity_and_notify(
            action      = ActivityLog.Action.UPDATE,
            object_repr = f"Data Request #{data_request.req_id}",
            notif_type  = Notification.NotifType.SUBMISSION_UPDATED,
            recipients  = get_all_admins(),
            message     = f'Data Request #{data_request.req_id} marked as {new_status}.',
            actor       = actor,
            obj         = data_request,
        )

        return Response(
            {
                "data":    DataRequestSerializer(data_request).data,
                "message": f"Data request status updated to {new_status}.",
                "success": True,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"An error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


# ─────────────────────────────────────────────────────────────────────────────
# FLAGGED CONTENT  (public + community flag / admin update)
# ─────────────────────────────────────────────────────────────────────────────

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def flag_content(request):
    """
    Called by the community app when flagged count hits the threshold.
    Creates a FlaggedContent record and notifies admins.

    Body (JSON):
        - content_type:   "post" | "comment"  (required)
        - object_id:      int                  (required)
        - content_by:     str email            (optional — content owner's email)
        - display_name:   str                  (optional — content owner's display name)
    """
    try:
        content_type = request.data.get("content_type", "").strip().lower()
        object_id    = request.data.get("object_id")
        content_by   = request.data.get("content_by",   "").strip()
        display_name = request.data.get("display_name", "").strip()

        if content_type not in ["post", "comment"]:
            return Response(
                {"error": "content_type must be 'post' or 'comment'."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not object_id:
            return Response(
                {"error": "object_id is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Guard against duplicate records for the same content
        if FlaggedContent.objects.filter(
            flag_content_type=content_type,
            flag_object_id=object_id
        ).exists():
            return Response(
                {"error": "This content has already been submitted for review."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        actor = get_actor(request)

        flagged = FlaggedContent.objects.create(
            flag_content_type = content_type,
            flag_object_id    = object_id,
            flag_count        = 5,   # already at threshold when this is called
            flag_content_by   = content_by,
            flag_display_name = display_name,
        )

        create_notification(
            notif_type = Notification.NotifType.CONTENT_FLAGGED,
            recipients = get_all_admins(),
            message    = (
                f'{content_type.capitalize()} #{object_id} by '
                f'"{content_by or "unknown"}" has reached the flag threshold and needs review.'
            ),
            actor      = actor,
            obj        = flagged,
        )

        return Response(
            {
                "data":    FlaggedContentSerializer(flagged).data,
                "message": "Content submitted for admin review.",
                "success": True,
            },
            status=status.HTTP_201_CREATED,
        )

    except Exception as e:
        return Response(
            {"error": f"An error occurred while flagging content: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(["POST"])
@permission_classes([IsAdminUser])
def update_flagged_content_status(request, flag_id):
    """
    Admin updates flagged content status and optionally removes the content.

    Body (JSON):
        - status:         "pending" | "completed"
        - remove_content: bool (optional — for future integration with Post/Comment models)
    """
    try:
        try:
            flagged = FlaggedContent.objects.get(flag_id=flag_id)
        except FlaggedContent.DoesNotExist:
            return Response(
                {"error": "Flagged content record not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        new_status = request.data.get("status", "").strip().lower()
        if new_status not in ["pending", "completed"]:
            return Response(
                {"error": "Invalid status. Must be 'pending' or 'completed'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        actor                    = get_actor(request)
        flagged.flag_status      = new_status
        flagged.flag_responded_by = actor
        if new_status == "completed":
            flagged.flag_completed_at = timezone.now()
        else:
            flagged.flag_completed_at = None
        flagged.save()

        log_activity_and_notify(
            action      = ActivityLog.Action.UPDATE,
            object_repr = f"Flagged {flagged.flag_content_type.capitalize()} #{flagged.flag_object_id}",
            notif_type  = Notification.NotifType.SUBMISSION_UPDATED,
            recipients  = get_all_admins(),
            message     = (
                f'Flagged {flagged.flag_content_type} #{flagged.flag_object_id} '
                f'marked as {new_status}.'
            ),
            actor       = actor,
            obj         = flagged,
        )

        return Response(
            {
                "data":    FlaggedContentSerializer(flagged).data,
                "message": f"Flagged content status updated to {new_status}.",
                "success": True,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"An error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )