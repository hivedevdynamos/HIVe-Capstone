import re
from io import BytesIO
from django.http import HttpResponse
from django.template.loader import render_to_string
from xhtml2pdf import pisa
from collections import defaultdict
from doh_data.models import CasesProvince, CasesAgeGroup


# ── Ordering helpers (kept in sync with the admin dashboard charts) ──────────

def _age_rank(name):
    """'<15' first, then by the first number in the label (15-24, 25-34, 50+ ...)."""
    name = (name or '').strip()
    if name.startswith('<'):
        return -1
    m = re.search(r'\d+', name)
    return int(m.group()) if m else float('inf')


def _location_key(name):
    """Alphabetical, with 'Unknown' always last."""
    n = (name or '').strip().lower()
    return (n == 'unknown', n)


FEATURE_KEY_ORDER = [
    'condom_refusals',
    'casual_encounters',
    'skip_testing',
    'peer_pressure',
    'substance_use',
    'delay_help',
    'safe_risk',
]

FEATURE_LABELS = {
    'safe_risk': 'Safe Risk',
    'condom_refusals': 'Condom Refusals',
    'casual_encounters': 'Casual Encounters',
    'skip_testing': 'Skip Testing',
    'substance_use': 'Substance Use',
    'peer_pressure': 'Peer Pressure',
    'delay_help': 'Delay Help',
}


SEX_ORDER = ['male', 'female']


def _sex_rank(name):
    n = (name or '').strip().lower()
    return SEX_ORDER.index(n) if n in SEX_ORDER else len(SEX_ORDER)


def _build_age_sex_rows(agg):
    """
    Rows for 'Age Group and Sex Distribution': by age group, then Male / Female.
    show_age is True on the first row of each age group so the template prints
    the age label once. Combinations with no sessions have no row.
    """
    cells = sorted(
        agg.age_sex_groups.all(),
        key=lambda c: (_age_rank(c.age_sex_age_group_name), _sex_rank(c.age_sex_sex_name)),
    )
    rows, last_age = [], None
    for c in cells:
        rows.append({
            'age': c.age_sex_age_group_name,
            'show_age': c.age_sex_age_group_name != last_age,
            'sex': (c.age_sex_sex_name or '').capitalize(),
            'total': c.age_sex_total_session,
            'low': c.age_sex_low_risk_count,
            'moderate': c.age_sex_moderate_risk_count,
            'high': c.age_sex_high_risk_count,
        })
        last_age = c.age_sex_age_group_name
    return rows


def _feature_rank(key):
    return FEATURE_KEY_ORDER.index(key) if key in FEATURE_KEY_ORDER else len(FEATURE_KEY_ORDER)


def _fmt(value):
    return round(value, 4) if isinstance(value, (int, float)) else '—'


def _build_feature_rows(agg):
    """Rows for 'Average Behavioral Feature Values by Risk Level', in dashboard order."""
    by_level = {
        rlf.risk_lvl_name: (rlf.risk_lvl_features_ave_json or {})
        for rlf in agg.risk_level_feature_averages.all()
    }
    low, moderate, high = (by_level.get(k, {}) for k in ('low', 'moderate', 'high'))
    keys = sorted(set(low) | set(moderate) | set(high), key=_feature_rank)
    return [
        {
            'label': FEATURE_LABELS.get(k, k.replace('_', ' ').title()),
            'low': _fmt(low.get(k)),
            'moderate': _fmt(moderate.get(k)),
            'high': _fmt(high.get(k)),
        }
        for k in keys
    ]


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

    # Per-thread data with display ordering applied
    aggregated_data = list(
        report.aggregated_data.prefetch_related(
            'age_sex_groups',
            'locations',
            'risk_level_feature_averages',
            'game_location_behaviors',
        ).select_related('thread').all()
    )
    for agg in aggregated_data:
        agg.sorted_locations = sorted(
            agg.locations.all(), key=lambda l: _location_key(l.loc_city)
        )
        agg.age_sex_rows = _build_age_sex_rows(agg)
        agg.feature_rows = _build_feature_rows(agg)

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
        'aggregated_data': aggregated_data,
        'insight_json': insight_json,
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