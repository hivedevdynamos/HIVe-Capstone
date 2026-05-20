from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes
)
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from django.views.decorators.csrf import ensure_csrf_cookie
from django.shortcuts import render
from django.contrib.auth import authenticate
from rest_framework import status
from django.contrib.auth.models import User, Group
from auth_system.models import UserProfile
from .serializers import CommunityUserSerializer


@api_view(['GET'])
@authentication_classes([])
@permission_classes([IsAuthenticated])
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
        - 500: Internal server error
    """
    try:
        # Get the community group
        try:
            community_group = Group.objects.get(name='community')
        except Group.DoesNotExist:
            return Response(
                {'error': 'Community group not found in the system'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        
        # Get all community users
        community_users = User.objects.filter(
            groups=community_group
        ).select_related('userprofile').prefetch_related('groups')
        
        # Apply status filter if provided
        status_filter = request.query_params.get('status', None)
        if status_filter:
            valid_statuses = ['pending', 'active', 'suspended', 'disabled', 'deactivated']
            if status_filter not in valid_statuses:
                return Response(
                    {'error': f'Invalid status. Must be one of: {", ".join(valid_statuses)}'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            community_users = community_users.filter(userprofile__user_status=status_filter)
        
        # Apply sorting if provided
        sort_by = request.query_params.get('sort', '-date_joined')
        valid_sort_fields = ['username', 'date_joined', 'userprofile__user_status']
        sort_field = sort_by.lstrip('-')
        
        if sort_field not in valid_sort_fields and sort_field != 'status':
            return Response(
                {'error': f'Invalid sort field. Must be one of: username, date_joined, status'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if sort_field == 'status':
            sort_field = 'userprofile__user_status'
        
        if sort_by.startswith('-'):
            community_users = community_users.order_by(f'-{sort_field}')
        else:
            community_users = community_users.order_by(sort_field)
        
        # Serialize the data (password is automatically excluded)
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
@permission_classes([IsAuthenticated])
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
        # Get the community group
        try:
            community_group = Group.objects.get(name='community')
        except Group.DoesNotExist:
            return Response(
                {'error': 'Community group not found in the system'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        
        # Get the user
        try:
            user = User.objects.get(id=user_id, groups=community_group)
        except User.DoesNotExist:
            return Response(
                {'error': 'Community user not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Serialize the user data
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
@permission_classes([IsAuthenticated])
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
        # Get the community group
        try:
            community_group = Group.objects.get(name='community')
        except Group.DoesNotExist:
            return Response(
                {'error': 'Community group not found in the system'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        
        # Get the user
        try:
            user = User.objects.get(id=user_id, groups=community_group)
        except User.DoesNotExist:
            return Response(
                {'error': 'Community user not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Use the model method to disable the user
        user_profile = user.userprofile
        user_profile.disable_by_admin()
        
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
@permission_classes([IsAuthenticated])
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
        # Get the community group
        try:
            community_group = Group.objects.get(name='community')
        except Group.DoesNotExist:
            return Response(
                {'error': 'Community group not found in the system'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        
        # Get the user
        try:
            user = User.objects.get(id=user_id, groups=community_group)
        except User.DoesNotExist:
            return Response(
                {'error': 'Community user not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Use the model method to enable the user
        user_profile = user.userprofile
        user_profile.enable_by_admin()
        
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

