import json
import hashlib
from django.conf import settings
from pydantic import BaseModel, Field
from typing import List, Optional
from google import genai

from analytics_reports.models import LlmInsight, PromptVersion, Report, AggregatedData
from doh_data.models import CasesProvince, CasesAgeGroup


# ============================================================================
# PYDANTIC SCHEMA
# ============================================================================

class GraphInsightItem(BaseModel):
    insight: str = Field(
        description="Data insight describing what the chart shows. Where relevant, may reference DOH HIV/AIDS case data as correlational public health context. 2-3 sentences."
    )
    recommendation: str = Field(
        description="Actionable recommendation addressed to public health workers, DOH decision-makers, and education sector stakeholders (DepEd, CHED, school administrators, guidance counselors) where relevant. Where applicable, include both public health and education-sector actions. 2-3 sentences."
    )


class GraphInsights(BaseModel):
    risk_distribution: GraphInsightItem = Field(
        description="Insight and recommendation for Distribution of Behavioral Risk Levels chart."
    )
    risk_trend: GraphInsightItem = Field(
        description="Insight and recommendation for Behavioral Risk Trend Over Time chart. If only one report period is available, insight must state 'Insufficient data across report periods to establish a trend.' and recommendation must state 'Generate reports consistently each period to build trend data for longitudinal behavioral risk analysis.'"
    )
    age_group_vs_risk: GraphInsightItem = Field(
        description="Insight and recommendation for Risk Level Distribution by Age Group chart. If <15 or 15-24 age groups show elevated risk, include education-sector recommendations to DepEd, CHED, school administrators, or guidance counselors alongside public health actions. Note that age groups are broad and may include both in-school and out-of-school youth — recommendations should cover both formal education channels and community-based youth outreach. Reference DOH age group case data where relevant."
    )
    sex_vs_risk: GraphInsightItem = Field(
        description="Insight and recommendation for Risk Level Distribution by Sex chart. Keep focused on public health. Reference DOH sex distribution data where relevant."
    )
    location_vs_risk: GraphInsightItem = Field(
        description="Insight and recommendation for Risk Level Distribution by Location chart. Keep recommendations focused on public health geographic targeting — recommend deploying outreach or testing resources to high-risk cities. Do not infer school or youth environments from city-level location data alone. Reference DOH province case data where relevant."
    )
    average_features: GraphInsightItem = Field(
        description="Insight and recommendation for Average Behavioral Feature Values by Risk Level chart. Keep focused on public health."
    )
    location_behavior: GraphInsightItem = Field(
        description="Insight and recommendation for Behavioral Feature Rates by In-Game Scene chart. Identifies which game scenes (School, Home, Park, Clinic, Bar/Club, Lodge/Motel) are associated with the highest risky behavioral choice rates and recommends targeted public health interventions for those real-world environments."
    )
    age_sex_vs_risk: Optional[GraphInsightItem] = Field(
        default=None,
        description="Insight and recommendation for the Age Group and Sex Distribution chart, which stacks each age group by risk level and breaks it down by Male and Female. Compare risk between sexes within the same age group and point out age-sex combinations with elevated high-risk counts. Treat combinations with very few sessions (for example fewer than 5) as tentative. If <15 or 15-24 show elevated risk, include education-sector recommendations alongside public health actions, covering both in-school and out-of-school youth. Do not simply repeat the findings already given for the Age Group and Sex charts. Reference DOH age and sex case data where relevant."
    )


class ThreadInsight(BaseModel):
    thread_id: int = Field(description="The game thread ID.")
    graphs: GraphInsights = Field(description="Insights for each of the 8 charts.")
    thread_summary: str = Field(
        description="2-3 sentence summary of overall risk findings for this thread."
    )


class DohInsightItem(BaseModel):
    insight: str = Field(
        description="Standalone data insight describing what the DOH chart shows in isolation. Do not reference game findings. 2-3 sentences."
    )
    recommendation: str = Field(
        description="Standalone actionable public health recommendation based only on the DOH data shown. Do not reference game findings. 2-3 sentences."
    )


class DohInsight(BaseModel):
    province_trend: DohInsightItem = Field(
        description=(
            "Standalone insight and recommendation for the Distribution of HIV/AIDS Cases "
            "by Province chart. Describe only the DOH data — do not reference game findings."
        )
    )
    age_sex_distribution: DohInsightItem = Field(
        description=(
            "Standalone insight and recommendation for the Age Group and Sex Distribution "
            "of HIV/AIDS Cases chart. Describe only the DOH data — do not reference game findings."
        )
    )


