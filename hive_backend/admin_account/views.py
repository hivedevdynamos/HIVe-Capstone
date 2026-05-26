import math
from django.db.models import Q
from rest_framework.decorators import (
    api_view,
    permission_classes
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth.models import User, Group
from auth_system.models import UserProfile
from .serializers import CommunityUserSerializer

VALID_STATUSES = ['pending', 'active', 'disabled', 'deactivated']
SORT_FIELD_MAP = {
    'date_joined': 'date_joined',
    'full_name':   'userprofile__user_fname',   # sorts by first name
}

# Group IDs (consistent with auth_group table)
ADMIN_GROUP_ID = 1
COMMUNITY_GROUP_ID = 2
CLINIC_GROUP_ID = 3


class IsAdminUser(IsAuthenticated):
    """Custom permission to check if user is admin (superuser or in admin group)"""
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        
        return request.user.is_superuser or request.user.groups.filter(id=ADMIN_GROUP_ID).exists()


@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_all_community_acc(request):
    """
    API endpoint to retrieve all community users with their information.

    Query Parameters:
        - status:     Filter by user status (active, pending, disabled, deactivated)
        - sort:       Sort by field (full_name, date_joined) — prefix with '-' for descending
        - search:     Search by email or first/middle/last name (case-insensitive, partial match)
        - page:       Page number (default: 1)
        - page_size:  Number of results per page (default: 10, max: 100)
    """
    try:
        try:
            community_group = Group.objects.get(id=COMMUNITY_GROUP_ID)
        except Group.DoesNotExist:
            return Response(
                {'error': 'Community group not found in the system'},
                status=status.HTTP_404_NOT_FOUND
            )

        community_users = User.objects.filter(
            groups=community_group
        ).select_related('userprofile')

        # --- Search ---
        # Searches email (User) and first/middle/last name (UserProfile).
        # Multi-word input (e.g. "Juan dela Cruz") is split into tokens so each
        # token is matched independently — this lets partial full-name queries
        # work without a stored concatenated column.
        search_query = request.query_params.get('search', '').strip()
        if search_query:
            tokens = search_query.split()
            name_filter = Q()
            for token in tokens:
                name_filter &= (
                    Q(email__icontains=token) |
                    Q(userprofile__user_fname__icontains=token) |
                    Q(userprofile__user_mname__icontains=token) |
                    Q(userprofile__user_lname__icontains=token)
                )
            community_users = community_users.filter(name_filter)

        # --- Status filter ---
        status_filter = request.query_params.get('status', None)
        if status_filter:
            if status_filter not in VALID_STATUSES:
                return Response(
                    {'error': f'Invalid status. Must be one of: {", ".join(VALID_STATUSES)}'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            community_users = community_users.filter(userprofile__user_status=status_filter)

        # --- Sorting ---
        sort_by = request.query_params.get('sort', '-date_joined')
        sort_field = sort_by.lstrip('-')

        if sort_field not in SORT_FIELD_MAP:
            return Response(
                {'error': f'Invalid sort field. Must be one of: {", ".join(SORT_FIELD_MAP)}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        db_sort_field = SORT_FIELD_MAP[sort_field]
        community_users = community_users.order_by(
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

        total_count = community_users.count()
        total_pages = math.ceil(total_count / page_size) if total_count > 0 else 1
        page = min(page, total_pages)  # clamp to valid range

        offset = (page - 1) * page_size
        paginated_users = community_users[offset: offset + page_size]

        serializer = CommunityUserSerializer(paginated_users, many=True)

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
            {'error': f'An error occurred while retrieving community users: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_community_user_detail(request, user_id):
    """
    API endpoint to retrieve a specific community user's details.
    
    Path Parameters:
        - user_id: The ID of the community user to retrieve
    
    Returns:
        - 200: Community user details (User and UserProfile information, no password)
        - 401: Unauthorized
        - 404: User not found or user is not in community group
        - 500: Internal server error
    """
    try:
        try:
            community_group = Group.objects.get(id=COMMUNITY_GROUP_ID)
        except Group.DoesNotExist:
            return Response(
                {'error': 'Community group not found in the system'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        try:
            user = User.objects.get(id=user_id, groups=community_group)
        except User.DoesNotExist:
            return Response(
                {'error': 'Community user not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        serializer = CommunityUserSerializer(user)
        
        return Response(
            {
                'data': serializer.data,
                'success': True
            },
            status=status.HTTP_200_OK
        )
    
    except Exception as e:
        return Response(
            {'error': f'An error occurred while retrieving community user: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAdminUser])
def disable_community_user(request, user_id):
    """
    API endpoint to disable a community user.
    Sets user status to 'disabled' and records the disabling timestamp.
    Uses the UserProfile.disable_by_admin() model method.
    
    Path Parameters:
        - user_id: The ID of the community user to disable
    
    Returns:
        - 200: User successfully disabled
        - 401: Unauthorized
        - 404: User not found or user is not in community group
        - 500: Internal server error
    """
    try:
        try:
            community_group = Group.objects.get(id=COMMUNITY_GROUP_ID)
        except Group.DoesNotExist:
            return Response(
                {'error': 'Community group not found in the system'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        try:
            user = User.objects.get(id=user_id, groups=community_group)
        except User.DoesNotExist:
            return Response(
                {'error': 'Community user not found'},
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
        
        serializer = CommunityUserSerializer(user)
        
        return Response(
            {
                'data': serializer.data,
                'message': f'Community user {user.username} has been disabled',
                'success': True
            },
            status=status.HTTP_200_OK
        )
    
    except Exception as e:
        return Response(
            {'error': f'An error occurred while disabling community user: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAdminUser])
def enable_community_user(request, user_id):
    """
    API endpoint to enable a disabled community user.
    Sets user status to 'active' and allows the user to access the system again.
    Uses the UserProfile.enable_by_admin() model method.
    
    Path Parameters:
        - user_id: The ID of the community user to enable
    
    Returns:
        - 200: User successfully enabled
        - 401: Unauthorized
        - 404: User not found or user is not in community group
        - 500: Internal server error
    """
    try:
        try:
            community_group = Group.objects.get(id=COMMUNITY_GROUP_ID)
        except Group.DoesNotExist:
            return Response(
                {'error': 'Community group not found in the system'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        try:
            user = User.objects.get(id=user_id, groups=community_group)
        except User.DoesNotExist:
            return Response(
                {'error': 'Community user not found'},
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
        
        serializer = CommunityUserSerializer(user)
        
        return Response(
            {
                'data': serializer.data,
                'message': f'Community user {user.username} has been enabled',
                'success': True
            },
            status=status.HTTP_200_OK
        )
    
    except Exception as e:
        return Response(
            {'error': f'An error occurred while enabling community user: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

