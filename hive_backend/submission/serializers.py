from rest_framework import serializers
from .models import DataRequestType, DataRequest, Feedback, FlaggedContent, AccountAppeal

class DataRequestTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model  = DataRequestType
        fields = ["req_type_id", "req_desc", "req_created_at"]


class DataRequestSerializer(serializers.ModelSerializer):
    req_responded_by = serializers.SerializerMethodField()
    req_type_desc = serializers.SerializerMethodField()

    def get_req_responded_by(self, obj):
        return str(obj.req_responded_by) if obj.req_responded_by else None

    def get_req_type_desc(self, obj):
        return obj.req_type.req_desc if obj.req_type else None

    class Meta:
        model = DataRequest
        fields = [
            "req_id",
            "req_title",
            "req_requested_data",
            "req_location",
            "req_date_coverage",
            "req_purpose",
            "req_description",
            "req_email",
            "req_status",
            "req_created_at",
            "req_completed_at",
            "req_responded_by",
            "req_type_id",
            "req_type_desc",
        ] 


class FeedbackSerializer(serializers.ModelSerializer):
    fd_responded_by = serializers.SerializerMethodField()

    def get_fd_responded_by(self, obj):
        return str(obj.fd_responded_by) if obj.fd_responded_by else None

    class Meta:
        model  = Feedback
        fields = [
            "fd_id",
            "fd_message",
            "fd_email",
            "fd_rating",
            "fd_status",
            "fd_created_at",
            "fd_completed_at",
            "fd_responded_by",
        ]


class FlaggedContentSerializer(serializers.ModelSerializer):
    flag_responded_by = serializers.SerializerMethodField()

    def get_flag_responded_by(self, obj):
        return str(obj.flag_responded_by) if obj.flag_responded_by else None

    class Meta:
        model  = FlaggedContent
        fields = [
            "flag_id",
            "flag_content_type",
            "flag_object_id",
            "flag_count",
            "flag_content_by",
            "flag_display_name",
            "flag_status",
            "flag_created_at",
            "flag_completed_at",
            "flag_responded_by",
        ]


class AccountAppealSerializer(serializers.ModelSerializer):
    appeal_responded_by = serializers.SerializerMethodField()
    appeal_account_status = serializers.SerializerMethodField()

    def get_appeal_responded_by(self, obj):
        return str(obj.appeal_responded_by) if obj.appeal_responded_by else None

    def get_appeal_account_status(self, obj):
        return obj.user.user_status if obj.user else None

    class Meta:
        model  = AccountAppeal
        fields = [
            "appeal_id",
            "appeal_email",
            "appeal_message",
            "appeal_status",
            "appeal_created_at",
            "appeal_completed_at",
            "appeal_responded_by",
            "appeal_account_status",
        ]