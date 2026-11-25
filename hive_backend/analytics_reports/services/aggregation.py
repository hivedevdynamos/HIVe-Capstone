from collections import defaultdict
from django.db.models import Avg
from risk_pipeline.models import Assessment
from analytics_reports.models import (
    AggregatedData,
    AgeGroup,
    Sex,
    AgeSexGroup,
    Location,
    RiskLevelFeatureAverage,
    GameLocationBehavior,  
)

# ============================================================================
# CONSTANTS
# ============================================================================

FEATURE_KEYS = [
    'safe_risk',
    'condom_refusals',
    'casual_encounters',
    'skip_testing',
    'substance_use',
    'peer_pressure',
    'delay_help',
]

AGE_GROUP_MAP = [
    ('<15',   0,  14),
    ('15-24', 15, 24),
    ('25-34', 25, 34),
    ('35-49', 35, 49),
    ('50+',   50, 999),
]

RISK_LEVELS = ['low', 'moderate', 'high']

LOCATION_FEATURE_KEYS = [
    'condom_refusals',
    'casual_encounters',
    'skip_testing',
    'substance_use',
    'peer_pressure',
    'delay_help',
    'safe_choice_count',
]

PROB_FIELD_MAP = {
    'low':      'assess_low_prob',
    'moderate': 'assess_moderate_prob',
    'high':     'assess_high_prob',
}

RISK_LEVEL_SCORE = {'low': 0, 'moderate': 1, 'high': 2}

# ============================================================================
# HELPERS
# ============================================================================

def get_age_group(age):
    """Maps an integer age to its age group label."""
    for label, min_age, max_age in AGE_GROUP_MAP:
        if min_age <= age <= max_age:
            return label
    return '50+'


def safe_avg(values):
    """Returns rounded average of a list, 0.0 if empty."""
    return round(sum(values) / len(values), 4) if values else 0.0


# ============================================================================
# MAIN AGGREGATION FUNCTION
# ============================================================================

