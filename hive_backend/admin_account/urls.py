from django.urls import path
from . import views

urlpatterns = [
    # Generic endpoints (support both community and clinic)
    path('users/', views.get_all_users, name='all_users'),
    path('users/<int:user_id>/', views.get_user_detail, name='user_detail'),
    path('users/<int:user_id>/disable/', views.disable_user, name='disable_user'),
    path('users/<int:user_id>/enable/', views.enable_user, name='enable_user'),
]