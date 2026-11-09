
import os
import mimetypes
import uuid
from rest_framework.parsers import FormParser, MultiPartParser, JSONParser

from django.conf import settings
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.http import require_GET
from django.db.models import Q, F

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
from submission.services import escalate_if_threshold 

from django.shortcuts import get_object_or_404

from .models import (
    ClinicAppointment,
    ClinicService,
    ClinicServiceDocument,
    CommunityPost,
    CommunityComment,
    CommunityReaction,
    CommunityCommentReaction,
    CommunityPostReport,
    CommunityPostMedia,
    OfficialPost,
)

from .serializers import (
    ClinicAppointmentCreateSerializer,
    ClinicAppointmentSerializer,
    ClinicServiceCreateSerializer,
    ClinicServiceSerializer,
    CommunityPostSerializer,
    CommunityCommentSerializer,
    CommunityReactionSerializer,
    CommunityPostReportSerializer,
    OfficialPostSerializer,
)

from rest_framework.permissions import IsAuthenticated, AllowAny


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
    """Submit a new clinic registration for administrator review."""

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

    if proof_file:
        allowed_extensions = {
            ".jpg", ".jpeg", ".png", ".webp", ".pdf",
        }

        allowed_content_types = {
            "image/jpeg",
            "image/png",
            "image/webp",
            "application/pdf",
        }

        extension = os.path.splitext(
            proof_file.name
        )[1].lower()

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
        if proof_file:
            supabase = create_client(
                settings.SUPABASE_URL,
                settings.SUPABASE_SERVICE_ROLE_KEY,
            )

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
                    proof_document=f"{uploaded_bucket}/{uploaded_path}",
                    proof_is_signup=False,
                    up_id=user_profile,
                )

            clinic = Clinic.objects.create(
                clinic_name=clinic_name,
                clinic_desc=clinic_desc,
                clinic_address=clinic_address,
                clinic_contact_info=clinic_contact_info,
                user_profile=user_profile,
            )

            ClinicUpdates.objects.create(
                clinic_id=clinic,
                proof_id=proof,
                update_desc=(
                    "Initial clinic registration submission: "
                    f"{clinic.clinic_name}."
                ),
            )

    except Exception as error:
        if uploaded_bucket and uploaded_path and supabase:
            try:
                supabase.storage.from_(uploaded_bucket).remove(
                    [uploaded_path]
                )
            except Exception as cleanup_error:
                print("Clinic proof cleanup failed:", cleanup_error)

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
                "proof_name": proof.proof_name if proof else None,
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

COMMUNITY_MEDIA_BUCKET = "images"
MAX_POST_MEDIA   = 4
MAX_IMAGE_SIZE   = 10 * 1024 * 1024
MAX_VIDEO_SIZE   = 50 * 1024 * 1024

IMAGE_TYPES = {
    "image/jpeg": {".jpg", ".jpeg"},
    "image/png":  {".png"},
    "image/webp": {".webp"},
}
VIDEO_TYPES = {
    "video/mp4":       {".mp4", ".m4v"},
    "video/webm":      {".webm"},
    "video/quicktime": {".mov"},
}


def _file_content_type(uploaded_file):
    return (
        getattr(uploaded_file, "content_type", None)
        or mimetypes.guess_type(uploaded_file.name)[0]
        or ""
    )


def _validate_post_media(files):
    """Returns an error message, or None when every file is acceptable."""
    if len(files) > MAX_POST_MEDIA:
        return f"You can attach up to {MAX_POST_MEDIA} photos or videos per post."

    for uploaded_file in files:
        content_type = _file_content_type(uploaded_file)
        extension    = os.path.splitext(uploaded_file.name)[1].lower()

        if extension in IMAGE_TYPES.get(content_type, set()):
            limit, label = MAX_IMAGE_SIZE, "image"
        elif extension in VIDEO_TYPES.get(content_type, set()):
            limit, label = MAX_VIDEO_SIZE, "video"
        else:
            return "Only JPG, PNG, WebP, MP4, WebM, or MOV files are allowed."

        if uploaded_file.size > limit:
            return f"Each {label} must be {limit // (1024 * 1024)} MB or smaller."

    return None


def _upload_post_media(supabase, post, files):
    """
    Uploads each file to Supabase and saves its public link.
    If anything fails, the files already uploaded are removed and the
    error is re-raised so the caller can roll the post back.
    """
    bucket        = supabase.storage.from_(COMMUNITY_MEDIA_BUCKET)
    uploaded_paths = []

    try:
        rows = []
        for uploaded_file in files:
            extension = os.path.splitext(uploaded_file.name)[1].lower()
            path = f"user_{post.author_id}/community_posts/{post.pk}/{uuid.uuid4().hex}{extension}"

            bucket.upload(
                path,
                uploaded_file.read(),
                {"content-type": _file_content_type(uploaded_file)},
            )
            uploaded_paths.append(path)

            rows.append(
                CommunityPostMedia(
                    post=post,
                    media_link=bucket.get_public_url(path),
                )
            )

        CommunityPostMedia.objects.bulk_create(rows)

    except Exception:
        if uploaded_paths:
            try:
                bucket.remove(uploaded_paths)
            except Exception as cleanup_error:
                print("Community media cleanup failed:", cleanup_error)
        raise




@api_view(["GET", "POST"])
@permission_classes([AllowAny])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def community_posts(request):

    # GET: Anyone can view community posts.
    if request.method == "GET":
        posts = (
            CommunityPost.objects
            .filter(
                deleted_at__isnull=True,
                archived_at__isnull=True,
            )
            .prefetch_related("media_items", "reactions")
            .order_by("-created_at")
        )

        serializer = CommunityPostSerializer(
            posts,
            many=True,
            context={"request": request},
        )

        return Response(
            {
                "success": True,
                "posts": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    # POST: Only authenticated users can create posts.
    if not request.user or not request.user.is_authenticated:
        return Response(
            {
                "success": False,
                "message": "Please log in to create a community post.",
            },
            status=status.HTTP_401_UNAUTHORIZED,
        )

    files = request.FILES.getlist("media")

    media_error = _validate_post_media(files)
    if media_error:
        return Response(
            {"success": False, "message": media_error},
            status=status.HTTP_400_BAD_REQUEST,
        )

    serializer = CommunityPostSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    try:
        with transaction.atomic():
            post = serializer.save(
                author=request.user,
                author_name=(
                    request.user.get_full_name()
                    or getattr(request.user, "username", "")
                    or "Community Member"
                ),
            )

            if files:
                supabase = create_client(
                    settings.SUPABASE_URL,
                    settings.SUPABASE_SERVICE_ROLE_KEY,
                )
                _upload_post_media(supabase, post, files)

    except Exception as error:
        print("Community post creation failed:", error)
        return Response(
            {
                "success": False,
                "message": "We could not publish your post. Please try again.",
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    post = (
        CommunityPost.objects
        .prefetch_related("media_items", "reactions")
        .get(pk=post.pk)
    )

    return Response(
        {
            "success": True,
            "message": "Community post published successfully!",
            "post": CommunityPostSerializer(
                post,
                context={"request": request},
            ).data,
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

    Notifications:
        POST: Notify administrators of a new service submission.
    """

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

    # Only active, approved clinics can manage services.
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

    # Retrieve the current clinic account's services.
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

    # Prepare the submitted data and uploaded documents.
    payload = request.data.copy()

    if hasattr(payload, "setlist"):
        payload.setlist(
            "documents",
            request.FILES.getlist("documents"),
        )
    else:
        payload["documents"] = request.FILES.getlist("documents")

    serializer = ClinicServiceCreateSerializer(data=payload)
    serializer.is_valid(raise_exception=True)

    validated_data = serializer.validated_data.copy()
    files = validated_data.pop("documents", [])

   
    # Save the service and upload documents to Supabase.
    uploaded_paths = []

    try:
            supabase = create_client(
                settings.SUPABASE_URL,
                settings.SUPABASE_SERVICE_ROLE_KEY,
            )

            with transaction.atomic():
                service = ClinicService.objects.create(
                    clinic=request.user,
                    title=validated_data["title"],
                    category=validated_data["category"],
                    description=validated_data["description"],
                    status=ClinicService.STATUS_PENDING,
                )

                for uploaded_file in files:
                    original_name = uploaded_file.name

                    # Prevent documents with identical names from overwriting
                    # each other in Supabase Storage.
                    uploaded_file.name = (
                        f"service_{service.pk}_{uuid.uuid4().hex}_"
                        f"{original_name}"
                    )

                    try:
                        # Use the required Supabase bucket and folder.
                        bucket = "clinic_documents"
                        storage_path = (
                            f"clinic_documents/{uploaded_file.name}"
                        )

                        content_type = (
                            getattr(uploaded_file, "content_type", None)
                            or "application/octet-stream"
                        )

                        uploaded_file.seek(0)
                        file_bytes = uploaded_file.read()

                        # Upload the actual file to Supabase Storage.
                        supabase.storage.from_(bucket).upload(
                            storage_path,
                            file_bytes,
                            {
                                "upsert": "true",
                                "content-type": content_type,
                            },
                        )

                        uploaded_paths.append((bucket, storage_path))

                    finally:
                        uploaded_file.name = original_name

                    proof = Proof.objects.create(
                        proof_name=original_name,
                        proof_document=f"{bucket}/{storage_path}",
                        proof_is_signup=False,
                        up_id=user_profile,
                    )

                    ClinicServiceDocument.objects.create(
                        service=service,
                        proof=proof,
                        file="",
                        original_name=original_name,
                    )

    except Exception as error:
            # Remove files already uploaded if the database operation fails.
            for bucket, storage_path in uploaded_paths:
                try:
                    supabase.storage.from_(bucket).remove([storage_path])
                except Exception as cleanup_error:
                    print("Supabase cleanup failed:", cleanup_error)

            print("Clinic service document upload failed:", error)

            return Response(
                {
                    "success": False,
                    "message": "Unable to save the clinic service documents.",
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

    # Notify administrators after the service has been saved.
    try:
        admins = get_all_admins()

        for admin in admins:
            try:
                create_notification(
                    notif_type=(
                        Notification.NotifType.CLINIC_SERVICE_SUBMITTED
                    ),
                    recipient=admin,
                    message=(
                        f"New clinic service submitted for review: "
                        f"{service.title}."
                    ),
                    actor=user_profile,
                    obj=service,
                )
            except Exception as notification_error:
                print(
                    "Clinic service admin notification failed:",
                    notification_error,
                )

    except Exception as admin_error:
        print(
            "Could not retrieve administrators for clinic service "
            "notification:",
            admin_error,
        )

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
    """
    GET:
        Retrieve clinic services for administrator review.

    PATCH:
        Approve or reject a pending service and notify its clinic.
    """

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

    # Read the administrator's decision.
    service_id = request.data.get("service_id")

    decision = str(
        request.data.get("decision", "")
    ).strip().lower()

    rejection_reason = str(
        request.data.get("rejection_reason", "")
    ).strip()

    try:
        service = ClinicService.objects.get(pk=service_id)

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

    # Prevent a service from being reviewed twice.
    if service.status != ClinicService.STATUS_PENDING:
        return Response(
            {
                "success": False,
                "message": "This service has already been reviewed.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Validate and save the decision.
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

    # Find the clinic's UserProfile.
    try:
        clinic_profile = service.clinic.userprofile
    except UserProfile.DoesNotExist:
        clinic_profile = None
    except AttributeError:
        clinic_profile = None

    # Use the administrator's profile as the notification actor
    # when the administrator has a UserProfile.
    try:
        admin_profile = request.user.userprofile
    except UserProfile.DoesNotExist:
        admin_profile = None
    except AttributeError:
        admin_profile = None

    # Notify the clinic of the review result.
    if clinic_profile is not None:
        try:
            if decision == "approve":
                notification_type = (
                    Notification.NotifType.CLINIC_SERVICE_APPROVED
                )

                notification_message = (
                    f"Your clinic service '{service.title}' "
                    "has been approved by the administrator."
                )

            else:
                notification_type = (
                    Notification.NotifType.CLINIC_SERVICE_REJECTED
                )

                notification_message = (
                    f"Your clinic service '{service.title}' "
                    "was rejected. Reason: {rejection_reason}"
                )

            create_notification(
                notif_type=notification_type,
                recipient=clinic_profile,
                message=notification_message,
                actor=admin_profile,
                obj=service,
            )

        except Exception as notification_error:
            print(
                "Clinic service review notification failed:",
                notification_error,
            )

    else:
        print(
            "Clinic service review notification was not created: "
            f"no UserProfile found for clinic user {service.clinic_id}."
        )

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
    """Retrieve registered clinics for the Clinics table."""

    clinics = Clinic.objects.all().order_by("-clinic_created_at")

    search_query = request.query_params.get("search", "").strip()

    if search_query:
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
            "clinic_contact_info": clinic.clinic_contact_info,
            "clinic_address": clinic.clinic_address,
            "clinic_desc": clinic.clinic_desc,
            "clinic_created_at": (
                clinic.clinic_created_at.isoformat()
                if clinic.clinic_created_at
                else None
            ),
            "clinic_status": clinic.clinic_status,
            "has_pending_updates": clinic.has_pending_updates(),
        })

    return Response(
        {
            "success": True,
            "total_clinics": len(clinic_records),
            "clinics": clinic_records,
        },
        status=status.HTTP_200_OK,
    )


# =========================================================
# UPDATE EXISTING CLINIC INFORMATION
# =========================================================

@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def update_clinic_information(request, clinic_id):
    """
    Update an existing clinic without creating a duplicate.

    Editable fields:
        clinic_name
        clinic_contact_info
        clinic_address
        clinic_desc
    """

    try:
        clinic = Clinic.objects.get(clinic_id=clinic_id)
    except Clinic.DoesNotExist:
        return Response(
            {
                "success": False,
                "message": "Clinic not found.",
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    if not request.user.is_staff:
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

        if clinic.user_profile_id != user_profile.pk:
            return Response(
                {
                    "success": False,
                    "message": "You do not have permission to edit this clinic.",
                },
                status=status.HTTP_403_FORBIDDEN,
            )

    if clinic.clinic_status in {"disabled", "deactivated"}:
        return Response(
            {
                "success": False,
                "message": (
                    "This clinic cannot be edited while it is "
                    "disabled or deactivated."
                ),
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    allowed_fields = {
        "clinic_name",
        "clinic_contact_info",
        "clinic_address",
        "clinic_desc",
    }

    submitted_fields = set(request.data.keys())

    if not submitted_fields:
        return Response(
            {
                "success": False,
                "message": "Please provide clinic information to update.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    unexpected_fields = submitted_fields - allowed_fields

    if unexpected_fields:
        return Response(
            {
                "success": False,
                "message": (
                    "Only clinic name, contact information, address, "
                    "and description can be updated."
                ),
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    for field in allowed_fields:
        if field not in request.data:
            continue

        value = request.data.get(field)

        if value is None:
            value = ""

        value = str(value).strip()

        if field == "clinic_name":
            if not value:
                return Response(
                    {
                        "success": False,
                        "message": "Clinic name is required.",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if len(value) > 255:
                return Response(
                    {
                        "success": False,
                        "message": "Clinic name must not exceed 255 characters.",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

        if field == "clinic_contact_info" and len(value) > 20:
            return Response(
                {
                    "success": False,
                    "message": (
                        "Contact information must not exceed 20 characters."
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if field == "clinic_name":
            setattr(clinic, field, value)
        else:
            setattr(clinic, field, value or None)

    clinic.save()

    return Response(
        {
            "success": True,
            "message": "Clinic information updated successfully.",
            "clinic": {
                "clinic_id": clinic.clinic_id,
                "clinic_name": clinic.clinic_name,
                "clinic_contact_info": clinic.clinic_contact_info,
                "clinic_address": clinic.clinic_address,
                "clinic_desc": clinic.clinic_desc,
                "clinic_status": clinic.clinic_status,
            },
        },
        status=status.HTTP_200_OK,
    )


# =========================================================
# CLINIC UPDATE SERIALIZATION HELPER
# =========================================================

def _clinic_update_data(update):
    """Convert a ClinicUpdates record into JSON-friendly data."""

    proof = update.proof_id
    reviewer = update.reviewed_by

    reviewed_by_name = None

    if reviewer:
        reviewed_by_name = (
            reviewer.get_full_name() or reviewer.username
        )

    return {
        "update_id": update.update_id,
        "clinic_id": update.clinic_id_id,
        "clinic_name": update.clinic_id.clinic_name,
        "update_desc": update.update_desc,
        "update_status": update.update_status,
        "update_created_at": (
            update.update_created_at.isoformat()
            if update.update_created_at
            else None
        ),
        "update_reviewed_at": (
            update.update_reviewed_at.isoformat()
            if update.update_reviewed_at
            else None
        ),
        "reviewed_by": reviewed_by_name,
        "proof_id": proof.proof_id if proof else None,
        "proof_name": proof.proof_name if proof else None,
        "proof_document": str(proof.proof_document) if proof else None,
    }
# =========================================================
# CLINIC UPDATES
# =========================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def clinic_updates(request):
    """
    GET:
        /public_hive/clinic-updates/?clinic_id=1

    POST:
        Submit a new update for a clinic owned by the current user.

    Required POST fields:
        clinic_id
        update_desc

    Optional POST field:
        proof_document
    """

    clinic_id = request.query_params.get("clinic_id")

    if request.method == "POST":
        clinic_id = request.data.get("clinic_id")

    if not clinic_id:
        return Response(
            {
                "success": False,
                "message": "Please select a clinic.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        clinic_id = int(clinic_id)
    except (TypeError, ValueError):
        return Response(
            {
                "success": False,
                "message": "Invalid clinic ID.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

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

    clinic = Clinic.objects.filter(
        clinic_id=clinic_id,
        user_profile=user_profile,
    ).first()

    if clinic is None:
        return Response(
            {
                "success": False,
                "message": "You do not have permission to manage this clinic.",
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    if request.method == "GET":
        updates = (
            ClinicUpdates.objects
            .filter(clinic_id=clinic)
            .select_related(
                "clinic_id",
                "proof_id",
                "reviewed_by",
            )
            .order_by("-update_created_at")
        )

        return Response(
            {
                "success": True,
                "clinic_id": clinic.clinic_id,
                "clinic_name": clinic.clinic_name,
                "updates": [
                    _clinic_update_data(update)
                    for update in updates
                ],
            },
            status=status.HTTP_200_OK,
        )

    if clinic.clinic_status in {"disabled", "deactivated"}:
        return Response(
            {
                "success": False,
                "message": (
                    "This clinic cannot submit updates while it is "
                    "disabled or deactivated."
                ),
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    update_desc = str(
        request.data.get("update_desc", "")
    ).strip()

    if not update_desc:
        return Response(
            {
                "success": False,
                "message": "Please enter an update description.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    proof_file = request.FILES.get("proof_document")

    if proof_file:
        allowed_extensions = {
            ".jpg", ".jpeg", ".png", ".webp", ".pdf",
        }

        allowed_content_types = {
            "image/jpeg",
            "image/png",
            "image/webp",
            "application/pdf",
        }

        extension = os.path.splitext(
            proof_file.name
        )[1].lower()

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

    uploaded_bucket = None
    uploaded_path = None
    supabase = None

    try:
        with transaction.atomic():
            proof = None

            if proof_file:
                supabase = create_client(
                    settings.SUPABASE_URL,
                    settings.SUPABASE_SERVICE_ROLE_KEY,
                )

                uploaded_bucket, uploaded_path = _upload_proof_file(
                    supabase,
                    user_profile,
                    proof_file,
                )

                proof = Proof.objects.create(
                    proof_name=proof_file.name,
                    proof_document=f"{uploaded_bucket}/{uploaded_path}",
                    proof_is_signup=False,
                    up_id=user_profile,
                )

            update = ClinicUpdates.objects.create(
                clinic_id=clinic,
                proof_id=proof,
                update_desc=update_desc,
            )

    except Exception as error:
        if uploaded_bucket and uploaded_path and supabase:
            try:
                supabase.storage.from_(uploaded_bucket).remove(
                    [uploaded_path]
                )
            except Exception as cleanup_error:
                print("Update proof cleanup failed:", cleanup_error)

        print("Clinic update submission failed:", error)

        return Response(
            {
                "success": False,
                "message": (
                    "Could not submit the clinic update. "
                    "Please try again."
                ),
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    return Response(
        {
            "success": True,
            "message": (
                "Clinic update submitted for administrator review."
            ),
            "update": _clinic_update_data(update),
        },
        status=status.HTTP_201_CREATED,
    )
# =========================================================
# ADMINISTRATOR CLINIC UPDATE APPROVAL
# =========================================================

@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def admin_clinic_updates(request):
    """
    GET:
        Retrieve clinic updates for administrator review.

    PATCH:
        Approve or reject a pending clinic update.

    PATCH fields:
        update_id
        decision: approve or reject
    """

    if not request.user.is_staff:
        return Response(
            {
                "success": False,
                "message": "Administrator access is required.",
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    if request.method == "GET":
        updates = (
            ClinicUpdates.objects
            .select_related(
                "clinic_id",
                "proof_id",
                "reviewed_by",
            )
            .order_by("-update_created_at")
        )

        requested_status = request.query_params.get("status")

        if requested_status:
            allowed_statuses = {
                "pending",
                "approved",
                "rejected",
            }

            if requested_status not in allowed_statuses:
                return Response(
                    {
                        "success": False,
                        "message": "Invalid update status.",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            updates = updates.filter(update_status=requested_status)

        return Response(
            {
                "success": True,
                "pending_count": ClinicUpdates.objects.filter(
                    update_status="pending"
                ).count(),
                "updates": [
                    _clinic_update_data(update)
                    for update in updates
                ],
            },
            status=status.HTTP_200_OK,
        )

    update_id = request.data.get("update_id")

    decision = str(
        request.data.get("decision", "")
    ).strip().lower()

    try:
        update_id = int(update_id)

        update = (
            ClinicUpdates.objects
            .select_related("clinic_id")
            .get(pk=update_id)
        )

    except (
        ClinicUpdates.DoesNotExist,
        TypeError,
        ValueError,
    ):
        return Response(
            {
                "success": False,
                "message": "Clinic update not found.",
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    if update.update_status != "pending":
        return Response(
            {
                "success": False,
                "message": "This clinic update has already been reviewed.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if decision not in {"approve", "reject"}:
        return Response(
            {
                "success": False,
                "message": "Decision must be approve or reject.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    with transaction.atomic():
        if decision == "approve":
            update.approve()
            message = "Clinic update approved successfully."
        else:
            update.reject()
            message = "Clinic update rejected successfully."

        update.reviewed_by = request.user
        update.save(update_fields=["reviewed_by"])

    update.refresh_from_db()

    return Response(
        {
            "success": True,
            "message": message,
            "update": _clinic_update_data(update),
        },
        status=status.HTTP_200_OK,
    )

# ============================================================
# COMMUNITY POST COMMENTS
# ============================================================

@api_view(["GET", "POST"])
@permission_classes([AllowAny])
def community_post_comments(request, post_id):
    post = get_object_or_404(
        CommunityPost,
        id=post_id,
        deleted_at__isnull=True,
        archived_at__isnull=True,
    )

    if request.method == "GET":
        comments = (
            CommunityComment.objects
            .filter(
                post=post,
                deleted_at__isnull=True,
                archived_at__isnull=True,
                parent_comment__isnull=True,
            )
            .select_related("author")
            .prefetch_related(
                "reactions",
                "replies",
                "replies__reactions",
            )
            .order_by("created_at")
        )

        serializer = CommunityCommentSerializer(
            comments,
            many=True,
            context={"request": request},
        )

        return Response(
            {
                "success": True,
                "comments": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    serializer = CommunityCommentSerializer(
        data=request.data,
        context={"request": request},
    )
    serializer.is_valid(raise_exception=True)

    parent_comment = serializer.validated_data.get(
        "parent_comment"
    )

    if parent_comment:
        if (
            parent_comment.post_id != post.id
            or parent_comment.deleted_at is not None
            or parent_comment.archived_at is not None
        ):
            return Response(
                {
                    "success": False,
                    "message": (
                        "The parent comment is invalid or "
                        "belongs to another post."
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

    comment = serializer.save(
        post=post,
        author=(
            request.user
            if request.user.is_authenticated
            else None
        ),
    )

    saved_serializer = CommunityCommentSerializer(
        comment,
        context={"request": request},
    )

    return Response(
        {
            "success": True,
            "message": (
                "Reply saved successfully."
                if comment.parent_comment_id
                else "Comment saved successfully."
            ),
            "comment": saved_serializer.data,
        },
        status=status.HTTP_201_CREATED,
    )
    
    
# ============================================================
# COMMUNITY POST REACTIONS
# ============================================================

@api_view(["GET", "POST", "DELETE"])
@permission_classes([IsAuthenticated])
def community_post_reactions(request, post_id):
    post = get_object_or_404(
        CommunityPost,
        id=post_id,
        deleted_at__isnull=True,
    )

    if request.method == "GET":
        reactions = CommunityReaction.objects.filter(post=post)

        return Response(
            {
                "post_id": post.id,
                "reaction_count": reactions.count(),
                "user_reacted": reactions.filter(
                    user=request.user
                ).exists(),
                "reactions": CommunityReactionSerializer(
                    reactions,
                    many=True,
                ).data,
            },
            status=status.HTTP_200_OK,
        )

    if request.method == "POST":
        reaction_type = request.data.get("reaction_type", "like")

        if reaction_type != "like":
            return Response(
                {
                    "detail": (
                        "Invalid reaction type. "
                        "Only 'like' is supported."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        reaction, created = CommunityReaction.objects.get_or_create(
            post=post,
            user=request.user,
            defaults={"reaction_type": reaction_type},
        )

        # Toggle an existing like off when the user likes again.
        if not created:
            reaction.delete()

            return Response(
                {
                    "message": "Reaction removed.",
                    "post_id": post.id,
                    "reaction_count": CommunityReaction.objects.filter(
                        post=post
                    ).count(),
                    "user_reacted": False,
                },
                status=status.HTTP_200_OK,
            )

        return Response(
            {
                "message": "Post liked successfully.",
                "post_id": post.id,
                "reaction_count": CommunityReaction.objects.filter(
                    post=post
                ).count(),
                "user_reacted": True,
            },
            status=status.HTTP_201_CREATED,
        )

    # DELETE
    CommunityReaction.objects.filter(
        post=post,
        user=request.user,
    ).delete()

    return Response(
        {
            "message": "Reaction removed.",
            "post_id": post.id,
            "reaction_count": CommunityReaction.objects.filter(
                post=post
            ).count(),
            "user_reacted": False,
        },
        status=status.HTTP_200_OK,
    )

@api_view(["POST", "DELETE"])
@permission_classes([IsAuthenticated])
def community_comment_reactions(request, comment_id):
    comment = get_object_or_404(
        CommunityComment,
        id=comment_id,
        deleted_at__isnull=True,
        archived_at__isnull=True,
        post__deleted_at__isnull=True,
        post__archived_at__isnull=True,
    )

    if request.method == "POST":
        reaction, created = (
            CommunityCommentReaction.objects.get_or_create(
                comment=comment,
                user=request.user,
            )
        )

        # Clicking Like a second time removes the existing like.
        if not created:
            reaction.delete()

            return Response(
                {
                    "success": True,
                    "message": "Comment like removed.",
                    "comment_id": comment.id,
                    "likes_count": comment.reactions.count(),
                    "user_liked": False,
                },
                status=status.HTTP_200_OK,
            )

        return Response(
            {
                "success": True,
                "message": "Comment liked successfully.",
                "comment_id": comment.id,
                "likes_count": comment.reactions.count(),
                "user_liked": True,
            },
            status=status.HTTP_201_CREATED,
        )

    CommunityCommentReaction.objects.filter(
        comment=comment,
        user=request.user,
    ).delete()

    return Response(
        {
            "success": True,
            "message": "Comment like removed.",
            "comment_id": comment.id,
            "likes_count": comment.reactions.count(),
            "user_liked": False,
        },
        status=status.HTTP_200_OK,
    )

# ============================================================
# COMMUNITY POST REPORTS
# ============================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def community_post_reports(request, post_id):
    post = get_object_or_404(
        CommunityPost,
        id=post_id,
        deleted_at__isnull=True,
        archived_at__isnull=True,
    )

    existing_report = CommunityPostReport.objects.filter(
        post=post,
        reported_by=request.user,
    ).first()

    if existing_report:
        return Response(
            {
                "success": False,
                "message": "You have already reported this post.",
                "report_id": existing_report.id,
            },
            status=status.HTTP_409_CONFLICT,
        )

    serializer = CommunityPostReportSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    with transaction.atomic():
        # Recheck within the transaction to reduce duplicate reports.
        existing_report = CommunityPostReport.objects.filter(
            post=post,
            reported_by=request.user,
        ).first()

        if existing_report:
            return Response(
                {
                    "success": False,
                    "message": "You have already reported this post.",
                    "report_id": existing_report.id,
                },
                status=status.HTTP_409_CONFLICT,
            )

        report = serializer.save(
            post=post,
            reported_by=request.user,
        )

        CommunityPost.objects.filter(
            pk=post.pk
        ).update(
            flagged_count=F("flagged_count") + 1
        )

    post.refresh_from_db()

    # Hand off to the admin Submissions queue once the flag threshold is reached.
    try:
        escalate_if_threshold(
            "post",
            post,
            actor=getattr(request.user, "userprofile", None),
        )
    except Exception as error:
        print("Flag escalation failed:", error)

    return Response(
        {
            "success": True,
            "message": "Post reported successfully.",
            "report": CommunityPostReportSerializer(report).data,
            "flagged_count": post.flagged_count,
        },
        status=status.HTTP_201_CREATED,
    )


# =========================================================
# ADMIN: COMMUNITY FLAGGED CONTENT
# =========================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def admin_community_reports(request):
    """
    Retrieve community post reports for the admin Submissions page.
    """

    # Allow administrators/staff only.
    if not request.user.is_staff and not request.user.is_superuser:
        return Response(
            {
                "success": False,
                "message": "You are not authorized to view community reports.",
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    reports = (
        CommunityPostReport.objects
        .select_related("post", "reported_by", "reviewed_by")
        .order_by("-created_at")
    )

    report_data = []

    for report in reports:
        post = report.post

        report_data.append({
            "id": report.id,
            "type": "flagged_content",
            "content_type": "Community Post",
            "post_id": post.id,
            "post_title": getattr(post, "title", ""),
            "post_content": getattr(post, "content", ""),
            "reason": report.reason,
            "details": report.details,
            "status": report.status,
            "submitted_by": (
                getattr(report.reported_by, "username", "")
                or str(report.reported_by_id)
            ),
            "submitted_at": report.created_at,
            "completed_at": report.reviewed_at,
            "reviewed_by": (
                getattr(report.reviewed_by, "username", None)
                if report.reviewed_by else None
            ),
        })

    return Response(
        {
            "success": True,
            "reports": report_data,
            "total": len(report_data),
            "pending": sum(
                1 for report in report_data
                if report["status"] == "pending"
            ),
        },
        status=status.HTTP_200_OK,
    )
    
# =========================================================
# ADMIN: UPDATE COMMUNITY REPORT STATUS
# =========================================================
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def update_admin_community_report_status(request, report_id):
    if not request.user.is_staff and not request.user.is_superuser:
        return Response(
            {
                "success": False,
                "message": "You are not authorized to update community reports.",
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    report = get_object_or_404(CommunityPostReport, id=report_id)

    new_status = request.data.get("status")
    allowed_statuses = {
        CommunityPostReport.STATUS_PENDING,
        CommunityPostReport.STATUS_REVIEWED,
        CommunityPostReport.STATUS_DISMISSED,
    }

    if new_status not in allowed_statuses:
        return Response(
            {
                "success": False,
                "message": "Invalid report status.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    report.status = new_status

    if new_status == CommunityPostReport.STATUS_PENDING:
        report.reviewed_by = None
        report.reviewed_at = None
    else:
        report.reviewed_by = request.user
        report.reviewed_at = timezone.now()

    report.save(
        update_fields=[
            "status",
            "reviewed_by",
            "reviewed_at",
        ]
    )

    return Response(
        {
            "success": True,
            "message": "Community report status updated successfully.",
            "report": {
                "id": report.id,
                "status": report.status,
                "reviewed_at": report.reviewed_at,
                "reviewed_by": (
                    report.reviewed_by.username
                    if report.reviewed_by
                    else None
                ),
            },
        },
        status=status.HTTP_200_OK,
    )
    


# =========================================================
# OFFICIAL HIV EDUCATIONAL POSTS
# =========================================================

@api_view(["GET"])
@permission_classes([AllowAny])
def official_posts(request):
    posts = (
        OfficialPost.objects
        .filter(
            offpost_status__iexact="published",
            offpost_deleted_at__isnull=True,
        )
        .prefetch_related("lines")
        .order_by("offpost_section_key", "offpost_id")
    )

    serializer = OfficialPostSerializer(posts, many=True)

    return Response(
        {
            "success": True,
            "count": posts.count(),
            "posts": serializer.data,
        },
        status=status.HTTP_200_OK,
    )