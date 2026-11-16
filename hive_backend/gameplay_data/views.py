from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes,
)
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.db import transaction
from rest_framework import status
import json
from geopy.geocoders import Nominatim
from geopy.exc import GeocoderTimedOut, GeocoderServiceError, GeocoderUnavailable

from risk_pipeline.models import Session, Assessment
from .models import GameThread
from rest_framework.permissions import BasePermission
from django.conf import settings
import hmac

# ----------------------------------------------------------------------
# Shared game key.
# Unity sends it in the header: X-Game-Key
# If GAME_API_KEY is not set in the environment, the check is skipped
# (handy for local development).
# ----------------------------------------------------------------------
class HasGameKey(BasePermission):
    message = 'Invalid.'

    def has_permission(self, request, view):
        expected = getattr(settings, 'GAME_API_KEY', None)
        if not expected:
            return True
        provided = request.headers.get('X-Game-Key', '')
        return hmac.compare_digest(provided.encode(), expected.encode())

@api_view(['GET'])
@authentication_classes([])
@permission_classes([HasGameKey])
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
                'thread_id': session.thread_id_id if hasattr(session, 'thread_id_id') else session.thread_id,
            },
            status=status.HTTP_200_OK,
        )

    # No active session -> Fetch all completed thread IDs for this token
    completed_threads = list(
        Session.objects.filter(sess_token=sess_token, sess_is_active=False)
        .values_list('thread_id', flat=True)
        .distinct()
    )

    return Response({'found': False, 'completed_threads': completed_threads}, status=status.HTTP_200_OK)

@api_view(['GET'])
@authentication_classes([])
@permission_classes([AllowAny])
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
        print(f"Location JSON error: {e} | raw={location_data_str!r}")
    except (GeocoderTimedOut, GeocoderUnavailable, GeocoderServiceError) as e:
        print(f"Geocoding error: {e}")
    except Exception as e:
        # A failed lookup should never stop the player's session from being saved.
        print(f"Unexpected location error: {e}")

    return "Unknown Location"

@api_view(['POST'])
@authentication_classes([])
@permission_classes([HasGameKey])
def save_player_demographics(request):
    sess_token = request.data.get('sess_token')
    nickname = request.data.get('nickname', 'Anonymous player')
    age = request.data.get('age', None)
    sex = request.data.get('sex', None)
    raw_location = request.data.get('location', None)
    thread_id = request.data.get('thread_id')

    clean_location = resolve_location_name(raw_location)

    # Finished session lookup
    finished_session = (
        Session.objects.filter(sess_token=sess_token, thread_id=thread_id, sess_is_active=True)
        .order_by('-sess_started_at')
        .first()
    )

    if finished_session:
        return Response({'Finished Session ID': finished_session.pk}, status=status.HTTP_200_OK,)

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
    except Exception as e:
        return Response({"status": False, "error": f"Failed to save player demographics: {e}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR,)

    return Response({'sess_id': session.pk}, status=status.HTTP_201_CREATED,)

@api_view(['POST'])
@authentication_classes([])
@permission_classes([HasGameKey])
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
    assessment = Assessment.objects.filter(sess=completed_session).first()

    if not assessment:
        return Response({'error': 'Assessment feedback not found'}, status=status.HTTP_404_NOT_FOUND)

    # Get the assess_feedback column value
    feedback_text = assessment.assess_feedback

    return Response({'assessment_feedback': feedback_text}, status=status.HTTP_200_OK)