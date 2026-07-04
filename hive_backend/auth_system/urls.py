from django.urls import path
from . import views

urlpatterns = [
    path('signup_community/', views.signup_community, name='signup_community'),
    path('oauth/callback/', views.oauth_callback_exchange, name='oauth_callback_exchange'),
    path('register_clinic/', views.register_clinic, name='register_clinic'),
    path('signin/', views.signin, name='signin'),
    path('logout_view/', views.logout_view, name='logout_view'),

    path('resend_verification/', views.resend_verification, name='resend_verification'),
    path('confirm-email/<str:key>/', views.confirm_email, name='account_confirm_email'),

    path('current_user/', views.current_user, name='current_user'),
    path('update_account/', views.update_account, name='update_account'),
    path('get_csrf/', views.get_csrf, name='get_csrf'),

    path('forgot_password/', views.forgot_password, name='forgot_password'),
    path('validate_reset_token/', views.validate_reset_token, name='validate_reset_token'),
    path('reset_password/', views.reset_password, name='reset_password'),

    path('req_invitation_code/', views.req_invitation_code, name='req_invitation_code'),
    path('validate_invitation_code/', views.validate_invitation_code, name='validate_invitation_code'),
    path('admin_register/', views.admin_register, name='admin_register'),
]