from rest_framework import serializers

from .models import ClinicAppointment


class ClinicAppointmentSerializer(serializers.ModelSerializer):
	status_label = serializers.CharField(source="get_status_display", read_only=True)

	class Meta:
		model = ClinicAppointment
		fields = [
			"id",
			"patient_name",
			"appointment_date",
			"appointment_time",
			"service",
			"status",
			"status_label",
			"created_at",
			"updated_at",
		]


class ClinicAppointmentCreateSerializer(serializers.ModelSerializer):
	class Meta:
		model = ClinicAppointment
		fields = [
			"patient_name",
			"appointment_date",
			"appointment_time",
			"service",
			"status",
		]
