from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.http import require_GET, require_http_methods
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import ClinicAppointment
from .serializers import (
    ClinicAppointmentCreateSerializer,
    ClinicAppointmentSerializer,
)


@require_GET
def home(request):
    return JsonResponse({
        'success': True,
        'message': 'Welcome to public_hive!'
    })


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def clinic_appointments(request):
    if request.method == "GET":
        appointments = ClinicAppointment.objects.all()
        serializer = ClinicAppointmentSerializer(appointments, many=True)
        return Response(
            {
                "success": True,
                "date": timezone.localdate(),
                "appointments": serializer.data,
                "summary": {
                    "today": appointments.filter(appointment_date=timezone.localdate()).count(),
                    "pending": appointments.filter(status=ClinicAppointment.STATUS_SCHEDULED).count(),
                    "completed": appointments.filter(status=ClinicAppointment.STATUS_COMPLETED).count(),
                    "cancelled": appointments.filter(status=ClinicAppointment.STATUS_CANCELLED).count(),
                    "no_show": appointments.filter(status=ClinicAppointment.STATUS_NO_SHOW).count(),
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
