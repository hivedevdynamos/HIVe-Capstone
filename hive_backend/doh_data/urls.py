from django.urls import path
from . import views

urlpatterns = [
    # ── Combined List ─────────────────────────────────────────────────────────
    path("list/",                               views.get_doh_data_list,      name="doh-data-list"),

    # ── Province ──────────────────────────────────────────────────────────────
    path("province/add/",                       views.add_province_data,      name="province-add"),
    path("province/<int:case_prov_id>/",        views.get_province_detail,    name="province-detail"),
    path("province/<int:case_prov_id>/update/", views.update_province_data,   name="province-update"),
    path("province/<int:case_prov_id>/archive/",views.archive_province_data,  name="province-archive"),

    # ── Age Group ─────────────────────────────────────────────────────────────
    path("age-group/add/",                      views.add_age_group_data,     name="age-group-add"),
    path("age-group/<int:case_ag_id>/",         views.get_age_group_detail,   name="age-group-detail"),
    path("age-group/<int:case_ag_id>/update/",  views.update_age_group_data,  name="age-group-update"),
    path("age-group/<int:case_ag_id>/archive/", views.archive_age_group_data, name="age-group-archive"),
]