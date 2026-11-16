from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.core.paginator import Paginator
from auth_system.models import UserProfile
from django.db.models import Q
from django.utils.dateparse import parse_date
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


def get_page_size(request, default=10, maximum=100):
    """Safe page_size: falls back to default on bad input, capped at maximum."""
    try:
        size = int(request.query_params.get('page_size', default))
    except (TypeError, ValueError):
        return default
    return max(1, min(size, maximum))


def parse_date_range(request):
    """
    Reads date_start / date_end (YYYY-MM-DD).
    Returns (start, end, error_response). error_response is None when valid.
    """
    def _parse(name):
        raw = request.query_params.get(name)
        if not raw:
            return None, None
        try:
            value = parse_date(raw)
        except ValueError:          # well-formed but impossible, e.g. 2026-02-30
            value = None
        if value is None:
            return None, Response(
                {'error': f"Invalid {name}. Use YYYY-MM-DD."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return value, None

    start, err = _parse('date_start')
    if err:
        return None, None, err
    end, err = _parse('date_end')
    if err:
        return None, None, err

    if start and end and start > end:
        return None, None, Response(
            {'error': 'date_start cannot be later than date_end.'},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return start, end, None


def _actor_q(term, actor_field):
    """Match a search term against an actor's first/last name."""
    return (
        Q(**{f'{actor_field}__user_fname__icontains': term}) |
        Q(**{f'{actor_field}__user_lname__icontains': term})
    )


# ─── NOTIFICATIONS ────────────────────────────────────────────────────────────
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def notification_bell(request):
    try:
        notifications_qs = get_notification_queryset(request)

        # Newest first, regardless of read status, so rows never jump around
        latest = list(notifications_qs.order_by('-notif_created_at')[:6])

        serializer = NotificationSerializer(latest, many=True)
        unread_count = notifications_qs.filter(notif_is_read=False).count()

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
    Query params: search, is_read, type (comma-separated), date_start,
    date_end, page, page_size.
    Response also includes `unread_count` (overall, ignores filters).
    """
    try:
        notifications = get_notification_queryset(request)

        # Overall unread total for this recipient: counted BEFORE any filter,
        # so it does not change with search / type / date / page.
        unread_count = notifications.filter(notif_is_read=False).count()

        # Search: every word must match the message OR the actor's name
        search = (request.query_params.get('search') or '').strip()
        for term in search.split():
            q = Q(notif_message__icontains=term) | _actor_q(term, 'notif_actor')
            if term.lower() == 'system':
                q |= Q(notif_actor__isnull=True)
            notifications = notifications.filter(q)

        # Read status
        is_read = request.query_params.get('is_read')
        if is_read is not None:
            notifications = notifications.filter(
                notif_is_read=is_read.lower() == 'true'
            )

        # Type: one type or a comma-separated list
        notif_type = request.query_params.get('type')
        if notif_type:
            types = [t.strip() for t in notif_type.split(',') if t.strip()]
            notifications = notifications.filter(notif_type__in=types)

        # Date range (inclusive)
        date_start, date_end, err = parse_date_range(request)
        if err:
            return err
        if date_start:
            notifications = notifications.filter(notif_created_at__date__gte=date_start)
        if date_end:
            notifications = notifications.filter(notif_created_at__date__lte=date_end)

        # Pagination
        paginator = Paginator(notifications, get_page_size(request))
        page = paginator.get_page(request.query_params.get('page', 1))

        serializer = NotificationSerializer(page.object_list, many=True)

        return Response({
            'data': {
                'notifications': serializer.data,
                'unread_count': unread_count,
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
        notifications_qs = get_notification_queryset(request)

        notification = notifications_qs.get(notif_id=notif_id)

        notification.notif_is_read = True
        notification.notif_read_at = timezone.now()
        notification.save(
            update_fields=['notif_is_read', 'notif_read_at']
        )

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
    """
    Query params: search, action, date_start, date_end, page, page_size.
    """
    try:
        if not is_admin_user(request):
            return Response(
                {'error': 'Access denied.'},
                status=status.HTTP_403_FORBIDDEN
            )

        logs = ActivityLog.objects.select_related('log_actor')

        # Search: every word must match the object name, the actor's name,
        # or the action label ("approved", "deactivated", ...), mirroring
        # the description column.
        search = (request.query_params.get('search') or '').strip()
        for term in search.split():
            q = Q(log_object_repr__icontains=term) | _actor_q(term, 'log_actor')
            matching_actions = [
                value for value, label in ActivityLog.Action.choices
                if term.lower() in label.lower()
            ]
            if matching_actions:
                q |= Q(log_action__in=matching_actions)
            if term.lower() == 'system':
                q |= Q(log_actor__isnull=True)
            logs = logs.filter(q)

        # Action
        action = request.query_params.get('action')
        if action:
            logs = logs.filter(log_action=action)

        # Date range (inclusive)
        date_start, date_end, err = parse_date_range(request)
        if err:
            return err
        if date_start:
            logs = logs.filter(log_created_at__date__gte=date_start)
        if date_end:
            logs = logs.filter(log_created_at__date__lte=date_end)

        # Pagination
        paginator = Paginator(logs, get_page_size(request))
        page = paginator.get_page(request.query_params.get('page', 1))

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