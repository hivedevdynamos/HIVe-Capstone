from django.urls import path
from . import views

urlpatterns = [
    path('normalize-session/', views.normalize_session, name='normalize_session'),
    path('generate-label/', views.generate_label, name='generate_label'),
]