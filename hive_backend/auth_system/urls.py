from django.urls import path
from . import views

urlpatterns = [
    path('get_csrf/', views.get_csrf, name='get_csrf'),
    path('signup_community/', views.signup_community, name='signup_community'),
    path('resend_verification/', views.resend_verification, name='resend_verification'),
    path('confirm-email/<str:key>/', views.confirm_email, name='account_confirm_email'),
    path('signin/', views.signin, name='signin'),
    path('current_user/', views.current_user, name='current_user'),
    path('logout_view/', views.logout_view, name='logout_view'),
]