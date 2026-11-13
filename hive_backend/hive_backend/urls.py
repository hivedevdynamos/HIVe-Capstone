from django.contrib import admin
from django.urls import path
from django.urls import include
from django.http import HttpResponse
from .health import health, health_db

def home(request):
    return HttpResponse("Welcome to HIVe!")

urlpatterns = [
    path('admin/', admin.site.urls),
    path('auth_system/', include('auth_system.urls')),
    path('admin_account/', include('admin_account.urls')),
    path('auth_system/', include('allauth.urls')),
    path('rule_based_feedback/', include('rule_based_feedback.urls')),
    path('risk_pipeline/', include('risk_pipeline.urls')),
    path('notif_activity/', include('notif_activity.urls')),
    path('doh_data/', include('doh_data.urls')),
    path('submission/', include('submission.urls')),
    path('official_posts/', include('official_posts.urls')),
    path('analytics_reports/', include('analytics_reports.urls')),
    path('gameplay_data/', include('gameplay_data.urls')),
    path('dashboard/', include('dashboard.urls')),
    path("public_hive/", include("public_hive.urls")),
    path("health", health),
    path("health/db", health_db),
    
    path('', home, name='home'),
]
