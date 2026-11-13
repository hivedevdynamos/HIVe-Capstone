from django.contrib.auth import get_user_model
from django.core import mail
from django.test import TestCase, override_settings
from django.urls import reverse
from rest_framework_simplejwt.tokens import RefreshToken

from auth_system.models import Clinic
from public_hive.models import ClinicAppointment, ClinicService

User = get_user_model()


class ClinicAppointmentEmailNotificationTests(TestCase):
    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_booking_creates_confirmation_email_to_registered_user(self):
        user = User.objects.create_user(
            username="clinicuser",
            email="clinic@example.com",
            password="StrongPass123!",
        )
        from auth_system.models import UserProfile

        UserProfile.objects.get_or_create(user_id=user, user_status="active")

        refresh = RefreshToken.for_user(user)
        access_token = str(refresh.access_token)

        response = self.client.post(
            reverse("clinic_appointments"),
            {
                "patient_name": "Alice Reyes",
                "appointment_date": "2026-11-20",
                "appointment_time": "09:00",
                "service": "HIV Testing",
                "status": "scheduled",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {access_token}",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(len(mail.outbox), 1)

        email = mail.outbox[0]
        self.assertEqual(email.to, ["clinic@example.com"])
        self.assertIn("Appointment Successfully Scheduled", email.subject)
        self.assertIn("Alice Reyes", email.body)
        self.assertIn("HIV Testing", email.body)
        self.assertIn("2026-11-20", email.body)
        self.assertIn("09:00", email.body)
        self.assertIn("Scheduled", email.body)
        self.assertIn("Clinic:", email.body)

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_public_booking_endpoint_creates_appointment_and_sends_email(self):
        clinic_user = User.objects.create_user(
            username="clinicowner",
            email="clinicowner@example.com",
            password="StrongPass123!",
        )
        from auth_system.models import UserProfile

        user_profile, _ = UserProfile.objects.get_or_create(
            user_id=clinic_user,
            defaults={"user_status": "active"},
        )
        clinic = Clinic.objects.create(
            clinic_name="Community Wellness Clinic",
            clinic_address="Cebu City",
            clinic_contact_info="09171234567",
            clinic_status="active",
            user_profile=user_profile,
        )
        service = ClinicService.objects.create(
            clinic=clinic_user,
            title="HIV Testing",
            category="testing",
            description="Testing service",
            status=ClinicService.STATUS_APPROVED,
        )

        response = self.client.post(
            reverse("book_appointment"),
            {
                "clinic_id": clinic.clinic_id,
                "service_id": service.pk,
                "patient_name": "Maria Santos",
                "appointment_date": "2026-11-25",
                "appointment_time": "10:30",
                "patient_email": "maria@example.com",
                "contact": "09181234567",
                "notes": "Needs follow-up",
            },
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(ClinicAppointment.objects.filter(patient_name="Maria Santos").count(), 1)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ["maria@example.com"])
        self.assertIn("Appointment Successfully Scheduled", mail.outbox[0].subject)
