import os
import joblib
import pandas as pd
import numpy as np
from django.utils import timezone
from django.conf import settings

from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .serializers import GameSessionSerializer, BehavioralDataSerializer, FeatsByLocationSerializer
from .models import Assessment, PilotData, MlModel, Session
from rule_based_feedback.models import Rule
from rule_based_feedback.views import evaluate_rule

from gameplay_data.views import HasGameKey

BEHAVIORAL_VARIABLES = [
    'condom_refusals',
    'casual_encounters',
    'safe_choice_count',
    'skip_testing',
    'substance_use',
    'peer_pressure',
    'delay_help',
]

# Feature order must match training exactly
FEATURE_ORDER = [
    'condom_refusals',
    'casual_encounters',
    'safe_risk',
    'skip_testing',
    'substance_use',
    'peer_pressure',
    'delay_help',
]

LABEL_MAP = {0: 'low', 1: 'moderate', 2: 'high'}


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
            assessment.assess_is_success = False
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


# ============================================================================
# PHASE 4 — PREDICTION
# ============================================================================

def load_active_model():
    ml_model = MlModel.objects.get(ml_model_is_active=True)
    
    # Resolve absolute path at runtime so it works across machines
    # file_path = ml_model.ml_model_file_path
    # if not os.path.isabs(file_path):
    #     file_path = os.path.join(settings.BASE_DIR, file_path)
    file_path = ml_model.ml_model_file_path.replace('\\', '/')
    if not os.path.isabs(file_path):
        file_path = os.path.join(settings.BASE_DIR, file_path)

    if not os.path.exists(file_path):
        raise ValueError(
            f'Model file not found at: {file_path}. '
            f'Ensure the .pkl file exists on disk.'
        )
    result = joblib.load(file_path)
    return result, ml_model


