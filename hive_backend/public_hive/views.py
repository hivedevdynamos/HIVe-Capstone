import os
import base64
import mimetypes
import uuid
from email.mime.image import MIMEImage
from pathlib import Path
from rest_framework.parsers import FormParser, MultiPartParser, JSONParser
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny

import logging

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.http import require_GET
from django.db.models import Q, F

from django.utils.dateparse import parse_date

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

from datetime import datetime
from django.utils.dateparse import parse_time

from django.shortcuts import get_object_or_404

from .models import (
    ClinicAppointment,
    ClinicService,
    ClinicServiceDocument,
    Schedule,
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

    clinic_name = str(request.data.get("clinic_name", "")).strip()
    clinic_desc = str(request.data.get("clinic_desc", "")).strip()
    clinic_address = str(request.data.get("clinic_address", "")).strip()
    clinic_contact_info = str(
        request.data.get("clinic_contact_info", "")
    ).strip()

    # Registration accepts 2 required documents and 1 optional document.
    proof_files = request.FILES.getlist("proof_documents")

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

    if len(proof_files) < 2:
        return Response(
            {
                "success": False,
                "message": "Please upload at least 2 clinic verification documents.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(proof_files) > 3:
        return Response(
            {
                "success": False,
                "message": "You can upload a maximum of 3 clinic verification documents.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    allowed_extensions = {
        ".jpg", ".jpeg", ".png", ".webp", ".pdf",
    }

    allowed_content_types = {
        "image/jpeg",
        "image/png",
        "image/webp",
        "application/pdf",
    }

    max_file_size = 10 * 1024 * 1024

    # Validate every document before uploading anything.
    for index, proof_file in enumerate(proof_files, start=1):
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
                        f"Document {index}: Upload a JPG, PNG, WEBP, or PDF file."
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if proof_file.size > max_file_size:
            return Response(
                {
                    "success": False,
                    "message": (
                        f"Document {index} must not exceed 10 MB."
                    ),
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

    supabase = None
    uploaded_files = []

    try:
        supabase = create_client(
            settings.SUPABASE_URL,
            settings.SUPABASE_SERVICE_ROLE_KEY,
        )

        with transaction.atomic():
            saved_proofs = []

            # Upload and create one Proof record for each document.
            for proof_file in proof_files:
                uploaded_bucket, uploaded_path = _upload_proof_file(
                    supabase,
                    user_profile,
                    proof_file,
                )

                # Track immediately so failed database operations can
                # clean up every successfully uploaded storage object.
                uploaded_files.append(
                    (uploaded_bucket, uploaded_path)
                )

                proof = Proof.objects.create(
                    proof_name=proof_file.name,
                    proof_document=(
                        f"{uploaded_bucket}/{uploaded_path}"
                    ),
                    proof_is_signup=False,
                    up_id=user_profile,
                )

                saved_proofs.append(proof)

            # The first proof remains in the existing proof_id field.
            primary_proof = saved_proofs[0]

            # Store the additional Proof IDs in the existing JSONField.
            additional_proof_ids = [
                proof.proof_id
                for proof in saved_proofs[1:]
            ]

            clinic = Clinic.objects.create(
                clinic_name=clinic_name,
                clinic_desc=clinic_desc,
                clinic_address=clinic_address,
                clinic_contact_info=clinic_contact_info,
                user_profile=user_profile,
            )

            # One registration request for all submitted documents.
            ClinicUpdates.objects.create(
                clinic_id=clinic,
                proof_id=primary_proof,
                proposed_data={
                    "additional_proof_ids": additional_proof_ids,
                },
                update_desc=(
                    "Initial clinic registration submission: "
                    f"{clinic.clinic_name}."
                ),
            )

    except Exception as error:
        # Remove every file uploaded during this failed submission.
        if supabase:
            for uploaded_bucket, uploaded_path in uploaded_files:
                try:
                    supabase.storage.from_(
                        uploaded_bucket
                    ).remove([uploaded_path])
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

    # Keep the existing administrator notification behavior.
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
                "proof_name": primary_proof.proof_name,
                "proof_names": [
                    proof.proof_name for proof in saved_proofs
                ],
            },
        },
        status=status.HTTP_201_CREATED,
    )



# =========================================================
# CLINIC APPOINTMENTS
# =========================================================
def _send_appointment_confirmation_email(
    appointment,
    recipient_email,
    clinic_name="HIVe Clinic",
):
    if not recipient_email:
        return

    from html import escape
    from datetime import datetime

    # =========================================================
    # FORMAT APPOINTMENT DATE
    # =========================================================

    try:
        appointment_date = appointment.appointment_date

        if hasattr(appointment_date, "strftime"):
            formatted_date = appointment_date.strftime("%B %d, %Y")
        else:
            formatted_date = datetime.strptime(
                str(appointment_date)[:10],
                "%Y-%m-%d",
            ).strftime("%B %d, %Y")

    except (ValueError, TypeError, AttributeError):
        formatted_date = str(appointment.appointment_date)

    # =========================================================
    # FORMAT APPOINTMENT TIME
    # =========================================================

    try:
        appointment_time = appointment.appointment_time

        if hasattr(appointment_time, "strftime"):
            formatted_time = appointment_time.strftime("%I:%M %p").lstrip("0")
        else:
            formatted_time = datetime.strptime(
                str(appointment_time)[:5],
                "%H:%M",
            ).strftime("%I:%M %p").lstrip("0")

    except (ValueError, TypeError, AttributeError):
        formatted_time = str(appointment.appointment_time)

    # =========================================================
    # EMAIL DETAILS
    # =========================================================

    patient_name = appointment.patient_name or "Patient"
    service_name = appointment.service or "General Consultation"
    status_label = appointment.get_status_display()

    safe_patient_name = escape(str(patient_name))
    safe_clinic_name = escape(str(clinic_name))
    safe_service_name = escape(str(service_name))
    safe_date = escape(str(formatted_date))
    safe_time = escape(str(formatted_time))
    safe_status = escape(str(status_label))

    subject = "Appointment Booking Confirmation"

    # =========================================================
    # PLAIN TEXT EMAIL
    # =========================================================

    email_body = f"""
    Dear {patient_name},

    Thank you for booking your appointment!

    Your appointment has been successfully scheduled.

    APPOINTMENT DETAILS

    Clinic: {clinic_name}
    Service: {service_name}
    Date: {formatted_date}
    Time: {formatted_time}
    Booking Status: {status_label}

    Please arrive on time for your scheduled appointment.

    If you need to make changes to your appointment,
    please contact your clinic directly.

    Thank you for choosing HIVe.

    This is an automated confirmation email.
    Please do not reply directly to this message.
    """

    # =========================================================
    # HIVe LOGO
    # =========================================================

    logo_html = """
    <img
        src="cid:hive_logo"
        alt="HIVe"
        width="150"
        style="
            display:block;
            width:150px;
            max-width:100%;
            height:auto;
            margin:0 auto;
            border:0;
        "
    />
    """

    # =========================================================
    # HTML EMAIL DESIGN
    # =========================================================

    logo_html = """
    <img
        src="cid:hive_logo"
        alt="HIVe"
        width="150"
        style="
            display:block;
            width:150px;
            max-width:100%;
            height:auto;
            margin:0 auto;
            border:0;
        "
    />
    """

    html_body = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Appointment Confirmation</title>
    </head>

    <body style="
        margin:0;
        padding:0;
        background-color:#FFF5F3;
        font-family:Arial,Helvetica,sans-serif;
        color:#1A1A1A;
    ">

        <table
            role="presentation"
            width="100%"
            cellpadding="0"
            cellspacing="0"
            border="0"
            style="
                width:100%;
                background-color:#FFF5F3;
                padding:30px 12px;
            "
        >
            <tr>
                <td align="center">

                    <!-- MAIN EMAIL CARD -->

                    <table
                        role="presentation"
                        width="600"
                        cellpadding="0"
                        cellspacing="0"
                        border="0"
                        style="
                            width:100%;
                            max-width:600px;
                            background-color:#FFFFFF;
                            border-radius:20px;
                            overflow:hidden;
                            border:1px solid #F0D7D0;
                        "
                    >

                        <!-- HEADER -->

                        <tr>
                            <td
                                align="center"
                                style="
                                    padding:30px 24px;
                                    background-color:#481706;
                                    background-image:linear-gradient(
                                        135deg,
                                        #481706,
                                        #7A2D14,
                                        #B2200F
                                    );
                                "
                            >
                                {logo_html}

                                <p style="
                                    margin:12px 0 0;
                                    color:#FFE4E1;
                                    font-size:12px;
                                    letter-spacing:2px;
                                    font-weight:bold;
                                ">
                                    HEALTH INFORMATION &amp; EDUCATION
                                </p>
                            </td>
                        </tr>

                        <!-- CONFIRMATION SECTION -->

                        <tr>
                            <td
                                align="center"
                                style="
                                    padding:35px 28px 25px;
                                "
                            >

                                <!-- SUCCESS ICON -->

                                <div style="
                                    width:64px;
                                    height:64px;
                                    line-height:64px;
                                    margin:0 auto 18px;
                                    border-radius:50%;
                                    background-color:#E8F7EE;
                                    color:#16803D;
                                    font-size:34px;
                                    font-weight:bold;
                                    text-align:center;
                                ">
                                    &#10003;
                                </div>

                                <h1 style="
                                    margin:0;
                                    font-size:26px;
                                    line-height:1.3;
                                    font-weight:800;
                                    color:#481706;
                                ">
                                    Appointment Confirmed!
                                </h1>

                                <p style="
                                    margin:14px 0 0;
                                    font-size:15px;
                                    line-height:1.8;
                                    color:#5F2609;
                                ">
                                    Dear <strong>{safe_patient_name}</strong>,
                                </p>

                                <p style="
                                    margin:8px 0 0;
                                    font-size:15px;
                                    line-height:1.8;
                                    color:#666666;
                                ">
                                    Thank you for booking an appointment.
                                    Your appointment has been successfully scheduled.
                                </p>

                            </td>
                        </tr>

                        <!-- APPOINTMENT DETAILS -->

                        <tr>
                            <td style="
                                padding:0 28px 28px;
                            ">

                                <table
                                    role="presentation"
                                    width="100%"
                                    cellpadding="0"
                                    cellspacing="0"
                                    border="0"
                                    style="
                                        width:100%;
                                        background-color:#FFF5F3;
                                        border:1px solid #F0D7D0;
                                        border-radius:16px;
                                    "
                                >

                                    <!-- CARD TITLE -->

                                    <tr>
                                        <td style="
                                            padding:20px 20px 14px;
                                        ">
                                            <p style="
                                                margin:0;
                                                font-size:12px;
                                                font-weight:bold;
                                                letter-spacing:1.5px;
                                                color:#B22222;
                                            ">
                                                APPOINTMENT DETAILS
                                            </p>
                                        </td>
                                    </tr>

                                    <!-- CLINIC -->

                                    <tr>
                                        <td style="
                                            padding:12px 20px;
                                            border-top:1px solid #F0D7D0;
                                        ">
                                            <p style="
                                                margin:0 0 5px;
                                                font-size:12px;
                                                color:#888888;
                                            ">
                                                Clinic
                                            </p>

                                            <p style="
                                                margin:0;
                                                font-size:15px;
                                                font-weight:bold;
                                                color:#481706;
                                            ">
                                                {safe_clinic_name}
                                            </p>
                                        </td>
                                    </tr>

                                    <!-- SERVICE -->

                                    <tr>
                                        <td style="
                                            padding:12px 20px;
                                            border-top:1px solid #F0D7D0;
                                        ">
                                            <p style="
                                                margin:0 0 5px;
                                                font-size:12px;
                                                color:#888888;
                                            ">
                                                Service
                                            </p>

                                            <p style="
                                                margin:0;
                                                font-size:15px;
                                                font-weight:bold;
                                                color:#481706;
                                            ">
                                                {safe_service_name}
                                            </p>
                                        </td>
                                    </tr>

                                    <!-- DATE -->

                                    <tr>
                                        <td style="
                                            padding:12px 20px;
                                            border-top:1px solid #F0D7D0;
                                        ">
                                            <p style="
                                                margin:0 0 5px;
                                                font-size:12px;
                                                color:#888888;
                                            ">
                                                Appointment Date
                                            </p>

                                            <p style="
                                                margin:0;
                                                font-size:15px;
                                                font-weight:bold;
                                                color:#481706;
                                            ">
                                                {safe_date}
                                            </p>
                                        </td>
                                    </tr>

                                    <!-- TIME -->

                                    <tr>
                                        <td style="
                                            padding:12px 20px;
                                            border-top:1px solid #F0D7D0;
                                        ">
                                            <p style="
                                                margin:0 0 5px;
                                                font-size:12px;
                                                color:#888888;
                                            ">
                                                Appointment Time
                                            </p>

                                            <p style="
                                                margin:0;
                                                font-size:20px;
                                                font-weight:800;
                                                color:#B22222;
                                            ">
                                                {safe_time}
                                            </p>
                                        </td>
                                    </tr>

                                    <!-- STATUS -->

                                    <tr>
                                        <td style="
                                            padding:12px 20px 20px;
                                            border-top:1px solid #F0D7D0;
                                        ">
                                            <p style="
                                                margin:0 0 8px;
                                                font-size:12px;
                                                color:#888888;
                                            ">
                                                Booking Status
                                            </p>

                                            <span style="
                                                display:inline-block;
                                                padding:7px 14px;
                                                background-color:#E8F7EE;
                                                color:#16803D;
                                                border:1px solid #B7E4C7;
                                                border-radius:30px;
                                                font-size:12px;
                                                font-weight:bold;
                                            ">
                                                {safe_status}
                                            </span>
                                        </td>
                                    </tr>

                                </table>

                            </td>
                        </tr>

                        <!-- REMINDER -->

                        <tr>
                            <td style="
                                padding:0 28px 28px;
                            ">

                                <table
                                    role="presentation"
                                    width="100%"
                                    cellpadding="0"
                                    cellspacing="0"
                                    border="0"
                                    style="
                                        background-color:#FFFFFF;
                                        border-left:4px solid #B22222;
                                    "
                                >
                                    <tr>
                                        <td style="
                                            padding:12px 16px;
                                        ">
                                            <p style="
                                                margin:0;
                                                font-size:14px;
                                                line-height:1.8;
                                                color:#5F2609;
                                            ">
                                                <strong>Reminder:</strong>
                                                Please arrive on time for your
                                                scheduled appointment.
                                                If you need to make changes,
                                                contact your clinic directly.
                                            </p>
                                        </td>
                                    </tr>
                                </table>

                            </td>
                        </tr>

                        <!-- THANK YOU -->

                        <tr>
                            <td
                                align="center"
                                style="
                                    padding:0 28px 30px;
                                "
                            >
                                <p style="
                                    margin:0;
                                    font-size:16px;
                                    font-weight:bold;
                                    line-height:1.8;
                                    color:#0B7A3D;
                                ">
                                    Thank you for choosing HIVe!
                                </p>

                                <p style="
                                    margin:8px 0 0;
                                    font-size:13px;
                                    line-height:1.7;
                                    color:#888888;
                                ">
                                    Your health and well-being matter.
                                </p>
                            </td>
                        </tr>

                        <!-- FOOTER -->

                        <tr>
                            <td
                                align="center"
                                style="
                                    padding:22px 24px;
                                    background-color:#481706;
                                "
                            >
                                <p style="
                                    margin:0;
                                    font-size:12px;
                                    line-height:1.7;
                                    color:#FFE4E1;
                                ">
                                    This is an automated appointment confirmation email.
                                </p>

                                <p style="
                                    margin:8px 0 0;
                                    font-size:11px;
                                    color:#E8C6B8;
                                ">
                                    Please do not reply directly to this email.
                                </p>

                                <p style="
                                    margin:12px 0 0;
                                    font-size:12px;
                                    font-weight:bold;
                                    color:#FFFFFF;
                                ">
                                    HIVe | Health Information &amp; Education
                                </p>
                            </td>
                        </tr>

                    </table>

                </td>
            </tr>
        </table>

    </body>
    </html>
    """

    # =========================================================
    # SEND EMAIL
    # =========================================================

    email = EmailMultiAlternatives(
        subject=subject,
        body=email_body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[recipient_email],
    )

    email.attach_alternative(html_body, "text/html")


    # =========================================================
    # ATTACH HIVe LOGO INLINE
    # =========================================================

    logo_path = (
        Path(__file__).resolve().parents[2]
        / "hive_frontend"
        / "src"
        / "assets"
        / "new_logo.png"
    )

    if logo_path.exists():

        with open(logo_path, "rb") as logo_file:
            logo_image = MIMEImage(
                logo_file.read(),
                _subtype="png",
            )

        logo_image.add_header(
            "Content-ID",
            "<hive_logo>",
        )

        logo_image.add_header(
            "Content-Disposition",
            "inline",
            filename="new_logo.png",
        )

        email.attach(logo_image)

    else:
        print(f"HIVe logo not found: {logo_path}")


    # =========================================================
    # SEND
    # =========================================================

    email.send(fail_silently=False)


@api_view(["POST"])
@permission_classes([AllowAny])
def book_appointment(request):
    """Public appointment booking endpoint used by the clinic directory."""
    payload = request.data or {}

    clinic_id = payload.get("clinic_id")
    service_id = payload.get("service_id")
    patient_name = str(payload.get("patient_name", "") or "").strip()
    appointment_date = payload.get("appointment_date")
    appointment_time = payload.get("appointment_time")
    notes = str(
        payload.get("notes", "") or payload.get("message", "") or ""
    ).strip()

    if not clinic_id or not service_id:
        return Response(
            {"success": False, "message": "Clinic and service are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not patient_name or not appointment_date or not appointment_time:
        return Response(
            {
                "success": False,
                "message": "Patient name, date, and time are required.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        clinic = Clinic.objects.select_related(
            "user_profile",
            "user_profile__user_id",
        ).get(clinic_id=clinic_id)
    except (Clinic.DoesNotExist, ValueError, TypeError):
        return Response(
            {"success": False, "message": "Clinic not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if clinic.clinic_status != "active":
        return Response(
            {
                "success": False,
                "message": "This clinic is not currently available for appointments.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        service = ClinicService.objects.get(pk=service_id)
    except (ClinicService.DoesNotExist, ValueError, TypeError):
        return Response(
            {"success": False, "message": "Service not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if service.status != ClinicService.STATUS_APPROVED:
        return Response(
            {
                "success": False,
                "message": "This service is not currently available.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not clinic.user_profile:
        return Response(
            {
                "success": False,
                "message": "This clinic has no associated account.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Verify that the service belongs to this exact Clinic record,
    # not merely to the same clinic account.
    if not clinic_owns_service(clinic, service):
        return Response(
            {
                "success": False,
                "message": "This service does not belong to the selected clinic.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    email_value = (
        str(payload.get("patient_email") or payload.get("email") or "").strip()
        or (getattr(request.user, "email", "") or "").strip()
    )

    # Save the exact selected clinic and service.
    appointment = ClinicAppointment.objects.create(
        patient_name=patient_name,
        appointment_date=appointment_date,
        appointment_time=appointment_time,
        service=service.title,
        clinic=clinic,
        clinic_service=service,
        status=ClinicAppointment.STATUS_SCHEDULED,
    )

    # Notify the clinic account about the new appointment.
    try:
        create_notification(
            notif_type=Notification.NotifType.APPOINTMENT_BOOKED,
            recipient=clinic.user_profile,
            message=(
                f"New appointment booked by {patient_name} "
                f"for {service.title} on {appointment_date} "
                f"at {appointment_time}."
            ),
            actor=None,
            obj=appointment,
        )
    except Exception as exc:
        logging.getLogger(__name__).exception(
            "Could not create clinic appointment notification "
            "for appointment %s: %s",
            appointment.pk,
            exc,
        )

    # Preserve the existing patient email confirmation.
    try:
        clinic_name = clinic.clinic_name or "HIVe Clinic"

        if email_value:
            _send_appointment_confirmation_email(
                appointment,
                email_value,
                clinic_name,
            )
    except Exception as exc:
        logging.getLogger(__name__).warning(
            "Could not send public appointment confirmation email "
            "for appointment %s: %s",
            appointment.pk,
            exc,
        )

    return Response(
        {
            "success": True,
            "message": "Appointment booked successfully.",
            "appointment": ClinicAppointmentSerializer(appointment).data,
            "reference": f"HIV-{appointment.pk}",
            "status": appointment.status,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def community_book_appointment(request):
    """
    Save an appointment made by a signed-in Community member.
    The appointment is linked to the member, clinic, and service.
    """
    payload = request.data or {}

    # Confirm that the signed-in account is an active Community member.
    try:
        profile = request.user.userprofile
    except UserProfile.DoesNotExist:
        return Response(
            {
                "success": False,
                "message": "Community account profile not found.",
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    if not profile.is_community() or profile.user_status != "active":
        return Response(
            {
                "success": False,
                "message": "Only active Community members can book appointments.",
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    clinic_id = payload.get("clinic_id")
    service_id = payload.get("service_id")
    patient_name = str(payload.get("patient_name") or "").strip()
    email_value = str(
        payload.get("patient_email")
        or payload.get("email")
        or getattr(request.user, "email", "")
        or ""
    ).strip()
    appointment_date = parse_date(
        str(payload.get("appointment_date") or "")
    )
    appointment_time = str(payload.get("appointment_time") or "").strip()

    if not clinic_id or not service_id:
        return Response(
            {
                "success": False,
                "message": "Clinic and service are required.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not patient_name or not appointment_date or not appointment_time:
        return Response(
            {
                "success": False,
                "message": "Patient name, valid date, and time are required.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not email_value:
        return Response(
            {
                "success": False,
                "message": "An email address is required for the appointment.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        clinic = Clinic.objects.select_related(
            "user_profile",
            "user_profile__user_id",
        ).get(
            clinic_id=clinic_id,
            clinic_status="active",
        )
    except (Clinic.DoesNotExist, ValueError, TypeError):
        return Response(
            {
                "success": False,
                "message": "Active clinic not found.",
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    try:
        service = ClinicService.objects.get(pk=service_id)
    except (ClinicService.DoesNotExist, ValueError, TypeError):
        return Response(
            {
                "success": False,
                "message": "Service not found.",
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    if service.status != ClinicService.STATUS_APPROVED:
        return Response(
            {
                "success": False,
                "message": "This service is not currently available.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not clinic.user_profile:
        return Response(
            {
                "success": False,
                "message": "This clinic has no associated account.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Verify that the service belongs to this exact Clinic record.
    if not clinic_owns_service(clinic, service):
        return Response(
            {
                "success": False,
                "message": "This service does not belong to the selected clinic.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Save the appointment and all account/clinic/service relationships.
    appointment = ClinicAppointment.objects.create(
        patient_name=patient_name,
        patient_email=email_value,
        patient_profile=profile,
        clinic=clinic,
        clinic_service=service,
        appointment_date=appointment_date,
        appointment_time=appointment_time,
        service=service.title,
        status=ClinicAppointment.STATUS_SCHEDULED,
    )

    # Notify the clinic account.
    try:
        create_notification(
            notif_type=Notification.NotifType.APPOINTMENT_BOOKED,
            recipient=clinic.user_profile,
            message=(
                f"New appointment booked by {patient_name} "
                f"for {service.title} on {appointment_date} "
                f"at {appointment_time}."
            ),
            actor=None,
            obj=appointment,
        )
    except Exception as exc:
        logging.getLogger(__name__).exception(
            "Could not create Community appointment notification "
            "for appointment %s: %s",
            appointment.pk,
            exc,
        )

    # Send the appointment confirmation to the supplied email.
    try:
        _send_appointment_confirmation_email(
            appointment,
            email_value,
            clinic.clinic_name or "HIVe Clinic",
        )
    except Exception as exc:
        logging.getLogger(__name__).warning(
            "Could not send Community appointment confirmation "
            "for appointment %s: %s",
            appointment.pk,
            exc,
        )

    return Response(
        {
            "success": True,
            "message": "Appointment booked successfully.",
            "appointment": ClinicAppointmentSerializer(appointment).data,
            "reference": f"HIV-{appointment.pk}",
            "status": appointment.status,
        },
        status=status.HTTP_201_CREATED,
    )




@api_view(["GET"])
@permission_classes([IsAuthenticated])
def my_appointments(request):
    """
    Return appointment history belonging only to the signed-in
    Community member.
    """
    try:
        profile = request.user.userprofile
    except UserProfile.DoesNotExist:
        return Response(
            {
                "success": False,
                "message": "Community account profile not found.",
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    if not profile.is_community() or profile.user_status != "active":
        return Response(
            {
                "success": False,
                "message": "Only active Community members can view this history.",
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    appointments = (
        ClinicAppointment.objects
        .filter(patient_profile=profile)
        .select_related("clinic", "clinic_service")
        .order_by("-appointment_date", "-appointment_time", "-created_at")
    )

    appointment_history = []

    for appointment in appointments:
        clinic = appointment.clinic

        appointment_history.append(
            {
                "id": appointment.pk,
                "ref": f"HIV-{appointment.pk}",
                "reference": f"HIV-{appointment.pk}",
                "patient_name": appointment.patient_name,
                "appointment_date": (
                    appointment.appointment_date.isoformat()
                    if appointment.appointment_date else ""
                ),
                "appointment_time": str(appointment.appointment_time or ""),
                "service": appointment.service,
                "service_name": (
                    appointment.clinic_service.title
                    if appointment.clinic_service
                    else appointment.service
                ),
                "status": appointment.status,
                "status_label": appointment.get_status_display(),
                "created_at": (
                    appointment.created_at.isoformat()
                    if appointment.created_at else None
                ),
                "clinic_id": appointment.clinic_id,
                "clinic_name": (
                    clinic.clinic_name if clinic else "Clinic"
                ),
                "clinic_address": (
                    clinic.clinic_address or "" if clinic else ""
                ),
                "service_id": appointment.clinic_service_id,
            }
        )

    return Response(
        {
            "success": True,
            "appointments": appointment_history,
        },
        status=status.HTTP_200_OK,
    )
    
    
@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def clinic_appointments(request):

    # =========================================================
    # GET: LOAD ONLY APPOINTMENTS BELONGING TO THIS CLINIC
    # =========================================================
    if request.method == "GET":

        if request.user.is_staff or request.user.is_superuser:
            appointments = ClinicAppointment.objects.all()
        else:
            try:
                user_profile = request.user.userprofile

                owned_clinics = Clinic.objects.filter(
                    user_profile=user_profile
                )

                appointments = ClinicAppointment.objects.filter(
                    clinic__in=owned_clinics
                )

            except UserProfile.DoesNotExist:
                appointments = ClinicAppointment.objects.none()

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

    # =========================================================
    # POST: CREATE APPOINTMENT FOR AN OWNED CLINIC AND SERVICE
    # =========================================================
    try:
        user_profile = request.user.userprofile
    except UserProfile.DoesNotExist:
        return Response(
            {
                "success": False,
                "message": "Your account does not have a registered clinic profile.",
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    try:
        clinic_id = int(request.data.get("clinic_id"))
        service_id = int(request.data.get("service_id"))
    except (TypeError, ValueError):
        return Response(
            {
                "success": False,
                "message": "A valid clinic and service are required.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    clinic = Clinic.objects.filter(
        pk=clinic_id,
        user_profile=user_profile,
        clinic_status="active",
    ).first()

    if not clinic:
        return Response(
            {
                "success": False,
                "message": "Clinic not found or you do not have access to it.",
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    service = get_clinic_service_queryset(clinic).filter(
        pk=service_id,
        status=ClinicService.STATUS_APPROVED,
    ).first()

    if not service or not clinic_owns_service(clinic, service):
        return Response(
            {
                "success": False,
                "message": "This service does not belong to your clinic or is not approved.",
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    booking_data = request.data.copy()
    booking_data["service"] = service.title
    booking_data["status"] = ClinicAppointment.STATUS_SCHEDULED

    serializer = ClinicAppointmentCreateSerializer(
        data=booking_data
    )
    serializer.is_valid(raise_exception=True)

    appointment = serializer.save(
        clinic=clinic,
        clinic_service=service,
    )

    # =========================================================
    # SEND CONFIRMATION EMAIL
    # =========================================================
    try:
        recipient_email = (
            getattr(request.user, "email", "") or ""
        ).strip()

        if recipient_email:
            _send_appointment_confirmation_email(
                appointment,
                recipient_email,
                clinic.clinic_name or "HIVe Clinic",
            )

    except Exception as exc:
        logging.getLogger(__name__).warning(
            "Could not send appointment confirmation email for appointment %s: %s",
            appointment.pk,
            exc,
        )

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


@api_view(["PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def clinic_appointment_detail(request, appointment_id):

    # =========================================================
    # GET ONLY APPOINTMENTS OWNED BY THIS CLINIC ACCOUNT
    # =========================================================
    if request.user.is_staff or request.user.is_superuser:
        owned_appointments = ClinicAppointment.objects.all()
    else:
        try:
            user_profile = request.user.userprofile

            owned_clinics = Clinic.objects.filter(
                user_profile=user_profile
            )

            owned_appointments = ClinicAppointment.objects.filter(
                clinic__in=owned_clinics
            )

        except UserProfile.DoesNotExist:
            owned_appointments = ClinicAppointment.objects.none()

    appointment = owned_appointments.filter(
        pk=appointment_id
    ).first()

    if not appointment:
        return Response(
            {
                "success": False,
                "message": "Appointment not found.",
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    # =========================================================
    # DELETE
    # =========================================================
    if request.method == "DELETE":
        appointment.delete()

        return Response(
            {
                "success": True,
                "message": "Appointment deleted successfully.",
            },
            status=status.HTTP_200_OK,
        )

    # =========================================================
    # UPDATE
    # Do not allow changing the appointment's clinic or service.
    # =========================================================
    update_data = request.data.copy()
    update_data.pop("service", None)

    serializer = ClinicAppointmentCreateSerializer(
        appointment,
        data=update_data,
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


@api_view(["PATCH", "DELETE"])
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

    # DELETE APPOINTMENT
    if request.method == "DELETE":
        appointment.delete()

        return Response(
            {
                "success": True,
                "message": "Appointment deleted successfully.",
            },
            status=status.HTTP_200_OK,
        )

    # UPDATE APPOINTMENT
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
# A post is hidden once this many different accounts have reported it.
# Keep this the same as REPORT_LIMIT in the community page (frontend).
COMMUNITY_REPORT_LIMIT = 2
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
                # Hidden from the feed, but kept in the database for admins.
                flagged_count__lt=COMMUNITY_REPORT_LIMIT,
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

    member_profile = get_active_community_profile(request.user)

    if member_profile is None:
        return Response(
            {
                "success": False,
                "message": (
                    "Only active Community members can post. "
                    "Please join the community first."
                ),
            },
            status=status.HTTP_403_FORBIDDEN,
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

    is_anonymous = serializer.validated_data.get("is_anonymous", True)
    typed_name = serializer.validated_data.get("author_name", "").strip()

    # Not anonymous  -> use the name the member typed.
    # Anonymous      -> keep the account name privately for moderators;
    #                   the API only shows "Anonymous" publicly.
    stored_name = (
        typed_name
        if not is_anonymous
        else (
            request.user.get_full_name()
            or getattr(request.user, "username", "")
            or "Community Member"
        )
    )

    try:
        with transaction.atomic():
            post = serializer.save(
                author=request.user,
                author_name=stored_name,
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

    actor = member_profile
    public_name = "Someone" if post.is_anonymous else post.author_name

    for recipient in get_active_community_profiles():
        if actor and recipient.pk == actor.pk:
            continue

        create_notification(
            notif_type=Notification.NotifType.COMMUNITY_POST_CREATED,
            recipient=recipient,
            message=f"{public_name} published a new community post.",
            actor=actor,
            obj=post,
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
# CLINIC-SPECIFIC SERVICE OWNERSHIP
# =========================================================

def get_clinic_service_queryset(clinic):
    """
    Return only services mapped to this exact Clinic record.

    ClinicService.clinic remains linked to the Django User.
    ClinicUpdates identifies which Clinic owns each service.
    """
    service_ids = ClinicUpdates.objects.filter(
        clinic_id=clinic,
        request_type="service",
    ).values_list("service_id", flat=True)

    return (
        ClinicService.objects
        .filter(
            pk__in=service_ids,
            clinic=clinic.user_profile.user_id,
        )
        .distinct()
    )


def clinic_owns_service(clinic, service):
    """
    Verify that a service belongs to the selected Clinic record
    and its associated Django User account.
    """
    if not clinic or not clinic.user_profile:
        return False

    if not clinic.user_profile.user_id:
        return False

    if service.clinic_id != clinic.user_profile.user_id_id:
        return False

    return ClinicUpdates.objects.filter(
        clinic_id=clinic,
        request_type="service",
        service_id=service.pk,
    ).exists()


# =========================================================
# CLINIC SERVICES
# =========================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def clinic_services(request):
    """
    Retrieve or submit services belonging to one selected Clinic record.

    ClinicService remains linked to the authenticated Django User.
    ClinicUpdates maps each service to its specific Clinic record.
    """

    # ---------------------------------------------------------
    # 1. Get the authenticated account's UserProfile.
    # ---------------------------------------------------------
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

    # ---------------------------------------------------------
    # 2. Require an explicitly selected clinic.
    # ---------------------------------------------------------
    if request.method == "GET":
        clinic_id = request.query_params.get("clinic_id")
    else:
        clinic_id = request.data.get("clinic_id")

    if not clinic_id:
        return Response(
            {
                "success": False,
                "message": "Please select a clinic first.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # ---------------------------------------------------------
    # 3. Verify that this clinic belongs to the logged-in
    #    account and is active.
    # ---------------------------------------------------------
    try:
        clinic = Clinic.objects.get(
            pk=clinic_id,
            user_profile=user_profile,
            clinic_status="active",
        )
    except (Clinic.DoesNotExist, ValueError, TypeError):
        return Response(
            {
                "success": False,
                "message": (
                    "The selected clinic was not found, does not "
                    "belong to your account, or is not active."
                ),
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    # ---------------------------------------------------------
    # GET: Retrieve only services belonging to this clinic.
    # ---------------------------------------------------------
    if request.method == "GET":
        services = (
            get_clinic_service_queryset(clinic)
            .prefetch_related("documents")
            .order_by("-created_at")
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

    # ---------------------------------------------------------
    # POST: Validate the submitted service.
    # ---------------------------------------------------------
    payload = request.data.copy()

    # clinic_id is used for ownership validation above.
    # It is not a ClinicServiceCreateSerializer field.
    payload.pop("clinic_id", None)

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

    uploaded_paths = []
    supabase = None

    try:
        if files:
            supabase = create_client(
                settings.SUPABASE_URL,
                settings.SUPABASE_SERVICE_ROLE_KEY,
            )

        with transaction.atomic():

            # -------------------------------------------------
            # Create the service under the authenticated User.
            # This preserves the existing database relationship.
            # -------------------------------------------------
            service = ClinicService.objects.create(
                clinic=request.user,
                title=validated_data["title"],
                category=validated_data["category"],
                description=validated_data["description"],
                status=ClinicService.STATUS_PENDING,
            )

            # -------------------------------------------------
            # Upload supporting documents to Supabase Storage.
            # -------------------------------------------------
            for uploaded_file in files:
                original_name = uploaded_file.name

                uploaded_file.name = (
                    f"service_{service.pk}_{uuid.uuid4().hex}_"
                    f"{original_name}"
                )

                try:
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

            # -------------------------------------------------
            # Map this service to the exact selected Clinic.
            # This is what separates services between clinics
            # sharing the same account.
            # -------------------------------------------------
            ClinicUpdates.objects.create(
                clinic_id=clinic,
                update_desc=(
                    f"New clinic service submitted: {service.title}"
                ),
                request_type="service",
                service_id=service.pk,
            )

    except Exception as error:

        # Clean up uploaded Supabase files if saving fails.
        if supabase:
            for bucket, storage_path in uploaded_paths:
                try:
                    supabase.storage.from_(bucket).remove(
                        [storage_path]
                    )
                except Exception as cleanup_error:
                    print(
                        "Supabase cleanup failed:",
                        cleanup_error,
                    )

        print("Clinic service submission failed:", error)

        return Response(
            {
                "success": False,
                "message": (
                    "Unable to submit the clinic service. "
                    "Please try again."
                ),
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    # ---------------------------------------------------------
    # Notify administrators after the database transaction.
    # ---------------------------------------------------------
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
            "Could not retrieve administrators:",
            admin_error,
        )

    # ---------------------------------------------------------
    # Return the successfully submitted service.
    # ---------------------------------------------------------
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
                    f"was rejected. Reason: {rejection_reason}"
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
    """
    Retrieve clinics based on the authenticated account.

    Administrators:
        Can view all registered clinics.

    Clinic accounts:
        Can view only clinics linked to their own UserProfile.

    Other authenticated accounts without a profile:
        Receive an empty list rather than other accounts' clinics.
    """

    # ---------------------------------------------------------
    # 1. Determine which clinics the current account can view.
    # ---------------------------------------------------------

    if request.user.is_staff or request.user.is_superuser:
        # Administrators can view all registered clinics.
        clinics = Clinic.objects.all()

    else:
        # Regular accounts can only view their own clinics.
        try:
            user_profile = request.user.userprofile

            clinics = Clinic.objects.filter(
                user_profile=user_profile
            )

        except UserProfile.DoesNotExist:
            clinics = Clinic.objects.none()

    clinics = clinics.order_by("-clinic_created_at")

    # ---------------------------------------------------------
    # 2. Apply optional search.
    # ---------------------------------------------------------

    search_query = request.query_params.get("search", "").strip()

    if search_query:
        clinics = clinics.filter(
            Q(clinic_name__icontains=search_query)
            | Q(clinic_address__icontains=search_query)
            | Q(clinic_status__icontains=search_query)
        )

    # ---------------------------------------------------------
    # 3. Build the response.
    # ---------------------------------------------------------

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
    Submit clinic profile changes for administrator approval.

    Official clinic information remains unchanged until approved.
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

    # Verify clinic ownership.
    if not request.user.is_staff:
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
                status=status.HTTP_403_FORBIDDEN,
            )

        if clinic.user_profile_id != user_profile.pk:
            return Response(
                {
                    "success": False,
                    "message": (
                        "You do not have permission to edit this clinic."
                    ),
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
                "message": (
                    "Please provide clinic information to update."
                ),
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

    # Prevent duplicate pending profile requests.
    pending_request_exists = ClinicUpdates.objects.filter(
        clinic_id=clinic,
        request_type="profile",
        update_status="pending",
    ).exists()

    if pending_request_exists:
        return Response(
            {
                "success": False,
                "message": (
                    "You already have a pending clinic profile change "
                    "request. Please wait for administrator review."
                ),
            },
            status=status.HTTP_409_CONFLICT,
        )

    # Validate and collect proposed changes.
    proposed_data = {}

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
                        "message": (
                            "Clinic name must not exceed 255 characters."
                        ),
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

        proposed_data[field] = value or None

    # Create a pending request instead of changing the official clinic.
    changed_field_labels = {
        "clinic_name": "Clinic Name",
        "clinic_contact_info": "Contact Information",
        "clinic_address": "Address",
        "clinic_desc": "Description",
    }

    requested_changes = [
        changed_field_labels[field]
        for field in proposed_data
    ]

    update_desc = (
        "Clinic profile change request: "
        + ", ".join(requested_changes)
    )

    with transaction.atomic():
        update = ClinicUpdates.objects.create(
            clinic_id=clinic,
            update_desc=update_desc,
            request_type="profile",
            proposed_data=proposed_data,
        )

    return Response(
        {
            "success": True,
            "message": (
                "Clinic profile changes submitted successfully. "
                "Your changes are pending administrator approval."
            ),
            "update": {
                "update_id": update.update_id,
                "request_type": update.request_type,
                "proposed_data": update.proposed_data,
                "update_desc": update.update_desc,
                "update_status": update.update_status,
            },
            "clinic": {
                "clinic_id": clinic.clinic_id,
                "clinic_name": clinic.clinic_name,
                "clinic_contact_info": clinic.clinic_contact_info,
                "clinic_address": clinic.clinic_address,
                "clinic_desc": clinic.clinic_desc,
                "clinic_status": clinic.clinic_status,
            },
        },
        status=status.HTTP_201_CREATED,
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

    service_details = None

    # Retrieve the existing service linked to this request.
    if update.request_type in {"service", "service_edit"} and update.service_id:
        try:
            clinic_user = update.clinic_id.user_profile.user_id

            service = ClinicService.objects.filter(
                pk=update.service_id,
                clinic=clinic_user,
            ).first()

            if service:
                service_details = {
                    "id": service.pk,
                    "title": service.title,
                    "category": service.category,
                    "description": service.description,
                    "status": service.status,
                    "created_at": (
                        service.created_at.isoformat()
                        if service.created_at else None
                    ),
                }

        except (AttributeError, UserProfile.DoesNotExist):
            service_details = None

    # Convert a Proof record into response data.
    def serialize_proof(proof_record):
        return {
            "proof_id": proof_record.proof_id,
            "proof_name": proof_record.proof_name,
            "proof_document": (
                str(proof_record.proof_document)
                if proof_record.proof_document else None
            ),
            "proof_created_at": (
                proof_record.proof_created_at.isoformat()
                if proof_record.proof_created_at else None
            ),
        }

    # Keep the primary proof document first.
    proof_documents = []

    if proof:
        proof_documents.append(serialize_proof(proof))

    proposed_data = update.proposed_data or {}

    additional_proof_ids = proposed_data.get(
        "additional_proof_ids",
        [],
    )

    # Retrieve additional documents belonging to this clinic account.
    if additional_proof_ids:
        additional_proofs = Proof.objects.filter(
            proof_id__in=additional_proof_ids,
            up_id=update.clinic_id.user_profile,
        )

        additional_proofs_by_id = {
            item.proof_id: item
            for item in additional_proofs
        }

        # Preserve the order in which the documents were submitted.
        for proof_id in additional_proof_ids:
            additional_proof = additional_proofs_by_id.get(proof_id)

            if additional_proof:
                proof_documents.append(
                    serialize_proof(additional_proof)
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

        "request_type": update.request_type,
        "proposed_data": proposed_data,
        "service_id": update.service_id,
        "service_details": service_details,

        "reviewed_by": reviewed_by_name,

        # Preserve the existing single-document response fields.
        "proof_id": proof.proof_id if proof else None,
        "proof_name": proof.proof_name if proof else None,
        "proof_document": (
            str(proof.proof_document) if proof else None
        ),
        "proof_created_at": (
            proof.proof_created_at.isoformat()
            if proof and proof.proof_created_at else None
        ),

        # New field containing all attached documents.
        "proof_documents": proof_documents,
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

    # ==========================================
    # GET: Retrieve comments and replies
    # ==========================================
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

    # ==========================================
    # POST: Allow public anonymous comments
    # ==========================================
    # Visitors may comment without an account.
    # Authenticated users may also comment.
    # ==========================================

    is_authenticated = request.user.is_authenticated

    if is_authenticated:
        author = request.user
    else:
        author = None

    # ==========================================
    # POST: Create a comment or reply
    # ==========================================
    serializer = CommunityCommentSerializer(
        data=request.data,
        context={"request": request},
    )

    serializer.is_valid(raise_exception=True)

    parent_comment = serializer.validated_data.get(
        "parent_comment"
    )

    # Validate the parent comment if this is a reply.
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

    # Save the comment or reply.
    comment = serializer.save(
        post=post,
        author=author,
        is_anonymous=True,
    )

    # ==========================================
    # NOTIFICATION
    # ==========================================
    actor = (
        get_notification_profile(request.user)
        if request.user.is_authenticated
        else None
    )

    # If this is a reply, notify the parent comment owner.
    if comment.parent_comment_id:
        notify_community_comment_owner(
            comment=comment.parent_comment,
            actor=actor,
            notif_type=Notification.NotifType.COMMUNITY_COMMENT_REPLY,
            message="Someone replied to your comment.",
        )

    # If this is a regular comment, notify the post owner.
    else:
        notify_community_post_owner(
            post=post,
            actor=actor,
            notif_type=Notification.NotifType.COMMUNITY_POST_COMMENT,
            message="Someone commented on your post.",
            obj=comment,
        )

    # ==========================================
    # RESPONSE
    # ==========================================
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

        # Notify the post owner only when a new like is created.
        if created:
            actor = get_notification_profile(request.user)

            notify_community_post_owner(
                post=post,
                actor=actor,
                notif_type=Notification.NotifType.COMMUNITY_POST_LIKE,
                message="Someone liked your post.",
            )

        # Remove an existing like when the user likes again.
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

    # DELETE: Remove the user's like.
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

        # Notify the comment owner only when a NEW like is created.
        actor = get_notification_profile(request.user)

        notify_community_comment_owner(
            comment=comment,
            actor=actor,
            notif_type=Notification.NotifType.COMMUNITY_COMMENT_LIKE,
            message="Someone liked your comment.",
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

    # DELETE: Remove the user's like.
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

    serializer = CommunityPostReportSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    first_flag = False

    with transaction.atomic():
        # Lock the post so simultaneous reports cannot both trigger
        # the first-flag notifications.
        post = CommunityPost.objects.select_for_update().get(
            pk=post.pk,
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

        # Remember whether this is the first report.
        first_flag = post.flagged_count == 0

        report = serializer.save(
            post=post,
            reported_by=request.user,
        )

        # Update the existing counter.
        post.flagged_count += 1
        post.save(update_fields=["flagged_count"])

    # Send notifications only when the post is flagged for the first time.
    if first_flag:
        # Notify the post owner.
        # actor=None ensures the reporter's identity is not revealed.
        try:
            owner_profile = (
                getattr(post.author, "userprofile", None)
                if post.author
                else None
            )

            if owner_profile:
                create_notification(
                    notif_type=Notification.NotifType.FLAGGED_CONTENT,
                    recipient=owner_profile,
                    message=(
                        "Your community post has been flagged for review "
                        "because it may violate community guidelines."
                    ),
                    actor=None,
                    obj=post,
                )
        except Exception as error:
            print(f"Post owner flag notification failed: {error}")

        # Notify all administrators.
        try:
            admins = get_all_admins()

            for admin in admins:
                try:
                    create_notification(
                        notif_type=Notification.NotifType.FLAGGED_CONTENT,
                        recipient=admin,
                        message=(
                            f'Community post "{post.title}" '
                            f'(Post #{post.pk}) has been flagged '
                            "and requires review."
                        ),
                        actor=None,
                        obj=post,
                    )
                except Exception as error:
                    print(f"Admin flag notification failed: {error}")

        except Exception as error:
            print(f"Could not retrieve admins for flag notification: {error}")

    # Preserve the existing Admin Submissions escalation at 2 reports.
    try:
        escalate_if_threshold(
            "post",
            post,
            actor=None,
        )
    except Exception as error:
        print("Flag escalation failed:", error)

    return Response(
        {
            "success": True,
            "message": "Post reported successfully.",
            "report": CommunityPostReportSerializer(report).data,
            "is_flagged": True,
            "report_count": post.flagged_count,
        },
        status=status.HTTP_201_CREATED,
    )
    
# =========================================================
# ADMIN: GET COMMUNITY REPORTS
# =========================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def admin_community_reports(request):
    """
    Retrieve community post reports for the Admin Submissions page.
    """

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
        CommunityPostReport.STATUS_RESOLVED,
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
    
# =========================================================
# CLINIC SERVICE DETAIL
# =========================================================

@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])

def clinic_service_detail(request, service_id):
    """
    Retrieve a service or submit a service edit request
    for administrator approval.

    Only the service name and description may be changed.
    The service category and current approval status remain unchanged.
    """

    # 1. Get the authenticated account's UserProfile.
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

    # 2. Require an explicitly selected clinic.
    clinic_id = request.query_params.get("clinic_id")

    if not clinic_id:
        return Response(
            {
                "success": False,
                "message": "Please select a clinic first.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # 3. Verify clinic ownership and active status.
    try:
        clinic = Clinic.objects.get(
            pk=clinic_id,
            user_profile=user_profile,
            clinic_status="active",
        )
    except (Clinic.DoesNotExist, ValueError, TypeError):
        return Response(
            {
                "success": False,
                "message": (
                    "The selected clinic was not found, does not "
                    "belong to your account, or is not active."
                ),
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    # 4. Retrieve the service and verify its exact clinic mapping.
    try:
        service = ClinicService.objects.get(
            pk=service_id,
            clinic=request.user,
        )
    except (ClinicService.DoesNotExist, ValueError, TypeError):
        return Response(
            {
                "success": False,
                "message": "Clinic service not found.",
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    if not clinic_owns_service(clinic, service):
        return Response(
            {
                "success": False,
                "message": "This service does not belong to the selected clinic.",
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    # 5. GET: Return the selected clinic's service.
    if request.method == "GET":
        serializer = ClinicServiceSerializer(
            service,
            context={"request": request},
        )

        return Response(
            {
                "success": True,
                "service": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    # 6. PATCH: Validate the proposed service name and description.
    # Category is intentionally not accepted for editing.
    title = str(
        request.data.get("title", service.title)
    ).strip()

    description = str(
        request.data.get("description", service.description)
    ).strip()

    if not title or not description:
        return Response(
            {
                "success": False,
                "message": "Service name and description are required.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(title) > 150:
        return Response(
            {
                "success": False,
                "message": "Service name must not exceed 150 characters.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(description) > 1000:
        return Response(
            {
                "success": False,
                "message": "Service description must not exceed 1000 characters.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # 7. Check whether the submitted values actually changed.
    if (
        title == service.title
        and description == service.description
    ):
        return Response(
            {
                "success": False,
                "message": "No changes were detected in the service name or description.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # 8. Prevent multiple pending edit requests for the same service
    # under the same clinic.
    existing_request = ClinicUpdates.objects.filter(
        clinic_id=clinic,
        service_id=service.pk,
        request_type="service_edit",
        update_status="pending",
    ).first()

    if existing_request:
        return Response(
            {
                "success": False,
                "message": (
                    "This service already has a pending edit request. "
                    "Please wait for the administrator to review it."
                ),
                "update_id": existing_request.update_id,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # 9. Store the original and proposed values.
    proposed_data = {
        "title": {
            "old": service.title,
            "new": title,
        },
        "description": {
            "old": service.description,
            "new": description,
        },
    }

    # 10. Create a pending Admin Changes request.
    with transaction.atomic():
        update_request = ClinicUpdates.objects.create(
            clinic_id=clinic,
            service_id=service.pk,
            request_type="service_edit",
            update_status="pending",
            update_desc=f"Service edit request: {service.title}",
            proposed_data=proposed_data,
        )

    # 11. Return the existing service without changing it.
    serializer = ClinicServiceSerializer(
        service,
        context={"request": request},
    )

    return Response(
        {
            "success": True,
            "message": (
                "Service edit request submitted successfully. "
                "The changes will only take effect after administrator approval."
            ),
            "update_id": update_request.update_id,
            "service": serializer.data,
        },
        status=status.HTTP_201_CREATED,
    )




# =========================================================
# CLINIC SCHEDULE HELPERS
# =========================================================

SCHEDULE_DAY_MAP = {
    "monday": "mon",
    "tuesday": "tue",
    "wednesday": "wed",
    "thursday": "thu",
    "friday": "fri",
    "saturday": "sat",
    "sunday": "sun",
}

SCHEDULE_DAY_LABELS = {
    "mon": "Monday",
    "tue": "Tuesday",
    "wed": "Wednesday",
    "thu": "Thursday",
    "fri": "Friday",
    "sat": "Saturday",
    "sun": "Sunday",
}


def serialize_schedule(schedule):
    return {
        "id": schedule.sched_id,
        "schedule_id": schedule.sched_id,
        "service_id": schedule.service_id,
        "day_of_week": SCHEDULE_DAY_LABELS.get(
            schedule.sched_day_of_week,
            schedule.sched_day_of_week,
        ),
        "start_time": schedule.sched_start_time.strftime("%H:%M"),
        "end_time": schedule.sched_end_time.strftime("%H:%M"),
        "slot_duration": schedule.sched_slot_duration,
        "slot_capacity": schedule.sched_max_patients_per_slot,
        "is_available": schedule.sched_deactivated_at is None,
        "note": schedule.sched_note or "",
        "created_at": (
            schedule.sched_created_at.isoformat()
            if schedule.sched_created_at
            else None
        ),
        "deactivated_at": (
            schedule.sched_deactivated_at.isoformat()
            if schedule.sched_deactivated_at
            else None
        ),
    }



def get_owned_active_clinic_service(request, service_id):
    """
    Returns (service, error_response).

    A clinic can only manage schedules belonging to its
    selected active Clinic record.
    """

    # 1. Get the authenticated account's UserProfile.
    try:
        user_profile = request.user.userprofile
    except UserProfile.DoesNotExist:
        return None, Response(
            {
                "success": False,
                "message": "Your account does not have a user profile.",
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    # 2. Require the selected clinic ID.
    clinic_id = request.query_params.get("clinic_id")

    if not clinic_id:
        return None, Response(
            {
                "success": False,
                "message": "Please select a clinic first.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # 3. Verify clinic ownership and active status.
    try:
        clinic = Clinic.objects.get(
            pk=clinic_id,
            user_profile=user_profile,
            clinic_status="active",
        )
    except (Clinic.DoesNotExist, ValueError, TypeError):
        return None, Response(
            {
                "success": False,
                "message": (
                    "The selected clinic was not found, does not "
                    "belong to your account, or is not active."
                ),
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    # 4. Retrieve the service under the authenticated account.
    try:
        service = ClinicService.objects.get(
            pk=service_id,
            clinic=request.user,
        )
    except (ClinicService.DoesNotExist, ValueError, TypeError):
        return None, Response(
            {
                "success": False,
                "message": "Clinic service not found.",
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    # 5. Verify that this exact clinic owns this service.
    if not clinic_owns_service(clinic, service):
        return None, Response(
            {
                "success": False,
                "message": (
                    "This service does not belong to the selected clinic."
                ),
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    return service, None



def validate_schedule_payload(data, existing=None):
    """
    Accepts the frontend field names and validates them
    before saving to the SCHEDULE database table.
    """

    day_value = data.get(
        "day_of_week",
        existing.sched_day_of_week if existing else "",
    )

    day_value = str(day_value).strip().lower()

    if day_value in SCHEDULE_DAY_MAP:
        day_code = SCHEDULE_DAY_MAP[day_value]
    elif day_value in SCHEDULE_DAY_MAP.values():
        day_code = day_value
    else:
        return None, "Please select a valid day of the week."

    start_value = data.get(
        "start_time",
        existing.sched_start_time.strftime("%H:%M")
        if existing else None,
    )

    end_value = data.get(
        "end_time",
        existing.sched_end_time.strftime("%H:%M")
        if existing else None,
    )

    start_time = parse_time(str(start_value)) if start_value else None
    end_time = parse_time(str(end_value)) if end_value else None

    if not start_time or not end_time:
        return None, "Please provide a valid start time and end time."

    if start_time >= end_time:
        return None, "End time must be later than start time."

    try:
        slot_duration = int(
            data.get(
                "slot_duration",
                existing.sched_slot_duration if existing else 30,
            )
        )
    except (TypeError, ValueError):
        return None, "Slot duration must be a valid whole number."

    if slot_duration < 1:
        return None, "Slot duration must be at least 1 minute."

    start_minutes = start_time.hour * 60 + start_time.minute
    end_minutes = end_time.hour * 60 + end_time.minute

    if slot_duration > end_minutes - start_minutes:
        return None, "Slot duration cannot exceed the schedule time range."

    try:
        capacity = int(
            data.get(
                "slot_capacity",
                existing.sched_max_patients_per_slot if existing else 0,
            )
        )
    except (TypeError, ValueError):
        return None, "Slot capacity must be a valid whole number."

    if capacity < 1:
        return None, "Slot capacity must be at least 1."

    note = str(
        data.get(
            "note",
            existing.sched_note if existing else "",
        ) or ""
    ).strip()

    if len(note) > 200:
        return None, "Schedule note must not exceed 200 characters."

    is_available = data.get(
        "is_available",
        existing.sched_deactivated_at is None if existing else True,
    )

    if isinstance(is_available, str):
        is_available = is_available.strip().lower() in (
            "true",
            "1",
            "yes",
        )

    if not isinstance(is_available, bool):
        return None, "Availability must be true or false."

    return {
        "sched_day_of_week": day_code,
        "sched_start_time": start_time,
        "sched_end_time": end_time,
        "sched_slot_duration": slot_duration,
        "sched_max_patients_per_slot": capacity,
        "sched_note": note,
        "is_available": is_available,
    }, None


# =========================================================
# CLINIC SERVICE SCHEDULES
# =========================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def clinic_service_schedules(request, service_id):
    """
    GET: Retrieve schedules belonging to the selected service.
    POST: Add a schedule to the selected service.
    """

    service, error_response = get_owned_active_clinic_service(
        request,
        service_id,
    )

    if error_response:
        return error_response

    if request.method == "GET":
        schedules = Schedule.objects.filter(
            service=service,
        ).order_by(
            "sched_day_of_week",
            "sched_start_time",
        )

        return Response(
            {
                "success": True,
                "schedules": [
                    serialize_schedule(schedule)
                    for schedule in schedules
                ],
            },
            status=status.HTTP_200_OK,
        )

    payload, validation_error = validate_schedule_payload(
        request.data,
    )

    if validation_error:
        return Response(
            {
                "success": False,
                "message": validation_error,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        with transaction.atomic():
            schedule = Schedule.objects.create(
                service=service,
                sched_day_of_week=payload["sched_day_of_week"],
                sched_start_time=payload["sched_start_time"],
                sched_end_time=payload["sched_end_time"],
                sched_slot_duration=payload["sched_slot_duration"],
                sched_max_patients_per_slot=payload[
                    "sched_max_patients_per_slot"
                ],
                sched_note=payload["sched_note"],
                sched_deactivated_at=(
                    None
                    if payload["is_available"]
                    else timezone.now()
                ),
            )

    except Exception as error:
        print("Schedule creation failed:", error)

        return Response(
            {
                "success": False,
                "message": "Unable to save the clinic schedule.",
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    return Response(
        {
            "success": True,
            "message": "Clinic schedule added successfully.",
            "schedule": serialize_schedule(schedule),
        },
        status=status.HTTP_201_CREATED,
    )


# =========================================================
# CLINIC SERVICE SCHEDULE DETAIL
# =========================================================


@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def clinic_service_schedule_detail(request, schedule_id):
    """
    Update a schedule belonging to a service mapped to
    the selected active Clinic record.
    """

    # 1. Get the authenticated account's UserProfile.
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

    # 2. Require the selected clinic ID.
    clinic_id = request.query_params.get("clinic_id")

    if not clinic_id:
        return Response(
            {
                "success": False,
                "message": "Please select a clinic first.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # 3. Verify that the selected clinic belongs to this account
    #    and is active.
    try:
        clinic = Clinic.objects.get(
            pk=clinic_id,
            user_profile=user_profile,
            clinic_status="active",
        )
    except (Clinic.DoesNotExist, ValueError, TypeError):
        return Response(
            {
                "success": False,
                "message": (
                    "The selected clinic was not found, does not "
                    "belong to your account, or is not active."
                ),
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    # 4. Retrieve the schedule under the authenticated account.
    try:
        schedule = Schedule.objects.select_related(
            "service",
        ).get(
            pk=schedule_id,
            service__clinic=request.user,
        )
    except (Schedule.DoesNotExist, ValueError, TypeError):
        return Response(
            {
                "success": False,
                "message": "Schedule not found.",
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    # 5. Verify that the schedule's service belongs to
    #    this exact selected clinic.
    if not clinic_owns_service(clinic, schedule.service):
        return Response(
            {
                "success": False,
                "message": (
                    "This schedule does not belong to the selected clinic."
                ),
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    # 6. Validate the submitted schedule information.
    payload, validation_error = validate_schedule_payload(
        request.data,
        existing=schedule,
    )

    if validation_error:
        return Response(
            {
                "success": False,
                "message": validation_error,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # 7. Update the schedule.
    try:
        schedule.sched_day_of_week = payload["sched_day_of_week"]
        schedule.sched_start_time = payload["sched_start_time"]
        schedule.sched_end_time = payload["sched_end_time"]
        schedule.sched_slot_duration = payload["sched_slot_duration"]
        schedule.sched_max_patients_per_slot = payload[
            "sched_max_patients_per_slot"
        ]
        schedule.sched_note = payload["sched_note"]

        schedule.sched_deactivated_at = (
            None
            if payload["is_available"]
            else timezone.now()
        )

        schedule.save()

    except Exception as error:
        print("Schedule update failed:", error)

        return Response(
            {
                "success": False,
                "message": "Unable to update the clinic schedule.",
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    # 8. Return the updated schedule.
    return Response(
        {
            "success": True,
            "message": "Clinic schedule updated successfully.",
            "schedule": serialize_schedule(schedule),
        },
        status=status.HTTP_200_OK,
    )

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def clinic_appointment_booking_options(request):
    """
    Return only approved services and active schedules
    belonging to the authenticated clinic account.
    """

    try:
        user_profile = request.user.userprofile
    except UserProfile.DoesNotExist:
        return Response(
            {"success": True, "clinics": []},
            status=status.HTTP_200_OK,
        )

    clinics = Clinic.objects.filter(
        user_profile=user_profile,
        clinic_status="active",
    ).select_related(
        "user_profile",
        "user_profile__user_id",
    ).order_by("clinic_name")

    clinic_data = []

    for clinic in clinics:

        services = (
            get_clinic_service_queryset(clinic)
            .filter(status=ClinicService.STATUS_APPROVED)
            .prefetch_related("schedules")
            .order_by("title")
        )

        service_data = []

        for service in services:

            schedules = service.schedules.filter(
                sched_deactivated_at__isnull=True
            ).order_by(
                "sched_day_of_week",
                "sched_start_time",
            )

            schedule_data = []

            for schedule in schedules:
                day_code = schedule.sched_day_of_week

                schedule_data.append({
                    "id": schedule.sched_id,
                    "schedule_id": schedule.sched_id,
                    "service_id": service.pk,
                    "day_of_week": SCHEDULE_DAY_LABELS.get(
                        day_code,
                        day_code,
                    ),
                    "start_time": (
                        schedule.sched_start_time.strftime("%H:%M")
                        if schedule.sched_start_time else ""
                    ),
                    "end_time": (
                        schedule.sched_end_time.strftime("%H:%M")
                        if schedule.sched_end_time else ""
                    ),
                    "slot_duration": schedule.sched_slot_duration,
                    "slot_capacity": schedule.sched_max_patients_per_slot,
                    "note": schedule.sched_note or "",
                    "break_start_time": (
                        schedule.sched_break_start_time.strftime("%H:%M")
                        if schedule.sched_break_start_time else None
                    ),
                    "break_end_time": (
                        schedule.sched_break_end_time.strftime("%H:%M")
                        if schedule.sched_break_end_time else None
                    ),
                    "is_available": True,
                })

            service_data.append({
                "id": service.pk,
                "service_id": service.pk,
                "title": service.title,
                "description": service.description,
                "category": service.category,
                "status": service.status,
                "schedules": schedule_data,
            })

        clinic_data.append({
            "clinic_id": clinic.pk,
            "clinic_name": clinic.clinic_name,
            "clinic_desc": clinic.clinic_desc,
            "clinic_address": clinic.clinic_address,
            "clinic_contact_info": clinic.clinic_contact_info,
            "services": service_data,
        })

    return Response(
        {
            "success": True,
            "clinics": clinic_data,
        },
        status=status.HTTP_200_OK,
    )
    
# =========================================================
# PUBLIC BOOKING OPTIONS
# =========================================================

@api_view(["GET"])
@permission_classes([AllowAny])
def public_booking_options(request):
    """
    Public clinic directory and appointment booking information.

    Returns:
        - Active clinics
        - Approved services belonging to each clinic
        - Service descriptions and categories
        - Clinic address, contact number, and email
        - Active schedules belonging to each service

    Only active clinics, approved services, and active schedules
    are included.
    """

    clinics = (
        Clinic.objects
        .filter(clinic_status="active")
        .select_related(
            "user_profile",
            "user_profile__user_id",
        )
        .order_by("clinic_name")
    )

    clinic_data = []

    for clinic in clinics:

        # Ensure the clinic has an associated user profile.
        if not clinic.user_profile:
            continue

        clinic_user = clinic.user_profile.user_id

        if not clinic_user:
            continue

        # Retrieve only approved services belonging to this clinic.
        clinic_service_ids = ClinicUpdates.objects.filter(
            clinic_id=clinic,
            request_type="service",
        ).values_list("service_id", flat=True)

        # Retrieve only approved services mapped to this clinic.
        services = (
            ClinicService.objects
            .filter(
                pk__in=clinic_service_ids,
                clinic=clinic_user,
                status=ClinicService.STATUS_APPROVED,
            )
            .prefetch_related("schedules")
            .order_by("title")
        )

        service_data = []

        for service in services:

            # Retrieve active schedules belonging to this service.
            schedules = (
                service.schedules
                .filter(sched_deactivated_at__isnull=True)
                .order_by(
                    "sched_day_of_week",
                    "sched_start_time",
                )
            )

            schedule_data = []

            for schedule in schedules:

                day_code = schedule.sched_day_of_week

                schedule_data.append({
                    "id": schedule.sched_id,
                    "schedule_id": schedule.sched_id,
                    "service_id": service.pk,

                    "day_of_week": SCHEDULE_DAY_LABELS.get(
                        day_code,
                        day_code,
                    ),

                    "start_time": (
                        schedule.sched_start_time.strftime("%H:%M")
                        if schedule.sched_start_time
                        else None
                    ),

                    "end_time": (
                        schedule.sched_end_time.strftime("%H:%M")
                        if schedule.sched_end_time
                        else None
                    ),

                    "slot_duration": schedule.sched_slot_duration,

                    "slot_capacity": (
                        schedule.sched_max_patients_per_slot
                    ),

                    "note": schedule.sched_note or "",

                    "break_start_time": (
                        schedule.sched_break_start_time.strftime("%H:%M")
                        if schedule.sched_break_start_time
                        else None
                    ),

                    "break_end_time": (
                        schedule.sched_break_end_time.strftime("%H:%M")
                        if schedule.sched_break_end_time
                        else None
                    ),

                    "is_available": True,
                })

            # One service keeps its own schedules.
            service_data.append({
                "id": service.pk,
                "service_id": service.pk,
                "title": service.title,
                "description": service.description or "",
                "category": service.category,
                "status": service.status,
                "schedules": schedule_data,
            })

        # Do not display clinics without approved services.
        if not service_data:
            continue

        clinic_data.append({
            "clinic_id": clinic.clinic_id,
            "clinic_name": clinic.clinic_name,
            "clinic_desc": clinic.clinic_desc or "",
            "clinic_address": clinic.clinic_address or "",
            "clinic_contact_info": (
                clinic.clinic_contact_info or ""
            ),

            # Email comes from the clinic's associated Django User.
            "clinic_email": clinic_user.email or "",

            "services": service_data,
        })

    return Response(
        {
            "success": True,
            "count": len(clinic_data),
            "clinics": clinic_data,
        },
        status=status.HTTP_200_OK,
    )

# =========================================================
# COMMUNITY NOTIFICATION HELPERS
# =========================================================

def get_active_community_profiles():
    """
    Get active Community accounts only.
    Community role = Group ID 2.
    """
    return UserProfile.objects.filter(
        user_id__groups__id=2,
        user_id__is_active=True,
        user_status="active",
    ).distinct()


def get_notification_profile(user):
    """
    Get the UserProfile belonging to a Django User.
    """
    if not user:
        return None

    try:
        return user.userprofile
    except UserProfile.DoesNotExist:
        return None


def get_active_community_profile(user):
    """Return the UserProfile only if it is an active Community member."""
    profile = get_notification_profile(user)

    if (
        profile
        and profile.is_community()
        and profile.user_status == "active"
    ):
        return profile

    return None


def notify_community_post_owner(post, actor, notif_type, message, obj=None):
    """
    Notify a Community post owner without notifying the actor.
    """
    recipient = get_notification_profile(post.author)

    if not recipient:
        return

    if actor and recipient.pk == actor.pk:
        return

    if recipient.is_community():
        create_notification(
            notif_type=notif_type,
            recipient=recipient,
            message=message,
            actor=actor,
            obj=obj or post,
        )


def notify_community_comment_owner(comment, actor, notif_type, message):
    """
    Notify a Community comment owner without notifying the actor.
    """
    recipient = get_notification_profile(comment.author)

    if not recipient:
        return

    if actor and recipient.pk == actor.pk:
        return

    if recipient.is_community():
        create_notification(
            notif_type=notif_type,
            recipient=recipient,
            message=message,
            actor=actor,
            obj=comment,
        )


def notify_all_community_users(message, actor=None, obj=None):
    """
    Notify all active Community accounts.
    Used for published or updated Official Posts.
    """
    for recipient in get_active_community_profiles():
        if actor and recipient.pk == actor.pk:
            continue

        create_notification(
            notif_type=Notification.NotifType.OFFICIAL_POST_UPDATED,
            recipient=recipient,
            message=message,
            actor=actor,
            obj=obj,
        )