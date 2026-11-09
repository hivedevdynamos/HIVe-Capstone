from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.core.paginator import Paginator
from auth_system.models import UserProfile

from .models import Notification, ActivityLog
from .serializers import NotificationSerializer, ActivityLogSerializer

from django.utils import timezone

def get_user_profile(request):
    """
    Safely get UserProfile for the current user.
    Returns None if superuser has no profile.
    """
    try:
        return request.user.userprofile
    except Exception:
        return None

def is_admin_user(request):
    """
    Check if current user has admin access.
    Superusers always pass — they don't need a UserProfile.
    """
    if request.user.is_superuser:
        return True
    try:
        return request.user.userprofile.is_admin()
    except Exception:
        return False

def get_notification_queryset(request):
    """
    Returns the correct notification queryset based on user type.
    - Regular users: their own notifications via UserProfile
    - Superuser with no profile: all notifications sent to any admin
    """
    user_profile = get_user_profile(request)

    if user_profile is not None:
        # Regular user — only their own notifications
        return Notification.objects.filter(notif_recipient=user_profile)
    
    if request.user.is_superuser:
        # Superuser with no profile — see all admin-targeted notifications
        admin_profiles = UserProfile.objects.filter(user_id__groups__id=1)
        return Notification.objects.filter(notif_recipient__in=admin_profiles)

    # Fallback — empty
    return Notification.objects.none()



# ─── NOTIFICATIONS ────────────────────────────────────────────────────────────
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def notification_bell(request):
    try:
        notifications_qs = get_notification_queryset(request)

        # Get the 6 newest unread notifications first
        unread = list(
            notifications_qs
            .filter(notif_is_read=False)
            .order_by('-notif_created_at')[:6]
        )

        remaining_slots = 6 - len(unread)

        # Fill remaining slots with the newest read notifications
        if remaining_slots > 0:
            read = list(
                notifications_qs
                .filter(notif_is_read=True)
                .order_by('-notif_created_at')[:remaining_slots]
            )
            unread += read

        serializer = NotificationSerializer(unread, many=True)
        unread_count = notifications_qs.filter(
            notif_is_read=False
        ).count()

        return Response({
            'data': {
                'notifications': serializer.data,
                'unread_count': unread_count,
            },
            'message': 'Notifications retrieved successfully.',
            'success': True,
        })

    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
        
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def notification_list(request):
    """
    Returns paginated full notification list.
    Used for the All Notifications table.
    Supports search by message.
    """
    try:
        notifications = get_notification_queryset(request)

        search = request.query_params.get('search', None)
        if search:
            notifications = notifications.filter(
                notif_message__icontains=search
            )

        # Filter by read status
        is_read = request.query_params.get('is_read', None)
        if is_read is not None:
            notifications = notifications.filter(
                notif_is_read=is_read.lower() == 'true'
            )

        # Filter by type
        notif_type = request.query_params.get('type', None)
        if notif_type:
            notifications = notifications.filter(notif_type=notif_type)

        # Pagination
        page_size = request.query_params.get('page_size', 10)
        paginator = Paginator(notifications, page_size)
        page_number = request.query_params.get('page', 1)
        page = paginator.get_page(page_number)

        serializer = NotificationSerializer(page.object_list, many=True)

        return Response({
            'data': {
                'notifications': serializer.data,
                'total': paginator.count,
                'pages': paginator.num_pages,
                'current_page': page.number,
            },
            'message': 'Notifications retrieved successfully.',
            'success': True,
        })
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def mark_notification_read(request, notif_id):
    try:
        # Superuser cannot mark individual notifications
        # as read — they have no profile
        if request.user.is_superuser and get_user_profile(request) is None:
            return Response(
                {'error': 'Superuser cannot mark notifications as read. Please use a proper admin account.'},
                status=status.HTTP_403_FORBIDDEN
            )
        notification.notif_is_read = True
        notification.notif_read_at = timezone.now()
        notifications_qs = get_notification_queryset(request)
        notification = notifications_qs.get(notif_id=notif_id)
        notification.notif_is_read = True
        notification.save()

        return Response({
            'data': NotificationSerializer(notification).data,
            'message': 'Notification marked as read.',
            'success': True,
        })
    except Notification.DoesNotExist:
        return Response(
            {'error': 'Notification not found.'},
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def mark_all_notifications_read(request):
    try:
        if request.user.is_superuser and get_user_profile(request) is None:
            return Response(
                {
                    'error': 'Superuser cannot mark notifications as read. Please use a proper admin account.'
                },
                status=status.HTTP_403_FORBIDDEN
            )

        user_profile = get_user_profile(request)

        Notification.objects.filter(
            notif_recipient=user_profile,
            notif_is_read=False
        ).update(
            notif_is_read=True,
            notif_read_at=timezone.now()
        )

        return Response({
            'data': None,
            'message': 'All notifications marked as read.',
            'success': True,
        })

    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

# ─── ACTIVITY LOGS ────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def activity_log_list(request):
    try:
        if not is_admin_user(request):
            return Response(
                {'error': 'Access denied.'},
                status=status.HTTP_403_FORBIDDEN
            )

        logs = ActivityLog.objects.all()

        # Search — matches actor name or object repr
        search = request.query_params.get('search', None)
        if search:
            logs = logs.filter(log_object_repr__icontains=search)

        # Filter by action
        action = request.query_params.get('action', None)
        if action:
            logs = logs.filter(log_action=action)

        # Filter by date
        date = request.query_params.get('date', None)
        if date:
            logs = logs.filter(log_created_at__date=date)

        # Pagination
        page_size = request.query_params.get('page_size', 10)
        paginator = Paginator(logs, page_size)
        page_number = request.query_params.get('page', 1)
        page = paginator.get_page(page_number)

        serializer = ActivityLogSerializer(page.object_list, many=True)

        return Response({
            'data': {
                'logs': serializer.data,
                'total': paginator.count,
                'pages': paginator.num_pages,
                'current_page': page.number,
            },
            'message': 'Activity logs retrieved successfully.',
            'success': True,
        })
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )