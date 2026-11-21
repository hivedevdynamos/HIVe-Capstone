from django.urls import path
from . import views
from .views import admin_community_reports

from .views import (
    update_admin_community_report_status,
)

urlpatterns = [
    # Home
    path("", views.home, name="home"),

    # Clinic registration and listing
    path("clinics/", views.clinic_list, name="clinic_list"),
    path("clinics/add/", views.add_clinic, name="add_clinic"),
    path("add-clinic/", views.add_clinic, name="add_clinic_legacy"),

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

    
        # Community member appointment booking and history
    path(
        "community-book-appointment/",
        views.community_book_appointment,
        name="community_book_appointment",
    ),
    path(
        "my-appointments/",
        views.my_appointments,
        name="my_appointments",
    ),
    
    
    # Community posts
    path(
        "community-posts/",
        views.community_posts,
        name="community_posts",
    ),
    path(
        "community-posts/<int:post_id>/comments/",
        views.community_post_comments,
        name="community_post_comments",
    ),
    path(
        "community-posts/<int:post_id>/reactions/",
        views.community_post_reactions,
        name="community_post_reactions",
    ),
    path(
        "community-posts/<int:post_id>/reports/",
        views.community_post_reports,
        name="community_post_reports",
    ),

    # Community comment likes
    path(
        "community-comments/<int:comment_id>/reactions/",
        views.community_comment_reactions,
        name="community_comment_reactions",
    ),

    # Clinic services
    path(
        "clinic-services/",
        views.clinic_services,
        name="clinic_services",
    ),
    
    path(
    "clinic-services/<int:service_id>/",
    views.clinic_service_detail,
    name="clinic_service_detail",
    ),
    
    path(
        "admin/clinic-services/",
        views.admin_clinic_services,
        name="admin_clinic_services",
    ),
    
    #schedule
    path(
        "clinic-services/<int:service_id>/schedules/",
        views.clinic_service_schedules,
        name="clinic_service_schedules",
    ),
    path(
        "service-schedules/<int:schedule_id>/",
        views.clinic_service_schedule_detail,
        name="clinic_service_schedule_detail",
    ),
    path(
        "admin/clinic-services/",
        views.admin_clinic_services,
        name="admin_clinic_services",
    ),

    # Clinic updates
    path(
        "clinic-updates/",
        views.clinic_updates,
        name="clinic_updates",
    ),
    path(
        "admin/clinic-updates/",
        views.admin_clinic_updates,
        name="admin_clinic_updates",
    ),

    # Edit existing clinic information
    path(
        "clinics/<int:clinic_id>/update/",
        views.update_clinic_information,
        name="update_clinic_information",
    ),
    
    path(
    "admin/community-reports/",
    admin_community_reports,
    name="admin-community-reports",
    ),
    

    path(
    "admin/community-reports/",
    admin_community_reports,
    name="admin-community-reports",
    ),
    path(
    "admin/community-reports/<int:report_id>/update-status/",
    views.update_admin_community_report_status,
    name="update-admin-community-report-status",
    ),
    
    # Official HIV educational posts
    path(
        "official-posts/",
        views.official_posts,
        name="official_posts",
    ),
    
    path(
    "booking-options/",
    views.public_booking_options,
    name="public_booking_options"
    ),
    
    # Public appointment booking
    path(
    "book-appointment/",
    views.book_appointment,
    name="book_appointment",
    ),
    
    path(
    "clinic-appointment-options/",
    views.clinic_appointment_booking_options,
    name="clinic_appointment_booking_options",
    ),
]