from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes,
)
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from django.db import transaction
from django.utils import timezone
from rest_framework import status

from risk_pipeline.models import Session
from .models import GameThread, GameBeat, BeatProgress

# ==========================================
# STEP 1: RESOLVE SESSION
# ==========================================
@api_view(['GET'])
@authentication_classes([])
@permission_classes([AllowAny])
def resolve_session(request):
    """
    Checks if an existing device token has an ACTIVE session in progress.
    Called on game boot if local token exists.
    """
    # FIX: Use query_params for GET requests
    sess_token = request.query_params.get('sess_token')

    if not sess_token:
        return Response({'error': 'sess_token is required'}, status=status.HTTP_400_BAD_REQUEST)

    # Lookup active session (Branch A check)
    session = (
        Session.objects
        .filter(sess_token=sess_token, sess_is_active=True)
        .order_by('-sess_started_at')
        .first()
    )

    if session:
        # Helper function to obtain active beat ID from BEAT_PROGRESS
        current_beat_id = get_current_beat(session.id)
        
        return Response({
            'found': True,
            'sess_id': session.id,
            'thread_id': session.thread_id,
            'sess_tone': session.sess_tone,
            'current_beat_id': current_beat_id,
        }, status=status.HTTP_200_OK)

    # Branch B: Token exists, but no active session found
    return Response({'found': False}, status=status.HTTP_200_OK)


# ==========================================
# STEP 2: THREAD SELECTION & SESSION INIT
# ==========================================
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


@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
def start_or_resume_thread(request):
    """
    Handles thread selection. Resolves Branch C (Finished) or Branch D (New Session).
    """
    data = request.data
    sess_token = data.get('sess_token')
    thread_id = data.get('thread_id')

    if not sess_token or not thread_id:
        return Response({'error': 'sess_token and thread_id are required'}, status=status.HTTP_400_BAD_REQUEST)

    # 1. BRANCH C CHECK: Has the player already completed this thread?
    finished_session = (
        Session.objects
        .filter(sess_token=sess_token, thread_id=thread_id, sess_is_active=False)
        .order_by('-sess_started_at')
        .first()
    )

    if finished_session:
        return Response({
            'branch': 'C',
            'sess_id': finished_session.id
        }, status=status.HTTP_200_OK)

    # 2. BRANCH D: Create fresh session and initialize progress atomically
    
    # Pre-check: Ensure the target thread actually has beats configured
    entry_beat = (
        GameBeat.objects
        .filter(thread_id=thread_id)
        .order_by('beat_order_index')
        .first()
    )

    if not entry_beat:
        return Response({'error': 'Selected thread has no beats available.'}, status=status.HTTP_400_BAD_REQUEST)

    with transaction.atomic():
        # Create Session row
        session = Session.objects.create(
            sess_token=sess_token,
            sess_nickname=data.get('nickname'),
            sess_age=data.get('age'),
            sess_sex=data.get('sex'),
            sess_location=data.get('location'),
            sess_is_active=True,
            sess_started_at=timezone.now(),
            thread_id=thread_id,
        )

        # Create first BeatProgress row (where player starts)
        BeatProgress.objects.create(
            sess_id=session.id,
            beat_id=entry_beat.id,
            prog_is_completed=False,
        )

    return Response({
        'branch': 'D',
        'sess_id': session.id,
        'first_beat_id': entry_beat.id,
    }, status=status.HTTP_201_CREATED)

# Step 3
def get_current_beat(session):
    """The single source of truth for 'where is this player right now.'"""
    progress = (BeatProgress.objects
                .filter(sess_id=session.id, prog_is_completed=False)
                .order_by('-id')
                .first())

    if progress:
        return progress.beat_id

    # Defensive fallback only — normal fresh sessions already get their
    # first row created atomically in start_or_resume_thread (Step 2, Branch D).
    # This branch only fires if that row is somehow missing.
    entry_beat = (GameBeat.objects
                  .filter(thread_id=session.thread_id)
                  .order_by('beat_order_index')
                  .first()
    )
    
    BeatProgress.objects.create(sess_id=session.id, beat_id=entry_beat.id, prog_is_completed=False)

    return entry_beat.id