class ReportInsight(BaseModel):
    threads: List[ThreadInsight] = Field(
        description="Insights per thread."
    )
    doh_data: DohInsight = Field(
        description=(
            "Supplementary DOH chart insights — standalone context only, "
            "describing what the DOH data shows in isolation. "
            "Do not connect DOH findings to game behavioral findings."
        )
    )
    overall_summary: str = Field(
        description="3-4 sentence overall summary across all threads."
    )
    overall_recommendation: str = Field(
        description="2-3 sentence overall recommendation for HIV risk reduction addressed to DOH decision-makers and education sector stakeholders (DepEd, CHED, school administrators, guidance counselors)."
    )
    

# ============================================================================
# HELPERS
# ============================================================================

def get_active_prompt():
    """Returns the active PromptVersion. Raises ValueError if none exists."""
    prompt = PromptVersion.objects.filter(
        prompt_deactivated_at__isnull=True
    ).order_by('-prompt_id').first()

    if not prompt:
        raise ValueError(
            'No active PromptVersion found. '
            'Create one in the admin panel before generating reports.'
        )
    return prompt


def build_cache_key(period_type, period_value, prompt_id):
    """
    Hash-based cache key tied to period type, period value, and prompt version.
    Same period + same prompt = same cache key → no duplicate Gemini calls.
    """
    raw = f"{period_type}_{period_value}_{prompt_id}"
    return hashlib.md5(raw.encode()).hexdigest()


def build_aggregated_payload(aggregated_data_qs):
    """
    Builds structured JSON payload from game aggregated data.
    Injected into prompt as {aggregated_data JSON}.
    """
    payload = []

    for agg in aggregated_data_qs:
        thread_data = {
            "thread_id": agg.thread_id,
            "total_sessions": agg.agg_total_session,
            "risk_counts": {
                "high": agg.agg_high_risk_count,
                "moderate": agg.agg_moderate_risk_count,
                "low": agg.agg_low_risk_count,
            },
            "risk_prob_avg": {
                "high": agg.agg_high_risk_prob_avg,
                "moderate": agg.agg_moderate_risk_prob_avg,
                "low": agg.agg_low_risk_prob_avg,
            },
            "mean_risk_index": agg.agg_mean_risk_index,
            "age_groups": [
                {
                    "name": ag.age_group_name,
                    "total": ag.age_group_total_session,
                    "high": ag.age_group_high_risk_count,
                    "moderate": ag.age_group_moderate_risk_count,
                    "low": ag.age_group_low_risk_count,
                }
                for ag in agg.age_groups.all()
            ],
            "sexes": [
                {
                    "name": sex.sex_name,
                    "total": sex.sex_total_session,
                    "high": sex.sex_high_risk_count,
                    "moderate": sex.sex_moderate_risk_count,
                    "low": sex.sex_low_risk_count,
                }
                for sex in agg.sexes.all()
            ],
            "age_sex_groups": [
                {
                    "age_group": x.age_sex_age_group_name,
                    "sex": x.age_sex_sex_name,
                    "total": x.age_sex_total_session,
                    "high": x.age_sex_high_risk_count,
                    "moderate": x.age_sex_moderate_risk_count,
                    "low": x.age_sex_low_risk_count,
                }
                for x in agg.age_sex_groups.all()
            ],
            "locations": [
                {
                    "city": loc.loc_city,
                    "total": loc.loc_total_session,
                    "high": loc.loc_high_risk_count,
                    "moderate": loc.loc_moderate_risk_count,
                    "low": loc.loc_low_risk_count,
                }
                for loc in agg.locations.all()
            ],
            "feature_averages_by_risk": [
                {
                    "risk_level": rlf.risk_lvl_name,
                    "features": rlf.risk_lvl_features_ave_json,
                }
                for rlf in agg.risk_level_feature_averages.all()
            ],
            "game_location_behavior": [
                {
                    "scene": glb.loc_behavior_name,
                    "features": glb.loc_behavior_features_json,
                }
                for glb in agg.game_location_behaviors.all()
            ],
        }
        payload.append(thread_data)

    return payload


