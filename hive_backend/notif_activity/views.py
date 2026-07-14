from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.core.paginator import Paginator

from .models import Notification, ActivityLog
from .serializers import NotificationSerializer, ActivityLogSerializer


# ─── NOTIFICATIONS ────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def notification_bell(request):
    """
    Returns the 6 most recent notifications + unread count.
    Used for the bell dropdown.
    """
    try:
        user_profile = request.user.userprofile
        notifications = Notification.objects.filter(
            notif_recipient=user_profile
        )[:6]

        serializer = NotificationSerializer(notifications, many=True)
        unread_count = Notification.objects.filter(
            notif_recipient=user_profile,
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
        user_profile = request.user.userprofile
        notifications = Notification.objects.filter(
            notif_recipient=user_profile
        )

        # Search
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
    """
    Marks a single notification as read.
    """
    try:
        user_profile = request.user.userprofile
        notification = Notification.objects.get(
            notif_id=notif_id,
            notif_recipient=user_profile  # prevents reading another user's notif
        )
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
    """
    Marks all unread notifications as read for the current user.
    """
    try:
        user_profile = request.user.userprofile
        Notification.objects.filter(
            notif_recipient=user_profile,
            notif_is_read=False
        ).update(notif_is_read=True)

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
    """
    Returns paginated activity logs.
    Used for the All Activities table.
    Supports search by object_repr and filter by action.
    Admin only.
    """
    try:
        user_profile = request.user.userprofile

        if not user_profile.is_admin():
            return Response(
                {'error': 'Access denied.'},
                status=status.HTTP_403_FORBIDDEN
            )

        logs = ActivityLog.objects.all()

        # Search — matches actor name or object repr
        search = request.query_params.get('search', None)
        if search:
            logs = logs.filter(
                log_object_repr__icontains=search
            )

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