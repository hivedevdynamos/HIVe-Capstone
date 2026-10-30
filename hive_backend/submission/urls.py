from django.urls import path
from . import views

urlpatterns = [
    # ── Admin ─────────────────────────────────────────────────────────────────
    path("list/",           views.get_submissions_list,           name="submissions-list"),
    path("request-types/",  views.get_request_types,              name="request-types"),

    # ── Feedback ──────────────────────────────────────────────────────────────
    path("feedback/submit/", views.submit_feedback,                name="feedback-submit"),
    path("feedback/<int:fd_id>/update-status/",         views.update_feedback_status,         name="feedback-update-status"),

    # ── Data Request ──────────────────────────────────────────────────────────
    path("request/submit/",  views.submit_data_request,            name="request-submit"),
    path("request/<int:req_id>/update-status/",         views.update_data_request_status,     name="request-update-status"),

    # ── Flagged Content ───────────────────────────────────────────────────────
    path("flag/",            views.flag_content,                   name="flag-content"),
    path("flag/<int:flag_id>/update-status/",           views.update_flagged_content_status,  name="flag-update-status"),
    
    path("feedback/list/",    views.get_public_feedback,          name="public-feedback-list",
),
]