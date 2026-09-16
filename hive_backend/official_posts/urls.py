from django.urls import path
from . import views

urlpatterns = [
    path("list/",                                   views.get_official_posts,           name="official-posts-list"),
    path("<int:offpost_id>/update-lines/",          views.update_official_post_lines,   name="official-post-update-lines"),
    path("<int:offpost_id>/toggle-status/",         views.toggle_official_post_status,  name="official-post-toggle-status"),
]