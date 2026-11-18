import math
from django.db.models import Q, Case, When, IntegerField
from django.utils.dateparse import parse_date
from rest_framework.decorators import (
    api_view,
    permission_classes
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth.models import User, Group
from auth_system.models import UserProfile, Clinic, ClinicUpdates, Proof
from allauth.account.models import EmailAddress
from public_hive.models import ClinicService, ClinicServiceDocument
from .serializers import UserProfileSerializer, ClinicSerializer, ClinicUpdatesSerializer, ProofSerializer, AdminClinicServiceSerializer
from notif_activity.services import log_activity_and_notify, log_activity, create_notification
from notif_activity.models import Notification, ActivityLog
from django.conf import settings
from django.core.paginator import Paginator
from django.core.mail import send_mail
from submission.appeal_utils import complete_pending_appeals, send_account_reenabled_email

# Group IDs (consistent with auth_group table)
ADMIN_GROUP_ID = 1
COMMUNITY_GROUP_ID = 2
CLINIC_GROUP_ID = 3

USER_TYPE_CHOICES = ['community', 'clinic']
USER_TYPE_GROUP_MAP = {
    'community': COMMUNITY_GROUP_ID,
    'clinic': CLINIC_GROUP_ID,
}

VALID_STATUSES = ['pending', 'approved', 'active', 'disabled', 'deactivated', 'disapproved']
SORT_FIELD_MAP = {
    'date_joined': 'date_joined',
    'full_name':   'userprofile__user_fname',   # sorts by first name
}


class IsAdminUser(IsAuthenticated):
    """Custom permission to check if user is admin (superuser or in admin group)"""
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        
        return request.user.is_superuser or request.user.groups.filter(id=ADMIN_GROUP_ID).exists()

# ── Helper ────────────────────────────────────────────────────────────────────
def get_actor(request):
    """
    Safely resolves the acting admin's UserProfile.
    Returns None if the actor is the superuser with no UserProfile
    (treated as system action in logs).
    """
    return getattr(request.user, 'userprofile', None)


def get_all_admins():
    """Returns all UserProfiles in the admin group."""
    return list(UserProfile.objects.filter(user_id__groups__id=ADMIN_GROUP_ID))


def _parse_date_param(request, name):
    """Returns (date | None, error_response | None) for a YYYY-MM-DD query param."""
    raw = request.query_params.get(name, '').strip()
    if not raw:
        return None, None
    try:
        value = parse_date(raw)
    except ValueError:
        value = None
    if value is None:
        return None, Response(
            {'error': f'Invalid {name}. Use YYYY-MM-DD.'},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return value, None


@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_all_users(request):
    """
    API endpoint to retrieve all users of a specified type with their information.

    Query Parameters:
        - user_type:  User type (community, clinic) — REQUIRED
        - status:     Filter by user status (active, pending, approved, disabled, deactivated)
        - sort:       Sort by field (full_name, date_joined) — prefix with '-' for descending
        - search:     Search by email or first/middle/last name (case-insensitive, partial match)
        - page:       Page number (default: 1)
        - page_size:  Number of results per page (default: 10, max: 100)
    """
    try:
        # Get user_type from query params
        user_type = request.query_params.get('user_type', '').lower().strip()
        if not user_type:
            return Response(
                {'error': f'user_type parameter is required. Must be one of: {", ".join(USER_TYPE_CHOICES)}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if user_type not in USER_TYPE_CHOICES:
            return Response(
                {'error': f'Invalid user_type. Must be one of: {", ".join(USER_TYPE_CHOICES)}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            group = Group.objects.get(id=USER_TYPE_GROUP_MAP[user_type])
        except Group.DoesNotExist:
            return Response(
                {f'error': f'{user_type.capitalize()} group not found in the system'},
                status=status.HTTP_404_NOT_FOUND
            )

        users = User.objects.filter(
            groups=group
        ).select_related('userprofile').prefetch_related('userprofile__proofs').annotate(
            status_order=Case(
                When(userprofile__user_status='disapproved', then=1),
                default=0,
                output_field=IntegerField(),
            )
        ).order_by()  # clear Meta.ordering

        # --- Search ---
        search_query = request.query_params.get('search', '').strip()
        if search_query:
            tokens = search_query.split()
            name_filter = Q()
            for token in tokens:
                name_filter &= (
                    Q(email__icontains=token) |
                    Q(username__icontains=token) |
                    Q(userprofile__user_fname__icontains=token) |
                    Q(userprofile__user_mname__icontains=token) |
                    Q(userprofile__user_lname__icontains=token) |
                    Q(userprofile__user_contact_no__icontains=token)
                )
            users = users.filter(name_filter)

        # --- Status filter ---
        status_filter = request.query_params.get('status', None)
        if status_filter:
            if status_filter not in VALID_STATUSES:
                return Response(
                    {'error': f'Invalid status. Must be one of: {", ".join(VALID_STATUSES)}'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            users = users.filter(userprofile__user_status=status_filter)

        # --- Date joined range (inclusive) ---
        date_start, err = _parse_date_param(request, 'date_start')
        if err:
            return err
        date_end, err = _parse_date_param(request, 'date_end')
        if err:
            return err
        if date_start and date_end and date_start > date_end:
            return Response(
                {'error': 'date_start cannot be later than date_end.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if date_start:
            users = users.filter(date_joined__date__gte=date_start)
        if date_end:
            users = users.filter(date_joined__date__lte=date_end)

        # --- Sorting ---
        sort_by = request.query_params.get('sort', '-date_joined')
        sort_field = sort_by.lstrip('-')

        if sort_field not in SORT_FIELD_MAP:
            return Response(
                {'error': f'Invalid sort field. Must be one of: {", ".join(SORT_FIELD_MAP)}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        db_sort_field = SORT_FIELD_MAP[sort_field]
        users = users.order_by(
            'status_order',
            f'-{db_sort_field}' if sort_by.startswith('-') else db_sort_field
        )

        # --- Pagination ---
        try:
            page = max(1, int(request.query_params.get('page', 1)))
            page_size = min(100, max(1, int(request.query_params.get('page_size', 10))))
        except (ValueError, TypeError):
            return Response(
                {'error': 'page and page_size must be valid integers'},
                status=status.HTTP_400_BAD_REQUEST
            )

        total_count = users.count()
        total_pages = math.ceil(total_count / page_size) if total_count > 0 else 1
        page = min(page, total_pages)

        offset = (page - 1) * page_size
        paginated_users = users[offset: offset + page_size]

        serializer = UserProfileSerializer(paginated_users, many=True)

        return Response(
            {
                'count': total_count,
                'total_pages': total_pages,
                'current_page': page,
                'page_size': page_size,
                'results': serializer.data,
                'success': True,
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {'error': f'An error occurred while retrieving users: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_user_detail(request, user_id):
    """
    API endpoint to retrieve a specific user's details by type.
    
    Path Parameters:
        - user_id: The ID of the user to retrieve
    
    Query Parameters:
        - user_type: User type (community, clinic) — REQUIRED
    
    Returns:
        - 200: User details (User and UserProfile information, no password)
        - 400: Invalid user_type
        - 401: Unauthorized
        - 404: User not found or user is not in specified group
        - 500: Internal server error
    """
    try:
        # Get user_type from query params
        user_type = request.query_params.get('user_type', '').lower().strip()
        if not user_type:
            return Response(
                {'error': f'user_type parameter is required. Must be one of: {", ".join(USER_TYPE_CHOICES)}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if user_type not in USER_TYPE_CHOICES:
            return Response(
                {'error': f'Invalid user_type. Must be one of: {", ".join(USER_TYPE_CHOICES)}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            group = Group.objects.get(id=USER_TYPE_GROUP_MAP[user_type])
        except Group.DoesNotExist:
            return Response(
                {'error': f'{user_type.capitalize()} group not found in the system'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        try:
            user = User.objects.select_related('userprofile').prefetch_related(
                    'userprofile__proofs'
                ).get(id=user_id, groups=group)
        except User.DoesNotExist:
            return Response(
                {'error': f'{user_type.capitalize()} user not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        serializer = UserProfileSerializer(user)
        
        return Response(
            {
                'data': serializer.data,
                'success': True
            },
            status=status.HTTP_200_OK
        )
    
    except Exception as e:
        return Response(
            {'error': f'An error occurred while retrieving user: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAdminUser])
def disable_user(request, user_id):
    """
    API endpoint to disable a user.
    Sets user status to 'disabled' and records the disabling timestamp.
    Uses the UserProfile.disable_by_admin() model method.
    
    Path Parameters:
        - user_id: The ID of the user to disable
    
    Query Parameters:
        - user_type: User type (community, clinic) — REQUIRED
    
    Returns:
        - 200: User successfully disabled
        - 400: Invalid user_type
        - 401: Unauthorized
        - 404: User not found or user is not in specified group
        - 500: Internal server error
    """
    try:
        # Get user_type from query params
        user_type = request.query_params.get('user_type', '').lower().strip()
        if not user_type:
            return Response(
                {'error': f'user_type parameter is required. Must be one of: {", ".join(USER_TYPE_CHOICES)}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if user_type not in USER_TYPE_CHOICES:
            return Response(
                {'error': f'Invalid user_type. Must be one of: {", ".join(USER_TYPE_CHOICES)}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            group = Group.objects.get(id=USER_TYPE_GROUP_MAP[user_type])
        except Group.DoesNotExist:
            return Response(
                {'error': f'{user_type.capitalize()} group not found in the system'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        try:
            user = User.objects.get(id=user_id, groups=group)
        except User.DoesNotExist:
            return Response(
                {'error': f'{user_type.capitalize()} user not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        try:
            user_profile = user.userprofile
            user_profile.disable_by_admin()
        except UserProfile.DoesNotExist:
            return Response(
                {'error': 'User profile not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # ── Log only — no in-app notification (user can't login) ──────────────
        actor = get_actor(request)
        log_activity(
            action=ActivityLog.Action.DEACTIVATE,
            object_repr=str(user_profile),
            actor=actor,
            obj=user_profile,
            details={'entity_type': user_type},
        )

        serializer = UserProfileSerializer(user)
        
        return Response(
            {
                'data': serializer.data,
                'message': f'{user_type.capitalize()} user {user.username} has been disabled.',
                'success': True
            },
            status=status.HTTP_200_OK
        )
    
    except Exception as e:
        return Response(
            {'error': f'An error occurred while disabling user: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAdminUser])
def enable_user(request, user_id):
    """
    API endpoint to enable a disabled user.
    Sets user status to 'active' and allows the user to access the system again.
    Uses the UserProfile.enable_by_admin() model method.
    
    Path Parameters:
        - user_id: The ID of the user to enable
    
    Query Parameters:
        - user_type: User type (community, clinic) — REQUIRED
    
    Returns:
        - 200: User successfully enabled
        - 400: Invalid user_type
        - 401: Unauthorized
        - 404: User not found or user is not in specified group
        - 500: Internal server error
    """
    try:
        # Get user_type from query params
        user_type = request.query_params.get('user_type', '').lower().strip()
        if not user_type:
            return Response(
                {'error': f'user_type parameter is required. Must be one of: {", ".join(USER_TYPE_CHOICES)}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if user_type not in USER_TYPE_CHOICES:
            return Response(
                {'error': f'Invalid user_type. Must be one of: {", ".join(USER_TYPE_CHOICES)}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            group = Group.objects.get(id=USER_TYPE_GROUP_MAP[user_type])
        except Group.DoesNotExist:
            return Response(
                {'error': f'{user_type.capitalize()} group not found in the system'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        try:
            user = User.objects.get(id=user_id, groups=group)
        except User.DoesNotExist:
            return Response(
                {'error': f'{user_type.capitalize()} user not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        try:
            user_profile = user.userprofile
            user_profile.enable_by_admin()
        except UserProfile.DoesNotExist:
            return Response(
                {'error': 'User profile not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # ── Log + notify affected user (they can login now) ───────────────────
        actor = get_actor(request)
        log_activity(
            action=ActivityLog.Action.ACTIVATE,
            object_repr=str(user_profile),
            actor=actor,
            obj=user_profile,
            details={'entity_type': user_type},
        )
        create_notification(
            notif_type=Notification.NotifType.USER_ENABLED,
            recipient=user_profile,
            message='Your account has been re-enabled. You can now log in.',
            actor=actor,
            obj=user_profile,
        )

        # ── Close any pending appeal for this account and email the user ──────
        appeals_completed = 0
        try:
            appeals = complete_pending_appeals(user_profile, actor)
            appeals_completed = len(appeals)

            for appeal in appeals:
                log_activity_and_notify(
                    action      = ActivityLog.Action.UPDATE,
                    object_repr = f"Account Appeal #{appeal.appeal_id}",
                    notif_type  = Notification.NotifType.SUBMISSION_UPDATED,
                    recipients  = get_all_admins(),
                    message     = f"Account Appeal #{appeal.appeal_id} was completed because the account was re-enabled.",
                    actor       = actor,
                    obj         = appeal,
                    details     = {"via": "account_enabled"},
                )

            if appeals:
                send_account_reenabled_email(user.email)
        except Exception as error:
            # The account is already enabled; this must not turn into a 500
            print(f"Appeal sync after enabling user failed: {error}")

        serializer = UserProfileSerializer(user)
        
        return Response(
            {
                'data': serializer.data,
                'message': f'{user_type.capitalize()} user {user.username} has been enabled.',
                'appeals_completed': appeals_completed,
                'success': True
            },
            status=status.HTTP_200_OK
        )
    
    except Exception as e:
        return Response(
            {'error': f'An error occurred while enabling user: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['POST'])
@permission_classes([IsAdminUser])
def approve_clinic_user(request, user_id):
    try:
        try:
            group = Group.objects.get(id=CLINIC_GROUP_ID)
        except Group.DoesNotExist:
            return Response(
                {'error': 'Clinic group not found in the system'},
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            user = User.objects.select_related('userprofile').get(
                id=user_id, groups=group
            )
        except User.DoesNotExist:
            return Response(
                {'error': 'Clinic user not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        user_profile = user.userprofile

        if user_profile.user_status != 'pending':
            return Response(
                {'error': f'User is not pending approval. Current status: {user_profile.user_status}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Don't activate yet — send verification email first
        # Account activates only after clinic user verifies their email
        try:
            email_address, created = EmailAddress.objects.get_or_create(
                user=user,
                email=user.email,
                defaults={'primary': True, 'verified': False}
            )
            email_address.send_confirmation(request)
            # Mark as admin-approved, waiting for email verification
            user_profile.user_status = 'approved'
            user_profile.save()
            
        except Exception as email_error:
            return Response(
                {
                    'error': f'Failed to send verification email: {str(email_error)}',
                    'success': False,
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        # ── Log + notify all admins ───────────────────────────────────────────
        actor = get_actor(request)
        log_activity(
            action=ActivityLog.Action.APPROVE,
            object_repr=str(user_profile),
            actor=actor,
            obj=user_profile,
            details={'entity_type': 'clinic', 'email_sent': True},
        )
        for admin in get_all_admins():
            create_notification(
                notif_type=Notification.NotifType.CLINIC_USER_APPROVED,
                recipient=admin,
                message=f"Clinic user '{str(user_profile)}' has been approved. Verification email sent.",
                actor=actor,
                obj=user_profile,
            )

        return Response(
            {
                'data': UserProfileSerializer(user).data,
                'message': f'Clinic user {user.username} approved. Verification email sent.',
                'success': True,
                'email_sent': True,
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {'error': f'An error occurred while approving user: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
    

@api_view(['POST'])
@permission_classes([IsAdminUser])
def disapprove_clinic_user(request, user_id):
    try:
        try:
            group = Group.objects.get(id=CLINIC_GROUP_ID)
        except Group.DoesNotExist:
            return Response(
                {'error': 'Clinic group not found in the system'},
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            user = User.objects.select_related('userprofile').get(
                id=user_id, groups=group
            )
        except User.DoesNotExist:
            return Response(
                {'error': 'Clinic user not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        user_profile = user.userprofile

        if user_profile.user_status != 'pending':
            return Response(
                {'error': f'User is not pending approval. Current status: {user_profile.user_status}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Disapprove the account
        user_profile.disapprove_clinic_user()

        # Resolve actor once — used in both branches
        actor = get_actor(request)

        # Send plain rejection email — no verification link needed
        try:
            send_mail(
                subject='Your Clinic Account Application Was Not Approved',
                message=(
                    f'Hi {user_profile.user_fname or user.username},\n\n'
                    f'After reviewing your submitted proof, we were unable to approve '
                    f'your clinic account at this time.\n\n'
                    f'If you believe this is a mistake or would like to reapply, '
                    f'please contact our support team.\n\n'
                    f'Thank you.'
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=False,
            )
        except Exception as email_error:
            # ── Log + notify all admins (email failed) ────────────────────────
            log_activity(
                action=ActivityLog.Action.DISAPPROVE,
                object_repr=str(user_profile),
                actor=actor,
                obj=user_profile,
                details={'entity_type': 'clinic', 'email_sent': False},
            )
            for admin in get_all_admins():
                create_notification(
                    notif_type=Notification.NotifType.CLINIC_USER_DISAPPROVED,
                    recipient=admin,
                    message=f"Clinic user '{str(user_profile)}' has been disapproved. Rejection email failed to send.",
                    actor=actor,
                    obj=user_profile,
                )
            return Response(
                {
                    'data': UserProfileSerializer(user).data,
                    'message': f'Clinic user disapproved but notification email failed to send: {str(email_error)}',
                    'success': True,
                    'email_sent': False,
                },
                status=status.HTTP_200_OK
            )

        # ── Log + notify all admins (email sent) ──────────────────────────────
        log_activity(
            action=ActivityLog.Action.DISAPPROVE,
            object_repr=str(user_profile),
            actor=actor,
            obj=user_profile,
            details={'entity_type': 'clinic', 'email_sent': True},
        )
        for admin in get_all_admins():
            create_notification(
                notif_type=Notification.NotifType.CLINIC_USER_DISAPPROVED,
                recipient=admin,
                message=f"Clinic user '{str(user_profile)}' has been disapproved and notified via email.",
                actor=actor,
                obj=user_profile,
            )

        return Response(
            {
                'data': UserProfileSerializer(user).data,
                'message': f'Clinic user {user.username} has been disapproved and notified.',
                'success': True,
                'email_sent': True,
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {'error': f'An error occurred while disapproving user: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

# ============================================================================
# CLINIC MANAGEMENT ENDPOINTS
# ============================================================================

CLINIC_STATUS_CHOICES = ['pending', 'active', 'disabled', 'deactivated', 'disapproved']
CLINIC_SORT_FIELD_MAP = {
    'date_created': 'clinic_created_at',
    'clinic_name': 'clinic_name',
}


@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_all_clinics(request):
    try:
        clinics = Clinic.objects.select_related('user_profile__user_id').annotate(
            status_order=Case(
                When(clinic_status='disapproved', then=1),
                default=0,
                output_field=IntegerField(),
            )
        ).order_by()  # clear Meta.ordering

        # --- Search ---
        search_query = request.query_params.get('search', '').strip()
        if search_query:
            clinics = clinics.filter(
                Q(clinic_name__icontains=search_query) |
                Q(clinic_address__icontains=search_query)
            )

        # --- Status filter ---
        status_filter = request.query_params.get('status', None)
        if status_filter:
            if status_filter not in CLINIC_STATUS_CHOICES:
                return Response(
                    {'error': f'Invalid status. Must be one of: {", ".join(CLINIC_STATUS_CHOICES)}'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            clinics = clinics.filter(clinic_status=status_filter)

        # --- Sorting ---
        sort_by = request.query_params.get('sort', '-clinic_created_at')
        sort_field = sort_by.lstrip('-')

        if sort_field not in CLINIC_SORT_FIELD_MAP:
            return Response(
                {'error': f'Invalid sort field. Must be one of: {", ".join(CLINIC_SORT_FIELD_MAP)}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        db_sort_field = CLINIC_SORT_FIELD_MAP[sort_field]
        clinics = clinics.order_by(
            'status_order',
            f'-{db_sort_field}' if sort_by.startswith('-') else db_sort_field
        )

        # --- Pagination ---
        try:
            page = max(1, int(request.query_params.get('page', 1)))
            page_size = min(100, max(1, int(request.query_params.get('page_size', 10))))
        except (ValueError, TypeError):
            return Response(
                {'error': 'page and page_size must be valid integers'},
                status=status.HTTP_400_BAD_REQUEST
            )

        total_count = clinics.count()
        total_pages = math.ceil(total_count / page_size) if total_count > 0 else 1
        page = min(page, total_pages)

        offset = (page - 1) * page_size
        paginated_clinics = clinics[offset: offset + page_size]

        serializer = ClinicSerializer(paginated_clinics, many=True)

        return Response(
            {
                'count': total_count,
                'total_pages': total_pages,
                'current_page': page,
                'page_size': page_size,
                'results': serializer.data,
                'success': True,
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {'error': f'An error occurred while retrieving clinics: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_clinic_detail(request, clinic_id):
    """
    API endpoint to retrieve a specific clinic's details with pending updates.
    
    Path Parameters:
        - clinic_id: The ID of the clinic to retrieve
    
    Returns:
        - 200: Clinic details with pending updates
        - 401: Unauthorized
        - 404: Clinic not found
        - 500: Internal server error
    """
    try:
        try:
            clinic = Clinic.objects.select_related('user_profile__user_id').get(clinic_id=clinic_id)
        except Clinic.DoesNotExist:
            return Response(
                {'error': 'Clinic not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        serializer = ClinicSerializer(clinic)
        
        return Response(
            {
                'data': serializer.data,
                'success': True
            },
            status=status.HTTP_200_OK
        )
    
    except Exception as e:
        return Response(
            {'error': f'An error occurred while retrieving clinic: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAdminUser])
def approve_clinic_update(request, update_id):
    try:
        try:
            clinic_update = ClinicUpdates.objects.select_related('clinic_id').get(update_id=update_id)
        except ClinicUpdates.DoesNotExist:
            return Response(
                {'error': 'Clinic update not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        if clinic_update.update_status != 'pending':
            return Response(
                {'error': f'Cannot approve update with status: {clinic_update.update_status}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        was_first_approval = clinic_update.clinic_id.clinic_status == 'pending'
        clinic_update.reviewed_by = request.user
        clinic_update.approve()

        actor = get_actor(request)
        clinic = clinic_update.clinic_id

        log_activity_and_notify(
            action=ActivityLog.Action.APPROVE,
            object_repr=str(clinic),
            notif_type=Notification.NotifType.CLINIC_UPDATE_APPROVED,
            recipients=get_all_admins(),
            message=f'Clinic "{clinic.clinic_name}" update has been approved.',
            actor=actor,
            obj=clinic,
            details={'update_id': update_id, 'first_approval': was_first_approval},
        )
        if clinic.user_profile:
            create_notification(
                notif_type=Notification.NotifType.CLINIC_UPDATE_APPROVED,
                recipient=clinic.user_profile,
                message=f'Your clinic "{clinic.clinic_name}" update has been approved.',
                actor=actor,
                obj=clinic,
            )

        serializer = ClinicUpdatesSerializer(clinic_update)

        return Response(
            {
                'data': serializer.data,
                'message': 'Clinic update approved successfully',
                'success': True
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {'error': f'An error occurred while approving clinic update: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAdminUser])
def reject_clinic_update(request, update_id):
    try:
        try:
            clinic_update = ClinicUpdates.objects.select_related('clinic_id').get(update_id=update_id)
        except ClinicUpdates.DoesNotExist:
            return Response(
                {'error': 'Clinic update not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        if clinic_update.update_status != 'pending':
            return Response(
                {'error': f'Cannot reject update with status: {clinic_update.update_status}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        clinic_update.reviewed_by = request.user
        clinic_update.reject()

        actor = get_actor(request)
        clinic = clinic_update.clinic_id

        log_activity_and_notify(
            action=ActivityLog.Action.DISAPPROVE,
            object_repr=str(clinic),
            notif_type=Notification.NotifType.CLINIC_UPDATE_REJECTED,
            recipients=get_all_admins(),
            message=f'Clinic "{clinic.clinic_name}" update has been rejected.',
            actor=actor,
            obj=clinic,
            details={'update_id': update_id},
        )
        if clinic.user_profile:
            create_notification(
                notif_type=Notification.NotifType.CLINIC_UPDATE_REJECTED,
                recipient=clinic.user_profile,
                message=f'Your clinic "{clinic.clinic_name}" update has been rejected.',
                actor=actor,
                obj=clinic,
            )

        serializer = ClinicUpdatesSerializer(clinic_update)

        return Response(
            {
                'data': serializer.data,
                'message': 'Clinic update rejected successfully',
                'success': True
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {'error': f'An error occurred while rejecting clinic update: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_clinic_updates(request, clinic_id):
    try:
        clinic = Clinic.objects.get(pk=clinic_id)
    except Clinic.DoesNotExist:
        return Response({'error': 'Clinic not found.'}, status=404)

    updates = clinic.updates.select_related('reviewed_by', 'proof_id').all()

    # renamed from 'status' to avoid shadowing the DRF status import
    status_filter = request.query_params.get('status')
    if status_filter and status_filter != 'all':
        updates = updates.filter(update_status=status_filter)

    search = request.query_params.get('search', '').strip()
    if search:
        updates = updates.filter(update_desc__icontains=search)

    sort = request.query_params.get('sort', 'newest')
    updates = updates.order_by('update_created_at' if sort == 'oldest' else '-update_created_at')

    page_size = int(request.query_params.get('page_size', 10))
    page_num  = int(request.query_params.get('page', 1))
    paginator = Paginator(updates, page_size)
    page      = paginator.get_page(page_num)

    return Response({
        'count':        paginator.count,
        'total_pages':  paginator.num_pages,
        'current_page': page_num,
        'page_size':    page_size,
        'results':      ClinicUpdatesSerializer(page.object_list, many=True).data,
    })


@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_clinic_proofs(request, clinic_id):
    try:
        clinic = Clinic.objects.get(pk=clinic_id)
    except Clinic.DoesNotExist:
        return Response({'error': 'Clinic not found.'}, status=404)

    # Proofs attached directly to this clinic's update requests
    proof_ids = set(
        clinic.updates
        .filter(proof_id__isnull=False)
        .values_list('proof_id', flat=True)
    )

    # Proofs uploaded for this clinic's services. Service requests have no
    # proof_id of their own, so look them up through the service's documents.
    service_ids = (
        clinic.updates
        .filter(request_type='service', service_id__isnull=False)
        .values_list('service_id', flat=True)
    )
    service_proof_ids = (
        ClinicServiceDocument.objects
        .filter(service_id__in=service_ids, proof__isnull=False)
        .values_list('proof_id', flat=True)
    )
    proof_ids.update(service_proof_ids)

    proofs = Proof.objects.filter(pk__in=proof_ids).order_by('-proof_created_at')

    page_size = int(request.query_params.get('page_size', 10))
    page_num  = int(request.query_params.get('page', 1))
    paginator = Paginator(proofs, page_size)
    page      = paginator.get_page(page_num)

    return Response({
        'count':        paginator.count,
        'total_pages':  paginator.num_pages,
        'current_page': page_num,
        'page_size':    page_size,
        'results':      ProofSerializer(page.object_list, many=True).data,
    })




@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_clinic_services(request, clinic_id):
    try:
        clinic = Clinic.objects.select_related(
            'user_profile__user_id'
        ).get(pk=clinic_id)
    except Clinic.DoesNotExist:
        return Response(
            {'error': 'Clinic not found.'},
            status=status.HTTP_404_NOT_FOUND,
        )

    if not clinic.user_profile or not clinic.user_profile.user_id:
        return Response({
            'results': [],
            'count': 0,
            'total_pages': 0,
            'current_page': 1,
            'page_size': 10,
        })

    # Get service IDs mapped to this exact Clinic record.
    clinic_service_ids = ClinicUpdates.objects.filter(
        clinic_id=clinic,
        request_type='service',
    ).values_list('service_id', flat=True)

    # Start with only services belonging to this exact clinic.
    services = ClinicService.objects.filter(
        pk__in=clinic_service_ids,
        clinic=clinic.user_profile.user_id,
    ).distinct()

    # Preserve the existing default: show approved services.
    status_filter = request.query_params.get('status')

    if status_filter in ['pending', 'approved', 'rejected']:
        services = services.filter(status=status_filter)
    else:
        services = services.filter(
            status=ClinicService.STATUS_APPROVED
        )

    services = services.order_by('-created_at')

    try:
        page_size = int(request.query_params.get('page_size', 10))
        page_num = int(request.query_params.get('page', 1))

        if page_size < 1:
            page_size = 10

        if page_num < 1:
            page_num = 1

    except (ValueError, TypeError):
        return Response(
            {'error': 'Invalid pagination parameters.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    paginator = Paginator(services, page_size)
    page = paginator.get_page(page_num)

    return Response({
        'count': paginator.count,
        'total_pages': paginator.num_pages,
        'current_page': page_num,
        'page_size': page_size,
        'results': AdminClinicServiceSerializer(
            page.object_list,
            many=True,
        ).data,
    })

# @api_view(['GET'])
# @permission_classes([IsAdminUser])
# def get_clinic_services(request, clinic_id):
#     try:
#         clinic = Clinic.objects.get(pk=clinic_id)
#     except Clinic.DoesNotExist:
#         return Response({'error': 'Clinic not found.'}, status=404)

#     # Only services requested through THIS clinic
#     service_ids = (
#         clinic.updates
#         .filter(request_type='service', service_id__isnull=False)
#         .values_list('service_id', flat=True)
#     )

#     status_filter = request.query_params.get('status')
#     if status_filter not in ('pending', 'approved', 'rejected'):
#         status_filter = ClinicService.STATUS_APPROVED   # same default as before

#     services = (
#         ClinicService.objects
#         .filter(pk__in=service_ids, status=status_filter)
#         .order_by('-created_at')
#     )

#     page_size = int(request.query_params.get('page_size', 10))
#     page_num  = int(request.query_params.get('page', 1))
#     paginator = Paginator(services, page_size)
#     page      = paginator.get_page(page_num)

#     return Response({
#         'count':        paginator.count,
#         'total_pages':  paginator.num_pages,
#         'current_page': page_num,
#         'page_size':    page_size,
#         'results':      AdminClinicServiceSerializer(page.object_list, many=True).data,
#     })


# @api_view(['POST'])
# @permission_classes([IsAdminUser])
# def deactivate_clinic(request, clinic_id):
#     try:
#         try:
#             clinic = Clinic.objects.get(clinic_id=clinic_id)
#         except Clinic.DoesNotExist:
#             return Response(
#                 {'error': 'Clinic not found'},
#                 status=status.HTTP_404_NOT_FOUND
#             )

#         if clinic.clinic_status == 'deactivated':
#             return Response(
#                 {'error': 'Clinic is already deactivated'},
#                 status=status.HTTP_400_BAD_REQUEST
#             )

#         clinic.deactivate_by_admin()

#         actor = get_actor(request)

#         log_activity_and_notify(
#             action=ActivityLog.Action.DEACTIVATE,
#             object_repr=str(clinic),
#             notif_type=Notification.NotifType.CLINIC_DEACTIVATED,
#             recipients=get_all_admins(),
#             message=f'Clinic "{clinic.clinic_name}" has been deactivated.',
#             actor=actor,
#             obj=clinic,
#             details={'entity_type': 'clinic'},
#         )
#         if clinic.user_profile:
#             create_notification(
#                 notif_type=Notification.NotifType.CLINIC_DEACTIVATED,
#                 recipient=clinic.user_profile,
#                 message=f'Your clinic "{clinic.clinic_name}" has been deactivated by an administrator.',
#                 actor=actor,
#                 obj=clinic,
#             )

#         serializer = ClinicSerializer(clinic)

#         return Response(
#             {
#                 'data': serializer.data,
#                 'message': f'Clinic "{clinic.clinic_name}" has been deactivated.',
#                 'success': True
#             },
#             status=status.HTTP_200_OK
#         )

#     except Exception as e:
#         return Response(
#             {'error': f'An error occurred while deactivating clinic: {str(e)}'},
#             status=status.HTTP_500_INTERNAL_SERVER_ERROR
#         )


# @api_view(['POST'])
# @permission_classes([IsAdminUser])
# def reactivate_clinic(request, clinic_id):
#     try:
#         try:
#             clinic = Clinic.objects.get(clinic_id=clinic_id)
#         except Clinic.DoesNotExist:
#             return Response(
#                 {'error': 'Clinic not found'},
#                 status=status.HTTP_404_NOT_FOUND
#             )

#         if clinic.clinic_status != 'deactivated':
#             return Response(
#                 {'error': f'Clinic is not deactivated. Current status: {clinic.clinic_status}'},
#                 status=status.HTTP_400_BAD_REQUEST
#             )

#         clinic.reactivate_by_admin()

#         actor = get_actor(request)

#         log_activity_and_notify(
#             action=ActivityLog.Action.ACTIVATE,
#             object_repr=str(clinic),
#             notif_type=Notification.NotifType.CLINIC_REACTIVATED,
#             recipients=get_all_admins(),
#             message=f'Clinic "{clinic.clinic_name}" has been reactivated.',
#             actor=actor,
#             obj=clinic,
#             details={'entity_type': 'clinic'},
#         )
#         if clinic.user_profile:
#             create_notification(
#                 notif_type=Notification.NotifType.CLINIC_REACTIVATED,
#                 recipient=clinic.user_profile,
#                 message=f'Your clinic "{clinic.clinic_name}" has been reactivated.',
#                 actor=actor,
#                 obj=clinic,
#             )

#         serializer = ClinicSerializer(clinic)

#         return Response(
#             {
#                 'data': serializer.data,
#                 'message': f'Clinic "{clinic.clinic_name}" has been reactivated.',
#                 'success': True
#             },
#             status=status.HTTP_200_OK
#         )

#     except Exception as e:
#         return Response(
#             {'error': f'An error occurred while reactivating clinic: {str(e)}'},
#             status=status.HTTP_500_INTERNAL_SERVER_ERROR
#         )