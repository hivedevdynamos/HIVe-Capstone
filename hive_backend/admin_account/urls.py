from django.urls import path
from . import views

urlpatterns = [
    path('all_community/', views.get_all_community_acc, name='all_community'),
    path('community/<int:user_id>/', views.get_community_user_detail, name='community_user_detail'),
    path('community/<int:user_id>/disable/', views.disable_community_user, name='disable_community_user'),
    path('community/<int:user_id>/enable/', views.enable_community_user, name='enable_community_user'),
]