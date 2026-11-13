
from rest_framework import serializers

from .models import (
    OfficialPost,
    OfficialPostLine,
    OfficialPostSection,
    PreventionPostSection,
    PreventionPost,
    PreventionPostLine,
)


# ============================================================
# OFFICIAL POST SECTIONS
# ============================================================

class OfficialPostSectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = OfficialPostSection
        fields = [
            "offsection_id",
            "offsection_name",
            "offsection_key",
            "offsection_status",
            "offsection_created_at",
            "offsection_updated_at",
        ]

        read_only_fields = [
            "offsection_id",
            "offsection_key",
            "offsection_created_at",
            "offsection_updated_at",
        ]


# ============================================================
# OFFICIAL POSTS
# ============================================================

class OfficialPostLineSerializer(serializers.ModelSerializer):
    class Meta:
        model = OfficialPostLine
        fields = [
            "line_id",
            "line_order",
            "line_content",
        ]


class OfficialPostSerializer(serializers.ModelSerializer):
    lines = OfficialPostLineSerializer(
        many=True,
        read_only=True,
    )

    offpost_section = serializers.PrimaryKeyRelatedField(
        queryset=OfficialPostSection.objects.all()
    )

    offpost_section_name = serializers.CharField(
        source="offpost_section.offsection_name",
        read_only=True,
        allow_null=True,
    )

    offpost_section_key = serializers.CharField(
        source="offpost_section.offsection_key",
        read_only=True,
        allow_null=True,
    )

    offpost_updated_by = serializers.SerializerMethodField()

    def get_offpost_updated_by(self, obj):
        return (
            str(obj.offpost_updated_by)
            if obj.offpost_updated_by
            else None
        )

    class Meta:
        model = OfficialPost

        fields = [
            "offpost_id",
            "offpost_section",
            "offpost_section_name",
            "offpost_section_key",
            "offpost_image",
            "offpost_media_type",
            "offpost_title",
            "offpost_text",
            "offpost_status",
            "offpost_created_at",
            "offpost_updated_at",
            "offpost_deleted_at",
            "offpost_updated_by",
            "lines",
        ]

        read_only_fields = [
            "offpost_id",
            "offpost_section_name",
            "offpost_section_key",
            "offpost_created_at",
            "offpost_updated_at",
            "offpost_deleted_at",
            "offpost_updated_by",
            "lines",
        ]


# ============================================================
# PREVENTION SECTIONS
# ============================================================

class PreventionPostSectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = PreventionPostSection

        fields = [
            "prevsection_id",
            "prevsection_name",
            "prevsection_key",
            "prevsection_status",
            "prevsection_created_at",
            "prevsection_updated_at",
        ]

        read_only_fields = [
            "prevsection_id",
            "prevsection_key",
            "prevsection_created_at",
            "prevsection_updated_at",
        ]


# ============================================================
# PREVENTION POST LINES
# ============================================================

class PreventionPostLineSerializer(serializers.ModelSerializer):
    class Meta:
        model = PreventionPostLine

        fields = [
            "prevline_id",
            "prevline_order",
            "prevline_content",
        ]


# ============================================================
# PREVENTION POSTS
# ============================================================

class PreventionPostSerializer(serializers.ModelSerializer):
    lines = PreventionPostLineSerializer(
        many=True,
        read_only=True,
    )

    prevpost_section = serializers.PrimaryKeyRelatedField(
        queryset=PreventionPostSection.objects.filter(
            prevsection_status="active"
        )
    )

    prevpost_section_name = serializers.CharField(
        source="prevpost_section.prevsection_name",
        read_only=True,
    )

    prevpost_section_key = serializers.CharField(
        source="prevpost_section.prevsection_key",
        read_only=True,
    )

    prevpost_updated_by = serializers.SerializerMethodField()

    def get_prevpost_updated_by(self, obj):
        return (
            str(obj.prevpost_updated_by)
            if obj.prevpost_updated_by
            else None
        )

    class Meta:
        model = PreventionPost

        fields = [
            "prevpost_id",
            "prevpost_section",
            "prevpost_section_name",
            "prevpost_section_key",
            "prevpost_image",
            "prevpost_title",
            "prevpost_text",
            "prevpost_status",
            "prevpost_created_at",
            "prevpost_updated_at",
            "prevpost_deleted_at",
            "prevpost_updated_by",
            "lines",
        ]

        read_only_fields = [
            "prevpost_id",
            "prevpost_section_name",
            "prevpost_section_key",
            "prevpost_created_at",
            "prevpost_updated_at",
            "prevpost_deleted_at",
            "prevpost_updated_by",
            "lines",
        ]