def get_rule_feedback(risk_level, normalized_features):
    """
    Calls rule_based_feedback evaluate_rule logic directly.
    Returns top 2 matched rule feedback as a list.
    """
    rules = Rule.objects.filter(
        rule_deactivated_at__isnull=True
    ).prefetch_related(
        'conditions__variable',
        'feedback_templates'
    ).order_by('rule_priority')

    matched_rules = []
    for rule in rules:
        if evaluate_rule(rule, normalized_features, risk_level):
            matched_rules.append(rule)
        if len(matched_rules) == 2:
            break

    feedback = []
    for rule in matched_rules:
        template = rule.feedback_templates.filter(
            feed_risk_level=risk_level
        ).first()
        if template:
            feedback.append({
                'rule_id': rule.rule_id,
                'rule_name': rule.rule_name,
                'rule_priority': rule.rule_priority,
                'feed_id': template.feed_id,
                'feed_risk_level': template.feed_risk_level,
                'feed_cause': template.feed_cause,
                'feed_reco': template.feed_reco,
            })

    # Fallback — no rules matched, return generic feedback based on risk level
    if not feedback:
        fallback_map = {
            'low': {
                'feed_cause': 'Your behavioral choices during this session reflect generally safe and informed decision-making.',
                'feed_reco':  'Continue practicing safe behaviors and stay informed about HIV prevention.',
            },
            'moderate': {
                'feed_cause': 'Your behavioral choices during this session show a mix of safe and risky decisions.',
                'feed_reco':  'Consider seeking more information about HIV prevention and practice consistent safe behaviors.',
            },
            'high': {
                'feed_cause': 'Your behavioral choices during this session reflect a pattern of high-risk decisions.',
                'feed_reco':  'It is strongly recommended to seek HIV testing, counseling, and adopt safer behavioral practices.',
            },
        }
        fallback = fallback_map.get(risk_level, {})
        feedback.append({
            'rule_id':        None,
            'rule_name':      'General Feedback',
            'rule_priority':  99,
            'feed_id':        None,
            'feed_risk_level': risk_level,
            'feed_cause':     fallback.get('feed_cause', ''),
            'feed_reco':      fallback.get('feed_reco', ''),
        })

    return feedback


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def predict_session(request):
    """
    API endpoint to predict HIV risk level for a game session.
    Runs OLR prediction then evaluates rule-based feedback.

    Request Body:
        - assess_id: ID of an existing Assessment with normalized features — REQUIRED

    Returns:
        - 201: Prediction complete with risk level, probabilities, and feedback
        - 400: Missing assess_id or normalization not yet completed
        - 404: Assessment not found
        - 409: Assessment already has a prediction
        - 500: Prediction failed
    """
    try:
        assess_id = request.data.get('assess_id')

        if not assess_id:
            return Response(
                {'error': 'assess_id is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            assessment = Assessment.objects.select_related('sess').get(
                assess_id=assess_id
            )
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

        # Guard against duplicate predictions
        if assessment.assess_final_risk_level is not None:
            return Response(
                {'error': 'Prediction already exists for this assessment.'},
                status=status.HTTP_409_CONFLICT
            )

        try:
            # ----------------------------------------------------------------
            # 1. Load active OLR model
            # ----------------------------------------------------------------
            olr_result, ml_model = load_active_model()

            # ----------------------------------------------------------------
            # 2. Build feature vector in fixed order
            # ----------------------------------------------------------------
            normalized = assessment.assess_normalized_features_json
            feature_vector = pd.DataFrame(
                [[normalized[feature] for feature in FEATURE_ORDER]],
                columns=FEATURE_ORDER
            )

            # ----------------------------------------------------------------
            # 3. Predict probabilities
            # ----------------------------------------------------------------
            probs = olr_result.predict(feature_vector).iloc[0].values
            low_prob     = round(float(probs[0]), 4)
            moderate_prob = round(float(probs[1]), 4)
            high_prob    = round(float(probs[2]), 4)

            predicted_label = int(np.argmax([low_prob, moderate_prob, high_prob]))
            final_risk_level = LABEL_MAP[predicted_label]

            # ----------------------------------------------------------------
            # 4. Get rule-based feedback
            # ----------------------------------------------------------------
            feedback = get_rule_feedback(final_risk_level, normalized)

            # ----------------------------------------------------------------
            # 5. Update Assessment
            # ----------------------------------------------------------------
            assessment.assess_low_prob      = low_prob
            assessment.assess_moderate_prob  = moderate_prob
            assessment.assess_high_prob     = high_prob
            assessment.assess_final_risk_level = final_risk_level
            assessment.assess_feedback      = feedback
            assessment.assess_completed_at  = timezone.now()
            assessment.assess_is_success    = True
            assessment.ml_model             = ml_model
            assessment.save()

            return Response(
                {
                    'data': {
                        'assess_id': assessment.assess_id,
                        'session_id': str(assessment.sess.sess_id),
                        'probabilities': {
                            'low':      low_prob,
                            'moderate': moderate_prob,
                            'high':     high_prob,
                        },
                        'final_risk_level': final_risk_level,
                        'feedback': feedback,
                    },
                    'message': 'Risk prediction completed successfully.',
                    'success': True,
                },
                status=status.HTTP_201_CREATED
            )

        except ValueError as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        except Exception as e:
            assessment.assess_is_success = False
            assessment.save()

            return Response(
                {'error': f'Prediction failed: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    except Exception as e:
        return Response(
            {'error': f'An error occurred during prediction: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['POST']) 
@authentication_classes([])
@permission_classes([HasGameKey])
def run_pipeline(request):
    """
        API endpoint that runs the full assessment pipeline in a single call.
        Intended for live game sessions — not for pilot data label generation.

        Query Parameters:
            - sess_token: Token of the active session — REQUIRED
            - threadId:   ID of the game thread — REQUIRED
            - tone:       Player tone from the game — OPTIONAL

        Request Body:
            - overall_metrics:      Dict of 7 behavioral variables, each with
                                    times_chosen and total_opportunities — REQUIRED
            - features_by_location: Dict keyed by in-game location name, each containing
                                    the same 7 behavioral variables with times_chosen
                                    and total_opportunities — OPTIONAL

        Pipeline steps:
        1. Validate sess_token and resolve active session
        2. Validate features_by_location (if provided)
        3. Validate overall_metrics behavioral data
        4. Save raw input features + create Assessment record
        5. Normalize behavioral data
        6. Load active OLR model
        - If no active model: fall back to rule-based risk level,
            assign binary probabilities, get rule-based feedback,
            mark assessment as complete, return fallback response
        7. Build feature vector + predict probabilities + final risk level
        8. Get rule-based feedback
        9. Mark assessment as complete

        Returns:
            - 201: Full pipeline completed successfully
            - 400: Invalid payload, missing sess_token, or session not found
            - 500: Pipeline failed at any step
    """
    sess_token = request.query_params.get('sess_token')
    thread_id_raw = request.query_params.get('threadId')
    thread_id = int(thread_id_raw) if thread_id_raw else None
    player_tone = request.query_params.get('tone')

    if not sess_token:
        return Response({'error': 'sess_token query parameter is required.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        session = Session.objects.get(sess_token=sess_token, thread_id=thread_id, sess_is_active=True)
        session.sess_tone = player_tone
        session.sess_is_active = False
        session.sess_ended_at = timezone.now()
        session.save()
    except Session.DoesNotExist:
        return Response({'error': 'Session not found for the given token.'}, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        overall_metrics_data = request.data.get('overall_metrics', {})
        features_by_location = request.data.get('location_breakdown', {})

        if features_by_location is not None:
            loc_serializer = FeatsByLocationSerializer(data=features_by_location)
            if not loc_serializer.is_valid():
                return Response(
                    {'error': loc_serializer.errors},
                    status=status.HTTP_400_BAD_REQUEST
                )
            features_by_location = loc_serializer.validated_data

        serializer = BehavioralDataSerializer(data=overall_metrics_data)

        if not serializer.is_valid():
            return Response(
                {'error': serializer.errors},
                status=status.HTTP_400_BAD_REQUEST
            )

        # ----------------------------------------------------------------
        # Step 1: Save raw input + create Assessment record
        # ----------------------------------------------------------------
        assessment = Assessment.objects.create(
            sess=session,
            assess_input_features_json=serializer.validated_data,
            assess_features_by_location_json=features_by_location,  # new
            assess_is_success=False
        )

        try:
            # ----------------------------------------------------------------
            # Step 2: Normalize behavioral data
            # ----------------------------------------------------------------
            normalized_features = normalize_behavioral_data(
                serializer.validated_data
            )
            assessment.assess_normalized_features_json = normalized_features
            assessment.save()

            # ----------------------------------------------------------------
            # Step 3: Load active OLR model
            # ----------------------------------------------------------------
            olr_result, ml_model = load_active_model()

            # ----------------------------------------------------------------
            # Step 4: Build feature vector + predict
            # ----------------------------------------------------------------
            feature_vector = pd.DataFrame(
                [[normalized_features[feature] for feature in FEATURE_ORDER]],
                columns=FEATURE_ORDER
            )

            probs = olr_result.predict(feature_vector).iloc[0].values
            low_prob      = round(float(probs[0]), 4)
            moderate_prob = round(float(probs[1]), 4)
            high_prob     = round(float(probs[2]), 4)

            predicted_label  = int(np.argmax([low_prob, moderate_prob, high_prob]))
            final_risk_level = LABEL_MAP[predicted_label]

            # ----------------------------------------------------------------
            # Step 5: Get rule-based feedback
            # ----------------------------------------------------------------
            feedback = get_rule_feedback(final_risk_level, normalized_features)

            # ----------------------------------------------------------------
            # Step 6: Mark assessment as complete
            # ----------------------------------------------------------------
            assessment.assess_low_prob         = low_prob
            assessment.assess_moderate_prob    = moderate_prob
            assessment.assess_high_prob        = high_prob
            assessment.assess_final_risk_level = final_risk_level
            assessment.assess_feedback         = feedback
            assessment.assess_completed_at     = timezone.now()
            assessment.assess_is_success       = True
            assessment.ml_model                = ml_model
            assessment.save()

            return Response(
                {
                    'data': {
                        'assess_id': assessment.assess_id,
                        'session_id': str(session.sess_id),
                        'normalized_features': normalized_features,
                        'probabilities': {
                            'low':      low_prob,
                            'moderate': moderate_prob,
                            'high':     high_prob,
                        },
                        'final_risk_level': final_risk_level,
                        'feedback': feedback,
                    },
                    'message': 'Pipeline completed successfully.',
                    'success': True,
                },
                status=status.HTTP_201_CREATED
            )

        except ValueError as e:
            # ----------------------------------------------------------------
            # No active OLR model — fall back to rule-based risk level
            # ----------------------------------------------------------------
            try:
                weighted_score   = compute_weighted_score(normalized_features)
                training_label   = generate_training_label(weighted_score)
                final_risk_level = LABEL_MAP[training_label]

                # Assign binary probs based on rule-based label
                prob_map = {
                    'low':      (1.0, 0.0, 0.0),
                    'moderate': (0.0, 1.0, 0.0),
                    'high':     (0.0, 0.0, 1.0),
                }
                low_prob, moderate_prob, high_prob = prob_map[final_risk_level]

                feedback = get_rule_feedback(final_risk_level, normalized_features)

                assessment.assess_is_rulebased = True  # new
                assessment.assess_low_prob         = low_prob
                assessment.assess_moderate_prob    = moderate_prob
                assessment.assess_high_prob        = high_prob
                assessment.assess_final_risk_level = final_risk_level
                assessment.assess_feedback         = feedback
                assessment.assess_completed_at     = timezone.now()
                assessment.assess_is_success       = True
                assessment.save()

                return Response(
                    {
                        'data': {
                            'assess_id':        assessment.assess_id,
                            'session_id':       str(session.sess_id),
                            'normalized_features': normalized_features,
                            'probabilities': {
                                'low':      low_prob,
                                'moderate': moderate_prob,
                                'high':     high_prob,
                            },
                            'final_risk_level': final_risk_level,
                            'feedback':         feedback,
                            'model_status':     'no_active_model',
                        },
                        'message': 'Pipeline completed using rule-based fallback. No active OLR model found.',
                        'success': True,
                    },
                    status=status.HTTP_201_CREATED
                )

            except Exception as fallback_error:
                assessment.assess_is_success = False
                assessment.save()
                return Response(
                    {'error': f'Fallback risk assessment failed: {str(fallback_error)}'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
    
        except Exception as e:
            assessment.assess_is_success = False
            assessment.save()
            return Response(
                {'error': f'Pipeline failed: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    except Exception as e:
        return Response(
            {'error': f'An error occurred during pipeline execution: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )