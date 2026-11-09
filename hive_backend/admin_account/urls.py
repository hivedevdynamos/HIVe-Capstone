from django.urls import path
from . import views

urlpatterns = [
    # Generic user management endpoints (support both community and clinic)
    path('users/', views.get_all_users, name='all_users'),
    path('users/<int:user_id>/', views.get_user_detail, name='user_detail'),
    path('users/<int:user_id>/disable/', views.disable_user, name='disable_user'),
    path('users/<int:user_id>/enable/', views.enable_user, name='enable_user'),
    path('users/<int:user_id>/approve/', views.approve_clinic_user, name='approve_clinic_user'),
    path('users/<int:user_id>/disapprove/', views.disapprove_clinic_user, name='disapprove_clinic_user'),
    
    # Clinic management endpoints
    path('clinics/', views.get_all_clinics, name='all_clinics'),
    path('clinics/<int:clinic_id>/', views.get_clinic_detail, name='clinic_detail'),
    path('clinics/<int:clinic_id>/proofs/',  views.get_clinic_proofs,  name='clinic-proofs'),
    path('clinics/<int:clinic_id>/services/', views.get_clinic_services, name='clinic-services'),
    # path('clinics/<int:clinic_id>/deactivate/', views.deactivate_clinic, name='deactivate_clinic'),
    # path('clinics/<int:clinic_id>/reactivate/', views.reactivate_clinic, name='reactivate_clinic'),
    
    # Clinic updates endpoints
    path('clinic-updates/<int:update_id>/approve/', views.approve_clinic_update, name='approve_clinic_update'),
    path('clinic-updates/<int:update_id>/reject/', views.reject_clinic_update, name='reject_clinic_update'),
    path('clinics/<int:clinic_id>/updates/', views.get_clinic_updates, name='clinic-updates'),
]