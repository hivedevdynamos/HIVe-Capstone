
import os

from django.conf import settings
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.http import require_GET

from rest_framework import status
from rest_framework.decorators import (
    api_view,
    parser_classes,
    permission_classes,
)
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from supabase import create_client

from auth_system.models import Clinic, Proof, UserProfile
from auth_system.views import _upload_proof_file
from admin_account.views import get_all_admins
from notif_activity.models import Notification
from notif_activity.services import create_notification

from .models import (
    ClinicAppointment,
    ClinicService,
    ClinicServiceDocument,
    CommunityPost,
)
from .serializers import (
    ClinicAppointmentCreateSerializer,
    ClinicAppointmentSerializer,
    ClinicServiceCreateSerializer,
    ClinicServiceSerializer,
    CommunityPostSerializer,
)


@require_GET
def home(request):
    return JsonResponse({
        "success": True,
        "message": "Welcome to public_hive!",
    })


# =========================================================
# CLINIC INFORMATION SUBMISSION
# =========================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def add_clinic(request):
    """
    Submit clinic information and a verification document.
    The clinic remains pending until an administrator reviews it.
    """

    clinic_name = request.data.get("clinic_name", "").strip()
    clinic_desc = request.data.get("clinic_desc", "").strip()
    clinic_address = request.data.get("clinic_address", "").strip()
    clinic_contact_info = request.data.get(
        "clinic_contact_info", ""
    ).strip()

    proof_file = request.FILES.get("proof_document")

    # Validate required information.
    if not all([
        clinic_name,
        clinic_desc,
        clinic_address,
        clinic_contact_info,
    ]):
        return Response(
            {
                "success": False,
                "message": "Please complete all clinic information fields.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(clinic_name) > 255:
        return Response(
            {
                "success": False,
                "message": "Clinic name must not exceed 255 characters.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(clinic_contact_info) > 20:
        return Response(
            {
                "success": False,
                "message": "Contact information must not exceed 20 characters.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Require a verification document.
    if not proof_file:
        return Response(
            {
                "success": False,
                "message": "A clinic verification document is required.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    allowed_extensions = {".jpg", ".jpeg", ".png", ".webp", ".pdf"}
    allowed_content_types = {
        "image/jpeg",
        "image/png",
        "image/webp",
        "application/pdf",
    }

    extension = os.path.splitext(proof_file.name)[1].lower()

    if (
        extension not in allowed_extensions
        or proof_file.content_type not in allowed_content_types
    ):
        return Response(
            {
                "success": False,
                "message": "Upload a JPG, PNG, WEBP, or PDF file.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if proof_file.size > 10 * 1024 * 1024:
        return Response(
            {
                "success": False,
                "message": "The proof document must not exceed 10 MB.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Get the profile of the logged-in user.
    try:
        user_profile = request.user.userprofile
    except UserProfile.DoesNotExist:
        return Response(
            {
                "success": False,
                "message": "Your account does not have a user profile.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    uploaded_bucket = None
    uploaded_path = None
    supabase = None

    try:
        supabase = create_client(
            settings.SUPABASE_URL,
            settings.SUPABASE_SERVICE_ROLE_KEY,
        )

        # Save the clinic and proof record together.
        with transaction.atomic():
            uploaded_bucket, uploaded_path = _upload_proof_file(
                supabase,
                user_profile,
                proof_file,
            )

            clinic = Clinic.objects.create(
                clinic_name=clinic_name,
                clinic_desc=clinic_desc,
                clinic_address=clinic_address,
                clinic_contact_info=clinic_contact_info,
                clinic_status="pending",
                user_profile=user_profile,
            )

            proof = Proof.objects.create(
                proof_name=proof_file.name,
                proof_document=f"{uploaded_bucket}/{uploaded_path}",
                proof_is_signup=False,
                up_id=user_profile,
            )

        # Notify administrators after the clinic is saved.
        try:
            admins = get_all_admins()

            for admin in admins:
                try:
                    create_notification(
                        notif_type=Notification.NotifType.CLINIC_REGISTRATION,
                        recipient=admin,
                        message=(
                            "New clinic listing submitted for review: "
                            f"{clinic.clinic_name}."
                        ),
                        actor=None,
                        obj=clinic,
                    )
                except Exception as notification_error:
                    print(
                        "Clinic notification failed:",
                        notification_error,
                    )

        except Exception as admin_error:
            # Notification problems should not undo the submission.
            print(
                "Could not retrieve administrator accounts:",
                admin_error,
            )

        return Response(
            {
                "success": True,
                "message": (
                    "Clinic information and verification proof were saved. "
                    "Your submission is pending administrator review."
                ),
                "clinic": {
                    "clinic_id": clinic.clinic_id,
                    "clinic_name": clinic.clinic_name,
                    "clinic_desc": clinic.clinic_desc,
                    "clinic_address": clinic.clinic_address,
                    "clinic_contact_info": clinic.clinic_contact_info,
                    "clinic_status": clinic.clinic_status,
                    "clinic_created_at": (
                        clinic.clinic_created_at.isoformat()
                    ),
                    "proof_name": proof.proof_name,
                },
            },
            status=status.HTTP_201_CREATED,
        )

    except Exception as error:
        # Clean up the uploaded document if saving fails.
        if uploaded_bucket and uploaded_path and supabase:
            try:
                supabase.storage.from_(uploaded_bucket).remove(
                    [uploaded_path]
                )
            except Exception as cleanup_error:
                print("Uploaded-file cleanup failed:", cleanup_error)

        print("Clinic submission failed:", error)

        return Response(
            {
                "success": False,
                "message": (
                    "We could not save your clinic submission. "
                    "Please try again."
                ),
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


# =========================================================
# CLINIC APPOINTMENTS
# =========================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def clinic_appointments(request):
    if request.method == "GET":
        appointments = ClinicAppointment.objects.all()

        year = request.query_params.get("year")
        month = request.query_params.get("month")
        day = request.query_params.get("day")

        if year not in (None, ""):
            try:
                year = int(year)
            except (TypeError, ValueError):
                return Response(
                    {"success": False, "message": "Year must be a valid number."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if year < 1 or year > 9999:
                return Response(
                    {"success": False, "message": "Year must be between 1 and 9999."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            appointments = appointments.filter(appointment_date__year=year)

        if month not in (None, ""):
            try:
                month = int(month)
            except (TypeError, ValueError):
                return Response(
                    {"success": False, "message": "Month must be a valid number."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if month < 1 or month > 12:
                return Response(
                    {"success": False, "message": "Month must be between 1 and 12."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            appointments = appointments.filter(appointment_date__month=month)

        if day not in (None, ""):
            try:
                day = int(day)
            except (TypeError, ValueError):
                return Response(
                    {"success": False, "message": "Day must be a valid number."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if day < 1 or day > 31:
                return Response(
                    {"success": False, "message": "Day must be between 1 and 31."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            appointments = appointments.filter(appointment_date__day=day)

        serializer = ClinicAppointmentSerializer(
            appointments,
            many=True,
        )

        today = timezone.localdate()

        return Response(
            {
                "success": True,
                "date": today,
                "filters": {
                    "year": year,
                    "month": month,
                    "day": day,
                },
                "appointments": serializer.data,
                "summary": {
                    "today": appointments.filter(
                        appointment_date=today
                    ).count(),
                    "pending": appointments.filter(
                        status=ClinicAppointment.STATUS_SCHEDULED
                    ).count(),
                    "completed": appointments.filter(
                        status=ClinicAppointment.STATUS_COMPLETED
                    ).count(),
                    "cancelled": appointments.filter(
                        status=ClinicAppointment.STATUS_CANCELLED
                    ).count(),
                    "no_show": appointments.filter(
                        status=ClinicAppointment.STATUS_NO_SHOW
                    ).count(),
                },
                "status_options": [
                    {"value": choice[0], "label": choice[1]}
                    for choice in ClinicAppointment.STATUS_CHOICES
                ],
            },
            status=status.HTTP_200_OK,
        )

    serializer = ClinicAppointmentCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    appointment = serializer.save()

    return Response(
        {
            "success": True,
            "message": "Clinic appointment saved successfully.",
            "appointment": ClinicAppointmentSerializer(appointment).data,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def clinic_appointment_detail(request, appointment_id):
    try:
        appointment = ClinicAppointment.objects.get(pk=appointment_id)
    except ClinicAppointment.DoesNotExist:
        return Response(
            {"success": False, "message": "Appointment not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    serializer = ClinicAppointmentCreateSerializer(
        appointment,
        data=request.data,
        partial=True,
    )
    serializer.is_valid(raise_exception=True)
    appointment = serializer.save()

    return Response(
        {
            "success": True,
            "message": "Appointment updated successfully.",
            "appointment": ClinicAppointmentSerializer(appointment).data,
        },
        status=status.HTTP_200_OK,
    )


# =========================================================
# COMMUNITY POSTS
# =========================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def community_posts(request):
    if request.method == "GET":
        posts = CommunityPost.objects.all()
        serializer = CommunityPostSerializer(posts, many=True)

        return Response(
            {"success": True, "posts": serializer.data},
            status=status.HTTP_200_OK,
        )

    serializer = CommunityPostSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    post = serializer.save(
        author=request.user,
        author_name=(
            request.user.get_full_name()
            or getattr(request.user, "username", "")
            or "Community Member"
        ),
    )

    return Response(
        {
            "success": True,
            "message": "Community post published successfully!",
            "post": CommunityPostSerializer(post).data,
        },
        status=status.HTTP_201_CREATED,
    )


# =========================================================
# CLINIC SERVICES
# =========================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def clinic_services(request):
    if request.method == "GET":
        services = ClinicService.objects.filter(
            clinic=request.user
        ).prefetch_related("documents")

        serializer = ClinicServiceSerializer(
            services,
            many=True,
            context={"request": request},
        )

        return Response(
            {"success": True, "services": serializer.data},
            status=status.HTTP_200_OK,
        )

    serializer = ClinicServiceCreateSerializer(
        data={
            **request.data.dict(),
            "documents": request.FILES.getlist("documents"),
        }
    )
    serializer.is_valid(raise_exception=True)

    files = serializer.validated_data.pop("documents")

    with transaction.atomic():
        service = ClinicService.objects.create(
            clinic=request.user,
            title=serializer.validated_data["title"],
            category=serializer.validated_data["category"],
            description=serializer.validated_data["description"],
            status=ClinicService.STATUS_PENDING,
        )

        for uploaded_file in files:
            ClinicServiceDocument.objects.create(
                service=service,
                file=uploaded_file,
                original_name=uploaded_file.name,
            )

    return Response(
        {
            "success": True,
            "message": (
                "Service submitted successfully and is pending "
                "admin approval."
            ),
            "service": ClinicServiceSerializer(
                service,
                context={"request": request},
            ).data,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def admin_clinic_services(request):
    if not request.user.is_staff:
        return Response(
            {
                "success": False,
                "message": "Administrator access is required.",
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    if request.method == "GET":
        services = ClinicService.objects.all().prefetch_related("documents")
        requested_status = request.query_params.get("status")

        if requested_status:
            allowed_statuses = {
                ClinicService.STATUS_PENDING,
                ClinicService.STATUS_APPROVED,
                ClinicService.STATUS_REJECTED,
            }

            if requested_status not in allowed_statuses:
                return Response(
                    {"success": False, "message": "Invalid service status."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            services = services.filter(status=requested_status)

        return Response(
            {
                "success": True,
                "pending_count": ClinicService.objects.filter(
                    status=ClinicService.STATUS_PENDING
                ).count(),
                "services": ClinicServiceSerializer(
                    services,
                    many=True,
                    context={"request": request},
                ).data,
            },
            status=status.HTTP_200_OK,
        )

    service_id = request.data.get("service_id")
    decision = request.data.get("decision", "")
    rejection_reason = request.data.get("rejection_reason", "").strip()

    try:
        service = ClinicService.objects.get(pk=service_id)
    except (ClinicService.DoesNotExist, ValueError, TypeError):
        return Response(
            {"success": False, "message": "Service submission not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if service.status != ClinicService.STATUS_PENDING:
        return Response(
            {
                "success": False,
                "message": "This service has already been reviewed.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if decision == "approve":
        service.status = ClinicService.STATUS_APPROVED
        service.rejection_reason = ""

    elif decision == "reject":
        if not rejection_reason:
            return Response(
                {
                    "success": False,
                    "message": "Please provide a reason for rejection.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        service.status = ClinicService.STATUS_REJECTED
        service.rejection_reason = rejection_reason

    else:
        return Response(
            {
                "success": False,
                "message": "Decision must be approve or reject.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    service.save()

    return Response(
        {
            "success": True,
            "message": "Service review saved successfully.",
            "service": ClinicServiceSerializer(
                service,
                context={"request": request},
            ).data,
        },
        status=status.HTTP_200_OK,
    )
