from pathlib import Path

from rest_framework import serializers

from django.conf import settings
from supabase import create_client

from .models import (
    ClinicAppointment,
    CommunityPost,
    CommunityPostMedia,
    CommunityComment,
    CommunityReaction,
    CommunityCommentReaction,
    CommunityPostReport,
    ClinicService,
    ClinicServiceDocument,
    OfficialPost,
    OfficialPostLine,
)


class ClinicAppointmentSerializer(serializers.ModelSerializer):
    status_label = serializers.CharField(
        source="get_status_display",
        read_only=True,
    )

    class Meta:
        model = ClinicAppointment
        fields = [
            "id",
            "patient_name",
            "appointment_date",
            "appointment_time",
            "service",
            "status",
            "status_label",
            "created_at",
            "updated_at",
        ]


class ClinicAppointmentCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClinicAppointment
        fields = [
            "patient_name",
            "appointment_date",
            "appointment_time",
            "service",
            "status",
        ]

class CommunityPostMediaSerializer(serializers.ModelSerializer):
    media_type = serializers.SerializerMethodField()

    class Meta:
        model = CommunityPostMedia
        fields = [
            "id",
            "media_link",
            "media_type",
            "created_at",
        ]
        read_only_fields = fields

    def get_media_type(self, obj):
        media_link = (obj.media_link or "").lower().split("?")[0]

        video_extensions = (".mp4", ".webm", ".mov", ".m4v")

        if media_link.endswith(video_extensions):
            return "video"

        return "image"


class CommunityPostSerializer(serializers.ModelSerializer):
    author_display = serializers.SerializerMethodField()
    likes_count = serializers.SerializerMethodField()
    user_reacted = serializers.SerializerMethodField()
    is_flagged = serializers.SerializerMethodField()
    is_mine = serializers.SerializerMethodField()
    # flagged_count goes up once per account that reports the post.
    report_count = serializers.IntegerField(
        source="flagged_count",
        read_only=True,
    )

    media_items = CommunityPostMediaSerializer(
        many=True,
        read_only=True,
    )

    class Meta:
        model = CommunityPost
        fields = [
            "id",
            "title",
            "content",
            "category",
            "is_anonymous",
            "author_name",
            "author_display",
            "likes_count",
            "user_reacted",
            "is_flagged",
            "report_count",
            "is_mine",
            "media_items",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "author_display",
            "likes_count",
            "user_reacted",
            "is_flagged",
            "is_mine",
            "media_items",
            "created_at",
            "updated_at",
        ]
        extra_kwargs = {
            "author_name": {
                "required": False,
                "allow_blank": True,
                "max_length": 150,
            },
        }

    def get_author_display(self, obj):
        if obj.is_anonymous:
            return "Anonymous"

        if obj.author_name:
            return obj.author_name

        if obj.author:
            return (
                obj.author.get_full_name()
                or getattr(obj.author, "username", "")
                or "Community Member"
            )

        return "Community Member"

    def get_likes_count(self, obj):
        return obj.reactions.count()

    def get_user_reacted(self, obj):
        request = self.context.get("request")

        if not request or not request.user.is_authenticated:
            return False

        return obj.reactions.filter(user=request.user).exists()

    def get_is_flagged(self, obj):
        return obj.flagged_count > 0

    def get_is_mine(self, obj):
        # True ONLY when the logged-in account wrote this post.
        request = self.context.get("request")

        if not request or not request.user.is_authenticated:
            return False

        return obj.author_id == request.user.id

    def validate_title(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                "Please enter a post title."
            )

        return value.strip()

    def validate_content(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                "Please enter post content."
            )

        return value.strip()

    def validate(self, attrs):
        is_anonymous = attrs.get("is_anonymous", True)
        name = (attrs.get("author_name") or "").strip()

        if not is_anonymous and not name:
            raise serializers.ValidationError(
                {"author_name": ["Please enter the name you want to show."]}
            )

        attrs["author_name"] = name
        return attrs


class CommunityReactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = CommunityReaction
        fields = [
            "id",
            "post",
            "user",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "user",
            "created_at",
        ]

class ClinicServiceDocumentSerializer(serializers.ModelSerializer):
    file = serializers.SerializerMethodField()
    original_name = serializers.SerializerMethodField()
    uploaded_at = serializers.SerializerMethodField()

    class Meta:
        model = ClinicServiceDocument
        fields = [
            "id",
            "file",
            "original_name",
            "uploaded_at",
        ]
        read_only_fields = fields

    def get_file(self, obj):
        if obj.proof_id and obj.proof.proof_document:
            try:
                stored_path = obj.proof.proof_document.name
                bucket_name, storage_path = stored_path.split("/", 1)

                supabase = create_client(
                    settings.SUPABASE_URL,
                    settings.SUPABASE_SERVICE_ROLE_KEY,
                )

                result = supabase.storage.from_(
                    bucket_name
                ).get_public_url(storage_path)

                if isinstance(result, dict):
                    return (
                        result.get("publicURL")
                        or result.get("publicUrl")
                    )

                return result

            except Exception as error:
                print("Could not retrieve clinic service document URL:", error)
                return None

        # Temporary fallback for records not yet migrated.
        try:
            return obj.file.url if obj.file else None
        except Exception:
            return None

    def get_original_name(self, obj):
        if obj.proof_id:
            return obj.proof.proof_name

        return obj.original_name

    def get_uploaded_at(self, obj):
        if obj.proof_id:
            return obj.proof.proof_created_at

        return obj.uploaded_at


