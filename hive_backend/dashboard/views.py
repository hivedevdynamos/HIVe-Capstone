import requests
from django.conf import settings
from django.core.cache import cache

from datetime import date, datetime
from django.utils import timezone
import calendar

from django.utils.timezone import make_aware
from django.db.models import Avg, Count, Exists, OuterRef, Q

from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status

from admin_account.views import IsAdminUser
from auth_system.models import UserProfile, Clinic
from doh_data.models import CasesProvince, CasesAgeGroup
from risk_pipeline.models import Session, Assessment
from submission.models import DataRequest, Feedback, AccountAppeal
from public_hive.models import (
    ClinicAppointment,
    CommunityPost,
    CommunityComment,
)


def get_month_range(year, month, through_day=None):
    last_day = calendar.monthrange(year, month)[1]
    end_day = min(through_day or last_day, last_day)
    start = make_aware(datetime(year, month, 1))
    end = make_aware(datetime(year, month, end_day, 23, 59, 59))
    return start, end


def calc_percent_change(current, previous):
    if previous == 0:
        return None
    return round(((current - previous) / previous) * 100, 1)


def build_stat(current, previous):
    return {
        'current': current,
        'last_month': previous,
        'percent_change': calc_percent_change(current, previous),
    }


def get_appointment_counts(queryset):
    return queryset.aggregate(
        total=Count('pk'),
        scheduled=Count('pk', filter=Q(status='scheduled')),
        completed=Count('pk', filter=Q(status='completed')),
        cancelled=Count('pk', filter=Q(status='cancelled')),
        no_show=Count('pk', filter=Q(status='no_show')),
    )


def get_itch_downloads():
    cached = cache.get("itch_downloads")
    if cached is not None:
        return cached
    try:
        res = requests.get(
            "https://itch.io/api/1/key/my-games",
            headers={"Authorization": f"Bearer {settings.ITCH_API_KEY}"},
            timeout=5,
        )
        res.raise_for_status()
        games = res.json().get("games", [])
        total = sum(
            g.get("downloads_count", 0)
            for g in games
            if g.get("id") == int(settings.ITCH_GAME_ID)
        )
    except Exception:
        return None  # don't log the request, so the key stays out of logs
    cache.set("itch_downloads", total, 600)  # 10 minutes
    return total


@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_dashboard_stats(request):
    """
    Returns dashboard statistics for stat cards, engagement,
    and aggregated clinic appointment overview.
    """
    try:
        today = timezone.localdate()
        curr_year, curr_month = today.year, today.month

        if curr_month == 1:
            prev_year, prev_month = curr_year - 1, 12
        else:
            prev_year, prev_month = curr_year, curr_month - 1

        curr_start, curr_end = get_month_range(curr_year, curr_month, today.day)
        prev_start, prev_end = get_month_range(prev_year, prev_month, today.day)

        # =====================================================
        # STAT CARDS
        # =====================================================

        curr_clinics = Clinic.objects.filter(
            clinic_status='active'
        ).count()

        # Totals are compared with the same day last month (prev_end), so the
        # trend means the same thing as the other cards.
        prev_clinics = Clinic.objects.filter(
            clinic_status='active',
            clinic_created_at__lte=prev_end,
        ).count()

        curr_doh = (
            CasesProvince.objects.filter(case_prov_status='active').count() +
            CasesAgeGroup.objects.filter(case_ag_status='active').count()
        )

        prev_doh = (
            CasesProvince.objects.filter(
                case_prov_status='active',
                case_prov_created_at__lte=prev_end,
            ).count() +
            CasesAgeGroup.objects.filter(
                case_ag_status='active',
                case_ag_created_at__lte=prev_end,
            ).count()
        )

        curr_community = UserProfile.objects.filter(
            user_id__groups__id=2,
            user_status='active',
            user_id__date_joined__gte=curr_start,
            user_id__date_joined__lte=curr_end,
        ).count()

        prev_community = UserProfile.objects.filter(
            user_id__groups__id=2,
            user_status='active',
            user_id__date_joined__gte=prev_start,
            user_id__date_joined__lte=prev_end,
        ).count()

        # =====================================================
        # ENGAGEMENT OVERVIEW
        # =====================================================

        game_sessions = (
            Session.objects.filter(
                sess_is_synthetic=False,
                # Count a session only if it has an assessment that is
                # NOT rule-based AND was completed.
                # Both conditions are checked on the same assessment.
            )
            .filter(
                Exists(
                    Assessment.objects.filter(
                        sess=OuterRef('pk'),
                        assess_is_rulebased=False,
                        assess_completed_at__isnull=False,
                    )
                )
            )
            .exclude(sess_token__startswith='survey-')
        )

        curr_sessions = game_sessions.filter(
            sess_started_at__gte=curr_start,
            sess_started_at__lte=curr_end,
        ).count()

        prev_sessions = game_sessions.filter(
            sess_started_at__gte=prev_start,
            sess_started_at__lte=prev_end,
        ).count()

        curr_feedback = Feedback.objects.filter(
            fd_created_at__gte=curr_start,
            fd_created_at__lte=curr_end,
        ).count()

        prev_feedback = Feedback.objects.filter(
            fd_created_at__gte=prev_start,
            fd_created_at__lte=prev_end,
        ).count()

        curr_requests = DataRequest.objects.filter(
            req_created_at__gte=curr_start,
            req_created_at__lte=curr_end,
        ).count()
        
                # Community posts created this month
        curr_posts = CommunityPost.objects.filter(
            created_at__gte=curr_start,
            created_at__lte=curr_end,
            deleted_at__isnull=True,
            archived_at__isnull=True,
        ).count()

        # Community posts created last month
        prev_posts = CommunityPost.objects.filter(
            created_at__gte=prev_start,
            created_at__lte=prev_end,
            deleted_at__isnull=True,
            archived_at__isnull=True,
        ).count()

        # Comments and replies created this month
        curr_comments = CommunityComment.objects.filter(
            created_at__gte=curr_start,
            created_at__lte=curr_end,
            deleted_at__isnull=True,
            archived_at__isnull=True,
        ).count()

        # Comments and replies created last month
        prev_comments = CommunityComment.objects.filter(
            created_at__gte=prev_start,
            created_at__lte=prev_end,
            deleted_at__isnull=True,
            archived_at__isnull=True,
        ).count()

        prev_requests = DataRequest.objects.filter(
            req_created_at__gte=prev_start,
            req_created_at__lte=prev_end,
        ).count()

        # All-time figures, so the dashboard can be reconciled with the
        # Submissions page (whose tab cards are all-time totals).
        fd_all = Feedback.objects.aggregate(
            total=Count('pk'),
            pending=Count('pk', filter=Q(fd_status='pending')),
            avg_rating=Avg('fd_rating'),
            rated_count=Count('fd_rating'),
        )
        req_all = DataRequest.objects.aggregate(
            total=Count('pk'),
            pending=Count('pk', filter=Q(req_status='pending')),
        )

        # =====================================================
        # APPOINTMENTS OVERVIEW
        # =====================================================

        all_appointments = ClinicAppointment.objects.all()

        current_month_appointments = all_appointments.filter(
            created_at__gte=curr_start,
            created_at__lte=curr_end,
        )

        appointment_totals = get_appointment_counts(
            all_appointments
        )

        current_month_appointment_totals = get_appointment_counts(
            current_month_appointments
        )

        # Group appointments by clinic.
        # Bookings without a linked clinic are grouped separately.
        clinic_appointments = (
            all_appointments
            .values(
                'clinic__clinic_id',
                'clinic__clinic_name',
            )
            .annotate(
                total=Count('pk'),
                scheduled=Count(
                    'pk',
                    filter=Q(status='scheduled'),
                ),
                completed=Count(
                    'pk',
                    filter=Q(status='completed'),
                ),
                cancelled=Count(
                    'pk',
                    filter=Q(status='cancelled'),
                ),
                no_show=Count(
                    'pk',
                    filter=Q(status='no_show'),
                ),
            )
            .order_by('-total')
        )

        clinic_breakdown = []

        for clinic in clinic_appointments:
            clinic_breakdown.append({
                'clinic_id': clinic['clinic__clinic_id'],
                'clinic_name': (
                    clinic['clinic__clinic_name']
                    or 'Unassigned / Legacy Bookings'
                ),
                'total': clinic['total'],
                'scheduled': clinic['scheduled'],
                'completed': clinic['completed'],
                'cancelled': clinic['cancelled'],
                'no_show': clinic['no_show'],
            })

        # =====================================================
        # RESPONSE
        # =====================================================

        return Response(
            {
                'data': {
                    'stat_cards': {
                        'total_game_downloads': {
                            'current': get_itch_downloads(),
                        },
                        'total_active_clinics': build_stat(
                            curr_clinics,
                            prev_clinics,
                        ),
                        'total_doh_datasets': build_stat(
                            curr_doh,
                            prev_doh,
                        ),
                        'total_community_users': build_stat(
                            curr_community,
                            prev_community,
                        ),
                        
                    },
                    'engagement': {
                        'community_posts': build_stat(
                            curr_posts,
                            prev_posts,
                        ),
                        'comments': build_stat(
                            curr_comments,
                            prev_comments,
                        ),
                        'game_sessions': build_stat(
                            curr_sessions,
                            prev_sessions,
                        ),
                        'feedback_count': {
                            **build_stat(curr_feedback, prev_feedback),
                            'all_time_total': fd_all['total'],
                            'all_time_pending': fd_all['pending'],
                            'avg_rating': (
                                round(fd_all['avg_rating'], 1)
                                if fd_all['avg_rating'] is not None else None
                            ),
                            'rated_count': fd_all['rated_count'],
                        },
                        'data_request_count': {
                            **build_stat(curr_requests, prev_requests),
                            'all_time_total': req_all['total'],
                            'all_time_pending': req_all['pending'],
                        },
                    },
                    'appointments': {
                        'total': appointment_totals['total'],
                        'scheduled': appointment_totals['scheduled'],
                        'completed': appointment_totals['completed'],
                        'cancelled': appointment_totals['cancelled'],
                        'no_show': appointment_totals['no_show'],
                        'this_month': (
                            current_month_appointment_totals['total']
                        ),
                        'this_month_status': {
                            'scheduled': (
                                current_month_appointment_totals['scheduled']
                            ),
                            'completed': (
                                current_month_appointment_totals['completed']
                            ),
                            'cancelled': (
                                current_month_appointment_totals['cancelled']
                            ),
                            'no_show': (
                                current_month_appointment_totals['no_show']
                            ),
                        },
                        'clinic_breakdown': clinic_breakdown,
                    },
                },
                'message': 'Dashboard stats retrieved successfully.',
                'success': True,
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {
                'error': (
                    'An error occurred while retrieving dashboard stats: '
                    f'{str(e)}'
                )
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )