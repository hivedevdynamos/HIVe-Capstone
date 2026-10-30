from django.urls import path
from . import views

urlpatterns = [
    path("public/age-group/latest/", views.get_public_age_group_latest, name="public-age-group-latest"),

    # ── Combined List ─────────────────────────────────────────────────────────
    path("list/",                               views.get_doh_data_list,      name="doh-data-list"),

    # ── Province ──────────────────────────────────────────────────────────────
    path("province/add/",                       views.add_province_data,      name="province-add"),
    path("province/<int:case_prov_id>/",        views.get_province_detail,    name="province-detail"),
    path("province/<int:case_prov_id>/update/", views.update_province_data,   name="province-update"),
    path("province/<int:case_prov_id>/archive/",views.archive_province_data,  name="province-archive"),
    path("province/<int:case_prov_id>/reactivate/", views.reactivate_province_data,  name="province-reactivate"),

    # ── Age Group ─────────────────────────────────────────────────────────────
    path("age_group/add/",                      views.add_age_group_data,     name="age-group-add"),
    path("age_group/<int:case_ag_id>/",         views.get_age_group_detail,   name="age-group-detail"),
    path("age_group/<int:case_ag_id>/update/",  views.update_age_group_data,  name="age-group-update"),
    path("age_group/<int:case_ag_id>/archive/", views.archive_age_group_data, name="age-group-archive"), 
    path("age_group/<int:case_ag_id>/reactivate/",  views.reactivate_age_group_data, name="age-group-reactivate"),
]