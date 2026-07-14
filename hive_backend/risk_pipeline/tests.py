from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
from django.contrib.auth.models import User
import uuid

from .models import Session, Assessment, PilotData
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

    def test_normalize_sets_is_success_true(self):
        payload = make_payload(self.session, FIXTURE_LOW_RISK)
        response = self.client.post(self.url, payload, format='json')
        assess_id = response.data['data']['assess_id']
        assessment = Assessment.objects.get(assess_id=assess_id)
        self.assertTrue(assessment.assess_is_success)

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