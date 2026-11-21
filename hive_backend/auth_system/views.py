from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.tokens import default_token_generator
from django.db import transaction
from django.shortcuts import render, redirect
from django.template.loader import render_to_string
from django.utils import timezone
from django.core.mail import send_mail
from notif_activity.services import create_notification
from notif_activity.models import Notification
from admin_account.views import get_all_admins
from datetime import timedelta
from pathlib import Path
import mimetypes
from uuid import uuid4
import uuid

from rest_framework import status
from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes,
    parser_classes,
    throttle_classes,
)
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from rest_framework_simplejwt.tokens import RefreshToken
from allauth.account.models import (
    EmailAddress,
    EmailConfirmation,
    EmailConfirmationHMAC,
)

from .models import User, UserProfile, Password_Reset, Invitation_Code
from .recaptcha import verify_recaptcha
from .authentication import CookieJWTAuthentication
from .serializers import SignupSerializer, UserProfileSerializer
from .models import Proof
from .auth_throttles import (
    SignupRateThrottle,
    ResendVerificationThrottle,
    LoginThrottle,
    PasswordResetRateThrottle,
)
from supabase import create_client
from django.views.decorators.csrf import ensure_csrf_cookie

@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
@parser_classes([MultiPartParser, FormParser])
@throttle_classes([SignupRateThrottle])
def signup_community(request):
    # Verify reCAPTCHA
    recaptcha_token = request.data.get('recaptcha_token')
    recaptcha_result = verify_recaptcha(recaptcha_token, action='signup_community')
    
    if not recaptcha_result['success']:
        return Response({
            "success": False, 
            "message": "Verification failed. Please try again."
        }, status=status.HTTP_400_BAD_REQUEST)
    
    if EmailAddress.objects.filter(email__iexact=request.data.get('email')).exists():
        return Response({"success": False, "message": "This email is already taken."}, status=status.HTTP_400_BAD_REQUEST)
    
    if UserProfile.objects.filter(user_contact_no=request.data.get('phone')).exists():
        return Response({"success": False, "message": "This phone number is already taken."}, status=status.HTTP_400_BAD_REQUEST)

    user_serializer = SignupSerializer(data=request.data)
    user_profile_serializer = UserProfileSerializer(data=request.data, context={'request': request})

    if not user_serializer.is_valid() or not user_profile_serializer.is_valid():
        return Response({"success": False, "message": "Invalid input data. Please check your entries and try again."}, status=status.HTTP_400_BAD_REQUEST)

    user_validated = user_serializer.validated_data
    user_profile_validated = user_profile_serializer.validated_data
    profile_picture = request.FILES.get('profile_picture')

    try:
        with transaction.atomic():
            try:
                user = user_serializer.create_user(user_validated)
                user_profile_serializer.community_user_profile(user, user_profile_validated)

                if profile_picture:
                    supabase = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY)
                    _upload_profile_picture(supabase, user.userprofile, profile_picture)
            except Exception as e:
                return Response({"success": False, "message": "An error occurred during signup. Please try again."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

            try:
                user_serializer.send_email_verification(user, request, user_validated)
            except Exception as e:
                return Response({"success": False, "message": "Account created but email verification could not be sent. Please try again."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({"success": True, "message": "Thanks for signing up! Please check your email to verify your account. Please check your spam folder if you don't see it in your inbox."}, status=status.HTTP_201_CREATED)

    except Exception as e:
        return Response({"success": False, "message": "An unexpected error occurred. Please try again later."}, status=status.HTTP_400_BAD_REQUEST)

def oauth_callback_exchange(request):

    try:
        # Check if user is authenticated via Django session (set by OAuth callback)
        if not request.user or not request.user.is_authenticated:
            frontend_url = settings.FRONTEND_URL.rstrip('/')
            return redirect(f"{frontend_url}/auth/google/callback?error=not_authenticated")
        
        user = request.user
        
        # Create JWT tokens
        refresh = RefreshToken.for_user(user)
        access_token = str(refresh.access_token)
        
        # Build redirect URL to frontend with success parameter
        frontend_url = settings.FRONTEND_URL.rstrip('/')
        redirect_url = f"{frontend_url}/auth/google/callback?success=true"
        
        response = redirect(redirect_url)
        
        # Set HttpOnly cookies with JWT tokens
        # In development, set domain to 'localhost' so cookies work across different ports
        cookie_domain = 'localhost' if settings.DEBUG else None
        
        response.set_cookie(
            key='authToken',
            value=access_token,
            domain=cookie_domain,
            httponly=True,
            secure=(not settings.DEBUG),
            samesite='Lax' if settings.DEBUG else 'Strict',
            max_age=60*60,  # 1 hour
        )

        response.set_cookie(
            key='refreshToken',
            value=str(refresh),
            domain=cookie_domain,
            httponly=True,
            secure=(not settings.DEBUG),
            samesite='Lax' if settings.DEBUG else 'Strict',
            max_age=60*60*24*7,  # 7 days
        )
        
        return response
    
    except Exception as e:
        # Redirect to frontend with error
        frontend_url = settings.FRONTEND_URL.rstrip('/')
        return redirect(f"{frontend_url}/auth/google/callback?error=authentication_failed")
    
@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
@parser_classes([MultiPartParser, FormParser])
@throttle_classes([SignupRateThrottle])
def register_clinic(request):
    # Verify reCAPTCHA
    recaptcha_token = request.data.get('recaptcha_token')
    recaptcha_result = verify_recaptcha(recaptcha_token, action='register_clinic')

    if not recaptcha_result['success']:
        return Response({
            "success": False,
            "message": "Verification failed. Please try again."
        }, status=status.HTTP_400_BAD_REQUEST)

    if EmailAddress.objects.filter(email__iexact=request.data.get('email')).exists():
        return Response({"success": False, "message": "This email is already taken."}, status=status.HTTP_400_BAD_REQUEST)

    if UserProfile.objects.filter(user_contact_no=request.data.get('phone')).exists():
        return Response({"success": False, "message": "This phone number is already taken."}, status=status.HTTP_400_BAD_REQUEST)

    user_serializer = SignupSerializer(data=request.data)
    user_profile_serializer = UserProfileSerializer(data=request.data, context={'request': request})
    proof_files = request.FILES.getlist('proof_files')
    profile_picture = request.FILES.get('profile_picture')

    if not user_serializer.is_valid() or not user_profile_serializer.is_valid():
        return Response({"success": False, "message": "Invalid input data. Please check your entries and try again."}, status=status.HTTP_400_BAD_REQUEST)

    # An admin can only review a pending clinic account through its proof.
    if not proof_files:
        return Response({"success": False, "message": "Please upload at least one proof document."}, status=status.HTTP_400_BAD_REQUEST)

    MAX_FILE_SIZE = 20 * 1024 * 1024  # 20MB
    for uploaded_file in proof_files:
        if uploaded_file.size > MAX_FILE_SIZE:
            return Response({"success": False, "message": f"{uploaded_file.name} exceeds 20MB limit."}, status=status.HTTP_400_BAD_REQUEST)

    user_validated = user_serializer.validated_data
    user_profile_validated = user_profile_serializer.validated_data

    uploaded_paths = []
    supabase = None

    try:
        supabase = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY)

        # No try/except inside this block on purpose: if anything fails, the
        # exception leaves the atomic block and the user, profile and proofs
        # are rolled back together.
        with transaction.atomic():
            user = user_serializer.create_user(user_validated)
            user_profile = user_profile_serializer.clinic_user_profile(user, user_profile_validated)

            for uploaded_file in proof_files:
                bucket, storage_path = _upload_proof_file(supabase, user_profile, uploaded_file)
                uploaded_paths.append((bucket, storage_path))

                Proof.objects.create(
                    proof_name=uploaded_file.name,
                    proof_document=f"{bucket}/{storage_path}",
                    up_id=user_profile,
                    proof_is_signup=True,
                )

            if profile_picture:
                _upload_profile_picture(supabase, user.userprofile, profile_picture)

    except Exception:
        # The database work was rolled back; also remove files already uploaded to storage.
        if supabase is not None:
            for bucket, storage_path in uploaded_paths:
                try:
                    supabase.storage.from_(bucket).remove([storage_path])
                except Exception:
                    pass
        return Response({"success": False, "message": "An error occurred during clinic registration. Please try again."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    # Notify all admins about the new clinic registration.
    try:
        for admin in get_all_admins():
            create_notification(
                notif_type=Notification.NotifType.CLINIC_REGISTRATION,
                recipient=admin,
                message=f"New clinic user registered and is pending approval: {str(user_profile)}",
                actor=None,  # system-triggered
                obj=user_profile,
            )
    except Exception as error:
        print(f"Clinic registration notification failed: {error}")

    return Response({"success": True, "message": "Thanks for registering your clinic! We'll send an email once your clinic account has been approved. If you don't see the email in your inbox, please check your spam folder."}, status=status.HTTP_201_CREATED)

def _safe_upload_name(filename):
    suffix = Path(filename).suffix.lower()
    if not suffix:
        suffix = ".bin"
    return f"{uuid4().hex}{suffix}"

def _upload_proof_file(supabase, user_profile, uploaded_file):
    content_type = getattr(uploaded_file, "content_type", None) or mimetypes.guess_type(uploaded_file.name)[0]
    content_type = content_type or "application/octet-stream"

    ALLOWED_EXTENSIONS = {
        ".jpg",
        ".jpeg",
        ".png",
        ".webp",
        ".pdf",
        ".doc",
        ".docx",
    }

    ALLOWED_MIME_TYPES = {
        "image/jpeg",
        "image/png",
        "image/webp",
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }

    extension = Path(uploaded_file.name).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS or content_type not in ALLOWED_MIME_TYPES:
        raise RuntimeError("Unsupported file extension.")

    is_image = (content_type or "").startswith("image/")
    bucket = "images" if is_image else "clinic_documents"
    folder = f"user_{user_profile.user_id_id}"
    safe_name = _safe_upload_name(uploaded_file.name)
    storage_path = f"{folder}/{safe_name}"

    uploaded_file.seek(0)
    file_bytes = uploaded_file.read()

    try:
        supabase.storage.from_(bucket).upload(
            storage_path,
            file_bytes,
            {
                "upsert": "true",
                "content-type": content_type,
            },
        )
    except Exception as e:
        raise RuntimeError(f"Failed to upload proof file to {bucket}: {e}")

    return bucket, storage_path

def _upload_profile_picture(supabase, user_profile, uploaded_file):
    content_type = getattr(uploaded_file, "content_type", None) or mimetypes.guess_type(uploaded_file.name)[0]
    content_type = content_type or "application/octet-stream"

    ALLOWED_MIME_TYPES = {
        "image/jpeg",
        "image/png",
        "image/jpg"
    }

    if content_type not in ALLOWED_MIME_TYPES:
        raise RuntimeError("Unsupported profile picture format.")

    bucket = "images"
    folder = f"user_{user_profile.user_id.id}"
    storage_path = f"{folder}/profile_picture.png"

    uploaded_file.seek(0)
    file_bytes = uploaded_file.read()

    try:
        supabase.storage.from_(bucket).upload(
            storage_path,
            file_bytes,
            {
                "upsert": "true",
                "content-type": content_type,
            },
        )
    except Exception as e:
        raise RuntimeError(f"Failed to upload profile picture to {bucket}: {e}")

    public = supabase.storage.from_(bucket).get_public_url(storage_path)
    if isinstance(public, dict):
        public_url = public.get("publicURL") or public.get("publicUrl")
    else:
        public_url = public

    user_profile.user_profile_pic = public_url
    user_profile.save(update_fields=['user_profile_pic'])

    return public_url

@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
@throttle_classes([ResendVerificationThrottle])
def resend_verification(request):
    # Verify reCAPTCHA
    recaptcha_token = request.data.get('recaptcha_token')
    recaptcha_result = verify_recaptcha(recaptcha_token, action='resend_verification')
    
    if not recaptcha_result['success']:
        return Response({
            "success": False, 
            "message": "Verification failed. Please try again."
        }, status=status.HTTP_400_BAD_REQUEST)
    
    email = request.data.get('email')

    if not email:
        return Response({"success": False, "message": "Email is required."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = User.objects.filter(email=email).first()

        if not user:
            return Response({"success": False, "message": "No account found with this email."}, status=status.HTTP_200_OK)
        
        user_profile = UserProfile.objects.filter(user_id=user).first()

        if not user.is_superuser:
            if not user_profile:
                return Response({"success": False, "message": "No account found with this email."}, status=status.HTTP_200_OK)
            
            if user_profile.user_status == 'disabled':
                return Response({"success": False, "message": "Your account is disabled. Please contact support."}, status=status.HTTP_400_BAD_REQUEST)

        email_address = EmailAddress.objects.filter(user=user, email=email).first()

        if not email_address:
            return Response({"success": False, "message": "No account found with this email."}, status=status.HTTP_200_OK)

        if not email_address.verified:
            email_address.send_confirmation(request)
            return Response({"success": True, "message": "A verification email has been sent. Please check your spam folder if you don't see it in your inbox."}, status=status.HTTP_200_OK)
        
        return Response({"success": True, "message": "Your email is already verified."}, status=status.HTTP_200_OK)

    except Exception as e:
        return Response({"success": False, "message": "An error occurred. Please try again."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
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

        user = confirmation.email_address.user
        user_profile = UserProfile.objects.filter(user_id=user).first()

        if user_profile:
            if user_profile.is_clinic():
                # Either not yet approved by admin, or already actioned
                if user_profile.user_status != 'approved':
                    return render(request, 'account/email_verification/verification_failed.html', status=400)

                user_profile.enable_by_admin()

                # Notify all admins that clinic user verified their email.
                try:
                    for admin in get_all_admins():
                        create_notification(
                            notif_type=Notification.NotifType.CLINIC_USER_VERIFIED,
                            recipient=admin,
                            message=f"Clinic user '{str(user_profile)}' has verified their email and is now active.",
                            actor=None,  # system-triggered
                            obj=user_profile,
                        )
                except Exception as error:
                    print(f"Clinic verification notification failed: {error}")
            else:
                # Community users just need status set to active
                user.is_active = True
                user_profile.user_status = "active"

                user.save(update_fields=["is_active"])
                user_profile.save(update_fields=["user_status"])

        return render(request, 'account/email_verification/verification_success.html')
    except Exception as e:
        return render(request, 'account/email_verification/verification_failed.html', status=500)
    
@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
@throttle_classes([LoginThrottle])
def signin(request):
    # Verify reCAPTCHA
    recaptcha_token = request.data.get('recaptcha_token')
    recaptcha_result = verify_recaptcha(recaptcha_token, action='login')
    
    if not recaptcha_result['success']:
        return Response({
            "success": False, 
            "message": "Verification failed. Please try again."
        }, status=status.HTTP_400_BAD_REQUEST)

    try:
        email = request.data.get('email')
        password = request.data.get('password')
        remember_me = request.data.get("remember_me", False)

        if not email or not password:
            return Response({"success": False, "message": "Email and password are required"}, status=status.HTTP_400_BAD_REQUEST)

        user = authenticate(username=email, password=password)

        if user is None:
            # authenticate() also returns None for inactive users, so check for a disabled account
            candidate = User.objects.filter(email__iexact=email).first()
            if candidate and not candidate.is_active and candidate.check_password(password):
                profile = UserProfile.objects.filter(user_id=candidate).first()
                if profile and profile.user_status == "disabled":
                    return Response({
                        "success": False,
                        "code": "account_disabled",
                        "email": candidate.email,
                        "message": "Your account has been disabled by an administrator.",
                    }, status=status.HTTP_403_FORBIDDEN)
            return Response({"success": False, "message": "Invalid email or password"},
                            status=status.HTTP_401_UNAUTHORIZED)

        # Check if account is disabled by admin (hard block - applies to everyone)
        if not user.is_active:
            return Response({
                "success": False,
                "message": "Your account has been disabled. Contact support to re-enable it."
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
                    "message": "User profile not found. Please contact support."
                }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

            # Status-based checks for non-superusers (admins, clinic, community)
            if profile_status in ('pending', 'approved') and user_profile.is_clinic():
                return Response({
                    "success": False,
                    "message": "Wait for the administrator to approve your clinic account via email."
                }, status=status.HTTP_401_UNAUTHORIZED)

            if profile_status == 'disabled':
                return Response({
                    "success": False,
                    "message": "Your account has been disabled by an administrator. Contact support for assistance."
                }, status=status.HTTP_401_UNAUTHORIZED)

            if profile_status == 'deactivated':
                return Response({
                    "success": False,
                    "message": "Your account has been deactivated. Reactivate your account to continue."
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
                    return Response({"success": False, "message": "Email not verified. Please check your inbox for the verification."}, status=status.HTTP_401_UNAUTHORIZED)
                
                        # Send a one-time welcome notification to clinic accounts.
        if not user.is_superuser and user_profile.is_clinic():
            try:
                welcome_exists = Notification.objects.filter(
                    notif_recipient=user_profile,
                    notif_type=Notification.NotifType.CLINIC_WELCOME,
                ).exists()

                if not welcome_exists:
                    create_notification(
                        notif_type=Notification.NotifType.CLINIC_WELCOME,
                        recipient=user_profile,
                        message=(
                            "Welcome to HIVe Clinic! We're happy to have you "
                            "as part of the HIVe community. You can now manage "
                            "your clinic profile, submit services for approval, "
                            "and manage your appointments."
                        ),
                        actor=None,
                        obj=None,
                    )

            except Exception as error:
                print(f"Clinic welcome notification failed: {error}")

        # ── Update last_login manually (JWT auth bypasses Django's login()) ──
        user.last_login = timezone.now()
        user.save(update_fields=['last_login'])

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

        if remember_me:
            refresh_max_age = 60 * 60 * 24 * 30 # 30 days
        else:
            refresh_max_age = 60 * 60 * 24 * 7 # 7 days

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
            max_age=refresh_max_age
        )

        return response
    except Exception as e:
        return Response({"success": False, "message": "An unexpected error occurred. Please try again later."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['GET'])
@authentication_classes([CookieJWTAuthentication])
@permission_classes([AllowAny])
def current_user(request):

    # Check if visitor is not logged in
    if not request.user or not request.user.is_authenticated:
        return Response({
            "authenticated": False,
            "user": None,
            "message": "Guest user"
        }, status=status.HTTP_200_OK)

    user = request.user

    # Get all user permissions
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
        "authenticated": True,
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
            "roles": roles,
            "is_superuser": user.is_superuser,
            "user_status": user_status,
            "permissions": all_permissions,
        }
    }, status=status.HTTP_200_OK)

@api_view(['POST'])
@authentication_classes([CookieJWTAuthentication])
@permission_classes([IsAuthenticated])
def logout_view(request):
    # Remove the auth cookie so the client no longer sends the access token
    response = Response({"success": True, "message": "Logged out successfully"}, status=status.HTTP_200_OK)

    # authToken and refreshToken are host-only cookies (domain=None) in production
    cookie_domain = 'localhost' if settings.DEBUG else None

    # csrftoken uses COOKIE_DOMAIN (e.g. .hivechainofchoices.app) in production
    csrf_domain = 'localhost' if settings.DEBUG else settings.CSRF_COOKIE_DOMAIN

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
    response.delete_cookie("csrftoken", domain=csrf_domain, samesite='Lax')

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
@throttle_classes([PasswordResetRateThrottle])
def forgot_password(request):
    # Verify reCAPTCHA
    recaptcha_token = request.data.get('recaptcha_token')
    recaptcha_result = verify_recaptcha(recaptcha_token, action='forgot_password')
    
    if not recaptcha_result['success']:
        return Response({
            "success": False, 
            "message": "Verification failed. Please try again."
        }, status=status.HTTP_400_BAD_REQUEST)

    email = request.data.get('email')

    if not email:
        return Response({"success": False, "message": "Email is required."}, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        user = User.objects.filter(email=email).first()

        if not user:
            return Response({"success": False, "message": "Email does not exist."}, status=status.HTTP_400_BAD_REQUEST)

        email_address = EmailAddress.objects.filter(
            user=user,
            email=email,
            verified=True,
            primary=True
        ).first()

        if not email_address:
            return Response({"success": False, "message": "User email not verified."}, status=status.HTTP_400_BAD_REQUEST)

        # Generate unique token
        token = default_token_generator.make_token(user)
        expires_at = timezone.now() + timedelta(minutes=10)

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
                message=f'Click here to reset your password: {reset_url} This link will expire in 10 minutes.', # Plain text fallback
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[email],
                html_message=html_message,
                fail_silently=False,
            )
        except Exception as e:
            return Response({"success": False, "message": "Failed to send email"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({"success": True, "message": "Password reset link has been sent to your email. Please check your spam folder if you don't see it in your inbox."}, status=status.HTTP_200_OK)

    except Exception as e:
        return Response({"success": False, "message": "An error occurred while processing your request."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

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
            "message": "Verification failed. Please try again."
        }, status=status.HTTP_400_BAD_REQUEST)

    token = request.data.get('token')
    new_password = request.data.get('password')

    if not token:
        return Response({"success": False, "message": "Reset token is required."}, status=status.HTTP_400_BAD_REQUEST)
    
    if not new_password:
        return Response({"success": False, "message": "New password is required."}, status=status.HTTP_400_BAD_REQUEST)
    
    if len(new_password) < 8:
        return Response({"success": False, "message": "Password must be at least 8 characters long."}, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        # Find the reset token
        reset_record = Password_Reset.objects.filter(token=token, is_used=False).first()

        if not reset_record:
            return Response({"success": False, "message": "Invalid or expired reset token."}, status=status.HTTP_400_BAD_REQUEST)
        
        # Check if token is expired
        if timezone.now() > reset_record.expires_at:
            return Response({"success": False, "message": "Reset token has expired. Please request a new one."}, status=status.HTTP_400_BAD_REQUEST)
        
        # Find the user
        user = User.objects.filter(email=reset_record.email).first()
        if not user:
            return Response({"success": False, "message": "User not found."}, status=status.HTTP_400_BAD_REQUEST)
        
        # Verify the token is valid for this user
        if not default_token_generator.check_token(user, token):
            return Response({"success": False, "message": "Invalid reset token."}, status=status.HTTP_400_BAD_REQUEST)
        
        # Update password
        user.set_password(new_password)
        user.save()
        
        # Mark token as used
        reset_record.is_used = True
        reset_record.save()

        return Response({"success": True, "message": "Password has been reset successfully. You can now login with your new password."}, status=status.HTTP_200_OK)
    
    except Exception as e:
        return Response({"success": False, "message": "An error occurred while resetting the password."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
  
@api_view(['POST'])
@authentication_classes([CookieJWTAuthentication])
@permission_classes([IsAuthenticated])
def req_invitation_code(request):
    email = request.data.get('email')

    if not email:
        return Response({"success": False, "message": "Email is required."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        existing_user = User.objects.filter(email=email).first()

        if existing_user:
            return Response({"success": False, "message": "Email already has an account."}, status=status.HTTP_400_BAD_REQUEST)
        
        existing_invitation = Invitation_Code.objects.filter(invited_email=email, status="pending").first()

        if existing_invitation:
            existing_invitation.status = "expired"
            existing_invitation.save(update_fields=["status"])

        token = uuid.uuid4().hex

        Invitation_Code.objects.create(
            code=token,
            invited_email=email,
            user_id=request.user,
            status='pending',
        )

        backend_base = request.build_absolute_uri('/').rstrip('/')
        invite_url = f"{backend_base}/auth_system/validate_invitation_code/?token={token}"

        html_message = render_to_string('account/admin_invitation/admin_invitation.html', {
            'invite_url': invite_url,
            'user': email,
        })

        try:
            send_mail(
                subject='HIVe Admin Invitation',
                message=f'You have been invited to become an Administrator of the HIVe platform: {invite_url} This link will expire in 24 hours.',
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[email],
                html_message=html_message,
                fail_silently=False,
            )
        except Exception:
            return Response({"success": False, "message": "Failed to send email"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({"success": True, "message": "Invitation link has been sent to the provided email."}, status=status.HTTP_200_OK)

    except Exception:
        return Response({"success": False, "message": "An error occurred while processing your request."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
@api_view(['GET'])
@authentication_classes([])
@permission_classes([AllowAny])
def validate_invitation_code(request):
    token = request.GET.get('token')

    if not token:
        return render(request, 'account/admin_invitation/admin_invitation_expired.html')

    try:
        # Find the invitation code
        invitation_record = Invitation_Code.objects.filter(code=token, status='pending').first()

        if not invitation_record:
            return render(request, 'account/admin_invitation/admin_invitation_expired.html')

        if invitation_record.is_used:
            return render(request, 'account/admin_invitation/admin_invitation_expired.html')
        
        if invitation_record.created_at + timedelta(hours=24) < timezone.now():
            invitation_record.status = 'expired'
            invitation_record.save(update_fields=['status'])
            return render(request, 'account/admin_invitation/admin_invitation_expired.html')

        return redirect(
            f"{settings.FRONTEND_URL}/admin/signup?token={token}&email={invitation_record.invited_email}"
        )

    except Exception:
        return render(request, 'account/admin_invitation/admin_invitation_expired.html')

@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
@parser_classes([MultiPartParser, FormParser])
@throttle_classes([SignupRateThrottle])
def admin_register(request):
    # Verify reCAPTCHA
    recaptcha_token = request.data.get('recaptcha_token')
    recaptcha_result = verify_recaptcha(recaptcha_token, action='admin_register')
    
    if not recaptcha_result['success']:
        return Response({
            "success": False,
            "message": "Verification failed. Please try again."
        }, status=status.HTTP_400_BAD_REQUEST)

    token = request.data.get('token')
    profile_picture = request.FILES.get('profile_picture')

    if not token:
        return Response({"success": False, "message": "Invitation token is required."}, status=status.HTTP_400_BAD_REQUEST)

    if EmailAddress.objects.filter(email__iexact=request.data.get('email')).exists():
        return Response({"success": False, "message": "This email is already taken."}, status=status.HTTP_400_BAD_REQUEST)

    if UserProfile.objects.filter(user_contact_no=request.data.get('phone')).exists():
        return Response({"success": False, "message": "This phone number is already taken."}, status=status.HTTP_400_BAD_REQUEST)

    user_serializer = SignupSerializer(data=request.data)
    user_profile_serializer = UserProfileSerializer(data=request.data, context={'request': request})

    if not user_serializer.is_valid() or not user_profile_serializer.is_valid():
        return Response({"success": False, "message": "Invalid input data. Please check your entries and try again."}, status=status.HTTP_400_BAD_REQUEST)

    user_validated = user_serializer.validated_data
    user_profile_validated = user_profile_serializer.validated_data

    try:
        with transaction.atomic():
            invitation_record = (
                Invitation_Code.objects
                .select_for_update()
                .filter(code=token, status="pending")
                .first()
            )

            if not invitation_record or invitation_record.is_used:
                return Response({"success": False, "message": "Invalid or expired invitation token."}, status=status.HTTP_400_BAD_REQUEST)

            if invitation_record.invited_email and invitation_record.invited_email.lower() != request.data.get('email').lower():
                return Response({"success": False, "message": "This invitation does not match the provided email."}, status=status.HTTP_400_BAD_REQUEST)

            if invitation_record.created_at + timedelta(hours=24) < timezone.now():
                invitation_record.status = 'expired'
                invitation_record.save(update_fields=['status'])
                return Response({"success": False, "message": "Invitation has expired. Please request a new one."}, status=status.HTTP_400_BAD_REQUEST)
        
            user = user_serializer.create_admin(user_validated)
            user_profile_serializer.admin_user_profile(user, user_profile_validated)

            if profile_picture:
                supabase = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY)
                _upload_profile_picture(supabase, user.userprofile, profile_picture)

            invitation_record.is_used = True
            invitation_record.used_at = timezone.now()
            invitation_record.status = 'used'
            invitation_record.save(update_fields=['is_used', 'used_at', 'status'])

        return Response({"success": True, "message": "Admin account created successfully. Please sign in with your new credentials."}, status=status.HTTP_201_CREATED)

    except Exception:
        return Response({"success": False, "message": "An unexpected error occurred. Please try again later."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(["PATCH"])
@authentication_classes([CookieJWTAuthentication])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def update_account(request):
    profile_picture = request.FILES.get("profile_picture")
    new_password = request.data.get("password")

    serializer = UserProfileSerializer(data=request.data)

    if not serializer.is_valid():
        return Response({"success": False, "message": "Invalid input data. Please check your entries and try again."}, status=status.HTTP_400_BAD_REQUEST)

    validated_data = serializer.validated_data

    try:
        with transaction.atomic():
            user = request.user

            try:
                user_profile = UserProfile.objects.get(user_id=user)
            except UserProfile.DoesNotExist:
                return Response({"success": False, "message": "User profile not found."}, status=status.HTTP_404_NOT_FOUND)

            user.first_name = validated_data["first_name"]
            user.last_name = validated_data["last_name"]

            user_update_fields = ["first_name", "last_name"]

            if new_password:
                user.set_password(new_password)
                user_update_fields.append("password")

            user.save(update_fields=user_update_fields)

            user_profile.user_fname = validated_data["first_name"]
            user_profile.user_mname = validated_data["middle_name"]
            user_profile.user_lname = validated_data["last_name"]
            user_profile.user_contact_no = validated_data["phone"]
            user_profile.user_address = validated_data["address"]
            user_profile.user_sex = validated_data["sex"]
            user_profile.user_dob = validated_data["dob"]

            profile_update_fields = [
                "user_fname",
                "user_mname",
                "user_lname",
                "user_contact_no",
                "user_address",
                "user_sex",
                "user_dob",
            ]

            if profile_picture:
                supabase = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY)
                _upload_profile_picture(supabase, user_profile, profile_picture)
                profile_update_fields.append("user_profile_pic")

            user_profile.save(update_fields=profile_update_fields)

        return Response({"success": True,"message": "Your account has been updated successfully."}, status=status.HTTP_200_OK)

    except Exception:
        return Response(
            {"success": False, "message": "An unexpected error occurred while updating your account."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
