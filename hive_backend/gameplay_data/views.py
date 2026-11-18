import hmac
import json
import logging

from django.conf import settings
from django.db import IntegrityError, transaction
from geopy.exc import GeocoderTimedOut, GeocoderServiceError, GeocoderUnavailable
from geopy.geocoders import Nominatim
from rest_framework import status
from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes,
    throttle_classes,
)
from rest_framework.permissions import AllowAny, BasePermission
from rest_framework.response import Response

from risk_pipeline.models import Session, Assessment
from .models import GameThread
from .throttles import GAME_THROTTLES

logger = logging.getLogger(__name__)

# ----------------------------------------------------------------------
# Shared game key.
# Unity sends it in the header: X-Game-Key
# If GAME_API_KEY is not set in the environment, the check is skipped
# (handy for local development) — but only when DEBUG is on. In production
# a missing key rejects every request.
# ----------------------------------------------------------------------
class HasGameKey(BasePermission):
    message = 'Invalid.'

    def has_permission(self, request, view):
        expected = getattr(settings, 'GAME_API_KEY', None)
        if not expected:
            return settings.DEBUG
        provided = request.headers.get('X-Game-Key', '')
        return hmac.compare_digest(provided.encode(), expected.encode())


def _parse_positive_int(value):
    """Returns value as a positive int, or None if it isn't one."""
    try:
        number = int(value)
    except (TypeError, ValueError):
        return None
    return number if number > 0 else None


