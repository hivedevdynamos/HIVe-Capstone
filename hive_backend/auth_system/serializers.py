from rest_framework import serializers
from django.contrib.auth.models import User, Group
from allauth.account.models import EmailAddress
from .models import UserProfile

class SignupSerializer(serializers.Serializer):

    #Personal Information
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, allow_blank=False)
    first_name = serializers.CharField(max_length=30, required=False, allow_blank=True)
    last_name = serializers.CharField(max_length=30, required=False, allow_blank=True)

    def validate_first_name(self, value):
        if value in [None, ""]:
            return ""
        return value.strip().title()
    
    def validate_last_name(self, value):
        if value in [None, ""]:
            return ""
        return value.strip().title()

    #Models Creation Methods
    def create_user(self, validated_data):

        try:
            user = User.objects.create_user(
                username=validated_data['email'],
                first_name=validated_data.get('first_name') or '',
                last_name=validated_data.get('last_name') or '',
                email=validated_data['email'],
                password=validated_data['password'],
                is_superuser=False,
                is_staff=False,
                is_active=False,
            )
        except Exception as e:
            raise serializers.ValidationError(f"User creation failed: {str(e)}")

        return user
    
    def create_admin(self, validated_data):

        try:
            user = User.objects.create_user(
                username=validated_data['email'],
                first_name=validated_data.get('first_name') or '',
                last_name=validated_data.get('last_name') or '',
                email=validated_data['email'],
                password=validated_data['password'],
                is_superuser=False,
                is_staff=False,
                is_active=True,
            )

            EmailAddress.objects.create(
                email=validated_data['email'],
                verified=True,
                primary=True,
                user=user,
            )

        except Exception as e:
            raise serializers.ValidationError(f"User creation failed: {str(e)}")
        
        return user
    
    def send_email_verification(self, user, request, validated_data):
        
        try:
            EmailAddress.objects.add_email(
                request=request,
                email=validated_data['email'],
                confirm=True,
                user=user,
            )
        except Exception as e:
            raise serializers.ValidationError(f"EmailAddress creation failed: {str(e)}")
        
class UserProfileSerializer(serializers.Serializer):

    # Personal Information - made optional/nullable to match frontend PATCH behavior
    first_name = serializers.CharField(max_length=30, required=False, allow_blank=True, allow_null=True)
    middle_name = serializers.CharField(max_length=30, required=False, allow_blank=True, allow_null=True)
    last_name = serializers.CharField(max_length=30, required=False, allow_blank=True, allow_null=True)
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True, allow_null=True)
    address = serializers.CharField(max_length=255, required=False, allow_blank=True, allow_null=True)
    sex = serializers.CharField(max_length=50, required=False, allow_blank=True, allow_null=True)
    dob = serializers.DateField(required=False, allow_null=True)

    def validate_first_name(self, value):
        if value in [None, ""]:
            return ""
        return value.strip().title()
    
    def validate_middle_name(self, value):
        if value in [None, ""]:
            return ""
        
        return value.strip().title()
    
    def validate_last_name(self, value):
        if value in [None, ""]:
            return ""
        return value.strip().title()
    
    def validate_address(self, value):
        if value in [None, ""]:
            return ""
        return value.strip().title()
    
    #Models Creation Methods
    def admin_user_profile(self, user, validated_data):
        try:
            phone_val = validated_data.get('phone')
            if phone_val in (None, ""):
                phone_default = None
            else:
                phone_default = phone_val

            defaults = {
                'user_fname': validated_data.get('first_name') or '',
                'user_mname': validated_data.get('middle_name') or '',
                'user_lname': validated_data.get('last_name') or '',
                'user_contact_no': phone_default,
                'user_address': validated_data.get('address') or '',
                'user_sex': validated_data.get('sex') or '',
                'user_dob': validated_data.get('dob'),
                'user_status': 'active',
            }

            profile, created = UserProfile.objects.update_or_create(
                user_id=user,
                defaults=defaults
            )

            # Add user to admin group (ID=1) - admins don't need email verification
            admin_group, _ = Group.objects.get_or_create(name="Admin")
            user.groups.add(admin_group)

        except Exception as e:
            raise serializers.ValidationError(f"UserProfile creation failed: {str(e)}")
        
    def community_user_profile(self, user, validated_data):
        try:
            phone_val = validated_data.get('phone')
            if phone_val in (None, ""):
                phone_default = None
            else:
                phone_default = phone_val

            defaults = {
                'user_fname': validated_data.get('first_name') or '',
                'user_mname': validated_data.get('middle_name') or '',
                'user_lname': validated_data.get('last_name') or '',
                'user_contact_no': phone_default,
                'user_address': validated_data.get('address') or '',
                'user_sex': validated_data.get('sex') or '',
                'user_dob': validated_data.get('dob'),
                'user_status': 'pending',
            }

            profile, created = UserProfile.objects.update_or_create(
                user_id=user,
                defaults=defaults
            )

            # Add user to community group (ID=2) - requires email verification
            community_group, _ = Group.objects.get_or_create(name="Community")
            user.groups.add(community_group)

        except Exception as e:
            raise serializers.ValidationError(f"UserProfile creation failed: {str(e)}")
        
    def clinic_user_profile(self, user, validated_data):
        try:
            phone_val = validated_data.get('phone')
            if phone_val in (None, ""):
                phone_default = None
            else:
                phone_default = phone_val

            defaults = {
                'user_fname': validated_data.get('first_name') or '',
                'user_mname': validated_data.get('middle_name') or '',
                'user_lname': validated_data.get('last_name') or '',
                'user_contact_no': phone_default,
                'user_address': validated_data.get('address') or '',
                'user_sex': validated_data.get('sex') or '',
                'user_dob': validated_data.get('dob'),
                'user_status': 'pending',
            }

            # Deactivate clinic user until admin approval
            user.is_active = False
            user.save()

            profile, created = UserProfile.objects.update_or_create(
                user_id=user,
                defaults=defaults
            )

            # Add user to clinic group (ID=3) - requires email verification
            clinic_group, _ = Group.objects.get_or_create(name="Clinic")
            user.groups.add(clinic_group)

            return profile

        except Exception as e:
            raise serializers.ValidationError(f"UserProfile creation failed: {str(e)}")
