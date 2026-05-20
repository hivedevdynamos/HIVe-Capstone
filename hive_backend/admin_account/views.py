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

VALID_STATUSES = ['pending', 'active', 'suspended', 'disabled', 'deactivated']
VALID_SORT_FIELDS = ['username', 'date_joined', 'userprofile__user_status']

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
        - status: Filter by user status (active, pending, suspended, disabled, deactivated)
        - sort: Sort by field (username, date_joined, status) - prefix with '-' for descending
    
    Returns:
        - 200: List of community users with their User and UserProfile information (no passwords)
        - 400: Bad request (e.g., invalid status filter)
        - 401: Unauthorized
        - 404: Community group not found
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
        
        community_users = User.objects.filter(
            groups=community_group
        ).select_related('userprofile').prefetch_related('groups')
        
        # Apply status filter if provided
        status_filter = request.query_params.get('status', None)
        if status_filter:
            if status_filter not in VALID_STATUSES:
                return Response(
                    {'error': f'Invalid status. Must be one of: {", ".join(VALID_STATUSES)}'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            community_users = community_users.filter(userprofile__user_status=status_filter)
        
        # Apply sorting if provided
        sort_by = request.query_params.get('sort', '-date_joined')
        sort_field = sort_by.lstrip('-')
        
        if sort_field not in VALID_SORT_FIELDS and sort_field != 'status':
            return Response(
                {'error': f'Invalid sort field. Must be one of: username, date_joined, status'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if sort_field == 'status':
            sort_field = 'userprofile__user_status'
        
        community_users = community_users.order_by(
            f'-{sort_field}' if sort_by.startswith('-') else sort_field
        )
        
        serializer = CommunityUserSerializer(community_users, many=True)
        
        return Response(
            {
                'count': community_users.count(),
                'results': serializer.data,
                'success': True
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

