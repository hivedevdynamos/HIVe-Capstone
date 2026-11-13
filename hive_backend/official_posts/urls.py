from django.urls import path
from . import views

urlpatterns = [

    # ============================================================
    # OFFICIAL POSTS
    # ============================================================

    path(
        "list/",
        views.get_official_posts,
        name="official-posts-list",
    ),

    path(
        "create/",
        views.create_official_post,
        name="official-post-create",
    ),

    path(
        "<int:offpost_id>/update/",
        views.update_official_post,
        name="official-post-update",
    ),

    path(
        "<int:offpost_id>/update-lines/",
        views.update_official_post_lines,
        name="official-post-update-lines",
    ),

    path(
        "<int:offpost_id>/toggle-status/",
        views.toggle_official_post_status,
        name="official-post-toggle-status",
    ),

    path(
        "<int:offpost_id>/delete/",
        views.delete_official_post,
        name="official-post-delete",
    ),

    path(
        "public/",
        views.get_public_official_posts,
        name="public-official-posts",
    ),


    # ============================================================
    # PREVENTION SECTIONS
    # ============================================================

    path(
        "prevention/sections/",
        views.get_prevention_sections,
        name="prevention-sections-list",
    ),

    path(
        "prevention/sections/create/",
        views.create_prevention_section,
        name="prevention-section-create",
    ),

    path(
        "prevention/sections/<int:prevsection_id>/update/",
        views.update_prevention_section,
        name="prevention-section-update",
    ),

    path(
        "prevention/sections/<int:prevsection_id>/toggle-status/",
        views.toggle_prevention_section_status,
        name="prevention-section-toggle-status",
    ),

    path(
        "prevention/sections/public/",
        views.get_public_prevention_sections,
        name="public-prevention-sections",
    ),


    # ============================================================
    # PREVENTION POSTS
    # ============================================================

    path(
        "prevention/list/",
        views.get_prevention_posts,
        name="prevention-posts-list",
    ),

    path(
        "prevention/create/",
        views.create_prevention_post,
        name="prevention-post-create",
    ),

    path(
        "prevention/<int:prevpost_id>/update/",
        views.update_prevention_post,
        name="prevention-post-update",
    ),

    path(
        "prevention/<int:prevpost_id>/update-lines/",
        views.update_prevention_post_lines,
        name="prevention-post-update-lines",
    ),

    path(
        "prevention/<int:prevpost_id>/toggle-status/",
        views.toggle_prevention_post_status,
        name="prevention-post-toggle-status",
    ),

    path(
        "prevention/<int:prevpost_id>/delete/",
        views.delete_prevention_post,
        name="prevention-post-delete",
    ),

    path(
        "prevention/public/",
        views.get_public_prevention_posts,
        name="public-prevention-posts",
    ),
    
    path(
    "sections/active/",
    views.get_official_sections,
    name="official-sections-active",
    ),
    
    path(
    "sections/create/",
    views.create_official_section,
    name="official-section-create", 
    ),

]
