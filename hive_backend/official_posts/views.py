from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import OfficialPost, OfficialPostLine
from .serializers import OfficialPostSerializer
from notif_activity.services import log_activity_and_notify
from notif_activity.models import Notification, ActivityLog
from admin_account.views import get_all_admins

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