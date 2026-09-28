import os
import uuid
import joblib
import tempfile
import numpy as np
import pandas as pd
from datetime import date
from unittest.mock import patch, MagicMock

from django.utils import timezone
from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
from django.contrib.auth.models import User

from statsmodels.miscmodels.ordinal_model import OrderedModel as StatsOrderedModel
from .models import Session, Assessment, PilotData, MlModel
from .views import (
    normalize_variable,
    normalize_behavioral_data,
    compute_weighted_score,
    generate_training_label,
)



# in settings.py, database set conn_max_age=0 to avoid connection pooling issues in tests
# then add TEST = {'NAME': 'test_postgres'} to the DATABASES dict to avoid overwriting the production database

# ============================================================================
# FIXTURE CONSTANTS
# Pre-computed expected values verified manually — ground truth for all tests
# ============================================================================

OLR_EXPECTED_KEYS = {
    'condom_refusals',
    'casual_encounters',
    'safe_risk',
    'skip_testing',
    'substance_use',
    'peer_pressure',
    'delay_help',
}

# All zero risk choices → score: 0.0 → Low (0)
FIXTURE_LOW_RISK = {
    "condom_refusals":   {"times_chosen": 0,  "total_opportunities": 10},
    "casual_encounters": {"times_chosen": 0,  "total_opportunities": 8},
    "safe_choice_count": {"times_chosen": 10, "total_opportunities": 10},
    "skip_testing":      {"times_chosen": 0,  "total_opportunities": 5},
    "substance_use":     {"times_chosen": 0,  "total_opportunities": 4},
    "peer_pressure":     {"times_chosen": 0,  "total_opportunities": 6},
    "delay_help":        {"times_chosen": 0,  "total_opportunities": 5},
}

# All max risk choices → score: 1.0 → High (2)
FIXTURE_HIGH_RISK = {
    "condom_refusals":   {"times_chosen": 10, "total_opportunities": 10},
    "casual_encounters": {"times_chosen": 8,  "total_opportunities": 8},
    "safe_choice_count": {"times_chosen": 0,  "total_opportunities": 10},
    "skip_testing":      {"times_chosen": 5,  "total_opportunities": 5},
    "substance_use":     {"times_chosen": 4,  "total_opportunities": 4},
    "peer_pressure":     {"times_chosen": 6,  "total_opportunities": 6},
    "delay_help":        {"times_chosen": 5,  "total_opportunities": 5},
}

# Realistic mixed values → score: 0.5 → Moderate (1)
# condom_refusals: 0.5*0.25=0.125, casual_encounters: 0.5*0.20=0.10,
# safe_risk: 0.5*0.15=0.075, skip_testing: 0.6*0.10=0.06,
# substance_use: 0.5*0.10=0.05, peer_pressure: 0.5*0.10=0.05,
# delay_help: 0.4*0.10=0.04 → total: 0.5
FIXTURE_MODERATE_RISK = {
    "condom_refusals":   {"times_chosen": 5, "total_opportunities": 10},
    "casual_encounters": {"times_chosen": 5, "total_opportunities": 10},
    "safe_choice_count": {"times_chosen": 5, "total_opportunities": 10},
    "skip_testing":      {"times_chosen": 3, "total_opportunities": 5},
    "substance_use":     {"times_chosen": 2, "total_opportunities": 4},
    "peer_pressure":     {"times_chosen": 3, "total_opportunities": 6},
    "delay_help":        {"times_chosen": 2, "total_opportunities": 5},
}

# Boundary: score exactly 0.33 → Low (0) since threshold is ≤ 0.33
# condom_refusals: 0.4*0.25=0.10, casual_encounters: 0.4*0.20=0.08,
# safe_risk: 0.4*0.15=0.06, skip_testing: 0.2*0.10=0.02,
# substance_use: 0.2*0.10=0.02, peer_pressure: 0.3*0.10=0.03,
# delay_help: 0.2*0.10=0.02 → total: 0.33
FIXTURE_BOUNDARY_LOW = {
    "condom_refusals":   {"times_chosen": 4, "total_opportunities": 10},
    "casual_encounters": {"times_chosen": 4, "total_opportunities": 10},
    "safe_choice_count": {"times_chosen": 6, "total_opportunities": 10},
    "skip_testing":      {"times_chosen": 2, "total_opportunities": 10},
    "substance_use":     {"times_chosen": 2, "total_opportunities": 10},
    "peer_pressure":     {"times_chosen": 3, "total_opportunities": 10},
    "delay_help":        {"times_chosen": 2, "total_opportunities": 10},
}

