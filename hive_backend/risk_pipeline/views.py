from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .serializers import GameSessionSerializer
from .models import Assessment, PilotData

BEHAVIORAL_VARIABLES = [
    'condom_refusals',
    'casual_encounters',
    'safe_choice_count',
    'skip_testing',
    'substance_use',
    'peer_pressure',
    'delay_help',
]


def normalize_variable(times_chosen, total_opportunities):
    """
    Normalizes a single behavioral variable.
    Guard against zero denominator — should not occur per game design,
    but defensive against malformed payloads.
    """
    if total_opportunities <= 0:
        return 0.0
    return round(times_chosen / total_opportunities, 4)


def normalize_behavioral_data(behavioral_data):
    """
    Normalizes all 7 behavioral variables from the payload.
    Returns normalized feature dict including SAFE_RISK transform.
    """
    normalized = {}

    for variable in BEHAVIORAL_VARIABLES:
        variable_data = behavioral_data[variable]
        normalized[variable] = normalize_variable(
            times_chosen=variable_data['times_chosen'],
            total_opportunities=variable_data['total_opportunities']
        )

    # SAFE_RISK: inverts safe_choice_count so higher value = more risk
    normalized['safe_risk'] = round(1 - normalized.pop('safe_choice_count'), 4)

    return normalized


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def normalize_session(request):
    """
    API endpoint to normalize behavioral features from a game session.

    Request Body:
        - session_id:      UUID of the existing session — REQUIRED
        - behavioral_data: Dict of 7 behavioral variables, each with
                           times_chosen and total_opportunities — REQUIRED

    Returns:
        - 201: Normalized features stored successfully
        - 400: Invalid payload or session not found
        - 500: Normalization pipeline failed
    """
    try:
        serializer = GameSessionSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                {'error': serializer.errors},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Save assessment record with raw input features
        assessment = serializer.save()

        try:
            normalized_features = normalize_behavioral_data(
                serializer.validated_data['behavioral_data']
            )

            assessment.assess_normalized_features_json = normalized_features
            assessment.assess_is_success = True
            assessment.save()

            return Response(
                {
                    'data': {
                        'assess_id': assessment.assess_id,
                        'session_id': str(serializer.validated_data['session_id']),
                        'normalized_features': normalized_features,
                    },
                    'message': 'Behavioral features normalized successfully.',
                    'success': True,
                },
                status=status.HTTP_201_CREATED
            )

        except Exception as e:
            assessment.assess_is_success = False
            assessment.save()

            return Response(
                {'error': f'Normalization failed: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    except Exception as e:
        return Response(
            {'error': f'An error occurred during normalization: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# ============================================================================
# PHASE 2 — LABEL GENERATION
# ============================================================================

RISK_WEIGHTS = {
    'condom_refusals':  0.25,
    'casual_encounters': 0.20,
    'safe_risk':        0.15,
    'substance_use':    0.10,
    'skip_testing':     0.10,
    'peer_pressure':    0.10,
    'delay_help':       0.10,
}


def compute_weighted_score(normalized_features):
    """
    Computes weighted RiskScore from normalized features.
    Returns a float rounded to 4 decimal places.
    """
    score = sum(
        normalized_features[variable] * weight
        for variable, weight in RISK_WEIGHTS.items()
    )
    return round(score, 4)


def generate_training_label(weighted_score):
    """
    Maps weighted RiskScore to ordinal training label.
    0 = Low, 1 = Moderate, 2 = High
    """
    if weighted_score <= 0.33:
        return 0
    elif weighted_score <= 0.66:
        return 1
    else:
        return 2


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def generate_label(request):
    """
    API endpoint to generate a rule-based training label for a pilot session.

    Request Body:
        - assess_id: ID of an existing Assessment with normalized features — REQUIRED

    Returns:
        - 201: PilotData created with weighted score and training label
        - 400: Missing assess_id or normalization not yet completed
        - 404: Assessment not found
        - 409: PilotData already exists for this assessment
        - 500: Label generation failed
    """
    try:
        assess_id = request.data.get('assess_id')

        if not assess_id:
            return Response(
                {'error': 'assess_id is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            assessment = Assessment.objects.get(assess_id=assess_id)
        except Assessment.DoesNotExist:
            return Response(
                {'error': 'Assessment not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        if not assessment.assess_normalized_features_json:
            return Response(
                {'error': 'Assessment has no normalized features. Run normalization first.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Guard against duplicate PilotData for same assessment
        if PilotData.objects.filter(assess=assessment).exists():
            return Response(
                {'error': 'Training label already generated for this assessment.'},
                status=status.HTTP_409_CONFLICT
            )

        try:
            normalized_features = assessment.assess_normalized_features_json

            weighted_score = compute_weighted_score(normalized_features)
            training_label = generate_training_label(weighted_score)

            pilot_data = PilotData.objects.create(
                assess=assessment,
                pilot_weighted_score=weighted_score,
                pilot_training_label=training_label,
            )

            label_map = {0: 'Low', 1: 'Moderate', 2: 'High'}

            return Response(
                {
                    'data': {
                        'pilot_id': pilot_data.pilot_id,
                        'assess_id': assessment.assess_id,
                        'weighted_score': weighted_score,
                        'training_label': training_label,
                        'training_label_display': label_map[training_label],
                    },
                    'message': 'Training label generated successfully.',
                    'success': True,
                },
                status=status.HTTP_201_CREATED
            )

        except Exception as e:
            return Response(
                {'error': f'Label generation failed: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    except Exception as e:
        return Response(
            {'error': f'An error occurred during label generation: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


