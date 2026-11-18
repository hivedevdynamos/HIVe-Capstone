from django.urls import path
from . import views

urlpatterns = [
    # ── Admin ─────────────────────────────────────────────────────────────────
    path("list/",          views.get_submissions_list, name="submissions-list"),
    path("request-types/", views.get_request_types,    name="request-types"),

    # ── Feedback ──────────────────────────────────────────────────────────────
    path("feedback/submit/",                    views.submit_feedback,        name="feedback-submit"),
    path("feedback/list/",                      views.get_public_feedback,    name="public-feedback-list"),
    path("feedback/<int:fd_id>/update-status/", views.update_feedback_status, name="feedback-update-status"),

    # ── Data Request ──────────────────────────────────────────────────────────
    path("request/submit/",                     views.submit_data_request,        name="request-submit"),
    path("request/<int:req_id>/update-status/", views.update_data_request_status, name="request-update-status"),

    # ── Flagged Content ───────────────────────────────────────────────────────
    path("flag/<int:flag_id>/update-status/", views.update_flagged_content_status, name="flag-update-status"),

    # ── Account Appeal ────────────────────────────────────────────────────────
    path("appeal/submit/",                        views.submit_account_appeal, name="appeal-submit"),
    path("appeal/<int:appeal_id>/update-status/", views.update_appeal_status,  name="appeal-update-status"),

    path("detail/<str:kind>/<int:item_id>/", views.get_submission_detail, name="submission-detail"),

]