def aggregate_report(report):
    """
    Aggregates all Assessment data within report date range, grouped by thread.
    Creates AggregatedData + child records per thread.
    Skips threads that already have AggregatedData for this report.
    """

    # Fetch all completed assessments within the report date range
    assessments = Assessment.objects.select_related('sess', 'sess__thread').filter(
        assess_completed_at__date__gte=report.report_date_start,
        assess_completed_at__date__lte=report.report_date_end,
        assess_is_success=True,
        assess_is_rulebased=False, 
        assess_final_risk_level__isnull=False,
        assess_normalized_features_json__isnull=False,
        sess__sess_is_synthetic=False,
        sess__thread__isnull=False,  # only sessions with a thread
    )

    if not assessments.exists():
        return {
            'success': False,
            'message': 'No completed assessments found in the report date range.',
            'threads_aggregated': 0,
        }

    # Group assessments by thread_id (raw integer FK value)
    thread_map = defaultdict(list)
    for assessment in assessments:
        thread_map[assessment.sess.thread_id].append(assessment)

    threads_aggregated = 0

    for thread_id, thread_assessments in thread_map.items():

        # Skip if already aggregated for this report + thread
        if AggregatedData.objects.filter(
            report=report,
            thread_id=thread_id
        ).exists():
            continue

        # ----------------------------------------------------------------
        # 1. Build AggregatedData
        # ----------------------------------------------------------------
        total = len(thread_assessments)

        risk_counts = {'low': 0, 'moderate': 0, 'high': 0}
        risk_probs  = {'low': [], 'moderate': [], 'high': []}
        risk_index_scores = []

        for a in thread_assessments:
            level = a.assess_final_risk_level
            if level in risk_counts:
                risk_counts[level] += 1
                risk_probs[level].append(
                    getattr(a, PROB_FIELD_MAP[level]) or 0.0
                )
                level = a.assess_final_risk_level
                low_prob  = a.assess_low_prob or 0.0
                mod_prob  = a.assess_moderate_prob or 0.0
                high_prob = a.assess_high_prob or 0.0
                risk_index_scores.append(
                    (0 * low_prob) + (1 * mod_prob) + (2 * high_prob)
                )

        agg = AggregatedData.objects.create(
            report=report,
            thread_id=thread_id,
            agg_date_start=report.report_date_start,
            agg_date_end=report.report_date_end,
            agg_total_session=total,
            agg_high_risk_count=risk_counts['high'],
            agg_moderate_risk_count=risk_counts['moderate'],
            agg_low_risk_count=risk_counts['low'],
            agg_high_risk_prob_avg=safe_avg(risk_probs['high']),
            agg_moderate_risk_prob_avg=safe_avg(risk_probs['moderate']),
            agg_low_risk_prob_avg=safe_avg(risk_probs['low']),
            agg_mean_risk_index=safe_avg(risk_index_scores),
        )

        # ----------------------------------------------------------------
        # 2. Age Group breakdown
        # ----------------------------------------------------------------
        age_group_map = defaultdict(lambda: {
            'total': 0,
            'counts': {'low': 0, 'moderate': 0, 'high': 0},
            'probs':  {'low': [], 'moderate': [], 'high': []},
        })

        for a in thread_assessments:
            age   = a.sess.sess_age
            level = a.assess_final_risk_level
            label = get_age_group(age)

            age_group_map[label]['total'] += 1
            if level in age_group_map[label]['counts']:
                age_group_map[label]['counts'][level] += 1
                age_group_map[label]['probs'][level].append(
                    getattr(a, PROB_FIELD_MAP[level]) or 0.0
                )

        for label, data in age_group_map.items():
            AgeGroup.objects.create(
                agg=agg,
                age_group_name=label,
                age_group_total_session=data['total'],
                age_group_high_risk_count=data['counts']['high'],
                age_group_moderate_risk_count=data['counts']['moderate'],
                age_group_low_risk_count=data['counts']['low'],
                age_group_high_risk_prob_avg=safe_avg(data['probs']['high']),
                age_group_moderate_risk_prob_avg=safe_avg(data['probs']['moderate']),
                age_group_low_risk_prob_avg=safe_avg(data['probs']['low']),
            )

        # ----------------------------------------------------------------
        # 3. Sex breakdown
        # ----------------------------------------------------------------
        sex_map = defaultdict(lambda: {
            'total': 0,
            'counts': {'low': 0, 'moderate': 0, 'high': 0},
            'probs':  {'low': [], 'moderate': [], 'high': []},
        })

        for a in thread_assessments:
            sex   = a.sess.sess_sex.lower()
            level = a.assess_final_risk_level

            sex_map[sex]['total'] += 1
            if level in sex_map[sex]['counts']:
                sex_map[sex]['counts'][level] += 1
                sex_map[sex]['probs'][level].append(
                    getattr(a, PROB_FIELD_MAP[level]) or 0.0
                )

        for sex_name, data in sex_map.items():
            Sex.objects.create(
                agg=agg,
                sex_name=sex_name,
                sex_total_session=data['total'],
                sex_high_risk_count=data['counts']['high'],
                sex_moderate_risk_count=data['counts']['moderate'],
                sex_low_risk_count=data['counts']['low'],
                sex_high_risk_prob_avg=safe_avg(data['probs']['high']),
                sex_moderate_risk_prob_avg=safe_avg(data['probs']['moderate']),
                sex_low_risk_prob_avg=safe_avg(data['probs']['low']),
            )

        # ----------------------------------------------------------------
        # 3b. Age × Sex breakdown (cross-tab)
        # ----------------------------------------------------------------
        age_sex_map = defaultdict(lambda: {
            'total': 0,
            'counts': {'low': 0, 'moderate': 0, 'high': 0},
            'probs':  {'low': [], 'moderate': [], 'high': []},
        })

        for a in thread_assessments:
            age = a.sess.sess_age
            sex = (a.sess.sess_sex or '').lower()
            if age is None or not sex:
                continue  # can't place this session in a cell

            level = a.assess_final_risk_level
            key   = (get_age_group(age), sex)

            age_sex_map[key]['total'] += 1
            if level in age_sex_map[key]['counts']:
                age_sex_map[key]['counts'][level] += 1
                age_sex_map[key]['probs'][level].append(
                    getattr(a, PROB_FIELD_MAP[level]) or 0.0
                )

        for (label, sex_name), data in age_sex_map.items():
            AgeSexGroup.objects.create(
                agg=agg,
                age_sex_age_group_name=label,
                age_sex_sex_name=sex_name,
                age_sex_total_session=data['total'],
                age_sex_high_risk_count=data['counts']['high'],
                age_sex_moderate_risk_count=data['counts']['moderate'],
                age_sex_low_risk_count=data['counts']['low'],
                age_sex_high_risk_prob_avg=safe_avg(data['probs']['high']),
                age_sex_moderate_risk_prob_avg=safe_avg(data['probs']['moderate']),
                age_sex_low_risk_prob_avg=safe_avg(data['probs']['low']),
            )

        # ----------------------------------------------------------------
        # 4. Location breakdown
        # ----------------------------------------------------------------
        loc_map = defaultdict(lambda: {
            'total': 0,
            'counts': {'low': 0, 'moderate': 0, 'high': 0},
            'probs':  {'low': [], 'moderate': [], 'high': []},
        })

        for a in thread_assessments:
            city  = a.sess.sess_location or 'Unknown'
            level = a.assess_final_risk_level

            loc_map[city]['total'] += 1
            if level in loc_map[city]['counts']:
                loc_map[city]['counts'][level] += 1
                loc_map[city]['probs'][level].append(
                    getattr(a, PROB_FIELD_MAP[level]) or 0.0
                )

        for city, data in loc_map.items():
            Location.objects.create(
                agg=agg,
                loc_city=city,
                loc_total_session=data['total'],
                loc_high_risk_count=data['counts']['high'],
                loc_moderate_risk_count=data['counts']['moderate'],
                loc_low_risk_count=data['counts']['low'],
                loc_high_risk_prob_avg=safe_avg(data['probs']['high']),
                loc_moderate_risk_prob_avg=safe_avg(data['probs']['moderate']),
                loc_low_risk_prob_avg=safe_avg(data['probs']['low']),
            )

        # ----------------------------------------------------------------
        # 5. Risk Level Feature Averages
        # ----------------------------------------------------------------
        feature_map = {
            level: defaultdict(list)
            for level in RISK_LEVELS
        }

        for a in thread_assessments:
            level    = a.assess_final_risk_level
            features = a.assess_normalized_features_json or {}

            if level in feature_map:
                for key in FEATURE_KEYS:
                    value = features.get(key)
                    if value is not None:
                        feature_map[level][key].append(value)

        for level in RISK_LEVELS:
            averages = {
                key: safe_avg(feature_map[level][key])
                for key in FEATURE_KEYS
            }
            RiskLevelFeatureAverage.objects.create(
                agg=agg,
                risk_lvl_name=level,
                risk_lvl_features_ave_json=averages,
            )

        threads_aggregated += 1

        # ----------------------------------------------------------------
        # 6. Game Location Behavior
        # ----------------------------------------------------------------
        loc_behavior_map = defaultdict(lambda: {
            key: {'times_chosen': 0, 'total_opportunities': 0}
            for key in LOCATION_FEATURE_KEYS
        })

        for a in thread_assessments:
            by_location = a.assess_features_by_location_json or {}

            for scene_name, features in by_location.items():
                for key in LOCATION_FEATURE_KEYS:
                    if key in features:
                        loc_behavior_map[scene_name][key]['times_chosen'] += features[key].get('times_chosen', 0)
                        loc_behavior_map[scene_name][key]['total_opportunities'] += features[key].get('total_opportunities', 0)

        for scene_name, features in loc_behavior_map.items():
            features_json = {}
            for key, counts in features.items():
                total_opp = counts['total_opportunities']
                features_json[key] = {
                    'times_chosen': counts['times_chosen'],
                    'total_opportunities': total_opp,
                    'rate': round(counts['times_chosen'] / total_opp, 4) if total_opp > 0 else 0.0,
                }

            GameLocationBehavior.objects.create(
                agg=agg,
                loc_behavior_name=scene_name,
                loc_behavior_features_json=features_json,
            )

    return {
        'success': True,
        'message': f'Aggregation complete for {threads_aggregated} thread(s).',
        'threads_aggregated': threads_aggregated,
    }