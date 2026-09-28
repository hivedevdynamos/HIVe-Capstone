from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes,
)
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.db import transaction
from django.utils import timezone
from rest_framework import status
import json
from geopy.geocoders import Nominatim
from geopy.exc import GeocoderTimedOut, GeocoderServiceError

from risk_pipeline.models import Session
from .models import GameThread, GameBeat, BeatProgress

# ==========================================
# STEP 1: RESOLVE SESSION
# ==========================================
@api_view(['GET'])
@authentication_classes([])
@permission_classes([AllowAny])
def resolve_session(request):
    sess_token = request.query_params.get('sess_token')

    if not sess_token:
        return Response(
            {'error': 'sess_token is required'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Branch A Check: Active session lookup
    session = (
        Session.objects.filter(sess_token=sess_token, sess_is_active=True)
        .order_by('-sess_started_at')
        .first()
    )

    if session:
        # Find active incomplete beat_id
        active_progress = BeatProgress.objects.filter(
            sess_id=session.pk, prog_is_completed=False
        ).first()

        current_beat_id = active_progress.beat_id_id if active_progress else None

        return Response(
            {
                'found': True,
                'sess_id': session.pk,
                'thread_id': session.thread_id_id if hasattr(session, 'thread_id_id') else session.thread_id,
                'sess_tone': getattr(session, 'sess_tone', 'NEUTRAL'),
                'current_beat_id': current_beat_id,
            },
            status=status.HTTP_200_OK,
        )

    # Branch B: No active session
    return Response({'found': False}, status=status.HTTP_200_OK)

# ==========================================
# STEP 2: STARTING THE GAME THREAD
# ==========================================
def resolve_location_name(location_data_str):
    """
    Parses a JSON location string containing latitude/longitude 
    and converts it into a City, Municipality, or Province name using geopy.
    """
    if not location_data_str or location_data_str in ["null", "disabled", "failed"]:
        return "Unknown Location"

    try:
        data = json.loads(location_data_str)
        lat = data.get("latitude")
        lon = data.get("longitude")

        if lat is None or lon is None:
            return "Unknown Location"

        # Initialize Geopy Nominatim geocoder (specify a unique user_agent for compliance)
        geolocator = Nominatim(user_agent="hive_game_backend")
        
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

    except (json.JSONDecodeError, GeocoderTimedOut, GeocoderServiceError) as e:
        print(f"Geocoding error: {e}")
        return "Unknown Location"

    return "Unknown Location"

@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
def save_player_demographics(request):
    sess_token = request.data.get('sess_token')
    nickname = request.data.get('nickname', 'Anonymous player')
    age = request.data.get('age', None)
    sex = request.data.get('sex', None)
    raw_location = request.data.get('location', None)
    thread_id = request.data.get('thread_id')

    clean_location = resolve_location_name(raw_location)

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
                    sess_is_sythetic=False,
                    thread_id=thread_id
                )

            BeatProgress.objects.create(
                prog_is_completed=False,
                sess_id=session,
                beat_id=GameBeat.objects.filter(thread_id=thread_id).order_by('beat_order_index').first()
            )
    except GameThread.DoesNotExist:
        return Response({"status": False, "error": f"GameThread with id {thread_id} does not exist."}, status=status.HTTP_400_BAD_REQUEST)
    except Exception as e:
        return Response({"status": False, "error": f"Failed to save player demographics: {e}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR,)

    return Response({"status": "success"}, status=status.HTTP_200_OK)









@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
def start_or_resume_thread(request):
    data = request.data
    sess_token = data.get('sess_token')
    thread_id = data.get('thread_id')

    if not sess_token or not thread_id:
        return Response(
            {'error': 'sess_token and thread_id are required'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # 1. Branch C Check: Finished session lookup
    finished_session = (
        Session.objects.filter(
            sess_token=sess_token, thread_id=thread_id, sess_is_active=False
        )
        .order_by('-sess_started_at')
        .first()
    )

    if finished_session:
        return Response(
            {'branch': 'C', 'sess_id': finished_session.pk},
            status=status.HTTP_200_OK,
        )

    # 2. Branch D: Fresh Session Creation
    entry_beat = (
        GameBeat.objects.filter(thread_id=thread_id)
        .order_by('beat_order_index')
        .first()
    )

    if not entry_beat:
        return Response(
            {'error': 'Selected thread has no configured beats.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    with transaction.atomic():
        session = Session.objects.create(
            sess_token=sess_token,
            sess_nickname=data.get('nickname'),
            sess_age=data.get('age'),
            sess_sex=data.get('sex'),
            sess_location=data.get('location'),
            sess_is_active=True,
            sess_started_at=timezone.now(),
            thread_id_id=thread_id,
        )

        BeatProgress.objects.create(
            sess_id=session,
            beat_id=entry_beat,
            prog_is_completed=False,
        )

    return Response(
        {
            'branch': 'D',
            'sess_id': session.pk,
            'first_beat_id': entry_beat.pk,
        },
        status=status.HTTP_201_CREATED,
    )


# ==========================================
# STEP 3: RESOLVE ACTIVE BEAT PROGRESS
# ==========================================
@api_view(['GET'])
@authentication_classes([])
@permission_classes([AllowAny])
def get_or_create_beat_progress(request):
    sess_id = request.query_params.get('sess_id')
    if not sess_id:
        return Response(
            {'error': 'sess_id is required'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        session = Session.objects.get(pk=sess_id, sess_is_active=True)
    except Session.DoesNotExist:
        return Response(
            {'error': 'Active session not found'},
            status=status.HTTP_404_NOT_FOUND,
        )

    progress = (
        BeatProgress.objects.filter(sess_id=session, prog_is_completed=False)
        .select_related('beat_id', 'beat_id__game_loc_id')
        .first()
    )

    if not progress:
        entry_beat = (
            GameBeat.objects.filter(thread_id=session.thread_id)
            .order_by('beat_order_index')
            .first()
        )

        if not entry_beat:
            return Response(
                {'error': 'No beats configured for this thread'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            progress = BeatProgress.objects.create(
                sess_id=session, beat_id=entry_beat, prog_is_completed=False
            )

    beat = progress.beat_id
    location = beat.game_loc_id

    return Response(
        {
            'prog_id': progress.pk,
            'sess_id': session.pk,
            'beat_id': beat.pk,
            'beat_name': beat.beat_name,
            'beat_objective': beat.beat_objective,
            'game_loc_id': location.pk,
            'game_loc_name': location.game_loc_name,
        },
        status=status.HTTP_200_OK,
    )