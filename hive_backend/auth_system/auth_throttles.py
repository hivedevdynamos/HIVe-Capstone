# from rest_framework.throttling import UserRateThrottle

# class LoginThrottle(UserRateThrottle):
#     rate = "5/min"

# class SignupRateThrottle(UserRateThrottle):
#     rate = "3/min"

# class ResendVerificationThrottle(UserRateThrottle):
#     rate = "1/min"

# class PasswordResetRateThrottle(UserRateThrottle):
#     rate = "2/min"

from rest_framework.throttling import UserRateThrottle, AnonRateThrottle


class LoginThrottle(UserRateThrottle):
    scope = "login"
    rate = "5/min"


class SignupRateThrottle(UserRateThrottle):
    scope = "signup"
    rate = "3/min"


class ResendVerificationThrottle(UserRateThrottle):
    scope = "resend_verification"
    rate = "1/min"


class PasswordResetRateThrottle(UserRateThrottle):
    scope = "password_reset"
    rate = "2/min"


class AccountAppealThrottle(AnonRateThrottle):
    scope = "account_appeal"
    rate = "3/min"