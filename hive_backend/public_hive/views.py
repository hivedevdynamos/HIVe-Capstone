
import os
import mimetypes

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

from auth_system.models import Clinic, ClinicUpdates, Proof, UserProfile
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


# =========================================================
# HOME
# =========================================================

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
    Submit a clinic registration for administrator review.

    Creates:
    1. A Clinic with its default pending status.
    2. An optional Proof linked to the user's UserProfile.
    3. An initial ClinicUpdates record.

    The clinic becomes active only after administrator approval.
    """

    # 1. Read clinic information.
    clinic_name = str(
        request.data.get("clinic_name", "")
    ).strip()

    clinic_desc = str(
        request.data.get("clinic_desc", "")
    ).strip()

    clinic_address = str(
        request.data.get("clinic_address", "")
    ).strip()

    clinic_contact_info = str(
        request.data.get("clinic_contact_info", "")
    ).strip()

    proof_file = request.FILES.get("proof_document")

    if not all([
        clinic_name,
        clinic_desc,
        clinic_address,
        clinic_contact_info,
    ]):
        return Response(
            {
                "success": False,
                "message": (
                    "Please complete all clinic information fields."
                ),
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(clinic_name) > 255:
        return Response(
            {
                "success": False,
                "message": (
                    "Clinic name must not exceed 255 characters."
                ),
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(clinic_contact_info) > 20:
        return Response(
            {
                "success": False,
                "message": (
                    "Contact information must not exceed 20 characters."
                ),
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # 2. Validate the optional verification document.
    if proof_file:
        allowed_extensions = {
            ".jpg",
            ".jpeg",
            ".png",
            ".webp",
            ".pdf",
        }

        allowed_content_types = {
            "image/jpeg",
            "image/png",
            "image/webp",
            "application/pdf",
        }

        extension = os.path.splitext(proof_file.name)[1].lower()

        content_type = (
            getattr(proof_file, "content_type", None)
            or mimetypes.guess_type(proof_file.name)[0]
            or ""
        )

        if (
            extension not in allowed_extensions
            or content_type not in allowed_content_types
        ):
            return Response(
                {
                    "success": False,
                    "message": (
                        "Upload a JPG, PNG, WEBP, or PDF file."
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if proof_file.size > 10 * 1024 * 1024:
            return Response(
                {
                    "success": False,
                    "message": (
                        "The proof document must not exceed 10 MB."
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

    # 3. Get the authenticated user's profile.
    try:
        user_profile = request.user.userprofile

    except UserProfile.DoesNotExist:
        return Response(
            {
                "success": False,
                "message": (
                    "Your account does not have a user profile."
                ),
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # 4. Prepare Supabase upload cleanup information.
    uploaded_bucket = None
    uploaded_path = None
    supabase = None

    try:
        if proof_file:
            supabase = create_client(
                settings.SUPABASE_URL,
                settings.SUPABASE_SERVICE_ROLE_KEY,
            )

        # 5. Create the clinic records in a database transaction.
        with transaction.atomic():
            proof = None

            if proof_file:
                uploaded_bucket, uploaded_path = _upload_proof_file(
                    supabase,
                    user_profile,
                    proof_file,
                )

                proof = Proof.objects.create(
                    proof_name=proof_file.name,
                    proof_document=(
                        f"{uploaded_bucket}/{uploaded_path}"
                    ),
                    proof_is_signup=False,
                    up_id=user_profile,
                )

            # Keep the model's default clinic status.
            clinic = Clinic.objects.create(
                clinic_name=clinic_name,
                clinic_desc=clinic_desc,
                clinic_address=clinic_address,
                clinic_contact_info=clinic_contact_info,
                user_profile=user_profile,
            )

            # Initial registration update remains pending by default.
            clinic_update = ClinicUpdates.objects.create(
                clinic_id=clinic,
                proof_id=proof,
                update_desc=(
                    "Initial clinic registration submission: "
                    f"{clinic.clinic_name}."
                ),
            )

    except Exception as error:
        # A database rollback cannot undo a Supabase upload.
        if uploaded_bucket and uploaded_path and supabase:
            try:
                supabase.storage.from_(uploaded_bucket).remove(
                    [uploaded_path]
                )
            except Exception as cleanup_error:
                print(
                    "Clinic proof cleanup failed:",
                    cleanup_error,
                )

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

    # 6. Notify administrators after the database commit.
    try:
        admins = get_all_admins()

        for admin in admins:
            try:
                create_notification(
                    notif_type=Notification.NotifType.CLINIC_REGISTRATION,
                    recipient=admin,
                    message=(
                        "New clinic registration submitted for review: "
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
        print(
            "Could not retrieve administrator accounts:",
            admin_error,
        )

    # 7. Return the existing response structure.
    return Response(
        {
            "success": True,
            "message": (
                "Clinic information has been saved successfully. "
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
                "proof_name": (
                    proof.proof_name if proof else None
                ),
            },
        },
        status=status.HTTP_201_CREATED,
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
                    {
                        "success": False,
                        "message": "Year must be a valid number.",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if year < 1 or year > 9999:
                return Response(
                    {
                        "success": False,
                        "message": "Year must be between 1 and 9999.",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            appointments = appointments.filter(
                appointment_date__year=year
            )

        if month not in (None, ""):
            try:
                month = int(month)
            except (TypeError, ValueError):
                return Response(
                    {
                        "success": False,
                        "message": "Month must be a valid number.",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if month < 1 or month > 12:
                return Response(
                    {
                        "success": False,
                        "message": "Month must be between 1 and 12.",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            appointments = appointments.filter(
                appointment_date__month=month
            )

        if day not in (None, ""):
            try:
                day = int(day)
            except (TypeError, ValueError):
                return Response(
                    {
                        "success": False,
                        "message": "Day must be a valid number.",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if day < 1 or day > 31:
                return Response(
                    {
                        "success": False,
                        "message": "Day must be between 1 and 31.",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            appointments = appointments.filter(
                appointment_date__day=day
            )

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
                    {
                        "value": choice[0],
                        "label": choice[1],
                    }
                    for choice in ClinicAppointment.STATUS_CHOICES
                ],
            },
            status=status.HTTP_200_OK,
        )

    serializer = ClinicAppointmentCreateSerializer(
        data=request.data
    )
    serializer.is_valid(raise_exception=True)
    appointment = serializer.save()

    return Response(
        {
            "success": True,
            "message": "Clinic appointment saved successfully.",
            "appointment": ClinicAppointmentSerializer(
                appointment
            ).data,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def clinic_appointment_detail(request, appointment_id):
    try:
        appointment = ClinicAppointment.objects.get(
            pk=appointment_id
        )
    except ClinicAppointment.DoesNotExist:
        return Response(
            {
                "success": False,
                "message": "Appointment not found.",
            },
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
            "appointment": ClinicAppointmentSerializer(
                appointment
            ).data,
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
        serializer = CommunityPostSerializer(
            posts,
            many=True,
        )

        return Response(
            {
                "success": True,
                "posts": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    serializer = CommunityPostSerializer(
        data=request.data
    )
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
    """
    Retrieve or submit services belonging to the authenticated
    clinic account. New services require administrator approval.
    """

    # 1. Verify that the account has a linked user profile.
    try:
        user_profile = request.user.userprofile

    except UserProfile.DoesNotExist:
        return Response(
            {
                "success": False,
                "message": "Your account does not have a user profile.",
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    # 2. Only allow accounts linked to an active clinic.
    approved_clinic_exists = Clinic.objects.filter(
        user_profile=user_profile,
        clinic_status="active",
    ).exists()

    if not approved_clinic_exists:
        return Response(
            {
                "success": False,
                "message": (
                    "Only approved clinics can manage clinic services."
                ),
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    # 3. Retrieve services belonging to the authenticated account.
    if request.method == "GET":
        services = (
            ClinicService.objects
            .filter(clinic=request.user)
            .prefetch_related("documents")
        )

        serializer = ClinicServiceSerializer(
            services,
            many=True,
            context={"request": request},
        )

        return Response(
            {
                "success": True,
                "services": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    # 4. Prepare submitted data and optional uploaded documents.
    payload = request.data.copy()

    if hasattr(payload, "setlist"):
        # Multipart form data.
        payload.setlist(
            "documents",
            request.FILES.getlist("documents"),
        )
    else:
        # JSON request data.
        payload["documents"] = request.FILES.getlist("documents")

    # 5. Validate service data.
    serializer = ClinicServiceCreateSerializer(
        data=payload
    )
    serializer.is_valid(raise_exception=True)

    validated_data = serializer.validated_data.copy()
    files = validated_data.pop("documents", [])

    # 6. Save the service and uploaded documents together.
    with transaction.atomic():
        service = ClinicService.objects.create(
            clinic=request.user,
            title=validated_data["title"],
            category=validated_data["category"],
            description=validated_data["description"],
            status=ClinicService.STATUS_PENDING,
        )

        for uploaded_file in files:
            ClinicServiceDocument.objects.create(
                service=service,
                file=uploaded_file,
                original_name=uploaded_file.name,
            )

    # 7. Return the newly submitted service.
    return Response(
        {
            "success": True,
            "message": (
                "Service submitted successfully and is pending "
                "administrator approval."
            ),
            "service": ClinicServiceSerializer(
                service,
                context={"request": request},
            ).data,
        },
        status=status.HTTP_201_CREATED,
    )


# =========================================================
# ADMINISTRATOR CLINIC SERVICE APPROVAL
# =========================================================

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

    # Retrieve services for administrator review.
    if request.method == "GET":
        services = (
            ClinicService.objects
            .all()
            .prefetch_related("documents")
        )

        requested_status = request.query_params.get("status")

        if requested_status:
            allowed_statuses = {
                ClinicService.STATUS_PENDING,
                ClinicService.STATUS_APPROVED,
                ClinicService.STATUS_REJECTED,
            }

            if requested_status not in allowed_statuses:
                return Response(
                    {
                        "success": False,
                        "message": "Invalid service status.",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            services = services.filter(
                status=requested_status
            )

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

    # Process administrator approval or rejection.
    service_id = request.data.get("service_id")
    decision = request.data.get("decision", "")
    rejection_reason = (
        request.data.get("rejection_reason", "").strip()
    )

    try:
        service = ClinicService.objects.get(
            pk=service_id
        )
    except (
        ClinicService.DoesNotExist,
        ValueError,
        TypeError,
    ):
        return Response(
            {
                "success": False,
                "message": "Service submission not found.",
            },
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


# =========================================================
# CLINIC LIST
# =========================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def clinic_list(request):
    """
    Retrieve registered clinics for the Clinics table.
    Uses the existing Clinic model and database.
    """

    clinics = Clinic.objects.all().order_by(
        "-clinic_created_at"
    )

    search_query = request.query_params.get(
        "search",
        "",
    ).strip()

    if search_query:
        from django.db.models import Q

        clinics = clinics.filter(
            Q(clinic_name__icontains=search_query)
            | Q(clinic_address__icontains=search_query)
            | Q(clinic_status__icontains=search_query)
        )

    clinic_records = []

    for clinic in clinics:
        clinic_records.append({
            "clinic_id": clinic.clinic_id,
            "clinic_name": clinic.clinic_name,
            "clinic_address": clinic.clinic_address,
            "clinic_created_at": (
                clinic.clinic_created_at.isoformat()
                if clinic.clinic_created_at
                else None
            ),
            "clinic_status": clinic.clinic_status,
        })

    return Response(
        {
            "success": True,
            "total_clinics": len(clinic_records),
            "clinics": clinic_records,
        },
        status=status.HTTP_200_OK,
    )
