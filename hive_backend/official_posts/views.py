
from rest_framework.decorators import api_view, permission_classes
from django.contrib.contenttypes.models import ContentType
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from datetime import timedelta

from notif_activity.services import (
    log_activity_and_notify,
    notify_all_community_users,
)
from notif_activity.models import Notification, ActivityLog
from admin_account.views import get_all_admins

from .models import (
    OfficialPost,
    OfficialPostLine,
    OfficialPostSection,
    PreventionPostSection,
    PreventionPost,
    PreventionPostLine,
)

from .serializers import (
    OfficialPostSerializer,
    OfficialPostSectionSerializer,
    PreventionPostSectionSerializer,
    PreventionPostSerializer,
)

from django.db import transaction
from django.utils import timezone


# ============================================================
# PERMISSION
# ============================================================

ADMIN_GROUP_ID = 1
PREVENTION_PUBLIC_LIMIT = 4
def _recently_logged(actor, obj, seconds=30):
    """True if this admin already logged an UPDATE on this record moments ago.
    The edit modals save in two requests (details, then lines), so without
    this a single Save produces two log entries and two sets of notifications."""
    return ActivityLog.objects.filter(
        log_actor=actor,
        log_action=ActivityLog.Action.UPDATE,
        log_content_type=ContentType.objects.get_for_model(obj),
        log_object_id=obj.pk,
        log_created_at__gte=timezone.now() - timedelta(seconds=seconds),
    ).exists()