# Boundary: score exactly 0.67 → High (2) since threshold is > 0.66
# condom_refusals: 0.7*0.25=0.175, casual_encounters: 0.7*0.20=0.14,
# safe_risk: 0.7*0.15=0.105, skip_testing: 0.6*0.10=0.06,
# substance_use: 0.6*0.10=0.06, peer_pressure: 0.6*0.10=0.06,
# delay_help: 0.7*0.10=0.07 → total: 0.67
FIXTURE_BOUNDARY_HIGH = {
    "condom_refusals":   {"times_chosen": 7, "total_opportunities": 10},
    "casual_encounters": {"times_chosen": 7, "total_opportunities": 10},
    "safe_choice_count": {"times_chosen": 3, "total_opportunities": 10},
    "skip_testing":      {"times_chosen": 6, "total_opportunities": 10},
    "substance_use":     {"times_chosen": 6, "total_opportunities": 10},
    "peer_pressure":     {"times_chosen": 6, "total_opportunities": 10},
    "delay_help":        {"times_chosen": 7, "total_opportunities": 10},
}


# ============================================================================
# HELPERS
# ============================================================================

def make_session():
    """Creates a test Session record."""
    return Session.objects.create(
        sess_token=f"test-token-{uuid.uuid4()}",
        sess_nickname="TestPlayer",
        sess_age=22,
        sess_sex="male",
    )


def make_payload(session, behavioral_data):
    """Builds a full API payload from a session and behavioral fixture."""
    return {
        "session_id": str(session.sess_id),
        "behavioral_data": behavioral_data,
    }


# ============================================================================
# UNIT TESTS — NORMALIZATION
# ============================================================================

class TestNormalizationUnit(TestCase):

    def test_normalize_variable_standard(self):
        self.assertEqual(normalize_variable(8, 10), 0.8)

    def test_normalize_variable_zero_chosen(self):
        self.assertEqual(normalize_variable(0, 10), 0.0)

    def test_normalize_variable_full_chosen(self):
        self.assertEqual(normalize_variable(10, 10), 1.0)

    def test_normalize_variable_repeating_decimal_rounded(self):
        # 1/3 should be rounded to 4 decimal places
        self.assertEqual(normalize_variable(1, 3), 0.3333)

    def test_normalize_variable_zero_denominator_guard(self):
        # Should not occur per game design but must not crash
        self.assertEqual(normalize_variable(0, 0), 0.0)

    def test_normalize_behavioral_data_keys(self):
        result = normalize_behavioral_data(FIXTURE_LOW_RISK)
        # safe_choice_count must be removed, safe_risk must be added
        self.assertNotIn('safe_choice_count', result)
        self.assertIn('safe_risk', result)
        self.assertEqual(set(result.keys()), OLR_EXPECTED_KEYS)

    def test_normalize_behavioral_data_low_risk_values(self):
        result = normalize_behavioral_data(FIXTURE_LOW_RISK)
        # All risk variables should be 0.0, safe_risk should be 0.0
        for key in OLR_EXPECTED_KEYS:
            self.assertEqual(result[key], 0.0)

    def test_normalize_behavioral_data_high_risk_values(self):
        result = normalize_behavioral_data(FIXTURE_HIGH_RISK)
        # All values should be 1.0
        for key in OLR_EXPECTED_KEYS:
            self.assertEqual(result[key], 1.0)

    def test_safe_risk_transform(self):
        result = normalize_behavioral_data(FIXTURE_LOW_RISK)
        # safe_choice_count=10/10=1.0 → safe_risk = 1 - 1.0 = 0.0
        self.assertEqual(result['safe_risk'], 0.0)

    def test_all_normalized_values_in_range(self):
        for fixture in [FIXTURE_LOW_RISK, FIXTURE_HIGH_RISK,
                        FIXTURE_MODERATE_RISK, FIXTURE_BOUNDARY_LOW,
                        FIXTURE_BOUNDARY_HIGH]:
            result = normalize_behavioral_data(fixture)
            for key, value in result.items():
                self.assertGreaterEqual(value, 0.0, msg=f"{key} below 0.0")
                self.assertLessEqual(value, 1.0, msg=f"{key} above 1.0")


# ============================================================================
# UNIT TESTS — LABEL GENERATION
# ============================================================================

