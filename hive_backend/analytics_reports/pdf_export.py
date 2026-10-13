from io import BytesIO
from django.http import HttpResponse
from django.template.loader import render_to_string
from xhtml2pdf import pisa
from collections import defaultdict
from doh_data.models import CasesProvince, CasesAgeGroup


def generate_report_pdf(report):
    """
    Generates a PDF for a given report using xhtml2pdf.
    Returns an HttpResponse with the PDF as a file download.
    """
    # Prepare context
    llm_insight = getattr(report, 'llm_insight', None)
    insight_json = None
    if llm_insight and llm_insight.insight_is_success:
        insight_json = llm_insight.insight_edited_json or llm_insight.insight_json

    # Build feature averages lookup: {risk_level: {feature: value}}
    feature_averages = {}
    for agg in report.aggregated_data.prefetch_related('risk_level_feature_averages').all():
        agg_features = {}
        for rlf in agg.risk_level_feature_averages.all():
            agg_features[rlf.risk_lvl_name] = rlf.risk_lvl_features_ave_json
        feature_averages[agg.thread_id] = agg_features

    # Province pivot
    doh_province = CasesProvince.objects.filter(
        case_prov_status='active'
    ).prefetch_related('per_province').order_by('-case_prov_created_at').first()

    province_pivot = {}
    province_years = set()
    province_totals = defaultdict(int)
    year_totals = defaultdict(int)
    grand_total = 0

    if doh_province:
        for p in doh_province.per_province.all():
            loc = p.per_prov_location
            yr = str(p.per_prov_year)
            cases = p.per_prov_cases
            if loc not in province_pivot:
                province_pivot[loc] = {}
            province_pivot[loc][yr] = cases
            province_years.add(yr)
            province_totals[loc] += cases
            year_totals[yr] += cases
            grand_total += cases

    province_years = sorted(province_years)

    # Age group totals
    doh_age_group = CasesAgeGroup.objects.filter(
        case_ag_status='active'
    ).prefetch_related('per_age_group').order_by('-case_ag_created_at').first()

    age_group_col_totals = {'female': 0, 'male': 0, 'total': 0}
    if doh_age_group:
        for ag in doh_age_group.per_age_group.all():
            age_group_col_totals['female'] += ag.per_ag_female
            age_group_col_totals['male'] += ag.per_ag_male
            age_group_col_totals['total'] += ag.per_ag_total

    context = {
        'report': report,
        'period_name': report.period.get_period_name_display(),
        'aggregated_data': report.aggregated_data.prefetch_related(
            'age_groups',
            'sexes',
            'locations',
            'risk_level_feature_averages',
            'game_location_behaviors',
        ).select_related('thread').all(),
        'insight_json': insight_json,
        'feature_averages': feature_averages,
        'doh_province': CasesProvince.objects.filter(
            case_prov_status='active'
        ).prefetch_related('per_province').order_by('-case_prov_created_at').first(),
        'doh_age_group': CasesAgeGroup.objects.filter(
            case_ag_status='active'
        ).prefetch_related('per_age_group').order_by('-case_ag_created_at').first(),
        'doh_province': doh_province,
        'province_pivot': province_pivot,
        'province_years': province_years,
        'province_totals': province_totals,
        'year_totals': year_totals,
        'grand_total': grand_total,
        'doh_age_group': doh_age_group,
        'age_group_col_totals': age_group_col_totals,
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