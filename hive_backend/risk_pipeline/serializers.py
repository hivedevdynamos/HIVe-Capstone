from rest_framework import serializers
from .models import Session, Assessment


class BehavioralVariableSerializer(serializers.Serializer):
    times_chosen = serializers.IntegerField(min_value=0)
    total_opportunities = serializers.IntegerField(min_value=1)

    def validate(self, data):
        if data['times_chosen'] > data['total_opportunities']:
            raise serializers.ValidationError(
                "times_chosen cannot exceed total_opportunities."
            )
        return data


class BehavioralDataSerializer(serializers.Serializer):
    condom_refusals = BehavioralVariableSerializer()
    casual_encounters = BehavioralVariableSerializer()
    safe_choice_count = BehavioralVariableSerializer()
    skip_testing = BehavioralVariableSerializer()
    substance_use = BehavioralVariableSerializer()
    peer_pressure = BehavioralVariableSerializer()
    delay_help = BehavioralVariableSerializer()


class GameSessionSerializer(serializers.Serializer):
    session_id = serializers.UUIDField()
    behavioral_data = BehavioralDataSerializer()

    def validate_session_id(self, value):
        if not Session.objects.filter(sess_id=value).exists():
            raise serializers.ValidationError("Session not found.")
        return value

    def save(self):
        session = Session.objects.get(
            sess_id=self.validated_data['session_id']
        )
        return Assessment.objects.create(
            sess=session,
            assess_input_features_json=self.validated_data['behavioral_data'],
            assess_is_success=False
        )