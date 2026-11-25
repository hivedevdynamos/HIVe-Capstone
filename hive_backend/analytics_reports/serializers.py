from rest_framework import serializers
from risk_pipeline.models import MlModel
from .models import (
    Period,
    Report,
    PromptVersion,
    AggregatedData,
    AgeGroup,
    Sex,
    AgeSexGroup,
    Location,
    RiskLevelFeatureAverage,
    LlmInsight,
    GameLocationBehavior,
)



class PeriodSerializer(serializers.ModelSerializer):
    class Meta:
        model = Period
        fields = [
            'period_id',
            'period_name',
            'period_is_active',
        ]


# ============================================================================
# ML MODEL — reused from risk_pipeline
# ============================================================================

class MlModelSerializer(serializers.ModelSerializer):
    status = serializers.SerializerMethodField()

    class Meta:
        model = MlModel
        fields = [
            'ml_model_id',
            'ml_model_ver_no',
            'ml_model_trained_date',
            'ml_model_features_used_json',
            'ml_model_confidence_metrics',
            'ml_model_is_active',
            'ml_model_deployed_at',
            'ml_model_file_path',
            'ml_model_data_used',
            'status',
        ]

    def get_status(self, obj):
        return 'active' if obj.ml_model_is_active else 'inactive'



class AgeGroupSerializer(serializers.ModelSerializer):
    class Meta:
        model = AgeGroup
        fields = [
            'age_group_name',
            'age_group_total_session',
            'age_group_high_risk_count',
            'age_group_moderate_risk_count',
            'age_group_low_risk_count',
            'age_group_high_risk_prob_avg',
            'age_group_moderate_risk_prob_avg',
            'age_group_low_risk_prob_avg',
        ]



class SexSerializer(serializers.ModelSerializer):
    class Meta:
        model = Sex
        fields = [
            'sex_name',
            'sex_total_session',
            'sex_high_risk_count',
            'sex_moderate_risk_count',
            'sex_low_risk_count',
            'sex_high_risk_prob_avg',
            'sex_moderate_risk_prob_avg',
            'sex_low_risk_prob_avg',
        ]


class AgeSexGroupSerializer(serializers.ModelSerializer):
    class Meta:
        model = AgeSexGroup
        fields = [
            'age_sex_age_group_name',
            'age_sex_sex_name',
            'age_sex_total_session',
            'age_sex_high_risk_count',
            'age_sex_moderate_risk_count',
            'age_sex_low_risk_count',
            'age_sex_high_risk_prob_avg',
            'age_sex_moderate_risk_prob_avg',
            'age_sex_low_risk_prob_avg',
        ]


class LocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Location
        fields = [
            'loc_city',
            'loc_total_session',
            'loc_high_risk_count',
            'loc_moderate_risk_count',
            'loc_low_risk_count',
            'loc_high_risk_prob_avg',
            'loc_moderate_risk_prob_avg',
            'loc_low_risk_prob_avg',
        ]



class RiskLevelFeatureAverageSerializer(serializers.ModelSerializer):
    class Meta:
        model = RiskLevelFeatureAverage
        fields = [
            'risk_lvl_name',
            'risk_lvl_features_ave_json',
        ]


class GameLocationBehaviorSerializer(serializers.ModelSerializer):
    class Meta:
        model = GameLocationBehavior
        fields = [
            'loc_behavior_name',
            'loc_behavior_features_json',
        ]


class LlmInsightSerializer(serializers.ModelSerializer):
    class Meta:
        model = LlmInsight
        fields = [
            'insight_id',
            'insight_json',
            'insight_edited_json',    # new
            'insight_edited_at',      # new
            'insight_edited_by_id',   # new — returns the up_id FK value
            'insight_period_value',
            'insight_created_at',
            'insight_is_success',
        ]


class AggregatedDataSerializer(serializers.ModelSerializer):
    age_groups = AgeGroupSerializer(many=True, read_only=True)
    sexes = SexSerializer(many=True, read_only=True)
    age_sex_groups = AgeSexGroupSerializer(many=True, read_only=True)
    locations = LocationSerializer(many=True, read_only=True)
    risk_level_feature_averages = RiskLevelFeatureAverageSerializer(
        many=True, read_only=True
    )
    game_location_behaviors = GameLocationBehaviorSerializer(  # new
        many=True, read_only=True
    )
    class Meta:
        model = AggregatedData
        fields = [
            'agg_id',
            'thread_id',
            'agg_date_start',
            'agg_date_end',
            'agg_total_session',
            'agg_high_risk_count',
            'agg_moderate_risk_count',
            'agg_low_risk_count',
            'agg_high_risk_prob_avg',
            'agg_moderate_risk_prob_avg',
            'agg_low_risk_prob_avg',
            'agg_mean_risk_index',
            'age_groups',
            'sexes',
            'age_sex_groups',
            'locations',
            'risk_level_feature_averages',
            'game_location_behaviors',
        ]



class ReportListSerializer(serializers.ModelSerializer):
    period_name = serializers.CharField(source='period.get_period_name_display')
    thread_count = serializers.SerializerMethodField()

    class Meta:
        model = Report
        fields = [
            'report_id',
            'report_date_start',
            'report_date_end',
            'report_created_at',
            'period_name',
            'thread_count',
        ]

    def get_thread_count(self, obj):
        return obj.aggregated_data.count()



class ReportDetailSerializer(serializers.ModelSerializer):
    period = PeriodSerializer(read_only=True)
    aggregated_data = AggregatedDataSerializer(many=True, read_only=True)
    llm_insight = LlmInsightSerializer(read_only=True)

    class Meta:
        model = Report
        fields = [
            'report_id',
            'report_date_start',
            'report_date_end',
            'report_created_at',
            'period',
            'aggregated_data',
            'llm_insight',
        ]



class ThreadAnalyticsSerializer(serializers.Serializer):
    thread_id = serializers.IntegerField()
    thread_name = serializers.CharField(allow_null=True)
    thread_desc = serializers.CharField(allow_null=True)
    report_id = serializers.IntegerField(allow_null=True)
    period_name = serializers.CharField(allow_null=True) 
    date_start = serializers.DateField()
    date_end = serializers.DateField()
    total_session = serializers.IntegerField()
    high_risk_count = serializers.IntegerField()
    moderate_risk_count = serializers.IntegerField()
    low_risk_count = serializers.IntegerField()
    high_risk_prob_avg = serializers.FloatField()
    moderate_risk_prob_avg = serializers.FloatField()
    low_risk_prob_avg = serializers.FloatField()
    mean_risk_index = serializers.FloatField()
    age_groups = AgeGroupSerializer(many=True)
    sexes = SexSerializer(many=True)
    age_sex_groups = AgeSexGroupSerializer(many=True)
    locations = LocationSerializer(many=True)
    risk_level_feature_averages = RiskLevelFeatureAverageSerializer(many=True)
    game_location_behaviors = GameLocationBehaviorSerializer(many=True)  # new
    llm_insight = serializers.DictField(required=False, allow_null=True)