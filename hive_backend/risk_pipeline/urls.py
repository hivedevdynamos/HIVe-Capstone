from django.urls import path
from . import views

urlpatterns = [
    path('normalize-session/', views.normalize_session, name='normalize_session'),
    path('generate-label/', views.generate_label, name='generate_label'),
    path('predict-session/',   views.predict_session,   name='predict_session'),
    path('run-pipeline/',      views.run_pipeline,      name='run_pipeline'),
]