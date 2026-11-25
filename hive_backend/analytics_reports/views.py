import hmac
import logging
import math
from django.conf import settings
from django.db import IntegrityError, transaction
from django.utils import timezone
from datetime import timedelta
from django.db.models import Count, F, Q, Sum
from django.contrib.contenttypes.models import ContentType
from django.utils.dateparse import parse_date
from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.response import Response
from rest_framework import status

from pydantic import ValidationError as PydanticValidationError

from risk_pipeline.models import MlModel, Assessment, Session
from .models import Period, Report, AggregatedData, LlmInsight
from .serializers import (
    ReportListSerializer,
    ReportDetailSerializer,
    AggregatedDataSerializer,
    MlModelSerializer,
    ThreadAnalyticsSerializer,
)
from .services.aggregation import aggregate_report
from .services.llm import generate_report_insights, ReportInsight
from .pdf_export import generate_report_pdf
from notif_activity.services import log_activity_and_notify, create_notification
from notif_activity.models import Notification, ActivityLog
from admin_account.views import IsAdminUser, get_all_admins
import calendar

logger = logging.getLogger(__name__)


MONTH_NUMBERS = {name.lower(): i for i, name in enumerate(calendar.month_name) if name}
# ============================================================================
# REPORT GENERATION — called by cron-job.org on last day of period
# ============================================================================
def get_actor(request):
    return getattr(request.user, 'userprofile', None)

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

def _report_secret_is_valid(request):
    """
    True only when REPORT_GENERATION_SECRET is configured AND the X-Report-Secret
    header matches it. An unset secret never matches (it used to default to ''
    and so matched a missing header).
    """
    expected = getattr(settings, 'REPORT_GENERATION_SECRET', '')
    if not expected:
        return False
    provided = request.headers.get('X-Report-Secret', '')
    return hmac.compare_digest(provided.encode(), expected.encode())

