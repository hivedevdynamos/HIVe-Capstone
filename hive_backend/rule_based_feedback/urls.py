from django.urls import path
from . import views

urlpatterns = [
    path('feature-variables/', views.get_all_feature_variables, name='all_feature_variables'),
    path('evaluate-rules/', views.evaluate_rules, name='evaluate_rules'),
]