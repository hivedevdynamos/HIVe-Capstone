from rest_framework import serializers
from .models import FeatureVariable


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