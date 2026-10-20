
from pathlib import Path

from rest_framework import serializers

from .models import (
    ClinicAppointment,
    CommunityPost,
    ClinicService,
    ClinicServiceDocument,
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


class CommunityPostSerializer(serializers.ModelSerializer):
    author_display = serializers.SerializerMethodField()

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
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "author_name",
            "author_display",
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
                or obj.author_name
                or "Community Member"
            )

        return obj.author_name or "Community Member"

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


class ClinicServiceDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClinicServiceDocument
        fields = [
            "id",
            "file",
            "original_name",
            "uploaded_at",
        ]
        read_only_fields = fields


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
