from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import OfficialPost, OfficialPostLine
from .serializers import OfficialPostSerializer
from notif_activity.services import log_activity_and_notify
from notif_activity.models import Notification, ActivityLog
from admin_account.views import get_all_admins


#MICHELLE  ADDED
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from .serializers import OfficialPostSerializer

# ── Permission ────────────────────────────────────────────────────────────────

ADMIN_GROUP_ID = 1

class IsAdminUser(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        return request.user.is_superuser or request.user.groups.filter(id=ADMIN_GROUP_ID).exists()

def get_actor(request):
    return getattr(request.user, 'userprofile', None)


# ─────────────────────────────────────────────────────────────────────────────
# LIST
# ─────────────────────────────────────────────────────────────────────────────

@api_view(["GET"])
@permission_classes([])
def get_official_posts(request):
    """
    Returns all official post sections with their lines.
    Public endpoint — used by teammate's public page renderer.

    Optional query param:
        - status: "active" | "inactive"
    """
    try:
        posts = OfficialPost.objects.prefetch_related("lines").all()

        status_filter = request.query_params.get("status", "").strip().lower()
        if status_filter in ["active", "inactive"]:
            posts = posts.filter(offpost_status=status_filter)

        return Response(
            {
                "data":    OfficialPostSerializer(posts, many=True).data,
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
# UPDATE LINES
# ─────────────────────────────────────────────────────────────────────────────

@api_view(["POST"])
@permission_classes([IsAdminUser])
def update_official_post_lines(request, offpost_id):
    """
    Replaces all lines of a section in one shot.

    Body (JSON):
        - lines: [ { line_order: int, line_content: str }, ... ]
    """
    try:
        try:
            post = OfficialPost.objects.prefetch_related("lines").get(offpost_id=offpost_id)
        except OfficialPost.DoesNotExist:
            return Response(
                {"error": "Official post section not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        lines_data = request.data.get("lines", [])

        if not isinstance(lines_data, list):
            return Response(
                {"error": "'lines' must be an array."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        for i, line in enumerate(lines_data):
            if not str(line.get("line_content", "")).strip():
                return Response(
                    {"error": f"Line {i + 1} content cannot be empty."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        actor = get_actor(request)

        post.lines.all().delete()
        OfficialPostLine.objects.bulk_create([
            OfficialPostLine(
                offpost      = post,
                line_order   = i + 1,
                line_content = line.get("line_content", "").strip(),
            )
            for i, line in enumerate(lines_data)
        ])

        post.offpost_updated_by = actor
        post.save()

        log_activity_and_notify(
            action      = ActivityLog.Action.UPDATE,
            object_repr = f"Official Post: {post.offpost_title}",
            notif_type  = Notification.NotifType.OFFICIAL_POST_UPDATED,
            recipients  = get_all_admins(),
            message     = f'Official post "{post.offpost_title}" was updated.',
            actor       = actor,
            obj         = post,
        )

        return Response(
            {
                "data":    OfficialPostSerializer(post).data,
                "message": f'"{post.offpost_title}" updated successfully.',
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
# TOGGLE STATUS
# ─────────────────────────────────────────────────────────────────────────────

@api_view(["POST"])
@permission_classes([IsAdminUser])
def toggle_official_post_status(request, offpost_id):
    """
    Toggles a section between active and inactive.
    """
    try:
        try:
            post = OfficialPost.objects.get(offpost_id=offpost_id)
        except OfficialPost.DoesNotExist:
            return Response(
                {"error": "Official post section not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        actor                = get_actor(request)
        new_status           = "inactive" if post.offpost_status == "active" else "active"
        post.offpost_status  = new_status
        post.offpost_updated_by = actor
        post.save()

        action = (
            ActivityLog.Action.DEACTIVATE
            if new_status == "inactive"
            else ActivityLog.Action.ACTIVATE
        )

        log_activity_and_notify(
            action      = action,
            object_repr = f"Official Post: {post.offpost_title}",
            notif_type  = Notification.NotifType.OFFICIAL_POST_UPDATED,
            recipients  = get_all_admins(),
            message     = f'Official post "{post.offpost_title}" set to {new_status}.',
            actor       = actor,
            obj         = post,
        )

        return Response(
            {
                "data":    OfficialPostSerializer(post).data,
                "message": f'"{post.offpost_title}" is now {new_status}.',
                "success": True,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"An error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

# MICHELLE ADDED

@api_view(["POST"])
@permission_classes([IsAdminUser])
def create_official_post(request):
    """
    Create a new post.
    Supports multiple posts in the same section.
    """
    try:
        data = request.data

        section_key = data.get("offpost_section_key")
        title = str(data.get("offpost_title", "")).strip()
        content = str(data.get("offpost_text", "")).strip()
        image = data.get("offpost_image") or None
        post_status = data.get("offpost_status", "active")
        lines = data.get("lines", [])

        valid_sections = dict(OfficialPost.SECTION_KEYS)

        if section_key not in valid_sections:
            return Response(
                {"error": "Please select a valid section."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not title or not content:
            return Response(
                {"error": "Title and text are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if post_status not in dict(OfficialPost.STATUS_CHOICES):
            return Response(
                {"error": "Invalid post status."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not isinstance(lines, list):
            return Response(
                {"error": "'lines' must be an array."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        for index, line in enumerate(lines):
            if not isinstance(line, dict) or not str(
                line.get("line_content", "")
            ).strip():
                return Response(
                    {"error": f"Line {index + 1} cannot be empty."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        actor = get_actor(request)

        with transaction.atomic():
            post = OfficialPost.objects.create(
                offpost_section_key=section_key,
                offpost_image=image,
                offpost_title=title,
                offpost_text=content,
                offpost_status=post_status,
                offpost_updated_by=actor,
            )

            OfficialPostLine.objects.bulk_create([
                OfficialPostLine(
                    offpost=post,
                    line_order=index + 1,
                    line_content=str(line["line_content"]).strip(),
                )
                for index, line in enumerate(lines)
            ])

        log_activity_and_notify(
            action=ActivityLog.Action.CREATE,
            object_repr=f"Official Post: {post.offpost_title}",
            notif_type=Notification.NotifType.OFFICIAL_POST_UPDATED,
            recipients=get_all_admins(),
            message=f'Official post "{post.offpost_title}" was created.',
            actor=actor,
            obj=post,
        )

        post.refresh_from_db()

        return Response(
            {
                "data": OfficialPostSerializer(post).data,
                "message": "Official post created successfully.",
                "success": True,
            },
            status=status.HTTP_201_CREATED,
        )

    except Exception as e:
        return Response(
            {"error": f"Unable to create official post: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(["PATCH"])
@permission_classes([IsAdminUser])
def update_official_post(request, offpost_id):
    """Edit a post's section, image, title, text, or status."""
    try:
        post = OfficialPost.objects.get(
            offpost_id=offpost_id,
            offpost_deleted_at__isnull=True,
        )
    except OfficialPost.DoesNotExist:
        return Response(
            {"error": "Official post not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    serializer = OfficialPostSerializer(
        post,
        data=request.data,
        partial=True,
    )

    if not serializer.is_valid():
        return Response(
            {"errors": serializer.errors},
            status=status.HTTP_400_BAD_REQUEST,
        )

    actor = get_actor(request)
    serializer.save(offpost_updated_by=actor)

    log_activity_and_notify(
        action=ActivityLog.Action.UPDATE,
        object_repr=f"Official Post: {post.offpost_title}",
        notif_type=Notification.NotifType.OFFICIAL_POST_UPDATED,
        recipients=get_all_admins(),
        message=f'Official post "{post.offpost_title}" was updated.',
        actor=actor,
        obj=post,
    )

    return Response(
        {
            "data": OfficialPostSerializer(post).data,
            "message": "Official post updated successfully.",
            "success": True,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["DELETE"])
@permission_classes([IsAdminUser])
def delete_official_post(request, offpost_id):
    """Soft-delete a post without permanently removing its data."""
    try:
        post = OfficialPost.objects.get(
            offpost_id=offpost_id,
            offpost_deleted_at__isnull=True,
        )
    except OfficialPost.DoesNotExist:
        return Response(
            {"error": "Official post not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    actor = get_actor(request)
    post.offpost_deleted_at = timezone.now()
    post.offpost_updated_by = actor
    post.save()

    log_activity_and_notify(
        action=ActivityLog.Action.DEACTIVATE,
        object_repr=f"Official Post: {post.offpost_title}",
        notif_type=Notification.NotifType.OFFICIAL_POST_UPDATED,
        recipients=get_all_admins(),
        message=f'Official post "{post.offpost_title}" was removed.',
        actor=actor,
        obj=post,
    )

    return Response(
        {
            "message": "Official post removed successfully.",
            "success": True,
        },
        status=status.HTTP_200_OK,
    )
    

@api_view(["GET"])
@permission_classes([])
def get_public_official_posts(request):
    """
    Returns active, non-deleted official posts.
    Used by the Public Website and Mobile App.
    """
    posts = (
        OfficialPost.objects
        .filter(
            offpost_status="active",
            offpost_deleted_at__isnull=True,
        )
        .prefetch_related("lines")
        .order_by("offpost_section_key", "offpost_id")
    )

    serializer = OfficialPostSerializer(posts, many=True)

    return Response(
        {
            "success": True,
            "count": len(serializer.data),
            "data": serializer.data,
        },
        status=status.HTTP_200_OK,
    )