class ClinicServiceSerializer(serializers.ModelSerializer):
    clinic_name = serializers.SerializerMethodField()
    documents = ClinicServiceDocumentSerializer(
        many=True,
        read_only=True,
    )

    class Meta:
        model = ClinicService
        fields = [
            "id",
            "clinic_name",
            "title",
            "category",
            "description",
            "status",
            "rejection_reason",
            "documents",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields

    def get_clinic_name(self, obj):
        clinic_user = obj.clinic

        return (
            clinic_user.get_full_name()
            or getattr(clinic_user, "username", "")
            or "Clinic"
        )


class ClinicServiceCreateSerializer(serializers.ModelSerializer):
    documents = serializers.ListField(
        child=serializers.FileField(),
        write_only=True,
        allow_empty=False,
        required=True,
    )

    class Meta:
        model = ClinicService
        fields = [
            "title",
            "category",
            "description",
            "documents",
        ]

    def validate_title(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                "Please enter a service name."
            )
        return value.strip()

    def validate_description(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                "Please enter a service description."
            )
        return value.strip()

    def validate_documents(self, files):
        if not files:
            raise serializers.ValidationError(
                "Upload at least one supporting document photo."
            )

        allowed_extensions = {".jpg", ".jpeg", ".png"}
        max_file_size = 5 * 1024 * 1024

        for uploaded_file in files:
            extension = Path(uploaded_file.name).suffix.lower()

            if extension not in allowed_extensions:
                raise serializers.ValidationError(
                    "Only JPG, JPEG, and PNG files are allowed."
                )

            if uploaded_file.size > max_file_size:
                raise serializers.ValidationError(
                    "Each photo must be 5 MB or smaller."
                )

            content_type = getattr(
                uploaded_file,
                "content_type",
                "",
            )

            if content_type not in {
                "image/jpeg",
                "image/png",
            }:
                raise serializers.ValidationError(
                    "Uploaded files must be JPEG or PNG images."
                )

        return files

class CommunityCommentSerializer(serializers.ModelSerializer):
    author_display = serializers.SerializerMethodField()
    reply_count = serializers.SerializerMethodField()
    likes_count = serializers.SerializerMethodField()
    user_liked = serializers.SerializerMethodField()
    replies = serializers.SerializerMethodField()

    class Meta:
        model = CommunityComment
        fields = [
            "id",
            "post",
            "parent_comment",
            "text",
            "is_anonymous",
            "author_display",
            "reply_count",
            "likes_count",
            "user_liked",
            "replies",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "post",
            "author_display",
            "reply_count",
            "likes_count",
            "user_liked",
            "replies",
            "created_at",
            "updated_at",
        ]

    def get_author_display(self, obj):
        if obj.is_anonymous:
            return "Anonymous"

        if obj.author:
            return (
                obj.author.get_full_name()
                or getattr(obj.author, "username", "")
                or "Community Member"
            )

        return "Community Member"

    def get_reply_count(self, obj):
        return obj.replies.filter(deleted_at__isnull=True).count()

    def get_likes_count(self, obj):
        return obj.reactions.count()

    def get_user_liked(self, obj):
        request = self.context.get("request")

        if not request or not request.user.is_authenticated:
            return False

        return obj.reactions.filter(user=request.user).exists()

    def get_replies(self, obj):
        replies = obj.replies.filter(
            deleted_at__isnull=True,
            archived_at__isnull=True,
        ).order_by("created_at")

        return CommunityCommentSerializer(
            replies,
            many=True,
            context=self.context,
        ).data

    def validate_text(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Please enter a comment."
            )

        if len(value) > 5000:
            raise serializers.ValidationError(
                "Comments must not exceed 5,000 characters."
            )

        return value

class CommunityPostReportSerializer(serializers.ModelSerializer):
    class Meta:
        model = CommunityPostReport
        fields = "__all__"
        read_only_fields = ["id", "created_at"]
        
# =========================================================
# COMMUNITY POST REACTIONS
# =========================================================

class CommunityReactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = CommunityReaction
        fields = "__all__"
        read_only_fields = ["id", "user", "created_at"]


# =========================================================
# COMMUNITY POST REPORTS
# =========================================================

class CommunityPostReportSerializer(serializers.ModelSerializer):
    class Meta:
        model = CommunityPostReport
        fields = "__all__"
        read_only_fields = [
            "id",
            "post",
            "reported_by",
            "created_at",
        ]
        
class OfficialPostLineSerializer(serializers.ModelSerializer):
    class Meta:
        model = OfficialPostLine
        fields = [
            "line_id",
            "line_order",
            "line_content",
        ]


class OfficialPostSerializer(serializers.ModelSerializer):
    lines = OfficialPostLineSerializer(many=True, read_only=True)

    class Meta:
        model = OfficialPost
        fields = [
            "offpost_id",
            "offpost_section_key",
            "offpost_title",
            "offpost_status",
            "offpost_image",
            "offpost_text",
            "offpost_created_at",
            "offpost_updated_at",
            "lines",
        ]