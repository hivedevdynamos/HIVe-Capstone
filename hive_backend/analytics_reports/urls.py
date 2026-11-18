from django.urls import path
from . import views

urlpatterns = [
    # Report generation — cron-job.org trigger via generate-report-auto endpoint
    path('generate-report/',            views.generate_report,          name='generate_report'),
    path('generate-report-auto/', views.generate_report_auto, name='generate_report_auto'),

    # Reports
    path('reports/',                    views.get_all_reports,          name='all_reports'),
    path('reports/<int:report_id>/',    views.get_report_detail,        name='report_detail'),
    # path('reports/<int:report_id>/regenerate-insight/', views.regenerate_insight, name='regenerate_insight'),  # disabled: not used

    # Player Analytics — threads
    path('threads/',                    views.get_threads,              name='all_threads'),
    path('threads/<int:thread_id>/',    views.get_thread_analytics,     name='thread_analytics'),
    path('reports/<int:report_id>/edit-insight/', views.edit_insight,   name='edit_insight'),

    # Player Analytics — ML models
    path('ml-models/',                  views.get_all_ml_models,        name='all_ml_models'),
    path('ml-models/<int:model_id>/',   views.get_ml_model_detail,      name='ml_model_detail'),

    # Player Analytics — Report PDF Export
    path('reports/<int:report_id>/export-pdf/', views.export_report_pdf, name='export_report_pdf'),

    # Player Analytics — Raw Data
    path('raw-data/', views.get_raw_data, name='raw_data'),
]