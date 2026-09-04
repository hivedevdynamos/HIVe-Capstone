from django.urls import path
from . import views

urlpatterns = [
    path('', views.home, name='home'),
    path('appointments/', views.clinic_appointments, name='clinic_appointments'),
    path('appointments/<int:appointment_id>/', views.clinic_appointment_detail, name='clinic_appointment_detail'),
]