class IsAdminUser(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False

        return (
            request.user.is_superuser
            or request.user.groups.filter(id=ADMIN_GROUP_ID).exists()
        )


def get_actor(request):
    return getattr(request.user, "userprofile", None)


# ============================================================
# PREVENTION PUBLIC DISPLAY LIMIT
# ============================================================
def lock_prevention_sections():
    """
    Locks Prevention sections during create/activation checks
    to help prevent concurrent requests from exceeding the limit.
    """
    list(
        PreventionPostSection.objects
        .select_for_update()
        .order_by("prevsection_id")
        .values_list("prevsection_id", flat=True)
    )


def get_active_public_prevention_count(exclude_post_id=None):
    """
    Counts active, non-deleted Prevention posts that belong
    to active sections and are eligible for public display.
    """
    posts = PreventionPost.objects.filter(
        prevpost_status="active",
        prevpost_deleted_at__isnull=True,
        prevpost_section__prevsection_status="active",
    )

    if exclude_post_id is not None:
        posts = posts.exclude(
            prevpost_id=exclude_post_id
        )

    return posts.count()

# ============================================================
# OFFICIAL SECTIONS - ACTIVE LIST
# ============================================================

@api_view(["GET"])
@permission_classes([])
def get_official_sections(request):
    """
    Returns active Official Post sections from the database.
    Used by the New Official Post modal.
    """

    sections = OfficialPostSection.objects.filter(
        offsection_status="active"
    ).order_by("offsection_name")

    serializer = OfficialPostSectionSerializer(
        sections,
        many=True,
    )

    return Response(
        {
            "success": True,
            "count": len(serializer.data),
            "data": serializer.data,
        },
        status=status.HTTP_200_OK,
    )


# ============================================================
# OFFICIAL POSTS - ADMIN LIST
# ============================================================

@api_view(["GET"])
@permission_classes([])
def get_official_posts(request):
    """
    Returns all official posts with their lines.

    Optional query parameter:
        status: active | inactive
    """

    try:
        posts = (
            OfficialPost.objects
            .filter(offpost_deleted_at__isnull=True)
            .select_related("offpost_section")
            .prefetch_related("lines")
            .all()
        )

        status_filter = request.query_params.get(
            "status", ""
        ).strip().lower()

        if status_filter in ["active", "inactive"]:
            posts = posts.filter(
                offpost_status=status_filter
            )

        serializer = OfficialPostSerializer(
            posts,
            many=True,
        )

        return Response(
            {
                "data": serializer.data,
                "success": True,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"An error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


# ============================================================
# OFFICIAL POSTS - CREATE
# ============================================================

@api_view(["POST"])
@permission_classes([IsAdminUser])
def create_official_post(request):
    """
    Creates a new Official Post using a database-driven section.

    Media:
        offpost_image stores the uploaded Supabase URL.
        offpost_media_type stores either image or video.
    """

    try:
        data = request.data

        section_id = data.get("offpost_section")

        title = str(
            data.get("offpost_title", "")
        ).strip()

        content = str(
            data.get("offpost_text", "")
        ).strip()

        image = data.get("offpost_image") or None

        media_type = data.get(
            "offpost_media_type"
        ) or None

        post_status = data.get(
            "offpost_status",
            "active",
        )

        lines = data.get("lines", [])

        # ----------------------------------------------------
        # VALIDATE SELECTED SECTION
        # ----------------------------------------------------

        if not section_id:
            return Response(
                {"error": "Please select an official post section."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            section = OfficialPostSection.objects.get(
                offsection_id=section_id,
                offsection_status="active",
            )

        except (
            OfficialPostSection.DoesNotExist,
            ValueError,
            TypeError,
        ):
            return Response(
                {
                    "error": (
                        "Selected official post section "
                        "is invalid or inactive."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # ----------------------------------------------------
        # VALIDATE TITLE AND CONTENT
        # ----------------------------------------------------

        if not title or not content:
            return Response(
                {"error": "Title and text are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # ----------------------------------------------------
        # VALIDATE MEDIA TYPE
        # ----------------------------------------------------

        if media_type and media_type not in ["image", "video"]:
            return Response(
                {
                    "error": (
                        "Media type must be either image or video."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if image and not media_type:
            return Response(
                {
                    "error": (
                        "Please specify whether the uploaded "
                        "media is an image or video."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if media_type and not image:
            return Response(
                {
                    "error": (
                        "A media URL is required when a media "
                        "type is selected."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # ----------------------------------------------------
        # VALIDATE POST STATUS
        # ----------------------------------------------------

        if post_status not in dict(
            OfficialPost.STATUS_CHOICES
        ):
            return Response(
                {"error": "Invalid post status."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # ----------------------------------------------------
        # VALIDATE LINES
        # ----------------------------------------------------

        if not isinstance(lines, list):
            return Response(
                {"error": "'lines' must be an array."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        for index, line in enumerate(lines):
            if (
                not isinstance(line, dict)
                or not str(
                    line.get("line_content", "")
                ).strip()
            ):
                return Response(
                    {
                        "error": (
                            f"Line {index + 1} cannot be empty."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

        actor = get_actor(request)

        # ----------------------------------------------------
        # CREATE POST AND LINES
        # ----------------------------------------------------

        with transaction.atomic():

            post = OfficialPost.objects.create(
                offpost_section=section,

                # Compatibility with the old section field.
                offpost_section_key=section.offsection_key,

                offpost_image=image,
                offpost_media_type=media_type,

                offpost_title=title,
                offpost_text=content,
                offpost_status=post_status,
                offpost_updated_by=actor,
            )

            OfficialPostLine.objects.bulk_create([
                OfficialPostLine(
                    offpost=post,
                    line_order=index + 1,
                    line_content=str(
                        line["line_content"]
                    ).strip(),
                )
                for index, line in enumerate(lines)
            ])

        # ----------------------------------------------------
        # ACTIVITY LOG AND NOTIFICATION
        # ----------------------------------------------------

        log_activity_and_notify(
            action=ActivityLog.Action.ADD,
            object_repr=f"Official Post: {post.offpost_title}",
            notif_type=Notification.NotifType.OFFICIAL_POST_UPDATED,
            recipients=get_all_admins(),
            message=(
                f'Official post "{post.offpost_title}" was created.'
            ),
            actor=actor,
            obj=post,
        )
        
        # Notify active Community accounts about the new Official Post.
        if (
            post.offpost_status == "active"
            and post.offpost_deleted_at is None
        ):
            notify_all_community_users(
                message=(
                    f'New HIVe educational post available: '
                    f'"{post.offpost_title}".'
                ),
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
            {
                "error": (
                    f"Unable to create official post: {str(e)}"
                )
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


# ============================================================
# OFFICIAL POSTS - UPDATE
# ============================================================

@api_view(["PATCH"])
@permission_classes([IsAdminUser])
def update_official_post(request, offpost_id):
    """
    Updates an Official Post's section, media URL,
    media type, title, text, or status.
    """

    try:
        post = OfficialPost.objects.select_related(
            "offpost_section"
        ).get(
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

    # --------------------------------------------------------
    # VALIDATE MEDIA URL AND TYPE WHEN PROVIDED
    # --------------------------------------------------------

    validated_data = serializer.validated_data

    new_media_url = validated_data.get(
        "offpost_image",
        post.offpost_image,
    )

    new_media_type = validated_data.get(
        "offpost_media_type",
        post.offpost_media_type,
    )

    if new_media_type and new_media_type not in ["image", "video"]:
        return Response(
            {
                "error": (
                    "Media type must be either image or video."
                )
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if new_media_url and not new_media_type:
        return Response(
            {
                "error": (
                    "Please specify whether the uploaded "
                    "media is an image or video."
                )
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if new_media_type and not new_media_url:
        return Response(
            {
                "error": (
                    "A media URL is required when a media "
                    "type is selected."
                )
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    actor = get_actor(request)

    updated_post = serializer.save(
        offpost_updated_by=actor
    )

    # Keep the old compatibility field synchronized.
    if updated_post.offpost_section:
        updated_post.offpost_section_key = (
            updated_post.offpost_section.offsection_key
        )

        updated_post.save(
            update_fields=["offpost_section_key"]
        )

    if not _recently_logged(actor, post):
        log_activity_and_notify(
            action=ActivityLog.Action.UPDATE,
            object_repr=f"Official Post: {post.offpost_title}",
            notif_type=Notification.NotifType.OFFICIAL_POST_UPDATED,
            recipients=get_all_admins(),
            message=(
                f'Official post "{post.offpost_title}" was updated.'
            ),
            actor=actor,
            obj=post,
        )
        
        # Notify Community about updates to active Official Posts.
        if (
            post.offpost_status == "active"
            and post.offpost_deleted_at is None
        ):
            notify_all_community_users(
                message=(
                    f'HIVe educational post updated: '
                    f'"{post.offpost_title}".'
                ),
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


# ============================================================
# OFFICIAL POSTS - UPDATE LINES
# ============================================================

@api_view(["POST"])
@permission_classes([IsAdminUser])
def update_official_post_lines(request, offpost_id):
    """
    Replaces all lines of an Official Post.
    """

    try:
        try:
            post = OfficialPost.objects.prefetch_related(
                "lines"
            ).get(
                offpost_id=offpost_id
            )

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

        for index, line in enumerate(lines_data):
            if not str(
                line.get("line_content", "")
            ).strip():
                return Response(
                    {
                        "error": (
                            f"Line {index + 1} content cannot be empty."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

        actor = get_actor(request)

        post.lines.all().delete()

        OfficialPostLine.objects.bulk_create([
            OfficialPostLine(
                offpost=post,
                line_order=index + 1,
                line_content=str(
                    line.get("line_content", "")
                ).strip(),
            )
            for index, line in enumerate(lines_data)
        ])

        post.offpost_updated_by = actor
        post.save()

        if not _recently_logged(actor, post):
            log_activity_and_notify(
                action=ActivityLog.Action.UPDATE,
                object_repr=f"Official Post: {post.offpost_title}",
                notif_type=Notification.NotifType.OFFICIAL_POST_UPDATED,
                recipients=get_all_admins(),
                message=(
                    f'Official post "{post.offpost_title}" was updated.'
                ),
                actor=actor,
                obj=post,
            )
            
            # Notify Community about updated Official Post content.
            if (
                post.offpost_status == "active"
                and post.offpost_deleted_at is None
            ):
                notify_all_community_users(
                    message=(
                        f'New educational information is available in: '
                        f'"{post.offpost_title}".'
                    ),
                    actor=actor,
                    obj=post,
                )

        return Response(
            {
                "data": OfficialPostSerializer(post).data,
                "message": (
                    f'"{post.offpost_title}" updated successfully.'
                ),
                "success": True,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"An error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


# ============================================================
# OFFICIAL POSTS - TOGGLE STATUS
# ============================================================

@api_view(["POST"])
@permission_classes([IsAdminUser])
def toggle_official_post_status(request, offpost_id):
    """
    Toggles an Official Post between active and inactive.
    """

    try:
        try:
            post = OfficialPost.objects.get(
                offpost_id=offpost_id
            )

        except OfficialPost.DoesNotExist:
            return Response(
                {"error": "Official post section not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        actor = get_actor(request)

        new_status = (
            "inactive"
            if post.offpost_status == "active"
            else "active"
        )

        post.offpost_status = new_status
        post.offpost_updated_by = actor
        post.save()

        action = (
            ActivityLog.Action.DEACTIVATE
            if new_status == "inactive"
            else ActivityLog.Action.ACTIVATE
        )
        
        log_activity_and_notify(
            action=action,
            object_repr=f"Official Post: {post.offpost_title}",
            notif_type=Notification.NotifType.OFFICIAL_POST_UPDATED,
            recipients=get_all_admins(),
            message=(
                f'Official post "{post.offpost_title}" '
                f"set to {new_status}."
            ),
            actor=actor,
            obj=post,
        )
        
        # Notify Community only when the Official Post is activated.
        if (
            new_status == "active"
            and post.offpost_deleted_at is None
        ):
            notify_all_community_users(
                message=(
                    f'New HIVe educational content is now available: '
                    f'"{post.offpost_title}".'
                ),
                actor=actor,
                obj=post,
            )

        return Response(
            {
                "data": OfficialPostSerializer(post).data,
                "message": (
                    f'"{post.offpost_title}" is now {new_status}.'
                ),
                "success": True,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"An error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


# ============================================================
# OFFICIAL POSTS - DELETE
# ============================================================

@api_view(["DELETE"])
@permission_classes([IsAdminUser])
def delete_official_post(request, offpost_id):
    """
    Soft-deletes an Official Post.
    """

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
        message=(
            f'Official post "{post.offpost_title}" was removed.'
        ),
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


# ============================================================
# OFFICIAL POSTS - PUBLIC LIST
# ============================================================

@api_view(["GET"])
@permission_classes([])
def get_public_official_posts(request):
    """
    Returns active, non-deleted Official Posts
    belonging to active Official Post sections.
    """

    posts = (
        OfficialPost.objects
        .filter(
            offpost_status="active",
            offpost_deleted_at__isnull=True,
            offpost_section__offsection_status="active",
        )
        .select_related("offpost_section")
        .prefetch_related("lines")
        .order_by(
            "offpost_section__offsection_name",
            "offpost_id",
        )
    )

    serializer = OfficialPostSerializer(
        posts,
        many=True,
    )

    return Response(
        {
            "success": True,
            "count": len(serializer.data),
            "data": serializer.data,
        },
        status=status.HTTP_200_OK,
    )


# ============================================================
# PREVENTION SECTIONS - ADMIN LIST
# ============================================================

@api_view(["GET"])
@permission_classes([IsAdminUser])
def get_prevention_sections(request):
    sections = PreventionPostSection.objects.all()

    serializer = PreventionPostSectionSerializer(
        sections,
        many=True,
    )

    return Response(
        {
            "success": True,
            "count": len(serializer.data),
            "data": serializer.data,
        },
        status=status.HTTP_200_OK,
    )


# ============================================================
# PREVENTION SECTIONS - CREATE
# ============================================================

@api_view(["POST"])
@permission_classes([IsAdminUser])
def create_prevention_section(request):
    name = str(
        request.data.get("prevsection_name", "")
    ).strip()

    if not name:
        return Response(
            {"error": "Section name is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if PreventionPostSection.objects.filter(
        prevsection_name__iexact=name
    ).exists():
        return Response(
            {"error": "This section already exists."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    serializer = PreventionPostSectionSerializer(
        data={"prevsection_name": name}
    )

    if serializer.is_valid():
        serializer.save()

        return Response(
            {
                "success": True,
                "message": "Prevention section created successfully.",
                "data": serializer.data,
            },
            status=status.HTTP_201_CREATED,
        )

    return Response(
        {"errors": serializer.errors},
        status=status.HTTP_400_BAD_REQUEST,
    )


# ============================================================
# PREVENTION SECTIONS - UPDATE NAME
# ============================================================

@api_view(["PATCH"])
@permission_classes([IsAdminUser])
def update_prevention_section(request, prevsection_id):
    try:
        section = PreventionPostSection.objects.get(
            prevsection_id=prevsection_id
        )

    except PreventionPostSection.DoesNotExist:
        return Response(
            {"error": "Prevention section not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    name = str(
        request.data.get("prevsection_name", "")
    ).strip()

    if not name:
        return Response(
            {"error": "Section name is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if PreventionPostSection.objects.filter(
        prevsection_name__iexact=name
    ).exclude(
        prevsection_id=prevsection_id
    ).exists():
        return Response(
            {"error": "This section name already exists."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    section.prevsection_name = name
    section.save()

    return Response(
        {
            "success": True,
            "message": "Prevention section updated successfully.",
            "data": PreventionPostSectionSerializer(section).data,
        },
        status=status.HTTP_200_OK,
    )


# ============================================================
# PREVENTION SECTIONS - TOGGLE STATUS
# ============================================================

@api_view(["POST"])
@permission_classes([IsAdminUser])
def toggle_prevention_section_status(request, prevsection_id):
    try:
        with transaction.atomic():

            # Lock all Prevention sections in a consistent order.
            lock_prevention_sections()

            section = PreventionPostSection.objects.get(
                prevsection_id=prevsection_id
            )

            new_status = (
                "inactive"
                if section.prevsection_status == "active"
                else "active"
            )

            if new_status == "active":

                # Count posts currently visible publicly.
                active_public_count = (
                    get_active_public_prevention_count()
                )

                # Count active posts in the section being activated.
                posts_in_section = PreventionPost.objects.filter(
                    prevpost_section=section,
                    prevpost_status="active",
                    prevpost_deleted_at__isnull=True,
                ).count()

                # Prevent exceeding the four-post public limit.
                if (
                    active_public_count + posts_in_section
                    > PREVENTION_PUBLIC_LIMIT
                ):
                    return Response(
                        {
                            "success": False,
                            "error": (
                                "This section cannot be activated because "
                                "its active posts would exceed the public "
                                "Prevention post limit."
                            ),
                            "active_public_count": active_public_count,
                            "posts_in_section": posts_in_section,
                            "public_limit": PREVENTION_PUBLIC_LIMIT,
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

            section.prevsection_status = new_status
            section.save(update_fields=["prevsection_status"])

        return Response(
            {
                "success": True,
                "message": (
                    f'Section "{section.prevsection_name}" is now '
                    f"{section.prevsection_status}."
                ),
                "data": PreventionPostSectionSerializer(section).data,
            },
            status=status.HTTP_200_OK,
        )

    except PreventionPostSection.DoesNotExist:
        return Response(
            {"error": "Prevention section not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

# ============================================================
# PREVENTION SECTIONS - PUBLIC ACTIVE LIST
# ============================================================

@api_view(["GET"])
@permission_classes([])
def get_public_prevention_sections(request):
    sections = PreventionPostSection.objects.filter(
        prevsection_status="active"
    )

    serializer = PreventionPostSectionSerializer(
        sections,
        many=True,
    )

    return Response(
        {
            "success": True,
            "count": len(serializer.data),
            "data": serializer.data,
        },
        status=status.HTTP_200_OK,
    )


# ============================================================
# PREVENTION POSTS - ADMIN LIST
# ============================================================

@api_view(["GET"])
@permission_classes([IsAdminUser])
def get_prevention_posts(request):
    try:
        posts = (
            PreventionPost.objects
            .filter(prevpost_deleted_at__isnull=True)
            .select_related("prevpost_section")
            .prefetch_related("lines")
        )

        status_filter = request.query_params.get(
            "status", ""
        ).strip().lower()

        if status_filter in ["active", "inactive"]:
            posts = posts.filter(
                prevpost_status=status_filter
            )

        serializer = PreventionPostSerializer(
            posts,
            many=True,
        )

        return Response(
            {
                "success": True,
                "count": len(serializer.data),
                "data": serializer.data,
                "active_public_count": get_active_public_prevention_count(),
                "public_limit": PREVENTION_PUBLIC_LIMIT,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


# ============================================================
# PREVENTION POSTS - CREATE
# ============================================================

@api_view(["POST"])
@permission_classes([IsAdminUser])
def create_prevention_post(request):
    try:
        data = request.data

        section_id = data.get("prevpost_section")

        title = str(
            data.get("prevpost_title", "")
        ).strip()

        content = str(
            data.get("prevpost_text", "")
        ).strip()

        image = data.get("prevpost_image") or None

        post_status = data.get(
            "prevpost_status",
            "active",
        )

        lines = data.get("lines", [])

        if not section_id:
            return Response(
                {"error": "Please select a prevention section."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            section = PreventionPostSection.objects.get(
                prevsection_id=section_id,
                prevsection_status="active",
            )

        except (
            PreventionPostSection.DoesNotExist,
            ValueError,
            TypeError,
        ):
            return Response(
                {
                    "error": (
                        "Selected prevention section "
                        "is invalid or inactive."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not title or not content:
            return Response(
                {"error": "Title and text are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if post_status not in dict(
            PreventionPost.STATUS_CHOICES
        ):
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
            if (
                not isinstance(line, dict)
                or not str(
                    line.get("prevline_content", "")
                ).strip()
            ):
                return Response(
                    {
                        "error": (
                            f"Line {index + 1} cannot be empty."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

        actor = get_actor(request)

        with transaction.atomic():

            lock_prevention_sections()

            # Revalidate the selected section after acquiring the lock.
            try:
                section = PreventionPostSection.objects.get(
                    prevsection_id=section_id,
                    prevsection_status="active",
                )
            except PreventionPostSection.DoesNotExist:
                return Response(
                    {
                        "error": (
                            "Selected prevention section "
                            "is invalid or inactive."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            current_count = get_active_public_prevention_count()

            if (
                post_status == "active"
                and current_count >= PREVENTION_PUBLIC_LIMIT
            ):
                return Response(
                    {
                        "success": False,
                        "error": (
                            "You have reached the maximum of "
                            "4 active Prevention posts for the "
                            "Community page. Please deactivate "
                            "an existing post before publishing "
                            "another one."
                        ),
                        "active_public_count": current_count + 1,
                        "public_limit": PREVENTION_PUBLIC_LIMIT,
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            post = PreventionPost.objects.create(
                prevpost_section=section,
                prevpost_image=image,
                prevpost_title=title,
                prevpost_text=content,
                prevpost_status=post_status,
                prevpost_updated_by=actor,
            )

            PreventionPostLine.objects.bulk_create([
                PreventionPostLine(
                    prevpost=post,
                    prevline_order=index + 1,
                    prevline_content=str(
                        line["prevline_content"]
                    ).strip(),
                )
                for index, line in enumerate(lines)
            ])

        log_activity_and_notify(
            action=ActivityLog.Action.ADD,
            object_repr=f"Prevention Post: {post.prevpost_title}",
            notif_type=Notification.NotifType.OFFICIAL_POST_UPDATED,
            recipients=get_all_admins(),
            message=(
                f'Prevention post "{post.prevpost_title}" was created.'
            ),
            actor=actor,
            obj=post,
        )

        if (
            post.prevpost_status == "active"
            and post.prevpost_deleted_at is None
        ):
            notify_all_community_users(
                message=(
                    f'New HIV prevention information is available: '
                    f'"{post.prevpost_title}".'
                ),
                actor=actor,
                obj=post,
            )

        post.refresh_from_db()

        return Response(
            {
                "data": PreventionPostSerializer(post).data,
                "message": "Prevention post created successfully.",
                "success": True,
                "active_public_count": get_active_public_prevention_count(),
                "public_limit": PREVENTION_PUBLIC_LIMIT,
            },
            status=status.HTTP_201_CREATED,
        )

    except Exception as e:
        return Response(
            {
                "error": (
                    f"Unable to create prevention post: {str(e)}"
                )
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
        


# ============================================================
# PREVENTION POSTS - UPDATE
# ============================================================

@api_view(["PATCH"])
@permission_classes([IsAdminUser])
def update_prevention_post(request, prevpost_id):
    try:
        actor = get_actor(request)

        with transaction.atomic():

            lock_prevention_sections()

            try:
                post = PreventionPost.objects.select_for_update().get(
                    prevpost_id=prevpost_id,
                    prevpost_deleted_at__isnull=True,
                )

            except PreventionPost.DoesNotExist:
                return Response(
                    {"error": "Prevention post not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )

            serializer = PreventionPostSerializer(
                post,
                data=request.data,
                partial=True,
            )

            if not serializer.is_valid():
                return Response(
                    {"errors": serializer.errors},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            new_status = serializer.validated_data.get(
                "prevpost_status",
                post.prevpost_status,
            )

            new_section = serializer.validated_data.get(
                "prevpost_section",
                post.prevpost_section,
            )

            if (
                new_status == "active"
                and new_section
                and new_section.prevsection_status == "active"
            ):
                current_count = get_active_public_prevention_count(
                    exclude_post_id=post.prevpost_id
                )

                if current_count >= PREVENTION_PUBLIC_LIMIT:
                    return Response(
                        {
                            "success": False,
                            "error": (
                                "Cannot publish this Prevention post. "
                                "The Community page already has "
                                "4 active Prevention posts. "
                                "Deactivate an existing post first."
                            ),
                            "active_public_count": current_count + 1,
                            "public_limit": PREVENTION_PUBLIC_LIMIT,
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

            serializer.save(
                prevpost_updated_by=actor
            )

        if not _recently_logged(actor, post):
            log_activity_and_notify(
                action=ActivityLog.Action.UPDATE,
                object_repr=f"Prevention Post: {post.prevpost_title}",
                notif_type=Notification.NotifType.OFFICIAL_POST_UPDATED,
                recipients=get_all_admins(),
                message=(
                    f'Prevention post "{post.prevpost_title}" was updated.'
                ),
                actor=actor,
                obj=post,
            )
            
            # Notify Community about updates to active Prevention Posts.
            if (
                post.prevpost_status == "active"
                and post.prevpost_deleted_at is None
            ):
                notify_all_community_users(
                    message=(
                        f'HIV prevention information updated: '
                        f'"{post.prevpost_title}".'
                    ),
                    actor=actor,
                    obj=post,
                )

            return Response(
                {
                    "data": PreventionPostSerializer(post).data,
                    "message": "Prevention post updated successfully.",
                    "success": True,
                    "active_public_count": get_active_public_prevention_count(),
                    "public_limit": PREVENTION_PUBLIC_LIMIT,
                },
                status=status.HTTP_200_OK,
            )

    except Exception as e:
        return Response(
            {
                "error": (
                    f"Unable to update prevention post: {str(e)}"
                )
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


# ============================================================
# PREVENTION POSTS - UPDATE LINES
# ============================================================

@api_view(["POST"])
@permission_classes([IsAdminUser])
def update_prevention_post_lines(request, prevpost_id):
    try:
        post = PreventionPost.objects.prefetch_related(
            "lines"
        ).get(
            prevpost_id=prevpost_id,
            prevpost_deleted_at__isnull=True,
        )

    except PreventionPost.DoesNotExist:
        return Response(
            {"error": "Prevention post not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    lines_data = request.data.get("lines", [])

    if not isinstance(lines_data, list):
        return Response(
            {"error": "'lines' must be an array."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    for index, line in enumerate(lines_data):
        if (
            not isinstance(line, dict)
            or not str(
                line.get("prevline_content", "")
            ).strip()
        ):
            return Response(
                {
                    "error": (
                        f"Line {index + 1} cannot be empty."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

    actor = get_actor(request)

    with transaction.atomic():
        post.lines.all().delete()

        PreventionPostLine.objects.bulk_create([
            PreventionPostLine(
                prevpost=post,
                prevline_order=index + 1,
                prevline_content=str(
                    line["prevline_content"]
                ).strip(),
            )
            for index, line in enumerate(lines_data)
        ])

        post.prevpost_updated_by = actor
        post.save()

    if not _recently_logged(actor, post):
        log_activity_and_notify(
            action=ActivityLog.Action.UPDATE,
            object_repr=f"Prevention Post: {post.prevpost_title}",
            notif_type=Notification.NotifType.OFFICIAL_POST_UPDATED,
            recipients=get_all_admins(),
            message=(
                f'Prevention post "{post.prevpost_title}" was updated.'
            ),
            actor=actor,
            obj=post,
        )
        
        # Notify Community about updated Prevention Post content.
        if (
            post.prevpost_status == "active"
            and post.prevpost_deleted_at is None
        ):
            notify_all_community_users(
                message=(
                    f'New HIV prevention information is available in: '
                    f'"{post.prevpost_title}".'
                ),
                actor=actor,
                obj=post,
            )

    return Response(
        {
            "data": PreventionPostSerializer(post).data,
            "message": "Prevention post updated successfully.",
            "success": True,
        },
        status=status.HTTP_200_OK,
    )


# ============================================================
# PREVENTION POSTS - TOGGLE STATUS
# ============================================================

@api_view(["POST"])
@permission_classes([IsAdminUser])
def toggle_prevention_post_status(request, prevpost_id):
    try:
        actor = get_actor(request)

        with transaction.atomic():

            lock_prevention_sections()

            try:
                post = PreventionPost.objects.select_for_update().get(
                    prevpost_id=prevpost_id,
                    prevpost_deleted_at__isnull=True,
                )

            except PreventionPost.DoesNotExist:
                return Response(
                    {"error": "Prevention post not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )

            new_status = (
                "inactive"
                if post.prevpost_status == "active"
                else "active"
            )

            if (
                new_status == "active"
                and post.prevpost_section
                and post.prevpost_section.prevsection_status == "active"
            ):
                current_count = get_active_public_prevention_count(
                    exclude_post_id=post.prevpost_id
                )

                if current_count >= PREVENTION_PUBLIC_LIMIT:
                    return Response(
                        {
                            "success": False,
                            "error": (
                                "Cannot activate this Prevention post. "
                                "The Community page already has "
                                "4 active Prevention posts. "
                                "Deactivate an existing post first."
                            ),
                            "active_public_count": current_count + 1,
                            "public_limit": PREVENTION_PUBLIC_LIMIT,
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

            post.prevpost_status = new_status
            post.prevpost_updated_by = actor
            post.save()

        action = (
            ActivityLog.Action.DEACTIVATE
            if new_status == "inactive"
            else ActivityLog.Action.ACTIVATE
        )

        log_activity_and_notify(
            action=action,
            object_repr=f"Prevention Post: {post.prevpost_title}",
            notif_type=Notification.NotifType.OFFICIAL_POST_UPDATED,
            recipients=get_all_admins(),
            message=(
                f'Prevention post "{post.prevpost_title}" '
                f"set to {new_status}."
            ),
            actor=actor,
            obj=post,
        )

        if (
            new_status == "active"
            and post.prevpost_deleted_at is None
        ):
            notify_all_community_users(
                message=(
                    f'New HIV prevention content is now available: '
                    f'"{post.prevpost_title}".'
                ),
                actor=actor,
                obj=post,
            )

        return Response(
            {
                "data": PreventionPostSerializer(post).data,
                "message": (
                    f'"{post.prevpost_title}" is now {new_status}.'
                ),
                "success": True,
                "active_public_count": get_active_public_prevention_count(),
                "public_limit": PREVENTION_PUBLIC_LIMIT,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {
                "error": (
                    f"Unable to update Prevention post status: {str(e)}"
                )
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

# ============================================================
# PREVENTION POSTS - DELETE
# ============================================================
@api_view(["DELETE"])
@permission_classes([IsAdminUser])
def delete_prevention_post(request, prevpost_id):
    try:
        actor = get_actor(request)

        with transaction.atomic():
            # Lock Prevention sections to coordinate with
            # other operations enforcing the public limit.
            lock_prevention_sections()

            try:
                post = PreventionPost.objects.select_for_update().get(
                    prevpost_id=prevpost_id,
                    prevpost_deleted_at__isnull=True,
                )

            except PreventionPost.DoesNotExist:
                return Response(
                    {"error": "Prevention post not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )

            # Soft-delete the post.
            post.prevpost_deleted_at = timezone.now()
            post.prevpost_updated_by = actor

            post.save(
                update_fields=[
                    "prevpost_deleted_at",
                    "prevpost_updated_by",
                ]
            )

        # Notify admins after the database transaction succeeds.
        log_activity_and_notify(
            action=ActivityLog.Action.DEACTIVATE,
            object_repr=f"Prevention Post: {post.prevpost_title}",
            notif_type=Notification.NotifType.OFFICIAL_POST_UPDATED,
            recipients=get_all_admins(),
            message=(
                f'Prevention post "{post.prevpost_title}" was removed.'
            ),
            actor=actor,
            obj=post,
        )

        return Response(
            {
                "message": "Prevention post removed successfully.",
                "success": True,
                "active_public_count": get_active_public_prevention_count(),
                "public_limit": PREVENTION_PUBLIC_LIMIT,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {
                "error": (
                    f"Unable to delete Prevention post: {str(e)}"
                )
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

# ============================================================
# PREVENTION POSTS - PUBLIC LIST
# ============================================================

@api_view(["GET"])
@permission_classes([])
def get_public_prevention_posts(request):
    posts = (
        PreventionPost.objects
        .filter(
            prevpost_status="active",
            prevpost_deleted_at__isnull=True,
            prevpost_section__prevsection_status="active",
        )
        .select_related("prevpost_section")
        .prefetch_related("lines")
        .order_by(
            "-prevpost_updated_at",
            "-prevpost_id",
        )[:PREVENTION_PUBLIC_LIMIT]
    )

    serializer = PreventionPostSerializer(
        posts,
        many=True,
    )

    return Response(
        {
            "success": True,
            "count": len(serializer.data),
            "data": serializer.data,
            "limit": PREVENTION_PUBLIC_LIMIT,
        },
        status=status.HTTP_200_OK,
    )

# ============================================================
# OFFICIAL SECTIONS - CREATE
# ============================================================

@api_view(["POST"])
@permission_classes([IsAdminUser])
def create_official_section(request):
    """
    Creates a new Official Post section.
    Only administrators can create sections.
    """

    name = str(
        request.data.get("offsection_name", "")
    ).strip()

    # Validate section name
    if not name:
        return Response(
            {"error": "Section name is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(name) > 150:
        return Response(
            {"error": "Section name cannot exceed 150 characters."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Prevent duplicate section names
    if OfficialPostSection.objects.filter(
        offsection_name__iexact=name
    ).exists():
        return Response(
            {"error": "This official section already exists."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    serializer = OfficialPostSectionSerializer(
        data={
            "offsection_name": name,
            "offsection_status": "active",
        }
    )

    if serializer.is_valid():
        serializer.save()

        return Response(
            {
                "success": True,
                "message": "Official section created successfully.",
                "data": serializer.data,
            },
            status=status.HTTP_201_CREATED,
        )

    return Response(
        {
            "success": False,
            "errors": serializer.errors,
        },
        status=status.HTTP_400_BAD_REQUEST,
    )