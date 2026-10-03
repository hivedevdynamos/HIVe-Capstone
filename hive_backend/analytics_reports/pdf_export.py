from io import BytesIO
from django.http import HttpResponse
from django.template.loader import render_to_string
from xhtml2pdf import pisa
from doh_data.models import CasesProvince, CasesAgeGroup


def generate_report_pdf(report):
    """
    Generates a PDF for a given report using xhtml2pdf.
    Returns an HttpResponse with the PDF as a file download.
    """
    # Prepare context
    llm_insight = getattr(report, 'llm_insight', None)
    insight_json = llm_insight.insight_json if llm_insight and llm_insight.insight_is_success else None

    # Build feature averages lookup: {risk_level: {feature: value}}
    feature_averages = {}
    for agg in report.aggregated_data.prefetch_related('risk_level_feature_averages').all():
        agg_features = {}
        for rlf in agg.risk_level_feature_averages.all():
            agg_features[rlf.risk_lvl_name] = rlf.risk_lvl_features_ave_json
        feature_averages[agg.thread_id] = agg_features

    context = {
        'report': report,
        'period_name': report.period.get_period_name_display(),
        'aggregated_data': report.aggregated_data.prefetch_related(
            'age_groups',
            'sexes',
            'locations',
            'risk_level_feature_averages',
        ).select_related('thread').all(),
        'insight_json': insight_json,
        'feature_averages': feature_averages,
        'doh_province': CasesProvince.objects.filter(
            case_prov_status='active'
        ).prefetch_related('per_province').order_by('-case_prov_created_at').first(),
        'doh_age_group': CasesAgeGroup.objects.filter(
            case_ag_status='active'
        ).prefetch_related('per_age_group').order_by('-case_ag_created_at').first(),
    }

    # Render HTML template
    html_string = render_to_string('analytics_reports/report_pdf.html', context)

    # Convert to PDF
    pdf_buffer = BytesIO()
    pisa_status = pisa.CreatePDF(html_string, dest=pdf_buffer)

    if pisa_status.err:
        return None

    pdf_buffer.seek(0)
    period_slug = report.period.period_name.replace('_', '-')
    filename = f"hive_report_{period_slug}_{report.report_date_start}_to_{report.report_date_end}.pdf"

    response = HttpResponse(pdf_buffer, content_type='application/pdf')
    response['Content-Disposition'] = f'attachment; filename="{filename}"'
    return response