@api_view(['GET'])
@authentication_classes([])
@permission_classes([HasGameKey])
@throttle_classes(GAME_THROTTLES)
def resolve_session(request):
    sess_token = request.query_params.get('sess_token')

    if not sess_token:
        return Response(
            {'error': 'sess_token is required'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Active session lookup
    session = (
        Session.objects.filter(sess_token=sess_token, sess_is_active=True)
        .order_by('-sess_started_at')
        .first()
    )

    if session:
        return Response(
            {
                'found': True,
                'sess_id': session.pk,
                'thread_id': session.thread_id,
            },
            status=status.HTTP_200_OK,
        )

    # No active session -> Fetch all completed thread IDs for this token
    completed_threads = list(
        Session.objects.filter(sess_token=sess_token, sess_is_active=False)
        .exclude(thread__isnull=True)
        .values_list('thread_id', flat=True)
        .distinct()
    )

    return Response({'found': False, 'completed_threads': completed_threads}, status=status.HTTP_200_OK)

@api_view(['GET'])
@authentication_classes([])
@permission_classes([AllowAny])
@throttle_classes(GAME_THROTTLES)
def list_threads(request):
    """
    Returns active threads for the player selection screen.
    """
    threads = GameThread.objects.filter(thread_is_active=True).values(
        'thread_id', 'thread_name', 'thread_desc'
    )

    return Response(list(threads), status=status.HTTP_200_OK)

# Values the game sends when no coordinates are available.
NO_LOCATION_VALUES = ["null", "disabled", "failed", "denied"]

def resolve_location_name(location_data_str):
    """
    Parses a JSON location string containing latitude/longitude
    and converts it into a City, Municipality, or Province name using geopy.
    """
    if not location_data_str or location_data_str in NO_LOCATION_VALUES:
        return "Unknown Location"

    try:
        data = json.loads(location_data_str)
        lat = data.get("latitude")
        lon = data.get("longitude")

        if lat is None or lon is None:
            return "Unknown Location"

        # Initialize Geopy Nominatim geocoder (specify a unique user_agent for compliance).
        # The default timeout is 1 second, which often fails on a server.
        geolocator = Nominatim(user_agent="hive_game_backend", timeout=10)

        # Reverse lookup (language='en' ensures English names like "Cebu City")
        location = geolocator.reverse((lat, lon), exactly_one=True, language="en")

        if location and location.raw.get("address"):
            address = location.raw["address"]

            # Extract city/town/municipality or fallback to province/state
            city_or_town = (
                address.get("city") or
                address.get("town") or
                address.get("municipality") or
                address.get("village") or
                address.get("county") or
                address.get("state") or
                "Unknown Location"
            )
            return city_or_town

    except json.JSONDecodeError as e:
        logger.warning("Location JSON error: %s | raw=%r", e, location_data_str)
    except (GeocoderTimedOut, GeocoderUnavailable, GeocoderServiceError) as e:
        logger.warning("Geocoding error: %s", e)
    except Exception as e:
        # A failed lookup should never stop the player's session from being saved.
        logger.warning("Unexpected location error: %s", e)

    return "Unknown Location"

@api_view(['POST'])
@authentication_classes([])
@permission_classes([HasGameKey])
@throttle_classes(GAME_THROTTLES)
def save_player_demographics(request):
    sess_token = request.data.get('sess_token')
    thread_id = request.data.get('thread_id')

    if not sess_token:
        return Response({'error': 'sess_token is required'}, status=status.HTTP_400_BAD_REQUEST,)

    # Finished session lookup
    # Resume check first: if an active session already exists for this
    # token + thread, return it without validating or geocoding anything.
    # (Response key kept as-is for the Unity client.)
    active_session = (
        Session.objects.filter(sess_token=sess_token, thread_id=thread_id, sess_is_active=True)
        .order_by('-sess_started_at')
        .first()
    )

    if active_session:
        return Response({'Finished Session ID': active_session.pk}, status=status.HTTP_200_OK,)

    # sess_token is unique (one token = one thread). If the token already has a
    # session here it is a completed one, or it belongs to another thread, so a
    # second session can never be created for it.
    if Session.objects.filter(sess_token=sess_token).exists():
        return Response({'error': 'This token has already been used.'}, status=status.HTTP_409_CONFLICT,)

    nickname = str(request.data.get('nickname') or 'Anonymous player')[:100]

    age = _parse_positive_int(request.data.get('age'))
    if age is None:
        return Response({'error': 'age is required and must be a positive integer'}, status=status.HTTP_400_BAD_REQUEST,)

    sex = request.data.get('sex')
    if not isinstance(sex, str) or not sex.strip():
        return Response({'error': 'sex is required'}, status=status.HTTP_400_BAD_REQUEST,)
    sex = sex.strip()[:20]

    # Geocode only when we are actually creating a session
    clean_location = resolve_location_name(request.data.get('location', None))

    try:
        with transaction.atomic():
            session = Session.objects.create(
                    sess_token=sess_token,
                    sess_tone=None,
                    sess_nickname=nickname,
                    sess_age=age,
                    sess_sex=sex,
                    sess_location=clean_location,
                    sess_is_active=True,
                    thread_id=thread_id
                )
    except IntegrityError:
        # Lost a race against a concurrent request using the same token
        return Response({'error': 'This token has already been used.'}, status=status.HTTP_409_CONFLICT,)
    except Exception:
        logger.exception("Failed to save player demographics")
        return Response({"status": False, "error": "Failed to save player demographics."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR,)

    return Response({'sess_id': session.pk}, status=status.HTTP_201_CREATED,)

@api_view(['POST'])
@authentication_classes([])
@permission_classes([HasGameKey])
@throttle_classes(GAME_THROTTLES)
def get_assessment_feedback(request):
    sess_token = request.data.get('sess_token')
    thread_id = request.data.get('thread_id')

    if sess_token is None:
        return Response({'error': 'sess_token is required'}, status=status.HTTP_400_BAD_REQUEST,)

    if thread_id is None:
        return Response({'error': 'thread_id is required'}, status=status.HTTP_400_BAD_REQUEST,)

    completed_session = (
        Session.objects.filter(sess_token=sess_token, thread_id=thread_id, sess_is_active=False)
        .order_by('-sess_started_at')
        .first()
    )

    if not completed_session:
        return Response({'error': 'No completed session found'}, status=status.HTTP_404_NOT_FOUND)

    # Fetch the assessment matching the completed session
    # (only a successfully completed assessment has feedback)
    assessment = (
        Assessment.objects.filter(sess=completed_session, assess_is_success=True)
        .order_by('-assess_id')
        .first()
    )

    if not assessment or assessment.assess_feedback is None:
        return Response({'error': 'Assessment feedback not found'}, status=status.HTTP_404_NOT_FOUND)

    # Get the assess_feedback column value
    feedback_text = assessment.assess_feedback

    return Response({'assessment_feedback': feedback_text}, status=status.HTTP_200_OK)