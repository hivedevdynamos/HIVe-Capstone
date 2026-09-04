from django.db import models


class ClinicAppointment(models.Model):
	STATUS_SCHEDULED = "scheduled"
	STATUS_COMPLETED = "completed"
	STATUS_CANCELLED = "cancelled"
	STATUS_NO_SHOW = "no_show"

	STATUS_CHOICES = [
		(STATUS_SCHEDULED, "Scheduled"),
		(STATUS_COMPLETED, "Completed"),
		(STATUS_CANCELLED, "Cancelled"),
		(STATUS_NO_SHOW, "No Show"),
	]

	patient_name = models.CharField(max_length=150, blank=True)
	appointment_date = models.DateField(null=True, blank=True)
	appointment_time = models.CharField(max_length=20, blank=True)
	service = models.CharField(max_length=150, blank=True)
	status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_SCHEDULED)
	created_at = models.DateTimeField(auto_now_add=True)
	updated_at = models.DateTimeField(auto_now=True)

	class Meta:
		ordering = ["-appointment_date", "-created_at"]

	def __str__(self):
		label = self.patient_name or "Unassigned appointment"
		return f"{label} ({self.get_status_display()})"
