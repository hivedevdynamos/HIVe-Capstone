from rest_framework import serializers
from .models import FeatureVariable, Rule, FeedbackTemplate


class FeatureVariableSerializer(serializers.ModelSerializer):
    variable_risk_weight = serializers.SerializerMethodField()

    class Meta:
        model = FeatureVariable
        fields = [
            "variable_id",
            "variable_name",
            "variable_risk_weight",
            "variable_is_created_at",
            "variable_deactivated_at",
        ]
        read_only_fields = ["variable_id", "variable_is_created_at"]

    def get_variable_risk_weight(self, obj) -> float | None:
        if obj.variable_risk_weight is None:
            return None
        return round(float(obj.variable_risk_weight), 2)


class FeedbackTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = FeedbackTemplate
        fields = [
            'feed_id',
            'feed_risk_level',
            'feed_cause',
            'feed_reco',
        ]


class RuleFeedbackSerializer(serializers.ModelSerializer):
    feedback = serializers.SerializerMethodField()

    class Meta:
        model = Rule
        fields = [
            'rule_id',
            'rule_name',
            'rule_priority',
            'feedback',
        ]

    def get_feedback(self, obj) -> dict | None:
        risk_level = self.context.get('risk_level')
        template = obj.feedback_templates.filter(
            feed_risk_level=risk_level
        ).first()
        if template:
            return FeedbackTemplateSerializer(template).data
        return None


class EvaluateRulesInputSerializer(serializers.Serializer):
    risk_level = serializers.ChoiceField(choices=['low', 'moderate', 'high'])
    variable_scores = serializers.DictField(
        child=serializers.FloatField(min_value=0.0, max_value=1.0)
    )