class TestLabelGenerationUnit(TestCase):

    def test_weighted_score_low_risk(self):
        normalized = normalize_behavioral_data(FIXTURE_LOW_RISK)
        self.assertEqual(compute_weighted_score(normalized), 0.0)

    def test_weighted_score_high_risk(self):
        normalized = normalize_behavioral_data(FIXTURE_HIGH_RISK)
        self.assertEqual(compute_weighted_score(normalized), 1.0)

    def test_weighted_score_moderate_risk(self):
        normalized = normalize_behavioral_data(FIXTURE_MODERATE_RISK)
        self.assertEqual(compute_weighted_score(normalized), 0.5)

    def test_weighted_score_boundary_low(self):
        normalized = normalize_behavioral_data(FIXTURE_BOUNDARY_LOW)
        self.assertEqual(compute_weighted_score(normalized), 0.33)

    def test_weighted_score_boundary_high(self):
        normalized = normalize_behavioral_data(FIXTURE_BOUNDARY_HIGH)
        self.assertEqual(compute_weighted_score(normalized), 0.67)

    def test_label_low(self):
        self.assertEqual(generate_training_label(0.0), 0)
        self.assertEqual(generate_training_label(0.33), 0)

    def test_label_moderate(self):
        self.assertEqual(generate_training_label(0.34), 1)
        self.assertEqual(generate_training_label(0.5), 1)
        self.assertEqual(generate_training_label(0.66), 1)

    def test_label_high(self):
        self.assertEqual(generate_training_label(0.67), 2)
        self.assertEqual(generate_training_label(1.0), 2)


# ============================================================================
# INTEGRATION TESTS — NORMALIZE SESSION API
# ============================================================================

class TestNormalizeSessionAPI(TestCase):

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(username='testuser', password='testpass')
        self.client.force_authenticate(user=self.user)
        self.session = make_session()
        self.url = '/risk_pipeline/normalize-session/'

    def test_normalize_low_risk_returns_201(self):
        payload = make_payload(self.session, FIXTURE_LOW_RISK)
        response = self.client.post(self.url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data['success'])

    def test_normalize_stores_normalized_features(self):
        payload = make_payload(self.session, FIXTURE_LOW_RISK)
        response = self.client.post(self.url, payload, format='json')
        assess_id = response.data['data']['assess_id']
        assessment = Assessment.objects.get(assess_id=assess_id)
        self.assertIsNotNone(assessment.assess_normalized_features_json)
        self.assertEqual(
            set(assessment.assess_normalized_features_json.keys()),
            OLR_EXPECTED_KEYS
        )

    def test_normalize_sets_is_success_false(self):
        payload = make_payload(self.session, FIXTURE_LOW_RISK)
        response = self.client.post(self.url, payload, format='json')
        assess_id = response.data['data']['assess_id']
        assessment = Assessment.objects.get(assess_id=assess_id)
        self.assertFalse(assessment.assess_is_success)

    def test_normalize_invalid_session_returns_400(self):
        payload = {
            "session_id": str(uuid.uuid4()),  # non-existent session
            "behavioral_data": FIXTURE_LOW_RISK,
        }
        response = self.client.post(self.url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_normalize_times_chosen_exceeds_total_returns_400(self):
        bad_fixture = {**FIXTURE_LOW_RISK}
        bad_fixture["condom_refusals"] = {"times_chosen": 15, "total_opportunities": 10}
        payload = make_payload(self.session, bad_fixture)
        response = self.client.post(self.url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_normalize_missing_variable_returns_400(self):
        incomplete_fixture = {k: v for k, v in FIXTURE_LOW_RISK.items()
                              if k != 'substance_use'}
        payload = make_payload(self.session, incomplete_fixture)
        response = self.client.post(self.url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_normalize_unauthenticated_returns_401(self):
        self.client.force_authenticate(user=None)
        payload = make_payload(self.session, FIXTURE_LOW_RISK)
        response = self.client.post(self.url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


# ============================================================================
# INTEGRATION TESTS — GENERATE LABEL API
# ============================================================================

class TestGenerateLabelAPI(TestCase):

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(username='testuser', password='testpass')
        self.client.force_authenticate(user=self.user)
        self.session = make_session()
        self.normalize_url = '/risk_pipeline/normalize-session/'
        self.label_url = '/risk_pipeline/generate-label/'

    def _normalize(self, fixture):
        """Helper to run normalization and return assessment."""
        payload = make_payload(self.session, fixture)
        response = self.client.post(self.normalize_url, payload, format='json')
        return response.data['data']['assess_id']

    def test_generate_label_low_risk(self):
        assess_id = self._normalize(FIXTURE_LOW_RISK)
        response = self.client.post(self.label_url, {"assess_id": assess_id}, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['data']['training_label'], 0)
        self.assertEqual(response.data['data']['training_label_display'], 'Low')

    def test_generate_label_moderate_risk(self):
        assess_id = self._normalize(FIXTURE_MODERATE_RISK)
        response = self.client.post(self.label_url, {"assess_id": assess_id}, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['data']['training_label'], 1)
        self.assertEqual(response.data['data']['training_label_display'], 'Moderate')

    def test_generate_label_high_risk(self):
        assess_id = self._normalize(FIXTURE_HIGH_RISK)
        response = self.client.post(self.label_url, {"assess_id": assess_id}, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['data']['training_label'], 2)
        self.assertEqual(response.data['data']['training_label_display'], 'High')

    def test_generate_label_boundary_low(self):
        assess_id = self._normalize(FIXTURE_BOUNDARY_LOW)
        response = self.client.post(self.label_url, {"assess_id": assess_id}, format='json')
        self.assertEqual(response.data['data']['training_label'], 0)

    def test_generate_label_boundary_high(self):
        assess_id = self._normalize(FIXTURE_BOUNDARY_HIGH)
        response = self.client.post(self.label_url, {"assess_id": assess_id}, format='json')
        self.assertEqual(response.data['data']['training_label'], 2)

    def test_generate_label_creates_pilot_data_record(self):
        assess_id = self._normalize(FIXTURE_MODERATE_RISK)
        self.client.post(self.label_url, {"assess_id": assess_id}, format='json')
        self.assertTrue(PilotData.objects.filter(assess_id=assess_id).exists())

    def test_generate_label_duplicate_returns_409(self):
        assess_id = self._normalize(FIXTURE_LOW_RISK)
        self.client.post(self.label_url, {"assess_id": assess_id}, format='json')
        response = self.client.post(self.label_url, {"assess_id": assess_id}, format='json')
        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)

    def test_generate_label_missing_assess_id_returns_400(self):
        response = self.client.post(self.label_url, {}, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_generate_label_nonexistent_assess_returns_404(self):
        response = self.client.post(self.label_url, {"assess_id": 99999}, format='json')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)


# ============================================================================
# OLR INPUT SHAPE VALIDATION
# ============================================================================

class TestOLRInputShape(TestCase):

    def test_all_fixtures_produce_correct_key_count(self):
        for fixture in [FIXTURE_LOW_RISK, FIXTURE_HIGH_RISK,
                        FIXTURE_MODERATE_RISK, FIXTURE_BOUNDARY_LOW,
                        FIXTURE_BOUNDARY_HIGH]:
            result = normalize_behavioral_data(fixture)
            self.assertEqual(len(result), 7)

    def test_all_fixtures_produce_correct_keys(self):
        for fixture in [FIXTURE_LOW_RISK, FIXTURE_HIGH_RISK,
                        FIXTURE_MODERATE_RISK, FIXTURE_BOUNDARY_LOW,
                        FIXTURE_BOUNDARY_HIGH]:
            result = normalize_behavioral_data(fixture)
            self.assertEqual(set(result.keys()), OLR_EXPECTED_KEYS)

    def test_all_values_are_floats(self):
        for fixture in [FIXTURE_LOW_RISK, FIXTURE_HIGH_RISK, FIXTURE_MODERATE_RISK]:
            result = normalize_behavioral_data(fixture)
            for key, value in result.items():
                self.assertIsInstance(value, float, msg=f"{key} is not a float")

    def test_no_none_values_in_output(self):
        for fixture in [FIXTURE_LOW_RISK, FIXTURE_HIGH_RISK, FIXTURE_MODERATE_RISK]:
            result = normalize_behavioral_data(fixture)
            for key, value in result.items():
                self.assertIsNotNone(value, msg=f"{key} is None")


# ============================================================================
# FEATURE ORDER — must match training exactly
# ============================================================================

FEATURE_ORDER = [
    'condom_refusals',
    'casual_encounters',
    'safe_risk',
    'skip_testing',
    'substance_use',
    'peer_pressure',
    'delay_help',
]


# ============================================================================
# HELPERS — MINI MODEL TRAINING FOR TESTS
# ============================================================================

def generate_mini_training_data(n_per_label=50):
    """
    Generates mini training data by directly sampling normalized feature
    values in label-appropriate ranges with boundary overlap.
    Avoids perfect separation which causes HessianInversionWarning.
    """
    import random

    # Ranges with slight overlap at boundaries to avoid perfect separation
    LABEL_RANGES = {
        0: (0.0,  0.40),  # Low
        1: (0.25, 0.75),  # Moderate — overlaps with both Low and High
        2: (0.60, 1.0),   # High
    }

    rows = []
    labels = []

    for target_label in [0, 1, 2]:
        low, high = LABEL_RANGES[target_label]
        for _ in range(n_per_label):
            row = [
                round(random.uniform(low, high), 4)
                for _ in FEATURE_ORDER
            ]
            rows.append(row)
            labels.append(target_label)

    X = pd.DataFrame(rows, columns=FEATURE_ORDER)
    y = pd.Categorical(labels, categories=[0, 1, 2], ordered=True)
    return X, y


def train_test_model(tmp_dir):
    """
    Trains a mini OLR model and saves it to tmp_dir.
    Creates and returns an MlModel record.
    """
    X, y = generate_mini_training_data(n_per_label=30)

    model = StatsOrderedModel(y, X, distr='logit')
    result = model.fit(method='bfgs', disp=False)

    file_path = os.path.join(tmp_dir, 'test_olr_model.pkl')
    joblib.dump(result, file_path)

    # Deactivate any existing active models
    MlModel.objects.filter(ml_model_is_active=True).update(
        ml_model_is_active=False
    )

    ml_model = MlModel.objects.create(
        ml_model_ver_no='v_test',
        ml_model_trained_date=date.today(),
        ml_model_features_used_json=FEATURE_ORDER,
        ml_model_confidence_metrics={'accuracy': 1.0},
        ml_model_is_active=True,
        ml_model_deployed_at=timezone.now(),
        ml_model_file_path=file_path,
        ml_model_data_used='synthetic',
    )

    return ml_model, result


# ============================================================================
# INTEGRATION TESTS — PREDICT SESSION API
# ============================================================================

class TestPredictSessionAPI(TestCase):

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='testuser', password='testpass'
        )
        self.client.force_authenticate(user=self.user)
        self.session = make_session()
        self.normalize_url = '/risk_pipeline/normalize-session/'
        self.predict_url = '/risk_pipeline/predict-session/'

        # MlModel record — no real .pkl needed, load_active_model is mocked
        self.ml_model = MlModel.objects.create(
            ml_model_ver_no='v_test',
            ml_model_trained_date=date.today(),
            ml_model_features_used_json=FEATURE_ORDER,
            ml_model_confidence_metrics={'accuracy': 0.90},
            ml_model_is_active=True,
            ml_model_deployed_at=timezone.now(),
            ml_model_file_path='risk_pipeline/ml_models/test_model.pkl',
            ml_model_data_used='synthetic',
        )

        self.mock_olr_result = MagicMock()
        self.mock_olr_result.predict.return_value = pd.DataFrame(
            [[0.20, 0.50, 0.30]],
            columns=['low', 'moderate', 'high']
        )

        self.mock_feedback = [
            {
                'rule_id': 1,
                'rule_name': 'Test Rule',
                'rule_priority': 1,
                'feed_id': 1,
                'feed_risk_level': 'moderate',
                'feed_cause': 'Test cause',
                'feed_reco': 'Test recommendation',
            }
        ]

    def _normalize(self, fixture):
        """Runs normalization and returns assess_id."""
        payload = make_payload(self.session, fixture)
        response = self.client.post(self.normalize_url, payload, format='json')
        return response.data['data']['assess_id']

    def _predict(self, assess_id):
        """
        Runs prediction with both external dependencies mocked:
        - load_active_model → returns fake OLR result + MlModel record
        - get_rule_feedback → returns empty list (no Rule records in test DB)
        """
        with patch(
            'risk_pipeline.views.load_active_model',
            return_value=(self.mock_olr_result, self.ml_model)
        ), patch(
            'risk_pipeline.views.get_rule_feedback',
            return_value=self.mock_feedback
        ):
            return self.client.post(
                self.predict_url,
                {'assess_id': assess_id},
                format='json'
            )

    def test_predict_returns_201(self):
        assess_id = self._normalize(FIXTURE_MODERATE_RISK)
        response = self._predict(assess_id)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data['success'])

    def test_predict_probabilities_sum_to_one(self):
        assess_id = self._normalize(FIXTURE_MODERATE_RISK)
        response = self._predict(assess_id)
        probs = response.data['data']['probabilities']
        total = round(probs['low'] + probs['moderate'] + probs['high'], 4)
        self.assertEqual(total, 1.0)

    def test_predict_final_risk_level_matches_argmax(self):
        # mock returns [0.20, 0.50, 0.30] → argmax is index 1 → 'moderate'
        assess_id = self._normalize(FIXTURE_MODERATE_RISK)
        response = self._predict(assess_id)
        probs = response.data['data']['probabilities']
        prob_values = [probs['low'], probs['moderate'], probs['high']]
        label_map = {0: 'low', 1: 'moderate', 2: 'high'}
        expected_label = label_map[int(np.argmax(prob_values))]
        self.assertEqual(response.data['data']['final_risk_level'], expected_label)

    def test_predict_sets_completed_at(self):
        assess_id = self._normalize(FIXTURE_LOW_RISK)
        self._predict(assess_id)
        assessment = Assessment.objects.get(assess_id=assess_id)
        self.assertIsNotNone(assessment.assess_completed_at)

    def test_predict_sets_is_success_true(self):
        assess_id = self._normalize(FIXTURE_LOW_RISK)
        self._predict(assess_id)
        assessment = Assessment.objects.get(assess_id=assess_id)
        self.assertTrue(assessment.assess_is_success)

    def test_predict_stores_probabilities(self):
        assess_id = self._normalize(FIXTURE_MODERATE_RISK)
        self._predict(assess_id)
        assessment = Assessment.objects.get(assess_id=assess_id)
        self.assertIsNotNone(assessment.assess_low_prob)
        self.assertIsNotNone(assessment.assess_moderate_prob)
        self.assertIsNotNone(assessment.assess_high_prob)

    def test_predict_links_ml_model(self):
        assess_id = self._normalize(FIXTURE_LOW_RISK)
        self._predict(assess_id)
        assessment = Assessment.objects.select_related('ml_model').get(
            assess_id=assess_id
        )
        self.assertIsNotNone(assessment.ml_model)
        self.assertEqual(
            assessment.ml_model.ml_model_id,
            self.ml_model.ml_model_id
        )

    def test_predict_stores_final_risk_level(self):
        assess_id = self._normalize(FIXTURE_HIGH_RISK)
        self._predict(assess_id)
        assessment = Assessment.objects.get(assess_id=assess_id)
        self.assertIn(
            assessment.assess_final_risk_level,
            ['low', 'moderate', 'high']
        )

    def test_predict_duplicate_returns_409(self):
        assess_id = self._normalize(FIXTURE_LOW_RISK)
        self._predict(assess_id)
        response = self._predict(assess_id)
        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)

    def test_predict_missing_assess_id_returns_400(self):
        with patch(
            'risk_pipeline.views.load_active_model',
            return_value=(self.mock_olr_result, self.ml_model)
        ), patch(
            'risk_pipeline.views.get_rule_feedback',
            return_value=self.mock_feedback
        ):
            response = self.client.post(self.predict_url, {}, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_predict_nonexistent_assess_returns_404(self):
        with patch(
            'risk_pipeline.views.load_active_model',
            return_value=(self.mock_olr_result, self.ml_model)
        ), patch(
            'risk_pipeline.views.get_rule_feedback',
            return_value=self.mock_feedback
        ):
            response = self.client.post(
                self.predict_url, {'assess_id': 99999}, format='json'
            )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_predict_no_normalized_features_returns_400(self):
        assessment = Assessment.objects.create(
            sess=self.session,
            assess_input_features_json=FIXTURE_LOW_RISK,
            assess_is_success=False,
        )
        with patch(
            'risk_pipeline.views.load_active_model',
            return_value=(self.mock_olr_result, self.ml_model)
        ), patch(
            'risk_pipeline.views.get_rule_feedback',
            return_value=self.mock_feedback
        ):
            response = self.client.post(
                self.predict_url,
                {'assess_id': assessment.assess_id},
                format='json'
            )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_predict_unauthenticated_returns_401(self):
        assess_id = self._normalize(FIXTURE_LOW_RISK)
        self.client.force_authenticate(user=None)
        with patch(
            'risk_pipeline.views.load_active_model',
            return_value=(self.mock_olr_result, self.ml_model)
        ), patch(
            'risk_pipeline.views.get_rule_feedback',
            return_value=self.mock_feedback
        ):
            response = self.client.post(
                self.predict_url,
                {'assess_id': assess_id},
                format='json'
            )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_all_three_risk_levels_produce_valid_predictions(self):
        """Verify all fixtures produce a valid prediction regardless of label."""
        for fixture in [FIXTURE_LOW_RISK, FIXTURE_MODERATE_RISK, FIXTURE_HIGH_RISK]:
            session = make_session()
            payload = make_payload(session, fixture)
            norm_response = self.client.post(
                self.normalize_url, payload, format='json'
            )
            assess_id = norm_response.data['data']['assess_id']
            pred_response = self._predict(assess_id)
            self.assertEqual(
                pred_response.status_code, status.HTTP_201_CREATED,
                msg=f'Prediction failed for fixture: {fixture}'
            )
            probs = pred_response.data['data']['probabilities']
            total = round(
                probs['low'] + probs['moderate'] + probs['high'], 4
            )
            self.assertEqual(total, 1.0)

    def test_predict_feedback_structure(self):
        assess_id = self._normalize(FIXTURE_MODERATE_RISK)
        response = self._predict(assess_id)
        feedback = response.data['data']['feedback']
        self.assertIsInstance(feedback, list)
        if feedback:
            item = feedback[0]
            self.assertIn('rule_id', item)
            self.assertIn('rule_name', item)
            self.assertIn('feed_cause', item)
            self.assertIn('feed_reco', item)
            self.assertIn('feed_risk_level', item)

class TestRunPipelineAPI(TestCase):

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(username='testuser', password='testpass')
        self.client.force_authenticate(user=self.user)
        self.session = make_session()
        self.url = '/risk_pipeline/run-pipeline/'

        self.ml_model = MlModel.objects.create(
            ml_model_ver_no='v_test',
            ml_model_trained_date=date.today(),
            ml_model_features_used_json=FEATURE_ORDER,
            ml_model_confidence_metrics={'accuracy': 0.90},
            ml_model_is_active=True,
            ml_model_deployed_at=timezone.now(),
            ml_model_file_path='risk_pipeline/ml_models/test_model.pkl',
            ml_model_data_used='synthetic',
        )

        self.mock_olr_result = MagicMock()
        self.mock_olr_result.predict.return_value = pd.DataFrame(
            [[0.20, 0.50, 0.30]],
            columns=['low', 'moderate', 'high']
        )

        self.mock_feedback = [
            {
                'rule_id': 1,
                'rule_name': 'Test Rule',
                'rule_priority': 1,
                'feed_id': 1,
                'feed_risk_level': 'moderate',
                'feed_cause': 'Test cause',
                'feed_reco': 'Test recommendation',
            }
        ]

    def _run(self, fixture):
        """Helper — runs full pipeline with mocked model and feedback."""
        payload = make_payload(self.session, fixture)
        with patch(
            'risk_pipeline.views.load_active_model',
            return_value=(self.mock_olr_result, self.ml_model)
        ), patch(
            'risk_pipeline.views.get_rule_feedback',
            return_value=self.mock_feedback
        ):
            return self.client.post(self.url, payload, format='json')

    def test_run_pipeline_returns_201(self):
        response = self._run(FIXTURE_MODERATE_RISK)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data['success'])

    def test_run_pipeline_response_has_all_fields(self):
        response = self._run(FIXTURE_MODERATE_RISK)
        data = response.data['data']
        self.assertIn('assess_id', data)
        self.assertIn('session_id', data)
        self.assertIn('normalized_features', data)
        self.assertIn('probabilities', data)
        self.assertIn('final_risk_level', data)
        self.assertIn('feedback', data)

    def test_run_pipeline_probabilities_sum_to_one(self):
        response = self._run(FIXTURE_MODERATE_RISK)
        probs = response.data['data']['probabilities']
        total = round(probs['low'] + probs['moderate'] + probs['high'], 4)
        self.assertEqual(total, 1.0)

    def test_run_pipeline_normalized_features_correct_keys(self):
        response = self._run(FIXTURE_LOW_RISK)
        normalized = response.data['data']['normalized_features']
        self.assertEqual(set(normalized.keys()), OLR_EXPECTED_KEYS)

    def test_run_pipeline_final_risk_level_valid(self):
        response = self._run(FIXTURE_HIGH_RISK)
        self.assertIn(
            response.data['data']['final_risk_level'],
            ['low', 'moderate', 'high']
        )

    def test_run_pipeline_assessment_stored_correctly(self):
        response = self._run(FIXTURE_MODERATE_RISK)
        assess_id = response.data['data']['assess_id']
        assessment = Assessment.objects.get(assess_id=assess_id)

        # All pipeline fields populated
        self.assertIsNotNone(assessment.assess_input_features_json)
        self.assertIsNotNone(assessment.assess_normalized_features_json)
        self.assertIsNotNone(assessment.assess_low_prob)
        self.assertIsNotNone(assessment.assess_moderate_prob)
        self.assertIsNotNone(assessment.assess_high_prob)
        self.assertIsNotNone(assessment.assess_final_risk_level)
        self.assertIsNotNone(assessment.assess_completed_at)

    def test_run_pipeline_sets_is_success_true(self):
        response = self._run(FIXTURE_LOW_RISK)
        assess_id = response.data['data']['assess_id']
        assessment = Assessment.objects.get(assess_id=assess_id)
        self.assertTrue(assessment.assess_is_success)

    def test_run_pipeline_links_ml_model(self):
        response = self._run(FIXTURE_LOW_RISK)
        assess_id = response.data['data']['assess_id']
        assessment = Assessment.objects.select_related('ml_model').get(
            assess_id=assess_id
        )
        self.assertIsNotNone(assessment.ml_model)
        self.assertEqual(assessment.ml_model.ml_model_id, self.ml_model.ml_model_id)

    def test_run_pipeline_invalid_session_returns_400(self):
        payload = {
            'session_id': str(uuid.uuid4()),  # non-existent
            'behavioral_data': FIXTURE_LOW_RISK,
        }
        with patch(
            'risk_pipeline.views.load_active_model',
            return_value=(self.mock_olr_result, self.ml_model)
        ), patch(
            'risk_pipeline.views.get_rule_feedback',
            return_value=self.mock_feedback
        ):
            response = self.client.post(self.url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_run_pipeline_missing_variable_returns_400(self):
        incomplete_fixture = {
            k: v for k, v in FIXTURE_LOW_RISK.items()
            if k != 'substance_use'
        }
        payload = make_payload(self.session, incomplete_fixture)
        with patch(
            'risk_pipeline.views.load_active_model',
            return_value=(self.mock_olr_result, self.ml_model)
        ), patch(
            'risk_pipeline.views.get_rule_feedback',
            return_value=self.mock_feedback
        ):
            response = self.client.post(self.url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_run_pipeline_times_chosen_exceeds_total_returns_400(self):
        bad_fixture = {**FIXTURE_LOW_RISK}
        bad_fixture['condom_refusals'] = {
            'times_chosen': 15,
            'total_opportunities': 10
        }
        payload = make_payload(self.session, bad_fixture)
        with patch(
            'risk_pipeline.views.load_active_model',
            return_value=(self.mock_olr_result, self.ml_model)
        ), patch(
            'risk_pipeline.views.get_rule_feedback',
            return_value=self.mock_feedback
        ):
            response = self.client.post(self.url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_run_pipeline_unauthenticated_returns_401(self):
        self.client.force_authenticate(user=None)
        payload = make_payload(self.session, FIXTURE_LOW_RISK)
        with patch(
            'risk_pipeline.views.load_active_model',
            return_value=(self.mock_olr_result, self.ml_model)
        ), patch(
            'risk_pipeline.views.get_rule_feedback',
            return_value=self.mock_feedback
        ):
            response = self.client.post(self.url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_run_pipeline_all_fixtures_complete_successfully(self):
        """All risk level fixtures should complete the full pipeline."""
        for fixture in [FIXTURE_LOW_RISK, FIXTURE_MODERATE_RISK, FIXTURE_HIGH_RISK]:
            session = make_session()
            payload = make_payload(session, fixture)
            with patch(
                'risk_pipeline.views.load_active_model',
                return_value=(self.mock_olr_result, self.ml_model)
            ), patch(
                'risk_pipeline.views.get_rule_feedback',
                return_value=self.mock_feedback
            ):
                response = self.client.post(self.url, payload, format='json')
            self.assertEqual(
                response.status_code, status.HTTP_201_CREATED,
                msg=f'Pipeline failed for fixture: {fixture}'
            )
            self.assertTrue(response.data['success'])

    def test_run_pipeline_feedback_structure(self):
        response = self._run(FIXTURE_MODERATE_RISK)
        feedback = response.data['data']['feedback']
        self.assertIsInstance(feedback, list)
        if feedback:
            item = feedback[0]
            self.assertIn('rule_id', item)
            self.assertIn('rule_name', item)
            self.assertIn('feed_cause', item)
            self.assertIn('feed_reco', item)
            self.assertIn('feed_risk_level', item)