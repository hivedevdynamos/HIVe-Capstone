import math

from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from django.utils.dateparse import parse_date

from django.core.validators import validate_email
from django.core.exceptions import ValidationError

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from public_hive.models import CommunityPost, CommunityComment

from .models import DataRequestType, DataRequest, Feedback, FlaggedContent
from .serializers import (
    DataRequestTypeSerializer,
    DataRequestSerializer,
    FeedbackSerializer,
    FlaggedContentSerializer,
)
from .services import notify_admins
from notif_activity.services import log_activity_and_notify
from notif_activity.models import Notification, ActivityLog
from admin_account.views import get_all_admins

# ── Constants ─────────────────────────────────────────────────────────────────

ADMIN_GROUP_ID = 1
VIDEO_EXTENSIONS = (".mp4", ".webm", ".mov", ".m4v")
TYPE_LABELS   = {"feedback": "feedback", "request": "request", "flagged": "flagged content"}
STATUS_LABELS = ("pending", "completed")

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

def _parse_date_param(request, name):
    """Returns (date | None, error_response | None) for a YYYY-MM-DD query param."""
    raw = request.query_params.get(name, "").strip()
    if not raw:
        return None, None
    try:
        value = parse_date(raw)
    except ValueError:
        value = None
    if value is None:
        return None, Response(
            {"error": f"Invalid {name}. Use YYYY-MM-DD."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return value, None


def _search_q(term, kind, base_q, status_field):
    """
    A term matches a row if it appears in the submitter's email/name, in the
    type label shown in the table ("feedback", "request", "flagged content"),
    or in the status ("pending", "completed").
    """
    t = term.lower()
    q = base_q
    if len(t) >= 3 and t in TYPE_LABELS[kind]:
        q |= Q(pk__isnull=False)            # the whole type matches
    statuses = [s for s in STATUS_LABELS if len(t) >= 3 and t in s]
    if statuses:
        q |= Q(**{f"{status_field}__in": statuses})
    return q

def _media_type(link):
    clean = (link or "").lower().split("?")[0]
    return "video" if clean.endswith(VIDEO_EXTENSIONS) else "image"

def _content_previews(flag_rows):
    """Batch-load the flagged posts/comments so the modal can show them."""
    post_ids    = [r.flag_object_id for r in flag_rows if r.flag_content_type == "post"]
    comment_ids = [r.flag_object_id for r in flag_rows if r.flag_content_type == "comment"]

    previews = {}

    posts = CommunityPost.objects.filter(pk__in=post_ids).prefetch_related("media_items")
    for post in posts:
        previews[("post", post.pk)] = {
            "content_title":        post.title,
            "content_text":         post.content,
            "content_category":     post.category,
            "content_is_anonymous": post.is_anonymous,
            "content_created_at":   post.created_at,
            "content_media": [
                {
                    "id":   media.pk,
                    "url":  media.media_link,
                    "type": _media_type(media.media_link),
                }
                for media in post.media_items.all()
            ],
            "content_removed": post.archived_at is not None or post.deleted_at is not None,
        }

    for comment in CommunityComment.objects.filter(pk__in=comment_ids):
        previews[("comment", comment.pk)] = {
            "content_title":        "",
            "content_text":         comment.text,
            "content_category":     "",
            "content_is_anonymous": comment.is_anonymous,
            "content_created_at":   comment.created_at,
            "content_media":        [],
            "content_removed": comment.archived_at is not None or comment.deleted_at is not None,
        }

    return previews


def _take_down_content(flagged, user):
    """Admin takedown: archive the post/comment (community feeds already hide archived items)."""
    model = CommunityPost if flagged.flag_content_type == "post" else CommunityComment
    return model.objects.filter(
        pk=flagged.flag_object_id,
        archived_at__isnull=True,
    ).update(archived_at=timezone.now(), archived_by=user)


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

    Query Parameters:
        - search:      Every word must match the email (flagged: owner email/name),
                       the type label, or the status
        - type:        Filter by type (feedback, request, flagged)
        - status:      Filter by status (pending, completed)
        - date_start:  Submitted on/after (YYYY-MM-DD)
        - date_end:    Submitted on/before (YYYY-MM-DD)
        - page:        Page number (default: 1)
        - page_size:   Results per page (default: 10, max: 100)
    """
    try:
        search        = request.query_params.get("search", "").strip()
        type_filter   = request.query_params.get("type",   "").strip().lower()
        status_filter = request.query_params.get("status", "").strip().lower()

        VALID_TYPES    = ["feedback", "request", "flagged"]
        VALID_STATUSES = ["pending", "completed"]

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

        date_start, err = _parse_date_param(request, "date_start")
        if err:
            return err
        date_end, err = _parse_date_param(request, "date_end")
        if err:
            return err
        if date_start and date_end and date_start > date_end:
            return Response(
                {"error": "date_start cannot be later than date_end."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        terms    = search.split()
        combined = []

        # ── Feedback ──────────────────────────────────────────────────────────
        if not type_filter or type_filter == "feedback":
            fd_qs = Feedback.objects.all()
            for term in terms:
                fd_qs = fd_qs.filter(
                    _search_q(term, "feedback", Q(fd_email__icontains=term), "fd_status")
                )
            if status_filter:
                fd_qs = fd_qs.filter(fd_status=status_filter)
            if date_start:
                fd_qs = fd_qs.filter(fd_created_at__date__gte=date_start)
            if date_end:
                fd_qs = fd_qs.filter(fd_created_at__date__lte=date_end)
            for obj in fd_qs:
                combined.append({
                    **FeedbackSerializer(obj).data,
                    "type":  "feedback",
                    "email": obj.fd_email,
                    "_sort": obj.fd_created_at,
                })

        # ── Data Request ──────────────────────────────────────────────────────
        if not type_filter or type_filter == "request":
            req_qs = DataRequest.objects.select_related("req_type").all()
            for term in terms:
                req_qs = req_qs.filter(
                    _search_q(term, "request", Q(req_email__icontains=term), "req_status")
                )
            if status_filter:
                req_qs = req_qs.filter(req_status=status_filter)
            if date_start:
                req_qs = req_qs.filter(req_created_at__date__gte=date_start)
            if date_end:
                req_qs = req_qs.filter(req_created_at__date__lte=date_end)
            for obj in req_qs:
                combined.append({
                    **DataRequestSerializer(obj).data,
                    "type":  "request",
                    "email": obj.req_email,
                    "_sort": obj.req_created_at,
                })

        # ── Flagged Content ───────────────────────────────────────────────────
        if not type_filter or type_filter == "flagged":
            flag_qs = FlaggedContent.objects.all()
            for term in terms:
                flag_qs = flag_qs.filter(
                    _search_q(
                        term, "flagged",
                        Q(flag_content_by__icontains=term) | Q(flag_display_name__icontains=term),
                        "flag_status",
                    )
                )
            if status_filter:
                flag_qs = flag_qs.filter(flag_status=status_filter)
            if date_start:
                flag_qs = flag_qs.filter(flag_created_at__date__gte=date_start)
            if date_end:
                flag_qs = flag_qs.filter(flag_created_at__date__lte=date_end)

            flag_rows = list(flag_qs)
            previews  = _content_previews(flag_rows)

            for obj in flag_rows:
                combined.append({
                    **FlaggedContentSerializer(obj).data,
                    **previews.get((obj.flag_content_type, obj.flag_object_id), {}),
                    "type":  "flagged",
                    "email": obj.flag_content_by,
                    "_sort": obj.flag_created_at,
                })

        # ── Sort + paginate ───────────────────────────────────────────────────
        combined.sort(key=lambda x: x["_sort"], reverse=True)
        for item in combined:
            item.pop("_sort")

        page_data, total_count, total_pages, page, err = _paginate(combined, request)
        if err:
            return Response({"error": err}, status=status.HTTP_400_BAD_REQUEST)

        # ── Tab summary counts ────────────────────────────────────────────────
        summary = {
            "feedback": {
                "total":   Feedback.objects.count(),
                "pending": Feedback.objects.filter(fd_status="pending").count(),
            },
            "request": {
                "total":   DataRequest.objects.count(),
                "pending": DataRequest.objects.filter(req_status="pending").count(),
            },
            "flagged": {
                "total":   FlaggedContent.objects.count(),
                "pending": FlaggedContent.objects.filter(flag_status="pending").count(),
            },
        }

        return Response(
            {
                "count":        total_count,
                "total_pages":  total_pages,
                "current_page": page,
                "page_size":    int(request.query_params.get("page_size", 10)),
                "results":      page_data,
                "summary":      summary,
                "success":      True,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"An error occurred while retrieving submissions: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


# ─────────────────────────────────────────────────────────────────────────────
# FEEDBACK  (public + community submit / admin update)
# ─────────────────────────────────────────────────────────────────────────────

@api_view(["POST"])
@permission_classes([])   # public — no auth required
def submit_feedback(request):
    """
    Submit feedback. Open to public and community users.

    Body (JSON):
        - message: str (required)
        - email:   str (optional)
        - rating:  int from 1 to 5 (required)
    """
    message = request.data.get("message", "").strip()
    email   = request.data.get("email",   "").strip()
    rating  = request.data.get("rating")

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
        actor = get_actor(request)  # None for public users — intentional

        feedback = Feedback.objects.create(
            fd_message = message,
            fd_email   = email,
            fd_rating  = rating,
            user       = actor,
        )
    except Exception as e:
        return Response(
            {"error": f"Unable to save feedback: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    # Notification problems must never fail a saved submission.
    notify_admins(
        notif_type = Notification.NotifType.FEEDBACK_SUBMITTED,
        message    = f'New feedback received from {email or "anonymous"}.',
        actor      = None,
        obj        = feedback,
    )

    return Response(
        {
            "data":    FeedbackSerializer(feedback).data,
            "message": "Feedback submitted successfully.",
            "success": True,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([IsAdminUser])
def update_feedback_status(request, fd_id):
    """
    Admin updates feedback status.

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
        
        if feedback.fd_status == "completed":
            return Response(
                {"error": "This feedback is already completed and can no longer be changed."},
                status=status.HTTP_409_CONFLICT,
            )

        new_status = str(request.data.get("status", "")).strip().lower()
        if new_status not in ["pending", "completed"]:
            return Response(
                {"error": "Invalid status. Must be 'pending' or 'completed'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        actor                    = get_actor(request)
        feedback.fd_status       = new_status
        feedback.fd_responded_by = actor
        feedback.fd_completed_at = timezone.now() if new_status == "completed" else None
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
    Recent feedback for the Community game feedback panel.
    Does not expose email addresses or admin-only information.
    """
    try:
        feedback_items = Feedback.objects.order_by("-fd_created_at")[:50]

        results = [
            {
                "id":         item.fd_id,
                "message":    item.fd_message,
                "rating":     item.fd_rating,
                "created_at": item.fd_created_at,
            }
            for item in feedback_items
        ]

        return Response(
            {"results": results, "success": True},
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
    Submit a DOH data request.
    Open to public and community users.
    """

    # Get the seven fields submitted by the React modal
    request_title = str(request.data.get("request_title") or "").strip()
    email = str(request.data.get("request_email") or "").strip()
    requested_data = str(request.data.get("requested_data") or "").strip()
    location = str(request.data.get("location") or "").strip()
    date_coverage = str(request.data.get("date_coverage") or "").strip()
    purpose = str(request.data.get("purpose") or "").strip()
    description = str(request.data.get("description") or "").strip()

    # Validate required fields
    if not all([
        request_title,
        email,
        requested_data,
        location,
        date_coverage,
        purpose,
    ]):
        return Response(
            {
                "error": "Please provide all required fields."
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Validate email address
    try:
        validate_email(email)
    except ValidationError:
        return Response(
            {
                "error": "Please provide a valid email address."
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Optional request type
    req_type_id = request.data.get("req_type_id")
    req_type = None

    if req_type_id:
        try:
            req_type = DataRequestType.objects.get(
                req_type_id=req_type_id
            )
        except DataRequestType.DoesNotExist:
            return Response(
                {"error": "Invalid req_type_id."},
                status=status.HTTP_400_BAD_REQUEST,
            )

    # Get the logged-in user's profile, if available
    actor = get_actor(request)

    # Save the request
    try:
        data_request = DataRequest.objects.create(
            req_title=request_title,
            req_requested_data=requested_data,
            req_location=location,
            req_date_coverage=date_coverage,
            req_purpose=purpose,
            req_description=description,
            req_email=email,
            req_type=req_type,
            user=actor,
        )

    except Exception as e:
        return Response(
            {
                "error": f"Unable to save data request: {str(e)}"
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    # Notify Admin accounts
    notify_admins(
        notif_type=Notification.NotifType.DATA_REQUEST,
        message=f"New data request received from {email}.",
        actor=None,
        obj=data_request,
    )

    return Response(
        {
            "data": DataRequestSerializer(data_request).data,
            "message": "Data request submitted successfully.",
            "success": True,
        },
        status=status.HTTP_201_CREATED,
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

        if data_request.req_status == "completed":
            return Response(
                {"error": "This request is already completed and can no longer be changed."},
                status=status.HTTP_409_CONFLICT,
            )
        
        new_status = str(request.data.get("status", "")).strip().lower()
        if new_status not in ["pending", "completed"]:
            return Response(
                {"error": "Invalid status. Must be 'pending' or 'completed'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        actor                         = get_actor(request)
        data_request.req_status       = new_status
        data_request.req_responded_by = actor
        data_request.req_completed_at = timezone.now() if new_status == "completed" else None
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
# FLAGGED CONTENT  (created by services.escalate_if_threshold / admin update)
# ─────────────────────────────────────────────────────────────────────────────

@api_view(["POST"])
@permission_classes([IsAdminUser])
def update_flagged_content_status(request, flag_id):
    """
    Admin updates a flagged content review.

    Body (JSON):
        - status:         "pending" | "completed"
        - remove_content: bool (optional) — archives the post/comment and
                            marks the review completed
    """
    try:
        try:
            flagged = FlaggedContent.objects.get(flag_id=flag_id)
        except FlaggedContent.DoesNotExist:
            return Response(
                {"error": "Flagged content record not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if flagged.flag_status == "completed":
            return Response(
                {"error": "This review is already completed and can no longer be changed."},
                status=status.HTTP_409_CONFLICT,
            )

        remove_content = request.data.get("remove_content") in (True, "true", "True", 1, "1")
        new_status     = str(request.data.get("status", "")).strip().lower()
        if remove_content:
            new_status = "completed"

        if new_status not in ["pending", "completed"]:
            return Response(
                {"error": "Invalid status. Must be 'pending' or 'completed'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        actor = get_actor(request)

        with transaction.atomic():
            if remove_content:
                _take_down_content(flagged, request.user)
            flagged.flag_status       = new_status
            flagged.flag_responded_by = actor
            flagged.flag_completed_at = timezone.now() if new_status == "completed" else None
            flagged.save()

        log_activity_and_notify(
            action      = ActivityLog.Action.UPDATE,
            object_repr = f"Flagged {flagged.flag_content_type.capitalize()} #{flagged.flag_object_id}",
            notif_type  = Notification.NotifType.SUBMISSION_UPDATED,
            recipients  = get_all_admins(),
            message     = (
                f'Flagged {flagged.flag_content_type} #{flagged.flag_object_id} '
                + ("was removed." if remove_content else f"marked as {new_status}.")
            ),
            actor = actor,
            obj   = flagged,
        )

        return Response(
            {
                "data":    FlaggedContentSerializer(flagged).data,
                "message": "Content removed." if remove_content else f"Flagged content status updated to {new_status}.",
                "success": True,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"An error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

def _submission_item(kind, obj):
    """Same shape as the items in get_submissions_list."""
    if kind == "feedback":
        return {**FeedbackSerializer(obj).data, "type": "feedback", "email": obj.fd_email}
    if kind == "request":
        return {**DataRequestSerializer(obj).data, "type": "request", "email": obj.req_email}
    previews = _content_previews([obj])
    return {
        **FlaggedContentSerializer(obj).data,
        **previews.get((obj.flag_content_type, obj.flag_object_id), {}),
        "type":  "flagged",
        "email": obj.flag_content_by,
    }


@api_view(["GET"])
@permission_classes([IsAdminUser])
def get_submission_detail(request, kind, item_id):
    """Single submission by kind (feedback | request | flagged) and id. Used by notification deep links."""
    try:
        if kind == "feedback":
            obj = Feedback.objects.get(fd_id=item_id)
        elif kind == "request":
            obj = DataRequest.objects.select_related("req_type").get(req_id=item_id)
        elif kind == "flagged":
            obj = FlaggedContent.objects.get(flag_id=item_id)
        else:
            return Response(
                {"error": "Invalid kind. Must be feedback, request, or flagged."},
                status=status.HTTP_400_BAD_REQUEST,
            )
    except (Feedback.DoesNotExist, DataRequest.DoesNotExist, FlaggedContent.DoesNotExist):
        return Response({"error": "Submission not found."}, status=status.HTTP_404_NOT_FOUND)

    return Response({"data": _submission_item(kind, obj), "success": True}, status=status.HTTP_200_OK)