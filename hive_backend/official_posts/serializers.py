from rest_framework import serializers
from .models import OfficialPost, OfficialPostLine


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
    offpost_updated_by = serializers.SerializerMethodField()

    def get_offpost_updated_by(self, obj):
        return str(obj.offpost_updated_by) if obj.offpost_updated_by else None

    class Meta:
        model = OfficialPost
        fields = [
            "offpost_id",
            "offpost_section_key",
            "offpost_image",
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
            "offpost_created_at",
            "offpost_updated_at",
            "offpost_deleted_at",
            "offpost_updated_by",
            "lines",
        ]