def build_doh_payload():
    """
    Builds structured JSON payload from the latest active DOH records.
    Injected into prompt as {doh_data JSON}.
    Reads from CasesProvince + PerProvince and CasesAgeGroup + PerAgeGroup.
    """
    # Latest active province dataset
    province_case = CasesProvince.objects.filter(
        case_prov_status='active'
    ).prefetch_related('per_province').order_by('-case_prov_created_at').first()

    # Latest active age group dataset
    age_group_case = CasesAgeGroup.objects.filter(
        case_ag_status='active'
    ).prefetch_related('per_age_group').order_by('-case_ag_created_at').first()

    payload = {
        "province_distribution": None,
        "age_sex_distribution": None,
    }

    if province_case:
        payload["province_distribution"] = {
            "title": province_case.case_prov_title,
            "date_range": f"{province_case.case_prov_start_date} to {province_case.case_prov_end_date}",
            "total_cases": province_case.case_prov_total,
            "source": province_case.case_prov_source,
            "per_province": [
                {
                    "location": p.per_prov_location,
                    "year": p.per_prov_year,
                    "cases": p.per_prov_cases,
                }
                for p in province_case.per_province.all().order_by('per_prov_year')
            ],
        }

    if age_group_case:
        payload["age_sex_distribution"] = {
            "title": age_group_case.case_ag_title,
            "date_range": f"{age_group_case.case_ag_start_date} to {age_group_case.case_ag_end_date}",
            "total_cases": age_group_case.case_ag_total,
            "source": age_group_case.case_ag_source,
            "per_age_group": [
                {
                    "age_group": ag.per_ag_age_group,
                    "female": ag.per_ag_female,
                    "male": ag.per_ag_male,
                    "total": ag.per_ag_total,
                }
                for ag in age_group_case.per_age_group.all()
            ],
        }

    return payload


# ============================================================================
# MAIN LLM INSIGHT FUNCTION
# ============================================================================

def generate_report_insights(report):
    """
    Generates LLM insights for an entire report in a single Gemini API call.

    - Uses hash-based cache key — same period + prompt = no duplicate calls
    - One Gemini call covers all threads + DOH section
    - Saves structured JSON result to LlmInsight record
    - Returns the LlmInsight record
    """
    # Guard: don't regenerate if already exists on this report
    if hasattr(report, 'llm_insight') and report.llm_insight is not None:
        return report.llm_insight

    try:
        prompt_version = get_active_prompt()
    except ValueError as e:
        raise ValueError(str(e))

    # Build period identifiers
    start = report.report_date_start
    end = report.report_date_end
    period_type = report.period.period_name
    period_value = f"{start.strftime('%Y-%m')} to {end.strftime('%Y-%m')}"

    # Hash-based cache key
    cache_key = build_cache_key(period_type, period_value, prompt_version.prompt_id)

    # Guard: return cached insight if already generated
    existing = LlmInsight.objects.filter(insight_cache_key=cache_key).first()
    if existing:
        return existing

    # Fetch all aggregated data with related records
    aggregated_data_qs = AggregatedData.objects.filter(
        report=report
    ).prefetch_related(
        'age_groups',
        'sexes',
        'age_sex_groups',
        'locations',
        'risk_level_feature_averages',
        'game_location_behaviors',
    )

    if not aggregated_data_qs.exists():
        raise ValueError(
            f'No aggregated data found for Report {report.report_id}. '
            'Run aggregation before generating insights.'
        )

    # Build both payloads
    aggregated_payload = build_aggregated_payload(aggregated_data_qs)
    doh_payload = build_doh_payload()

    # Inject into prompt template
    full_prompt = prompt_version.prompt_text.replace(
        '{aggregated_data JSON}',
        json.dumps(aggregated_payload, indent=2)
    ).replace(
        '{doh_data JSON}',
        json.dumps(doh_payload, indent=2)
    )

    # Create insight record — mark failed until call completes
    llm_insight = LlmInsight.objects.create(
        report=report,
        prompt=prompt_version,
        insight_cache_key=cache_key,
        insight_period_value=period_value,
        insight_is_success=False,
    )

    try:
        # ----------------------------------------------------------------
        # Gemini API call — Interactions API
        # ----------------------------------------------------------------
        client = genai.Client(api_key=settings.GEMINI_API_KEY)

        interaction = client.interactions.create(
            model="gemini-3.6-flash",
            input=full_prompt,
            response_format={
                "type": "text",
                "mime_type": "application/json",
                "schema": ReportInsight.model_json_schema()
            },
        )

        # Parse and validate structured response
        report_insight = ReportInsight.model_validate_json(interaction.output_text)

        # Save to LlmInsight
        llm_insight.insight_json = report_insight.model_dump()
        llm_insight.insight_is_success = True
        llm_insight.save()

        return llm_insight

    except Exception as e:
        llm_insight.insight_is_success = False
        llm_insight.save()
        raise RuntimeError(f"Gemini API call failed: {str(e)}")