from django.urls import path
from . import views

urlpatterns = [
    path('resolve_session/', views.resolve_session, name='resolve_session'),
    path('list_threads/', views.list_threads, name='list_threads'),
    path('start_or_resume_thread/', views.start_or_resume_thread, name='start_or_resume_thread'),
]