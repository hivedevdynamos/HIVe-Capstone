from django.urls import path
from . import views

urlpatterns = [
    path('resolve_session/', views.resolve_session, name='resolve_session'),
    path('list_threads/', views.list_threads, name='list_threads'),
    path('save_player_demographics/', views.save_player_demographics, name='save_player_demographics'),
    path('get_assessment_feedback/', views.get_assessment_feedback, name='get_assessment_feedback'),
]