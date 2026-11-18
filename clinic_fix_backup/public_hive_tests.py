from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core import mail
from django.test import TestCase, override_settings
from django.urls import reverse

from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from auth_system.models import Clinic, UserProfile
from public_hive.models import (
    ClinicAppointment,
    ClinicService,
    CommunityPost,
)

User = get_user_model()


# =========================================================
# CLINIC APPOINTMENT EMAIL TESTS
# =========================================================

class ClinicAppointmentEmailNotificationTests(TestCase):

    @override_settings(
        EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend"
    )
    def test_booking_creates_confirmation_email_to_registered_user(self):

        user = User.objects.create_user(
            username="clinicuser",
            email="clinic@example.com",
            password="StrongPass123!",
        )

        UserProfile.objects.get_or_create(
            user_id=user,
            defaults={"user_status": "active"},
        )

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
        self.assertIn(
            "Appointment Successfully Scheduled",
            email.subject,
        )
        self.assertIn("Alice Reyes", email.body)
        self.assertIn("HIV Testing", email.body)
        self.assertIn("2026-11-20", email.body)
        self.assertIn("09:00", email.body)
        self.assertIn("Scheduled", email.body)
        self.assertIn("Clinic:", email.body)

    @override_settings(
        EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend"
    )
    def test_public_booking_endpoint_creates_appointment_and_sends_email(self):

        clinic_user = User.objects.create_user(
            username="clinicowner",
            email="clinicowner@example.com",
            password="StrongPass123!",
        )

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

        self.assertEqual(
            ClinicAppointment.objects.filter(
                patient_name="Maria Santos"
            ).count(),
            1,
        )

        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(
            mail.outbox[0].to,
            ["maria@example.com"],
        )

        self.assertIn(
            "Appointment Successfully Scheduled",
            mail.outbox[0].subject,
        )


# =========================================================
# COMMUNITY POST AND COMMENT TESTS
# =========================================================

class CommunityPostPermissionTests(APITestCase):

    def setUp(self):

        # Ensure the Community group always has ID 2.
        self.community_group, _ = Group.objects.update_or_create(
            pk=2,
            defaults={"name": "Community"},
        )

        # Create an active Community member.
        self.member = User.objects.create_user(
            username="communitymember",
            email="member@example.com",
            password="StrongPass123!",
        )

        self.member.groups.add(self.community_group)

        UserProfile.objects.get_or_create(
            user_id=self.member,
            defaults={"user_status": "active"},
        )

        self.posts_url = reverse("community_posts")

    def test_public_visitor_cannot_post(self):

        response = self.client.post(
            self.posts_url,
            {
                "title": "Test Community Post",
                "content": "This is a test community post.",
                "category": "General",
                "is_anonymous": True,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 401)

    def test_non_community_account_cannot_post(self):

        # Create an active account without the Community role.
        ordinary_user = User.objects.create_user(
            username="ordinaryuser",
            email="ordinary@example.com",
            password="StrongPass123!",
        )

        UserProfile.objects.get_or_create(
            user_id=ordinary_user,
            defaults={"user_status": "active"},
        )

        self.client.force_authenticate(user=ordinary_user)

        response = self.client.post(
            self.posts_url,
            {
                "title": "Test Community Post",
                "content": "This is a test community post.",
                "category": "General",
                "is_anonymous": True,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_named_post_requires_a_name(self):

        self.client.force_authenticate(user=self.member)

        response = self.client.post(
            self.posts_url,
            {
                "title": "Named Community Post",
                "content": "This post should require a display name.",
                "category": "General",
                "is_anonymous": False,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("author_name", response.data)

    def test_named_post_shows_typed_name(self):

        self.client.force_authenticate(user=self.member)

        response = self.client.post(
            self.posts_url,
            {
                "title": "Named Community Post",
                "content": "This post uses a chosen display name.",
                "category": "General",
                "is_anonymous": False,
                "author_name": "Maria",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            201,
            response.data,
        )

        self.assertEqual(
            response.data["post"]["author_display"],
            "Maria",
        )

    def test_anonymous_post_hides_name(self):

        self.client.force_authenticate(user=self.member)

        response = self.client.post(
            self.posts_url,
            {
                "title": "Anonymous Community Post",
                "content": "This post should hide the author's name.",
                "category": "General",
                "is_anonymous": True,
                "author_name": "Maria",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            201,
            response.data,
        )

        self.assertEqual(
            response.data["post"]["author_display"],
            "Anonymous",
        )

    def test_public_visitor_cannot_comment(self):

        # Create a post directly so this test focuses on comment permissions.
        post = CommunityPost.objects.create(
            author=self.member,
            title="Test Post for Comments",
            content="This post is used to test comment permissions.",
            category="General",
            is_anonymous=True,
        )

        # Remove authentication to simulate a public visitor.
        self.client.force_authenticate(user=None)

        response = self.client.post(
            reverse(
                "community_post_comments",
                kwargs={"post_id": post.id},
            ),
            {
                "text": "This is a test comment.",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            401,
            response.data,
        )