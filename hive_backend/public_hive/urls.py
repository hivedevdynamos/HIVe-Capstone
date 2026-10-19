
from django.urls import path
from . import views

urlpatterns = [
    # Home
    path("", views.home, name="home"),

    # Clinic information submission
    path("clinics/add/", views.add_clinic, name="add_clinic"),

    # Clinic appointments
    path(
        "appointments/",
        views.clinic_appointments,
        name="clinic_appointments",
    ),
    path(
        "appointments/<int:appointment_id>/",
        views.clinic_appointment_detail,
        name="clinic_appointment_detail",
    ),

    # Community posts
    path(
        "community-posts/",
        views.community_posts,
        name="community_posts",
    ),

    # Clinic services
    path(
        "clinic-services/",
        views.clinic_services,
        name="clinic_services",
    ),
    path(
        "admin/clinic-services/",
        views.admin_clinic_services,
        name="admin_clinic_services",
    ),
    
    path("add-clinic/", views.add_clinic, name="add_clinic"),
]
