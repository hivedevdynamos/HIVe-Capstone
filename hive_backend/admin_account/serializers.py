from rest_framework import serializers
from django.contrib.auth.models import User
from auth_system.models import UserProfile


class CommunityUserSerializer(serializers.Serializer):
    """Serializer for community users with User and UserProfile data (excluding password)"""
    user_id = serializers.IntegerField(source='id', read_only=True)
    email = serializers.EmailField(read_only=True)
    username = serializers.CharField(read_only=True)
    is_active = serializers.BooleanField(read_only=True)
    date_joined = serializers.DateTimeField(read_only=True)
    last_login = serializers.DateTimeField(read_only=True, allow_null=True)
    
    # UserProfile fields
    full_name = serializers.SerializerMethodField(read_only=True)
    fname = serializers.CharField(source='userprofile.user_fname', read_only=True, allow_null=True)
    mname = serializers.CharField(source='userprofile.user_mname', read_only=True, allow_null=True)
    lname = serializers.CharField(source='userprofile.user_lname', read_only=True, allow_null=True)
    contact_no = serializers.CharField(source='userprofile.user_contact_no', read_only=True, allow_null=True)
    address = serializers.CharField(source='userprofile.user_address', read_only=True, allow_null=True)
    sex = serializers.CharField(source='userprofile.user_sex', read_only=True, allow_null=True)
    dob = serializers.DateField(source='userprofile.user_dob', read_only=True, allow_null=True)
    profile_pic = serializers.CharField(source='userprofile.user_profile_pic', read_only=True, allow_null=True)
    status = serializers.SerializerMethodField(read_only=True)
    deactivated_at = serializers.DateTimeField(source='userprofile.user_deactivated_at', read_only=True, allow_null=True)
    
    def get_full_name(self, obj):
        """Get the full name from UserProfile attributes"""
        if hasattr(obj, 'userprofile') and obj.userprofile:
            profile = obj.userprofile
            fname = profile.user_fname or ''
            mname = profile.user_mname or ''
            lname = profile.user_lname or ''
            
            # Only include mname if it's not null/empty
            if mname:
                return f"{fname} {mname} {lname}".strip()
            return f"{fname} {lname}".strip()
        return f"{obj.first_name} {obj.last_name}".strip()
    
    def get_status(self, obj):
        """Get status from UserProfile, default to 'active' if no profile"""
        if hasattr(obj, 'userprofile') and obj.userprofile:
            return obj.userprofile.user_status
        return 'active'
