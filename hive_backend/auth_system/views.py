from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes
)
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from django.views.decorators.csrf import ensure_csrf_cookie
from .recaptcha import verify_recaptcha
from django.contrib.auth import authenticate
from rest_framework import status
from allauth.account.models import EmailConfirmation, EmailAddress, EmailConfirmationHMAC
from .models import User, UserProfile, Password_Reset
from django.contrib.auth.tokens import default_token_generator
from django.utils import timezone
from datetime import timedelta
from rest_framework_simplejwt.tokens import RefreshToken
from django.conf import settings
from .authentication import CookieJWTAuthentication
from .serializers import SignupSerializer, UserProfileSerializer
from django.db import transaction
from django.shortcuts import render, redirect
from django.template.loader import render_to_string
from django.core.mail import send_mail

@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
def signup_community(request):
    # Verify reCAPTCHA
    recaptcha_token = request.data.get('recaptcha_token')
    recaptcha_result = verify_recaptcha(recaptcha_token, action='signup_community')
    
    if not recaptcha_result['success']:
        return Response({
            "success": False, 
            "errors": {"recaptcha": ["reCAPTCHA verification failed. Please try again."]}
        }, status=status.HTTP_400_BAD_REQUEST)

    user_serializer = SignupSerializer(data=request.data)
    user_profile_serializer = UserProfileSerializer(data=request.data, context={'request': request})

    if not user_serializer.is_valid() or not user_profile_serializer.is_valid():
        return Response({"success": False, "errors": {**user_serializer.errors, **user_profile_serializer.errors}}, status=status.HTTP_400_BAD_REQUEST)

    user_validated = user_serializer.validated_data
    user_profile_validated = user_profile_serializer.validated_data

    try:
        with transaction.atomic():
            try:
                user = user_serializer.create_user(user_validated)
                user_profile_serializer.community_user_profile(user, user_profile_validated)
                
            except Exception as e:
                return Response({"success": False, "errors": {"user": [str(e)]}}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

            try:
                user_serializer.send_email_verification(user, request, user_validated)
            except Exception as e:
                return Response({"success": False, "errors": {"email": [str(e)]}}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({"success": True, "message": "Thanks for signing up! Please check your email to verify your account. Please check your spam folder if you don't see it in your inbox."}, status=status.HTTP_201_CREATED)

    except Exception as e:
        return Response({"success": False, "errors": {"non_field_errors": [str(e)]}}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
def resend_verification(request):
    # Verify reCAPTCHA
    recaptcha_token = request.data.get('recaptcha_token')
    recaptcha_result = verify_recaptcha(recaptcha_token, action='resend_verification')
    
    if not recaptcha_result['success']:
        return Response({
            "success": False, 
            "errors": {"recaptcha": ["reCAPTCHA verification failed. Please try again."]}
        }, status=status.HTTP_400_BAD_REQUEST)
    
    email = request.data.get('email')

    if not email:
        return Response({"success": False, "errors": {"email": ["Email is required."]}}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = User.objects.get(email=email)

        email_address = EmailAddress.objects.get(
            user=user,
            email=email
        )
        
        email_address.send_confirmation(request)
        return Response({"success": True, "message": "Verification email resent. Please check your spam folder if you don't see it in your inbox."}, status=status.HTTP_200_OK)
    
    except User.DoesNotExist:
        return Response({"success": False, "errors": {"email": ["No user found with this email."]}}, status=status.HTTP_400_BAD_REQUEST)
    except Exception as e:
        return Response({"success": False, "errors": {"non_field_errors": [str(e)]}}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

def confirm_email(request, key):
    
    try:
        # HMAC-based confirmation
        confirmation = EmailConfirmationHMAC.from_key(key)
    except Exception:
        confirmation = None

    if confirmation is None:
        # Fallback to database-based confirmation
        confirmation = EmailConfirmation.objects.filter(key=key).first()

    if not confirmation:
        return render(request, 'account/email_verification/verification_failed.html', status=400)

    try:
        confirmation.confirm(request)
        
        # Update UserProfile status to 'active' after email verification
        user = confirmation.email_address.user
        try:
            user_profile = UserProfile.objects.get(user_id=user)
            user_profile.user_status = 'active'
            user_profile.save()
        except UserProfile.DoesNotExist:
            # If user has no profile, just confirm the email (superuser case)
            pass
        
        return render(request, 'account/email_verification/verification_success.html')
    except Exception as e:
        return render(request, 'account/email_verification/verification_failed.html', status=500)
    
@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
def signin(request):
    # Verify reCAPTCHA
    recaptcha_token = request.data.get('recaptcha_token')
    recaptcha_result = verify_recaptcha(recaptcha_token, action='login')
    
    if not recaptcha_result['success']:
        return Response({
            "success": False, 
            "errors": {"recaptcha": ["reCAPTCHA verification failed. Please try again."]}
        }, status=status.HTTP_400_BAD_REQUEST)

    try:
        email = request.data.get('email')
        password = request.data.get('password')

        if not email or not password:
            return Response({"success": False, "errors": {"non_field_errors": ["Email and password are required"]}}, status=status.HTTP_400_BAD_REQUEST)

        user = authenticate(username=email, password=password)

        if user is None:
            return Response({"success": False, "errors": {"non_field_errors": ["Invalid email or password"]}}, status=status.HTTP_401_UNAUTHORIZED)

        # Check if account is disabled by admin (hard block - applies to everyone)
        if not user.is_active:
            return Response({
                "success": False,
                "errors": {"non_field_errors": ["Your account has been disabled. Contact support to re-enable it."]}
            }, status=status.HTTP_401_UNAUTHORIZED)

        # Handle different user types
        # SUPERUSER: System-level admin, bypasses all checks, may not have UserProfile
        if user.is_superuser:
            # Superusers don't require a UserProfile
            try:
                user_profile = UserProfile.objects.get(user_id=user)
                middle_name = user_profile.user_mname
                dob = user_profile.user_dob
                sex = user_profile.user_sex
                phone = user_profile.user_contact_no
                profile_img = user_profile.user_profile_pic
                address = user_profile.user_address
                roles = user_profile.get_roles()
                user_status = user_profile.user_status
            except UserProfile.DoesNotExist:
                # Superuser without profile - use defaults
                middle_name = None
                dob = None
                sex = None
                phone = None
                profile_img = None
                address = None
                roles = []
                user_status = 'active'
        else:
            # NON-SUPERUSER: Must have UserProfile and pass status checks
            try:
                user_profile = UserProfile.objects.get(user_id=user)
                profile_status = user_profile.user_status
                middle_name = user_profile.user_mname
                dob = user_profile.user_dob
                sex = user_profile.user_sex
                phone = user_profile.user_contact_no
                profile_img = user_profile.user_profile_pic
                address = user_profile.user_address
                roles = user_profile.get_roles()
                user_status = profile_status
            except UserProfile.DoesNotExist:
                return Response({
                    "success": False,
                    "errors": {"non_field_errors": ["User profile not found. Please contact support."]}
                }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

            # Status-based checks for non-superusers (admins, clinic, community)
            if profile_status == 'pending':
                return Response({
                    "success": False,
                    "errors": {"non_field_errors": ["Please verify your email before logging in. Check your inbox for the verification link."]}
                }, status=status.HTTP_401_UNAUTHORIZED)

            if profile_status == 'disabled':
                return Response({
                    "success": False,
                    "errors": {"non_field_errors": ["Your account has been disabled by an administrator. Contact support for assistance."]}
                }, status=status.HTTP_401_UNAUTHORIZED)

            if profile_status == 'suspended':
                return Response({
                    "success": False,
                    "errors": {"non_field_errors": ["Your account is temporarily suspended. Please try again later or contact support."]}
                }, status=status.HTTP_401_UNAUTHORIZED)

            if profile_status == 'deactivated':
                return Response({
                    "success": False,
                    "errors": {"non_field_errors": ["Your account has been deactivated. Reactivate your account to continue."]}
                }, status=status.HTTP_401_UNAUTHORIZED)

            # Email verification required for clinic and community users, but NOT for admin users
            is_admin_user = user_profile.is_admin()
            if not is_admin_user:
                is_verified = EmailAddress.objects.filter(
                    user = user, 
                    email = user.email, 
                    verified = True
                ).exists()
                if not is_verified:
                    return Response({"success": False, "errors": {"non_field_errors": ["Email not verified."]}}, status=status.HTTP_401_UNAUTHORIZED)
            
        # Create JWT tokens (access + refresh). We'll store the access token in an HttpOnly cookie.
        refresh = RefreshToken.for_user(user)
        access_token = str(refresh.access_token)

        response = Response({
            "success": True,
            "message": "Signed in successfully",
            "user": {
                "id": user.id,
                "email": user.email,
                "first_name": user.first_name,
                "middle_name": middle_name,
                "last_name": user.last_name,
                "dob": dob,
                "sex": sex,
                "phone": phone,
                "profile_img": profile_img,
                "address": address,
                "is_superuser": user.is_superuser,
                "roles": roles,
                "user_status": user_status,
            }
        })

        # Set cookie domain to 'localhost' in development for cross-port compatibility
        cookie_domain = 'localhost' if settings.DEBUG else None

        # Set HttpOnly cookie with the access token (short-lived)
        response.set_cookie(
            key='authToken',
            value=access_token,
            domain=cookie_domain,
            httponly=True,
            secure=(not settings.DEBUG),
            samesite='Lax' if settings.DEBUG else 'Strict',
            max_age=60*60 # 1 hour
        )

        # Set HttpOnly cookie for refresh token (longer-lived).
        response.set_cookie(
            key='refreshToken',
            value=str(refresh),
            domain=cookie_domain,
            httponly=True,
            secure=(not settings.DEBUG),
            samesite='Lax' if settings.DEBUG else 'Strict',
            max_age=60*60*24*7 # 7 days
        )

        return response
    except Exception as e:
        return Response({"success": False, "errors": {"non_field_errors": [str(e)]}}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['GET'])
@authentication_classes([CookieJWTAuthentication])
@permission_classes([IsAuthenticated])
def current_user(request):
    user = request.user

    # This includes both group and user-assigned permissions
    all_permissions = sorted(list(user.get_all_permissions()))
    user_status = 'active' if user.is_superuser else None

    try:
        user_profile = UserProfile.objects.get(user_id=user)
        middle_name = user_profile.user_mname
        dob = user_profile.user_dob
        sex = user_profile.user_sex
        phone = user_profile.user_contact_no
        profile_img = user_profile.user_profile_pic  
        address = user_profile.user_address
        roles = user_profile.get_roles()
        user_status = user_profile.user_status
    except UserProfile.DoesNotExist:
        middle_name = None
        dob = None
        sex = None
        phone = None
        profile_img = None
        address = None
        roles = []

    return Response({
        "id": user.id,
        "email": user.email,
        "first_name": user.first_name,
        "middle_name": middle_name,
        "last_name": user.last_name,
        "dob": dob,
        "sex": sex,
        "phone": phone,
        "profile_img": profile_img,
        "address": address,
        "roles": roles,
        "is_superuser": user.is_superuser,
        "user_status": user_status,
        "permissions": all_permissions,
    })

@api_view(['POST'])
@authentication_classes([CookieJWTAuthentication])
@permission_classes([IsAuthenticated])
def logout_view(request):
    # Remove the auth cookie so the client no longer sends the access token
    response = Response({"success": True, "message": "Logged out successfully"}, status=status.HTTP_200_OK)
    
    cookie_domain = 'localhost' if settings.DEBUG else None
    
    response.delete_cookie("authToken", domain=cookie_domain)

    # blacklist refresh token if available in cookie and blacklist app is enabled
    try:
        refresh_token = request.COOKIES.get('refreshToken')
        if refresh_token:
            try:
                RefreshToken(refresh_token).blacklist()
            except Exception:
                pass
    except Exception:
        pass

    # Remove refresh cookie and CSRF token as well
    response.delete_cookie('refreshToken', domain=cookie_domain)
    response.delete_cookie("csrftoken", domain=cookie_domain, samesite='Lax')

    return response

@api_view(['GET'])
@authentication_classes([])
@permission_classes([AllowAny])
@ensure_csrf_cookie
def get_csrf(request):
    return Response({"detail": "csrf cookie set"})

@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
def forgot_password(request):
    # Verify reCAPTCHA
    recaptcha_token = request.data.get('recaptcha_token')
    recaptcha_result = verify_recaptcha(recaptcha_token, action='forgot_password')
    
    if not recaptcha_result['success']:
        return Response({
            "success": False, 
            "errors": {"recaptcha": ["reCAPTCHA verification failed. Please try again."]}
        }, status=status.HTTP_400_BAD_REQUEST)

    email = request.data.get('email')

    if not email:
        return Response({"success": False, "errors": {"email": ["Email is required."]}}, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        user = User.objects.filter(email=email).first()

        if not user:
            return Response({"success": False, "errors": {"email": ["Email does not exist."]}}, status=status.HTTP_400_BAD_REQUEST)

        email_address = EmailAddress.objects.filter(
            user=user,
            email=email,
            verified=True,
            primary=True
        ).first()

        if not email_address:
            return Response({"success": False, "errors": {"email": ["User email not verified."]}}, status=status.HTTP_400_BAD_REQUEST)

        # Generate unique token
        token = default_token_generator.make_token(user)
        expires_at = timezone.now() + timedelta(minutes=30)

        # Save token to database
        Password_Reset.objects.create(
            token=token,
            email=user.email,
            expires_at=expires_at,
        )

        # Build backend validation URL (this will redirect to frontend if valid)
        backend_base = request.build_absolute_uri('/').rstrip('/')
        reset_url = f"{backend_base}/auth_system/validate_reset_token/?token={token}"

        # Render email template
        html_message = render_to_string('account/email_password_reset/password_reset.html', {
            'reset_url': reset_url,
            'user': user,
        })

        try:
            # Send password reset email
            send_mail(
                subject='HIVe Password Reset',
                message=f'Click here to reset your password: {reset_url} This link will expire in 30 minutes.', # Plain text fallback
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[email],
                html_message=html_message,
                fail_silently=False,
            )
        except Exception as e:
            return Response({"success": False, "errors": {"email": [f"Failed to send email: {str(e)}"]}}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({"success": True, "message": "Password reset link has been sent to your email. Please check your spam folder if you don't see it in your inbox."}, status=status.HTTP_200_OK)

    except Exception as e:
        return Response({"success": False, "errors": {"non_field_errors": [str(e)]}}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['GET'])
@authentication_classes([])
@permission_classes([AllowAny])
def validate_reset_token(request):

    token = request.GET.get('token')
    
    try:
        # Find the reset token
        reset_record = Password_Reset.objects.filter(token=token, is_used=False).first()
        
        # Check if token is expired
        if timezone.now() > reset_record.expires_at:
            return render(request, 'account/email_password_reset/password_reset_expired.html', {
                'FRONTEND_URL': settings.FRONTEND_URL
            })
        
        # check if token is used
        if reset_record.is_used == True:
            return render(request, 'account/email_password_reset/password_reset_expired.html', {
                'FRONTEND_URL': settings.FRONTEND_URL
            })
        
        # Find the user
        user = User.objects.filter(email=reset_record.email).first()
        if not user:
            return render(request, 'account/email_password_reset/password_reset_expired.html', {
                'FRONTEND_URL': settings.FRONTEND_URL
            })
        
        # Verify the token is valid for this user
        if not default_token_generator.check_token(user, token):
            return render(request, 'account/email_password_reset/password_reset_expired.html', {
                'FRONTEND_URL': settings.FRONTEND_URL
            })
        
        # Token is valid, redirect to frontend reset form
        return redirect(f"{settings.FRONTEND_URL}/reset-password?token={token}")
    
    except Exception as e:
        return render(request, 'account/email_password_reset/password_reset_expired.html', {
            'FRONTEND_URL': settings.FRONTEND_URL
        })

@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
def reset_password(request):
    # Verify reCAPTCHA
    recaptcha_token = request.data.get('recaptcha_token')
    recaptcha_result = verify_recaptcha(recaptcha_token, action='reset_password')
    
    if not recaptcha_result['success']:
        return Response({
            "success": False, 
            "errors": {"recaptcha": ["reCAPTCHA verification failed. Please try again."]}
        }, status=status.HTTP_400_BAD_REQUEST)

    token = request.data.get('token')
    new_password = request.data.get('password')

    if not token:
        return Response({"success": False, "errors": {"token": ["Reset token is required."]}}, status=status.HTTP_400_BAD_REQUEST)
    
    if not new_password:
        return Response({"success": False, "errors": {"password": ["New password is required."]}}, status=status.HTTP_400_BAD_REQUEST)
    
    if len(new_password) < 8:
        return Response({"success": False, "errors": {"password": ["Password must be at least 8 characters long."]}}, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        # Find the reset token
        reset_record = Password_Reset.objects.filter(token=token, is_used=False).first()

        if not reset_record:
            return Response({"success": False, "errors": {"token": ["Invalid or expired reset token."]}}, status=status.HTTP_400_BAD_REQUEST)
        
        # Check if token is expired
        if timezone.now() > reset_record.expires_at:
            return Response({"success": False, "errors": {"token": ["Reset token has expired. Please request a new one."]}}, status=status.HTTP_400_BAD_REQUEST)
        
        # Find the user
        user = User.objects.filter(email=reset_record.email).first()
        if not user:
            return Response({"success": False, "errors": {"user": ["User not found."]}}, status=status.HTTP_400_BAD_REQUEST)
        
        # Verify the token is valid for this user
        if not default_token_generator.check_token(user, token):
            return Response({"success": False, "errors": {"token": ["Invalid reset token."]}}, status=status.HTTP_400_BAD_REQUEST)
        
        # Update password
        user.set_password(new_password)
        user.save()
        
        # Mark token as used
        reset_record.is_used = True
        reset_record.save()

        return Response({"success": True, "message": "Password has been reset successfully. You can now login with your new password."}, status=status.HTTP_200_OK)
    
    except Exception as e:
        return Response({"success": False, "errors": {"non_field_errors": [str(e)]}}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)