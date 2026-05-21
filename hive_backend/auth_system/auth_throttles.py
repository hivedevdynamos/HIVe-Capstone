from rest_framework.throttling import UserRateThrottle

class LoginThrottle(UserRateThrottle):
    rate = "5/min"

class SignupRateThrottle(UserRateThrottle):
    rate = "3/min"

class ResendVerificationThrottle(UserRateThrottle):
    rate = "1/min"

class PasswordResetRateThrottle(UserRateThrottle):
    rate = "2/min"