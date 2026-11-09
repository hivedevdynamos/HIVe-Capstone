from django.urls import path
from . import views

urlpatterns = [
    path("list/", views.get_official_posts, name="official-posts-list"),
    path("create/", views.create_official_post, name="official-post-create"),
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
    
    path("public/", views.get_public_official_posts, name="public-official-posts"),
]