def _run_report_generation(request, period_name, report_date_start, report_date_end):
    """
    Internal shared logic for report generation.
    Called by both generate_report and generate_report_auto.
    """
    try:
        period = Period.objects.get(period_name=period_name, period_is_active=True)
    except Period.DoesNotExist:
        return Response(
            {'error': f'Active period "{period_name}" not found.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Dates arrive as strings: validate them before touching the database
    try:
        start_date = parse_date(str(report_date_start))
        end_date = parse_date(str(report_date_end))
    except ValueError:
        start_date = end_date = None

    if start_date is None or end_date is None:
        return Response(
            {'error': 'report_date_start and report_date_end must be valid YYYY-MM-DD dates.'},
            status=status.HTTP_400_BAD_REQUEST
        )
    if start_date > end_date:
        return Response(
            {'error': 'report_date_start cannot be later than report_date_end.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # A repeated trigger (e.g. a cron retry) must not crash on the unique constraint
    existing = Report.objects.filter(
        period=period,
        report_date_start=start_date,
        report_date_end=end_date,
    ).first()
    if existing:
        insight = LlmInsight.objects.filter(report=existing).first()
        finished = insight is not None and insight.insight_is_success
        stale = existing.report_created_at < timezone.now() - timedelta(minutes=10)

        if finished or not stale:
            # Already generated, or another request is still generating it
            return Response(
                {
                    'error': 'A report for this period and date range already exists.',
                    'report_id': existing.report_id,
                },
                status=status.HTTP_409_CONFLICT
            )

        # An unfinished leftover (e.g. the worker was killed mid-generation):
        # discard it so this trigger can rebuild the report.
        existing.delete()

    try:
        report = Report.objects.create(
            period=period,
            report_date_start=start_date,
            report_date_end=end_date,
        )
    except IntegrityError:
        # Lost a race against a concurrent request for the same report
        return Response(
            {'error': 'A report for this period and date range already exists.'},
            status=status.HTTP_409_CONFLICT
        )
    report.refresh_from_db()

    try:
        agg_result = aggregate_report(report)

        if not agg_result['success']:
            report.delete()
            return Response(
                {'error': agg_result['message']},
                status=status.HTTP_400_BAD_REQUEST
            )

        # By design only report generation calls the LLM: if it fails, the exception
        # below deletes the whole report so the next trigger rebuilds it from scratch.
        llm_insight = generate_report_insights(report)

        try:
            for admin in get_all_admins():
                create_notification(
                    notif_type=Notification.NotifType.REPORT_GENERATED,
                    recipient=admin,
                    message=(
                        f'A new {period.get_period_name_display().lower()} report has been '
                        f'generated for {report_date_start} to {report_date_end}.'
                    ),
                    actor=None,
                    obj=report,
                )
        except Exception as error:
            logger.exception("Report notification failed: %s", error)

        return Response(
            {
                'data': {
                    'report_id':          report.report_id,
                    'period':             period_name,
                    'report_date_start':  str(report_date_start),
                    'report_date_end':    str(report_date_end),
                    'threads_aggregated': agg_result['threads_aggregated'],
                    'llm_insight_id':     llm_insight.insight_id,
                    'llm_is_success':     llm_insight.insight_is_success,
                },
                'message': 'Report generated successfully.',
                'success': True,
            },
            status=status.HTTP_201_CREATED
        )

    except Exception as e:
        report.delete()
        return Response(
            {'error': f'Report generation failed: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

# generate_report — intentionally no auth, secured by secret key header
@api_view(['POST'])
@authentication_classes([])
@permission_classes([])
def generate_report(request):
    if not _report_secret_is_valid(request):
        return Response(
            {'error': 'Invalid or missing report generation secret.'},
            status=status.HTTP_403_FORBIDDEN
        )

    period_name       = request.data.get('period_name')
    report_date_start = request.data.get('report_date_start')
    report_date_end   = request.data.get('report_date_end')

    if not all([period_name, report_date_start, report_date_end]):
        return Response(
            {'error': 'period_name, report_date_start and report_date_end are required.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    return _run_report_generation(request, period_name, report_date_start, report_date_end)


@api_view(['POST'])
@authentication_classes([])
@permission_classes([])
def generate_report_auto(request):
    from datetime import date, timedelta

    if not _report_secret_is_valid(request):
        return Response(
            {'error': 'Invalid or missing report generation secret.'},
            status=status.HTTP_403_FORBIDDEN
        )

    period_name = request.data.get('period_name')
    if not period_name:
        return Response(
            {'error': 'period_name is required.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Manila date (settings.TIME_ZONE), NOT the server's UTC date: the cron fires at
    # 06:00 Asia/Manila on the 1st, which is 22:00 UTC on the last day of the
    # previous month, so date.today() would report the wrong period.
    today = timezone.localdate()

    try:
        if period_name == 'monthly':
            first_of_this_month = today.replace(day=1)
            last_month_end = first_of_this_month - timedelta(days=1)
            start = last_month_end.replace(day=1)
            end = last_month_end
        elif period_name == 'half_yearly':
            if today.month <= 6:
                start = date(today.year - 1, 7, 1)
                end = date(today.year - 1, 12, 31)
            else:
                start = date(today.year, 1, 1)
                end = date(today.year, 6, 30)
        elif period_name == 'yearly':
            start = date(today.year - 1, 1, 1)
            end = date(today.year - 1, 12, 31)
        else:
            return Response(
                {'error': f'Invalid period_name: {period_name}.'},
                status=status.HTTP_400_BAD_REQUEST
            )
    except Exception as e:
        return Response(
            {'error': f'Date calculation failed: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    return _run_report_generation(request, period_name, str(start), str(end))

# ============================================================================
# REPORTS LIST
# ============================================================================

@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_all_reports(request):
    """
    Returns paginated list of reports with filters.

    Query Parameters:
        - search:      Search by date range string
        - period:      Filter by period_name (monthly, half_yearly, yearly)
        - sort:        Sort by field — date_generated (default: -date_generated)
        - page:        Page number (default: 1)
        - page_size:   Results per page (default: 10, max: 100)
    """
    try:
        reports = Report.objects.select_related('period').annotate(
            agg_thread_count=Count('aggregated_data')
        ).order_by('-report_created_at')

                # --- Search ---
        # Every word must match the covered dates, a month name shown in the
        # Name column ("oct" / "october"), or the period ("monthly", "half-yearly").
        search = request.query_params.get('search', '').strip()
        for term in search.split():
            t = term.lower()
            q = (
                Q(report_date_start__icontains=term) |
                Q(report_date_end__icontains=term) |
                Q(period__period_name__icontains=t.replace('-', '_'))
            )
            months = [n for name, n in MONTH_NUMBERS.items()
                    if len(t) >= 3 and name.startswith(t)]
            if months:
                q |= Q(report_date_start__month__in=months)
                q |= Q(report_date_end__month__in=months)
            reports = reports.filter(q)

        # --- Period filter ---
        period_filter = request.query_params.get('period', '').strip()
        if period_filter:
            reports = reports.filter(period__period_name=period_filter)

        # --- Date range on date generated (inclusive) ---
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
            reports = reports.filter(report_date_end__gte=date_start)
        if date_end:
            reports = reports.filter(report_date_start__lte=date_end)
        # if date_start:
        #     reports = reports.filter(report_created_at__date__gte=date_start)
        # if date_end:
        #     reports = reports.filter(report_created_at__date__lte=date_end)

        # --- Sorting ---
        sort_by = request.query_params.get('sort', '-report_created_at')
        valid_sorts = ['report_created_at', '-report_created_at']
        if sort_by not in valid_sorts:
            return Response(
                {'error': f'Invalid sort. Must be one of: {", ".join(valid_sorts)}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        reports = reports.order_by(sort_by)

        # --- Pagination ---
        try:
            page      = max(1, int(request.query_params.get('page', 1)))
            page_size = min(100, max(1, int(request.query_params.get('page_size', 10))))
        except (ValueError, TypeError):
            return Response(
                {'error': 'page and page_size must be valid integers.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        total_count = reports.count()
        total_pages = math.ceil(total_count / page_size) if total_count > 0 else 1
        page        = min(page, total_pages)
        offset      = (page - 1) * page_size

        paginated    = reports[offset: offset + page_size]
        serializer   = ReportListSerializer(paginated, many=True)

        return Response(
            {
                'count':        total_count,
                'total_pages':  total_pages,
                'current_page': page,
                'page_size':    page_size,
                'results':      serializer.data,
                'success':      True,
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {'error': f'An error occurred while retrieving reports: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# ============================================================================
# REPORT DETAIL
# ============================================================================

@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_report_detail(request, report_id):
    """
    Returns full report detail with aggregated data + LLM insights.

    Path Parameters:
        - report_id: ID of the report to retrieve
    """
    try:
        try:
            report = Report.objects.select_related(
                'period', 'llm_insight'
            ).prefetch_related(
                'aggregated_data__age_groups',
                'aggregated_data__sexes',
                'aggregated_data__age_sex_groups',
                'aggregated_data__locations',
                'aggregated_data__risk_level_feature_averages',
                'aggregated_data__game_location_behaviors',
                'aggregated_data__thread',
            ).get(report_id=report_id)
        except Report.DoesNotExist:
            return Response(
                {'error': 'Report not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = ReportDetailSerializer(report)

        return Response(
            {
                'data':    serializer.data,
                'success': True,
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {'error': f'An error occurred while retrieving report: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# ============================================================================
# PLAYER ANALYTICS — THREADS LIST
# ============================================================================

@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_threads(request):
    """
    Returns list of distinct thread IDs that have aggregated data,
    with total session count per thread.
    """
    try:
        # Monthly, half-yearly and yearly reports overlap, so summing every report
        # would count the same session several times. Sum within each period type
        # (reports of one type don't overlap) and keep the largest per thread.
        rows = AggregatedData.objects.values(
            'thread_id', 'report__period__period_name'
        ).annotate(total=Sum('agg_total_session'))

        per_thread = {}
        for r in rows:
            tid = r['thread_id']
            per_thread[tid] = max(per_thread.get(tid, 0), r['total'] or 0)

        threads = [
            {
                'thread_id':      tid,
                'total_sessions': total,
            }
            for tid, total in sorted(
                per_thread.items(), key=lambda kv: (kv[0] is None, kv[0] or 0)
            )
        ]

        return Response(
            {
                'count':   len(threads),
                'results': threads,
                'success': True,
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {'error': f'An error occurred while retrieving threads: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

# ============================================================================
# PLAYER ANALYTICS — THREAD DETAIL
# ============================================================================

@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_thread_analytics(request, thread_id):
    """
    Returns full analytics for a specific thread with optional filters.
    Fetches the most recent AggregatedData for the thread within the date range.

    Query Parameters:
        - period:      Filter by period_name (monthly, half_yearly, yearly)
        - date_start:  YYYY-MM-DD
        - date_end:    YYYY-MM-DD
    """
    try:
        agg_qs = AggregatedData.objects.select_related(
            'report__period', 'thread'
        ).prefetch_related(
            'age_groups',
            'sexes',
            'locations',
            'risk_level_feature_averages',
            'game_location_behaviors',
        ).filter(thread_id=thread_id)

        # --- Period filter ---
        period_filter = request.query_params.get('period', '').strip()
        if period_filter:
            agg_qs = agg_qs.filter(report__period__period_name=period_filter)

        # --- Date range filter ---
        date_start, err = _parse_date_param(request, 'date_start')
        if err:
            return err
        date_end, err = _parse_date_param(request, 'date_end')
        if err:
            return err
        if date_start:
            agg_qs = agg_qs.filter(agg_date_start__gte=date_start)
        if date_end:
            agg_qs = agg_qs.filter(agg_date_end__lte=date_end)

        # Most recent aggregated data for this thread
        agg = agg_qs.order_by('-report__report_created_at').first()

        if not agg:
            return Response(
                {'error': f'No analytics found for thread {thread_id}.'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Validate the result matches the requested period/date filters
        if period_filter and agg.report.period.period_name != period_filter:
            return Response(
                {'error': f'No analytics found for thread {thread_id}.'},
                status=status.HTTP_404_NOT_FOUND
            )
        if date_start and agg.agg_date_start < date_start:
            return Response(
                {'error': f'No analytics found for thread {thread_id}.'},
                status=status.HTTP_404_NOT_FOUND
            )
        if date_end and agg.agg_date_end > date_end:
            return Response(
                {'error': f'No analytics found for thread {thread_id}.'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Extract thread-specific LLM insight from report's insight_json
        thread_insight = None
        try:
            llm = agg.report.llm_insight
            if llm and llm.insight_is_success:
                active_json = llm.insight_edited_json or llm.insight_json
                if active_json:
                    for t in active_json.get('threads', []):
                        if t.get('thread_id') == thread_id:
                            thread_insight = t
                            break
        except Exception:
            pass

        data = {
            'thread_id':                  agg.thread_id,
            'thread_name':                agg.thread.thread_name if agg.thread else None,
            'thread_desc':                agg.thread.thread_desc if agg.thread else None,
            'report_id':                  agg.report.report_id,
            'period_name':       agg.report.period.period_name if agg.report.period else None,
            'date_start':                 agg.agg_date_start,
            'date_end':                   agg.agg_date_end,
            'total_session':              agg.agg_total_session,
            'high_risk_count':            agg.agg_high_risk_count,
            'moderate_risk_count':        agg.agg_moderate_risk_count,
            'low_risk_count':             agg.agg_low_risk_count,
            'high_risk_prob_avg':         agg.agg_high_risk_prob_avg,
            'moderate_risk_prob_avg':     agg.agg_moderate_risk_prob_avg,
            'low_risk_prob_avg':          agg.agg_low_risk_prob_avg,
            'mean_risk_index':            agg.agg_mean_risk_index,
            'age_groups':                 list(agg.age_groups.all()),
            'sexes':                      list(agg.sexes.all()),
            'age_sex_groups':             list(agg.age_sex_groups.all()),
            'locations':                  list(agg.locations.all()),
            'risk_level_feature_averages': list(agg.risk_level_feature_averages.all()),
            'game_location_behaviors':    list(agg.game_location_behaviors.all()), 
            'llm_insight':                thread_insight,
        }

        serializer = ThreadAnalyticsSerializer(data)

        return Response(
            {
                'data':    serializer.data,
                'success': True,
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {'error': f'An error occurred while retrieving thread analytics: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

# ============================================================================
# PLAYER ANALYTICS — RAW DATA TABLE
# ============================================================================

@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_raw_data(request):
    """
    Returns paginated raw session + assessment records (all threads, or one specific thread).

    Query Parameters:
        - thread_id:  OPTIONAL — filter by thread (default: all threads)
        - start_date: Optional start date (YYYY-MM-DD)
        - end_date:   Optional end date (YYYY-MM-DD)
        - risk_level: low / moderate / high
        - age_group:  <15 / 15-24 / 25-34 / 35-49 / 50+
        - sex:        male / female
        - location:   city name string (partial match)
        - page:       page number (default: 1)
        - page_size:  results per page (default: 20, max: 100)
    """
    try:
        # thread_id is optional: without it the table shows every thread.
        thread_id = request.query_params.get('thread_id', '').strip()
        # if not thread_id:
        #     return Response(
        #         {'error': 'thread_id is required.'},
        #         status=status.HTTP_400_BAD_REQUEST
        #     )
        if thread_id:
            try:
                thread_id = int(thread_id)
            except ValueError:
                return Response(
                    {'error': 'thread_id must be an integer.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

        assessments = Assessment.objects.select_related(
            'sess', 'sess__thread'
        ).filter(
            assess_is_success=True,
            assess_final_risk_level__isnull=False,
            assess_is_rulebased=False,          # ← exclude rule-based assessments
            # sess__sess_is_synthetic=False,    # left off on purpose, synthetic data still shows
        ).order_by('-assess_completed_at', '-assess_id')

        if thread_id:
            assessments = assessments.filter(sess__thread_id=thread_id)

        # --- Date range filter ---
        start_date, err = _parse_date_param(request, 'start_date')
        if err:
            return err

        end_date, err = _parse_date_param(request, 'end_date')
        if err:
            return err

        if start_date and end_date and start_date > end_date:
            return Response(
                {'error': 'start_date cannot be later than end_date.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if start_date:
            assessments = assessments.filter(
                assess_completed_at__date__gte=start_date
            )

        if end_date:
            assessments = assessments.filter(
                assess_completed_at__date__lte=end_date
            )

        # --- Risk level filter ---
        risk_level = request.query_params.get('risk_level', '').strip()
        if risk_level:
            assessments = assessments.filter(
                assess_final_risk_level=risk_level
            )

        # --- Sex filter ---
        sex = request.query_params.get('sex', '').strip()
        if sex:
            assessments = assessments.filter(sess__sess_sex__iexact=sex)

        # --- Location filter ---
        location = request.query_params.get('location', '').strip()
        if location:
            assessments = assessments.filter(
                sess__sess_location__icontains=location
            )

        # --- Age group filter ---
        age_group = request.query_params.get('age_group', '').strip()
        if age_group:
            AGE_GROUP_RANGES = {
                '<15':   (0, 14),
                '15-24': (15, 24),
                '25-34': (25, 34),
                '35-49': (35, 49),
                '50+':   (50, 999),
            }

            if age_group in AGE_GROUP_RANGES:
                min_age, max_age = AGE_GROUP_RANGES[age_group]
                assessments = assessments.filter(
                    sess__sess_age__gte=min_age,
                    sess__sess_age__lte=max_age,
                )

        # --- Pagination ---
        try:
            page = max(1, int(request.query_params.get('page', 1)))
            page_size = min(
                100,
                max(1, int(request.query_params.get('page_size', 20)))
            )
        except (ValueError, TypeError):
            return Response(
                {'error': 'page and page_size must be valid integers.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        total_count = assessments.count()
        total_pages = math.ceil(total_count / page_size) if total_count > 0 else 1
        page = min(page, total_pages)
        offset = (page - 1) * page_size
        paginated = assessments[offset: offset + page_size]

        # --- Serialize ---
        results = []
        for a in paginated:
            results.append({
                'assess_id': a.assess_id,
                'thread_id': a.sess.thread_id,
                'sess_nickname': a.sess.sess_nickname,
                'sess_age': a.sess.sess_age,
                'sess_sex': a.sess.sess_sex,
                'sess_location': a.sess.sess_location,
                'assess_final_risk_level': a.assess_final_risk_level,
                'assess_low_prob': a.assess_low_prob,
                'assess_moderate_prob': a.assess_moderate_prob,
                'assess_high_prob': a.assess_high_prob,
                'assess_normalized_features_json': a.assess_normalized_features_json,
                'assess_features_by_location_json': a.assess_features_by_location_json,
                'assess_completed_at': a.assess_completed_at,
            })

        return Response(
            {
                'count': total_count,
                'total_pages': total_pages,
                'current_page': page,
                'page_size': page_size,
                'results': results,
                'success': True,
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {'error': f'An error occurred while retrieving raw data: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    
# ============================================================================
# PLAYER ANALYTICS — ML MODELS LIST
# ============================================================================

@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_all_ml_models(request):
    """
    Returns paginated list of MlModel records with filters.

    Query Parameters:
        - search:    Search by version number
        - status:    Filter by active / inactive
        - sort:      Sort by deployed date (default: -ml_model_deployed_at)
        - page:      Page number (default: 1)
        - page_size: Results per page (default: 10, max: 100)
    """
    try:
        models = MlModel.objects.all().order_by(
            F('ml_model_deployed_at').desc(nulls_last=True)
        )

        # --- Search ---
        # Every word must match the version, the data used, or the model name
        # shown in the table (it's hardcoded in the UI, so any model matches it).
        search = request.query_params.get('search', '').strip()
        for term in search.split():
            q = (
                Q(ml_model_ver_no__icontains=term) |
                Q(ml_model_data_used__icontains=term)
            )
            if len(term) >= 3 and term.lower() in "ordinal logistic regression":
                q |= Q(pk__isnull=False)
            models = models.filter(q)

        # --- Status filter ---
        status_filter = request.query_params.get('status', '').strip()
        if status_filter == 'active':
            models = models.filter(ml_model_is_active=True)
        elif status_filter == 'inactive':
            models = models.filter(ml_model_is_active=False)

        # --- Date range on deployed date (inclusive) ---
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
            models = models.filter(ml_model_deployed_at__date__gte=date_start)
        if date_end:
            models = models.filter(ml_model_deployed_at__date__lte=date_end)

        # --- Pagination ---
        try:
            page      = max(1, int(request.query_params.get('page', 1)))
            page_size = min(100, max(1, int(request.query_params.get('page_size', 10))))
        except (ValueError, TypeError):
            return Response(
                {'error': 'page and page_size must be valid integers.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        total_count = models.count()
        total_pages = math.ceil(total_count / page_size) if total_count > 0 else 1
        page        = min(page, total_pages)
        offset      = (page - 1) * page_size

        paginated  = models[offset: offset + page_size]
        serializer = MlModelSerializer(paginated, many=True)

        return Response(
            {
                'count':        total_count,
                'total_pages':  total_pages,
                'current_page': page,
                'page_size':    page_size,
                'results':      serializer.data,
                'success':      True,
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {'error': f'An error occurred while retrieving ML models: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# ============================================================================
# PLAYER ANALYTICS — ML MODEL DETAIL
# ============================================================================

@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_ml_model_detail(request, model_id):
    """
    Returns full detail of a specific MlModel record.

    Path Parameters:
        - model_id: ID of the ML model to retrieve
    """
    try:
        try:
            ml_model = MlModel.objects.get(ml_model_id=model_id)
        except MlModel.DoesNotExist:
            return Response(
                {'error': 'ML model not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = MlModelSerializer(ml_model)

        return Response(
            {
                'data':    serializer.data,
                'success': True,
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {'error': f'An error occurred while retrieving ML model: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )



@api_view(['GET'])
@permission_classes([IsAdminUser])
def export_report_pdf(request, report_id):
    """
    Exports a report as a downloadable PDF.

    Path Parameters:
        - report_id: ID of the report to export

    Query Parameters:
        - preview: "1" returns the PDF inline for an on-screen preview.
                    Previews are NOT logged and do not notify admins; only the
                    real download (no preview param) is recorded as an export.
    """
    try:
        try:
            report = Report.objects.select_related(
                'period', 'llm_insight'
            ).prefetch_related(
                'aggregated_data__age_groups',
                'aggregated_data__sexes',
                'aggregated_data__age_sex_groups',
                'aggregated_data__locations',
                'aggregated_data__risk_level_feature_averages',
                'aggregated_data__game_location_behaviors',
                'aggregated_data__thread',
            ).get(report_id=report_id)
        except Report.DoesNotExist:
            return Response(
                {'error': 'Report not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        pdf_response = generate_report_pdf(report)

        if pdf_response is None:
            return Response(
                {'error': 'PDF generation failed.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        # Preview: show inline, skip the export log + notification
        if request.query_params.get('preview') == '1':
            pdf_response['Content-Disposition'] = pdf_response['Content-Disposition'].replace(
                'attachment', 'inline', 1
            )
            return pdf_response

        try:
            log_activity_and_notify(
                action=ActivityLog.Action.EXPORT,
                object_repr=f'{report.period.get_period_name_display()} Report ({report.report_date_start} to {report.report_date_end})',
                notif_type=Notification.NotifType.REPORT_EXPORTED,
                recipients=get_all_admins(),
                message=f'Report exported: {report.period.get_period_name_display()} ({report.report_date_start} to {report.report_date_end}).',
                actor=get_actor(request),
                obj=report,
            )
        except Exception as error:
            logger.exception("Report export log failed: %s", error)

        return pdf_response

    except Exception as e:
        return Response(
            {'error': f'An error occurred during PDF export: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )



# ============================================================================
# EDIT INSIGHT
# ============================================================================

@api_view(['PATCH'])
@permission_classes([IsAdminUser])
def edit_insight(request, report_id):
    """
    Allows admin to edit the AI-generated insight for a specific report.
    Saves edited content to insight_edited_json, preserving the original insight_json.

    Path Parameters:
        - report_id: ID of the report whose insight to edit

    Request Body:
        - insight_edited_json: the full edited insight JSON (same shape as insight_json)
    """
    try:
        try:
            llm_insight = LlmInsight.objects.select_related(
                'report__period'
            ).get(report_id=report_id)
        except LlmInsight.DoesNotExist:
            return Response(
                {'error': 'LLM insight not found for this report.'},
                status=status.HTTP_404_NOT_FOUND
            )

        edited_json = request.data.get('insight_edited_json')
        if not edited_json:
            return Response(
                {'error': 'insight_edited_json is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # A failed insight is ignored by every reader (they check insight_is_success),
        # so editing it would silently have no effect.
        if not llm_insight.insight_is_success:
            return Response(
                {'error': 'Cannot edit an insight that failed to generate. Regenerate it first.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Must have the same shape as insight_json (the ReportInsight schema),
        # otherwise thread analytics and the PDF would silently lose the insight.
        try:
            edited_json = ReportInsight.model_validate(edited_json).model_dump()
        except PydanticValidationError as error:
            return Response(
                {
                    'error': 'insight_edited_json does not match the insight format.',
                    'details': [
                        f"{'.'.join(str(p) for p in e['loc'])}: {e['msg']}"
                        for e in error.errors()
                    ],
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        actor = get_actor(request)

        llm_insight.insight_edited_json = edited_json
        llm_insight.insight_edited_at = timezone.now()
        llm_insight.insight_edited_by = actor
        llm_insight.save()

        report       = llm_insight.report
        period_label = report.period.get_period_name_display()
        date_range   = f'{report.report_date_start} to {report.report_date_end}'

        # One log + notification per editing session: skip if this admin
        # already edited this report in the last 10 minutes.
        recently_logged = ActivityLog.objects.filter(
            log_actor=actor,
            log_action=ActivityLog.Action.UPDATE,
            log_content_type=ContentType.objects.get_for_model(report),
            log_object_id=report.pk,
            log_created_at__gte=timezone.now() - timedelta(minutes=10),
        ).exists()

        if not recently_logged:
            try:
                log_activity_and_notify(
                    action=ActivityLog.Action.UPDATE,
                    object_repr=f'Insight of {period_label} Report ({date_range})',
                    notif_type=Notification.NotifType.REPORT_INSIGHT_EDITED,
                    recipients=get_all_admins(),
                    message=f'Insight edited for {period_label.lower()} report ({date_range}).',
                    actor=actor,
                    obj=report,
                    details={'insight_id': llm_insight.insight_id},
                )
            except Exception as error:
                logger.exception("Insight edit log failed: %s", error)

        return Response(
            {
                'data': {
                    'insight_id':        llm_insight.insight_id,
                    'insight_edited_at': llm_insight.insight_edited_at,
                    'insight_edited_by': str(actor) if actor else None,
                },
                'message': 'Insight updated successfully.',
                'success': True,
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {'error': f'An error occurred while editing insight: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# ============================================================================
# REGENERATE INSIGHT
# ============================================================================

# DISABLED: regenerate_insight is not used. Insights are generated only by report
# generation (generate-report / generate-report-auto); if the LLM fails the report is
# deleted and the next trigger rebuilds it. The route is commented out in urls.py too.
# @api_view(['POST'])
# @permission_classes([IsAdminUser])
# def regenerate_insight(request, report_id):
#     """
#     Deletes the existing LlmInsight for a report and regenerates it
#     using the currently active PromptVersion.
#
#     Use this after creating a new PromptVersion to refresh insights
#     without creating a duplicate Report.
#
#     Path Parameters:
#         - report_id: ID of the report to regenerate insight for
#     """
#     try:
#         try:
#             report = Report.objects.select_related('period').get(report_id=report_id)
#         except Report.DoesNotExist:
#             return Response(
#                 {'error': 'Report not found.'},
#                 status=status.HTTP_404_NOT_FOUND
#             )
#
#         # Delete existing insight so the guard and cache don't block regeneration.
#         # The delete and the new generation share one transaction: if generation
#         # fails, the delete is rolled back and the old insight (including any
#         # admin edits) survives.
#         try:
#             with transaction.atomic():
#                 LlmInsight.objects.filter(report=report).delete()
#
#                 # Refresh to clear the cached reverse relation on the in-memory report object
#                 report.refresh_from_db()
#
#                 llm_insight = generate_report_insights(report)
#         except ValueError as e:
#             return Response(
#                 {'error': str(e)},
#                 status=status.HTTP_400_BAD_REQUEST
#             )
#         except RuntimeError as e:
#             return Response(
#                 {'error': str(e)},
#                 status=status.HTTP_500_INTERNAL_SERVER_ERROR
#             )
#
#         # actor = get_actor(request)
#         # log_activity_and_notify(
#         #     action=ActivityLog.Action.UPDATE,
#         #     object_repr=f'{report.period.get_period_name_display()} Report ({report.report_date_start} to {report.report_date_end})',
#         #     notif_type=Notification.NotifType.REPORT_GENERATED,
#         #     recipients=get_all_admins(),
#         #     message=f'Insight regenerated for {report.period.get_period_name_display()} report ({report.report_date_start} to {report.report_date_end}).',
#         #     actor=actor,
#         #     obj=report,
#         # )
#
#         return Response(
#             {
#                 'data': {
#                     'report_id':      report.report_id,
#                     'insight_id':     llm_insight.insight_id,
#                     'llm_is_success': llm_insight.insight_is_success,
#                     'prompt_id':      llm_insight.prompt_id,
#                 },
#                 'message': 'Insight regenerated successfully.',
#                 'success': True,
#             },
#             status=status.HTTP_200_OK
#         )
#
#     except Exception as e:
#         return Response(
#             {'error': f'An error occurred during insight regeneration: {str(e)}'},
#             status=status.HTTP_500_INTERNAL_SERVER_ERROR
#         )