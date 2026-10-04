from datetime import date, datetime
import calendar

from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status
from django.utils.timezone import make_aware

from admin_account.views import IsAdminUser
from auth_system.models import UserProfile, Clinic
from doh_data.models import CasesProvince, CasesAgeGroup
from risk_pipeline.models import Session
from submission.models import DataRequest, Feedback


def get_month_range(year, month):
    start = make_aware(datetime(year, month, 1))
    last_day = calendar.monthrange(year, month)[1]
    end = make_aware(datetime(year, month, last_day, 23, 59, 59))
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


@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_dashboard_stats(request):
    """
    Returns dashboard statistics for stat cards and engagement overview.
    All counts are scoped to current calendar month vs previous calendar month.
    """
    try:
        today = date.today()
        curr_year, curr_month = today.year, today.month

        if curr_month == 1:
            prev_year, prev_month = curr_year - 1, 12
        else:
            prev_year, prev_month = curr_year, curr_month - 1

        curr_start, curr_end = get_month_range(curr_year, curr_month)
        prev_start, prev_end = get_month_range(prev_year, prev_month)

        # ── Stat Cards ─────────────────────────────────────────────────────

        curr_clinics = Clinic.objects.filter(clinic_status='active').count()
        prev_clinics = Clinic.objects.filter(
            clinic_status='active',
            clinic_created_at__lt=curr_start,
        ).count()

        curr_doh = (
            CasesProvince.objects.filter(case_prov_status='active').count() +
            CasesAgeGroup.objects.filter(case_ag_status='active').count()
        )
        prev_doh = (
            CasesProvince.objects.filter(
                case_prov_status='active',
                case_prov_created_at__lt=curr_start,
            ).count() +
            CasesAgeGroup.objects.filter(
                case_ag_status='active',
                case_ag_created_at__lt=curr_start,
            ).count()
        )

        curr_community = UserProfile.objects.filter(
            user_id__groups__id=2,
            user_status='active',
        ).count()
        prev_community = UserProfile.objects.filter(
            user_id__groups__id=2,
            user_status='active',
            user_id__date_joined__lt=curr_start,
        ).count()

        # ── Engagement Overview ────────────────────────────────────────────

        curr_sessions = Session.objects.filter(
            sess_started_at__gte=curr_start,
            sess_started_at__lte=curr_end,
            # sess_is_synthetic=False,
            sess_is_synthetic=True,
        ).count()
        prev_sessions = Session.objects.filter(
            sess_started_at__gte=prev_start,
            sess_started_at__lte=prev_end,
            sess_is_synthetic=False,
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
        prev_requests = DataRequest.objects.filter(
            req_created_at__gte=prev_start,
            req_created_at__lte=prev_end,
        ).count()

        return Response(
            {
                'data': {
                    'stat_cards': {
                        'total_active_clinics':  build_stat(curr_clinics,   prev_clinics),
                        'total_doh_datasets':    build_stat(curr_doh,       prev_doh),
                        'total_community_users': build_stat(curr_community, prev_community),
                    },
                    'engagement': {
                        'game_sessions':      build_stat(curr_sessions, prev_sessions),
                        'feedback_count':     build_stat(curr_feedback, prev_feedback),
                        'data_request_count': build_stat(curr_requests, prev_requests),
                    },
                },
                'message': 'Dashboard stats retrieved successfully.',
                'success': True,
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {'error': f'An error occurred while retrieving dashboard stats: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )