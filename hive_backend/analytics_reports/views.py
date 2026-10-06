import math
from django.conf import settings
from django.db.models import Q, Sum
from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.response import Response
from rest_framework import status

from admin_account.views import IsAdminUser
from risk_pipeline.models import MlModel
from .models import Period, Report, AggregatedData
from .serializers import (
    ReportListSerializer,
    ReportDetailSerializer,
    AggregatedDataSerializer,
    MlModelSerializer,
    ThreadAnalyticsSerializer,
)
from .services.aggregation import aggregate_report
from .services.llm import generate_report_insights
from .pdf_export import generate_report_pdf
from notif_activity.services import log_activity_and_notify, create_notification
from notif_activity.models import Notification, ActivityLog
from admin_account.views import IsAdminUser, get_all_admins

# ============================================================================
# REPORT GENERATION — called by cron-job.org on last day of period
# ============================================================================
def get_actor(request):
    return getattr(request.user, 'userprofile', None)

# generate_report — intentionally no auth, secured by secret key header
@api_view(['POST'])
@authentication_classes([])
@permission_classes([])
def generate_report(request):
    """
    Generates a periodic report — triggered by external cron service.
    Secured with a secret key header instead of user authentication.

    Headers:
        X-Report-Secret: must match settings.REPORT_GENERATION_SECRET

    Request Body:
        - period_name:        monthly / half_yearly / yearly — REQUIRED
        - report_date_start:  YYYY-MM-DD — REQUIRED
        - report_date_end:    YYYY-MM-DD — REQUIRED

    Returns:
        - 201: Report generated successfully
        - 400: Missing or invalid fields
        - 403: Invalid or missing secret key
        - 500: Aggregation or LLM generation failed
    """
    # Secret key authentication
    secret = request.headers.get('X-Report-Secret', '')
    if secret != settings.REPORT_GENERATION_SECRET:
        return Response(
            {'error': 'Invalid or missing report generation secret.'},
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        period_name       = request.data.get('period_name')
        report_date_start = request.data.get('report_date_start')
        report_date_end   = request.data.get('report_date_end')

        if not all([period_name, report_date_start, report_date_end]):
            return Response(
                {'error': 'period_name, report_date_start and report_date_end are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            period = Period.objects.get(period_name=period_name, period_is_active=True)
        except Period.DoesNotExist:
            return Response(
                {'error': f'Active period "{period_name}" not found.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Create report record
        report = Report.objects.create(
            period=period,
            report_date_start=report_date_start,
            report_date_end=report_date_end,
        )
        report.refresh_from_db()

        try:
            # Step 1: Aggregate data
            agg_result = aggregate_report(report)

            if not agg_result['success']:
                report.delete()
                return Response(
                    {'error': agg_result['message']},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Step 2: Generate LLM insights
            llm_insight = generate_report_insights(report)
            
            # Notify all admins — system-triggered, no actor
            admins = get_all_admins()
            for admin in admins:
                create_notification(
                    notif_type=Notification.NotifType.REPORT_GENERATED,
                    recipient=admin,
                    message=f'A new {period_name} report has been generated for {report_date_start} to {report_date_end}.',
                    actor=None,
                    obj=report,
                )

            return Response(
                {
                    'data': {
                        'report_id':         report.report_id,
                        'period':            period_name,
                        'report_date_start': str(report_date_start),
                        'report_date_end':   str(report_date_end),
                        'threads_aggregated': agg_result['threads_aggregated'],
                        'llm_insight_id':    llm_insight.insight_id,
                        'llm_is_success':    llm_insight.insight_is_success,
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

    except Exception as e:
        return Response(
            {'error': f'An error occurred during report generation: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['POST'])
@authentication_classes([])
@permission_classes([])
def generate_report_auto(request):
    """
    Auto-calculates date range from period_name and triggers report generation.
    Intended for cron-job.org — no manual date input needed.

    Headers:
        X-Report-Secret: must match settings.REPORT_GENERATION_SECRET

    Request Body:
        - period_name: monthly / half_yearly / yearly — REQUIRED
    """
    from datetime import date, timedelta
    import calendar

    secret = request.headers.get('X-Report-Secret', '')
    if secret != settings.REPORT_GENERATION_SECRET:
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

    today = date.today()

    try:
        if period_name == 'monthly':
            # Previous month
            first_of_this_month = today.replace(day=1)
            last_month_end = first_of_this_month - timedelta(days=1)
            start = last_month_end.replace(day=1)
            end = last_month_end

        elif period_name == 'half_yearly':
            if today.month <= 6:
                # We're in Jan–Jun → previous half is Jul–Dec of last year
                start = date(today.year - 1, 7, 1)
                end = date(today.year - 1, 12, 31)
            else:
                # We're in Jul–Dec → previous half is Jan–Jun of this year
                start = date(today.year, 1, 1)
                end = date(today.year, 6, 30)

        elif period_name == 'yearly':
            # Previous full year
            start = date(today.year - 1, 1, 1)
            end = date(today.year - 1, 12, 31)

        else:
            return Response(
                {'error': f'Invalid period_name: {period_name}. Must be monthly, half_yearly, or yearly.'},
                status=status.HTTP_400_BAD_REQUEST
            )

    except Exception as e:
        return Response(
            {'error': f'Date calculation failed: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    # Inject calculated dates and forward to generate_report
    request._full_data = {
        'period_name':        period_name,
        'report_date_start':  str(start),
        'report_date_end':    str(end),
    }

    return generate_report(request)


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
        reports = Report.objects.select_related('period').order_by('-report_created_at')

        # --- Search ---
        search = request.query_params.get('search', '').strip()
        if search:
            reports = reports.filter(
                Q(report_date_start__icontains=search) |
                Q(report_date_end__icontains=search)
            )

        # --- Period filter ---
        period_filter = request.query_params.get('period', '').strip()
        if period_filter:
            reports = reports.filter(period__period_name=period_filter)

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
                'aggregated_data__locations',
                'aggregated_data__risk_level_feature_averages',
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
        thread_data = AggregatedData.objects.values('thread_id').annotate(
            total_sessions=Sum('agg_total_session')
        ).order_by('thread_id')

        threads = [
            {
                'thread_id':      t['thread_id'],
                'total_sessions': t['total_sessions'],
            }
            for t in thread_data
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
        ).filter(thread_id=thread_id)

        # --- Period filter ---
        period_filter = request.query_params.get('period', '').strip()
        if period_filter:
            agg_qs = agg_qs.filter(report__period__period_name=period_filter)

        # --- Date range filter ---
        date_start = request.query_params.get('date_start', '').strip()
        date_end   = request.query_params.get('date_end', '').strip()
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

        # Extract thread-specific LLM insight from report's insight_json
        thread_insight = None
        try:
            llm = agg.report.llm_insight
            if llm and llm.insight_json and llm.insight_is_success:
                for t in llm.insight_json.get('threads', []):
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
            'locations':                  list(agg.locations.all()),
            'risk_level_feature_averages': list(agg.risk_level_feature_averages.all()),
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
        models = MlModel.objects.all().order_by('-ml_model_deployed_at')

        # --- Search ---
        search = request.query_params.get('search', '').strip()
        if search:
            models = models.filter(ml_model_ver_no__icontains=search)

        # --- Status filter ---
        status_filter = request.query_params.get('status', '').strip()
        if status_filter == 'active':
            models = models.filter(ml_model_is_active=True)
        elif status_filter == 'inactive':
            models = models.filter(ml_model_is_active=False)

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
    """
    try:
        try:
            report = Report.objects.select_related(
                'period', 'llm_insight'
            ).prefetch_related(
                'aggregated_data__age_groups',
                'aggregated_data__sexes',
                'aggregated_data__locations',
                'aggregated_data__risk_level_feature_averages',
                'aggregated_data__thread',
            ).get(report_id=report_id)
        except Report.DoesNotExist:
            return Response(
                {'error': 'Report not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        pdf_response = generate_report_pdf(report)
        
        actor = get_actor(request)
        log_activity_and_notify(
            action=ActivityLog.Action.EXPORT,
            object_repr=f'{report.period.get_period_name_display()} Report ({report.report_date_start} to {report.report_date_end})',
            notif_type=Notification.NotifType.REPORT_EXPORTED,
            recipients=get_all_admins(),
            message=f'Report exported: {report.period.get_period_name_display()} ({report.report_date_start} to {report.report_date_end}).',
            actor=actor,
            obj=report,
        )

        if pdf_response is None:
            return Response(
                {'error': 'PDF generation failed.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        return pdf_response

    except Exception as e:
        return Response(
            {'error': f'An error occurred during PDF export: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )