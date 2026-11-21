from corsheaders.defaults import default_headers
from django.core.exceptions import ImproperlyConfigured
from pathlib import Path
from dotenv import load_dotenv
from datetime import timedelta as _td
import os

# Base Directory
BASE_DIR = Path(__file__).resolve().parent.parent

# Load environment variables (.env is only used locally; Render uses dashboard env vars)
load_dotenv(BASE_DIR / '.env')


def env_bool(name, default=False):
    return os.environ.get(name, str(default)).strip().lower() in ('1', 'true', 'yes')


def env_list(name):
    """Comma-separated env var -> list, ignoring empty entries."""
    return [v.strip() for v in os.environ.get(name, '').split(',') if v.strip()]


# ---------------------------------------------------------------------------
# Core / security
# ---------------------------------------------------------------------------
SECRET_KEY = os.environ.get('DJANGO_SECRET_KEY')
if not SECRET_KEY:
    raise ImproperlyConfigured('DJANGO_SECRET_KEY is not set')

DEBUG = env_bool('DJANGO_DEBUG', False)

# Local-only: enables the survey dataset upload endpoint. Never set on Render.
ALLOW_DATASET_UPLOAD = env_bool('ALLOW_DATASET_UPLOAD', False)

GAME_API_KEY = os.environ.get('GAME_API_KEY')

# Frontend (Vercel) URL: scheme included, no trailing slash,
# e.g. https://hivechainofchoices.app
FRONTEND_URL = os.environ.get(
    'FRONTEND_URL', 'http://localhost:5173' if DEBUG else ''
).rstrip('/')
if not FRONTEND_URL:
    raise ImproperlyConfigured('FRONTEND_URL is not set')

# e.g. api.hivechainofchoices.app (comma-separated for more than one)
ALLOWED_HOSTS = env_list('DJANGO_ALLOWED_HOSTS')
_render_host = os.environ.get('RENDER_EXTERNAL_HOSTNAME')  # set automatically by Render
if _render_host:
    ALLOWED_HOSTS.append(_render_host)
if DEBUG:
    ALLOWED_HOSTS += ['localhost', '127.0.0.1']

# Must include the scheme, e.g. https://hivechainofchoices.app
CSRF_TRUSTED_ORIGINS = env_list('CSRF_TRUSTED_ORIGINS') or [FRONTEND_URL]

# Render terminates TLS and forwards the original protocol in this header
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

# Shared cookie / CORS settings
SESSION_COOKIE_SAMESITE = 'Lax'   # frontend and API share hivechainofchoices.app => same-site
CSRF_COOKIE_SAMESITE = 'Lax'
SESSION_COOKIE_HTTPONLY = True
# If your frontend JS must READ the csrftoken cookie, set CSRF_COOKIE_HTTPONLY=False
# and COOKIE_DOMAIN=.hivechainofchoices.app in Render's env vars.
CSRF_COOKIE_HTTPONLY = env_bool('CSRF_COOKIE_HTTPONLY', True)
CSRF_COOKIE_DOMAIN = os.environ.get('COOKIE_DOMAIN') or None

CORS_ALLOW_ALL_ORIGINS = False
CORS_ALLOW_CREDENTIALS = True
CORS_ALLOW_HEADERS = list(default_headers) + ['x-csrftoken']
CORS_EXPOSE_HEADERS = ['Content-Disposition']

if not DEBUG:
    # Production
    SECURE_SSL_REDIRECT = True
    # Don't redirect uptime pings / platform health checks
    SECURE_REDIRECT_EXEMPT = [r'^health$', r'^health/db$']
    SECURE_HSTS_SECONDS = 31536000
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_CONTENT_TYPE_NOSNIFF = True
    X_FRAME_OPTIONS = 'DENY'
    CORS_ALLOWED_ORIGINS = [FRONTEND_URL]
else:
    # Development
    SECURE_SSL_REDIRECT = False
    SECURE_HSTS_SECONDS = 0
    SECURE_HSTS_INCLUDE_SUBDOMAINS = False
    SECURE_HSTS_PRELOAD = False
    SESSION_COOKIE_SECURE = False
    CSRF_COOKIE_SECURE = False
    SESSION_COOKIE_DOMAIN = None
    CORS_ALLOWED_ORIGINS = [
        "http://localhost:5173",
        "http://localhost:5175",
    ]

# ---------------------------------------------------------------------------
# Static files (WhiteNoise)
# ---------------------------------------------------------------------------
STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
STATICFILES_DIRS = [
    BASE_DIR / 'static',
]

STORAGES = {
    'default': {
        'BACKEND': 'django.core.files.storage.FileSystemStorage',
    },
    'staticfiles': {
        'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage',
    },
}

# ---------------------------------------------------------------------------
# Application
# ---------------------------------------------------------------------------
INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'django.contrib.sites',

    'corsheaders',
    'rest_framework',
    'rest_framework_simplejwt',

    'allauth',
    'allauth.account',
    'allauth.socialaccount',
    'allauth.socialaccount.providers.google',

    'guardian',
    'csp',

    'auth_system',
    'admin_account',
    'rule_based_feedback',
    'risk_pipeline',
    'notif_activity',
    'doh_data',
    'submission',
    'official_posts',
    'analytics_reports',
    'gameplay_data',
    'dashboard',
    'public_hive',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'allauth.account.middleware.AccountMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
    'csp.middleware.CSPMiddleware',
]

# ---------------------------------------------------------------------------
# REST framework
# ---------------------------------------------------------------------------
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'auth_system.authentication.CookieJWTAuthentication',
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticated',
    ),
    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "anon": "20/min",
        "user": "100/min",
        "game_ip": "300/min",     # per IP, shared by everyone on one school network
        "game_token": "30/min",   # per player (sess_token)
    },
    # Behind Render's proxy every request would otherwise share one IP, so all
    # anonymous users would share a single 20/min bucket. Use 2 if you later put
    # Cloudflare's proxy in front of Render.
    "NUM_PROXIES": int(os.environ.get('NUM_PROXIES', '1')),
    "EXCEPTION_HANDLER": "auth_system.custom_exception_handler.custom_exception_handler",
}

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': _td(minutes=60),
    'REFRESH_TOKEN_LIFETIME': _td(days=7),
    'ROTATE_REFRESH_TOKENS': False,
    'AUTH_HEADER_TYPES': ('Bearer',),
}

ROOT_URLCONF = 'hive_backend.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [BASE_DIR / 'templates'],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
                'hive_backend.settings_frontend.frontend_url',
            ],
        },
    },
]

WSGI_APPLICATION = 'hive_backend.wsgi.application'

# ---------------------------------------------------------------------------
# Database: Supabase TRANSACTION POOLER (port 6543)
#   POSTGRES_HOST     = aws-0-<region>.pooler.supabase.com  (the pooler host, not db.<ref>.supabase.co)
#   POSTGRES_USER     = postgres.<project-ref>
#   POSTGRES_PORT     = 6543
#   POSTGRES_SSL      = True
# ---------------------------------------------------------------------------
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': os.environ.get('POSTGRES_DB', 'postgres'),
        'USER': os.environ.get('POSTGRES_USER'),
        'PASSWORD': os.environ.get('POSTGRES_PASSWORD'),
        'HOST': os.environ.get('POSTGRES_HOST'),
        'PORT': os.environ.get('POSTGRES_PORT', '6543'),
        'CONN_MAX_AGE': 0,                      # let the pooler manage connections
        'DISABLE_SERVER_SIDE_CURSORS': True,    # required for transaction pooling
        'OPTIONS': {
            'sslmode': 'require' if env_bool('POSTGRES_SSL', False) else 'disable',
        },
    },
}

# psycopg 3 uses prepared statements, which break in transaction pooling mode.
# (psycopg2 does not support this option, so only set it when psycopg 3 is installed.)
try:
    import psycopg  # noqa: F401
    DATABASES['default']['OPTIONS']['prepare_threshold'] = None
except ImportError:
    pass

# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

AUTHENTICATION_BACKENDS = (
    'django.contrib.auth.backends.ModelBackend',
    'guardian.backends.ObjectPermissionBackend',
    'allauth.account.auth_backends.AuthenticationBackend',
)

ANONYMOUS_USER_ID = -1
# Remember to change Site id=1's domain from example.com to api.hivechainofchoices.app
# (Django admin -> Sites) after the first deploy.
SITE_ID = 1

# Allauth account settings (email verification only)
ACCOUNT_LOGIN_METHODS = {"email"}
ACCOUNT_SIGNUP_FIELDS = ["email*", "password1*", "password2*"]
ACCOUNT_EMAIL_VERIFICATION = os.environ.get('ACCOUNT_EMAIL_VERIFICATION', 'mandatory')
ACCOUNT_DEFAULT_HTTP_PROTOCOL = 'http' if DEBUG else 'https'

# Redirect to our custom callback that will set JWT tokens
LOGIN_REDIRECT_URL = '/auth_system/oauth/callback/'

SOCIALACCOUNT_PROVIDERS = {
    'google': {
        'SCOPE': [
            'profile',
            'email',
        ],
        'AUTH_PARAMS': {
            'access_type': 'online',
            'prompt': 'select_account',
        },
        'APP': {
            'client_id': os.environ.get('GOOGLE_CLIENT_ID'),
            'secret': os.environ.get('GOOGLE_CLIENT_SECRET'),
            'key': ''
        }
    }
}

SOCIALACCOUNT_AUTO_SIGNUP = True
SOCIALACCOUNT_EMAIL_VERIFICATION = 'none'
SOCIALACCOUNT_QUERY_EMAIL = True
SOCIALACCOUNT_LOGIN_ON_GET = True
ACCOUNT_ADAPTER = 'auth_system.adapters.AsyncAccountAdapter'
SOCIALACCOUNT_ADAPTER = 'auth_system.adapters.CustomSocialAccountAdapter'

# ---------------------------------------------------------------------------
# Content Security Policy (applies to backend responses only: admin, allauth pages)
# ---------------------------------------------------------------------------
CONTENT_SECURITY_POLICY = {
    'DIRECTIVES': {
        'default-src': ("'self'",),
        'script-src': ("'self'",),
        'style-src': (
            "'self'",
            'fonts.googleapis.com',
            'https://unpkg.com',
            "'sha256-xLom2GY1EHYm0Q4HP2B/ej7dQ8qmom81YPgNG5b9KkU='",
            "'sha256-3DgCmLcirOgAHeb/hCOOMxb/dVuhgkoSJB26C6bytz0='",
        ),
        'font-src': ("'self'", 'fonts.gstatic.com'),
        'img-src': ("'self'", 'data:'),
        'connect-src': ("'self'", FRONTEND_URL),
    }
}

# ---------------------------------------------------------------------------
# Email: Postmark over SMTP port 2525
# Render free services block outbound ports 25, 465 and 587.
# The sender domain must be verified in Postmark (DKIM + Return-Path DNS records).
# ---------------------------------------------------------------------------
EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST = 'smtp.postmarkapp.com'
EMAIL_PORT = int(os.environ.get('EMAIL_PORT', '2525'))
EMAIL_HOST_USER = os.environ.get('POSTMARK_API_TOKEN')
EMAIL_HOST_PASSWORD = os.environ.get('POSTMARK_API_TOKEN')
EMAIL_USE_TLS = True
EMAIL_TIMEOUT = 10  # fail fast instead of hanging a worker
DEFAULT_FROM_EMAIL = os.environ.get('DEFAULT_FROM_EMAIL', 'noreply@hivechainofchoices.app')
SERVER_EMAIL = DEFAULT_FROM_EMAIL

# ---------------------------------------------------------------------------
# Third-party services
# ---------------------------------------------------------------------------
# Google reCAPTCHA
RECAPTCHA_SITE_KEY = os.environ.get('RECAPTCHA_SITE_KEY')
RECAPTCHA_SECRET_KEY = os.environ.get('RECAPTCHA_SECRET_KEY')
RECAPTCHA_VERIFY_URL = 'https://www.google.com/recaptcha/api/siteverify'
RECAPTCHA_MINIMUM_SCORE = 0.5

# Supabase
SUPABASE_URL = os.environ.get('SUPABASE_URL')
SUPABASE_SERVICE_ROLE_KEY = os.environ.get('SUPABASE_SERVICE_ROLE_KEY')

# For cron jobs
REPORT_GENERATION_SECRET = os.environ.get('REPORT_GENERATION_SECRET', '')

# Gemini LLM
GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY', '')

# ---------------------------------------------------------------------------
# Localization
# ---------------------------------------------------------------------------
LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'Asia/Manila'
USE_I18N = True
USE_TZ = True

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# ---------------------------------------------------------------------------
# Logging: send errors to stdout so they show up in Render's log viewer
# ---------------------------------------------------------------------------
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {
        'console': {'class': 'logging.StreamHandler'},
    },
    'root': {
        'handlers': ['console'],
        'level': os.environ.get('DJANGO_LOG_LEVEL', 'INFO'),
    },
}

ITCH_API_KEY = os.environ.get("ITCH_API_KEY")
ITCH_GAME_ID = os.environ.get("ITCH_GAME_ID")