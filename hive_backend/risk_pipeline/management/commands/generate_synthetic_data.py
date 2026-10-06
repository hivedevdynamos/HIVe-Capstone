import uuid
import random
import numpy as np
from datetime import timedelta
from django.utils import timezone
from django.core.management.base import BaseCommand

from risk_pipeline.models import Session, Assessment, PilotData
from risk_pipeline.views import (
    normalize_behavioral_data,
    compute_weighted_score,
    generate_training_label,
)


# ============================================================================
# CEBU LOCATIONS
# ============================================================================

CEBU_LOCATIONS = [
    # Cities
    'Cebu City', 'Mandaue City', 'Lapu-Lapu City', 'Talisay City',
    'Toledo City', 'Danao City', 'Carcar City', 'Naga City', 'Bogo City',
    # Municipalities
    'Consolacion', 'Liloan', 'Minglanilla', 
]

# ============================================================================
# AGE GROUPS (weighted toward 15-34)
# ============================================================================

AGE_GROUPS = [
    (10, 14, 0.10),   # < 15      → 10%
    (15, 24, 0.40),   # 15 – 24   → 40%
    (25, 34, 0.35),   # 25 – 34   → 35%
    (35, 49, 0.10),   # 35 – 49   → 10%
    (50, 70, 0.05),   # 50 & older → 5%
]

# ============================================================================
# BEHAVIORAL VARIABLE OPPORTUNITY RANGES
# Simulates realistic variable total_opportunities per session
# ============================================================================

VARIABLE_OPPORTUNITY_RANGES = {
    'condom_refusals':   (5, 15),
    'casual_encounters': (4, 12),
    'safe_choice_count': (5, 15),
    'skip_testing':      (3, 8),
    'substance_use':     (3, 8),
    'peer_pressure':     (4, 10),
    'delay_help':        (3, 8),
}


def generate_age():
    """Generates a random age weighted toward 15-34."""
    ranges, weights = zip(*[(r[:2], r[2]) for r in AGE_GROUPS])
    chosen = random.choices(ranges, weights=weights, k=1)[0]
    return random.randint(chosen[0], chosen[1])


def generate_behavioral_payload(target_label):
    """
    Generates a random behavioral payload that produces the target label.
    Retries until weighted score maps to the desired label.
    Uses realistic total_opportunities ranges per variable.
    """
    while True:
        behavioral_data = {}
        for variable, (min_opp, max_opp) in VARIABLE_OPPORTUNITY_RANGES.items():
            total_opportunities = random.randint(min_opp, max_opp)
            times_chosen = random.randint(0, total_opportunities)
            behavioral_data[variable] = {
                'times_chosen': times_chosen,
                'total_opportunities': total_opportunities,
            }

        normalized = normalize_behavioral_data(behavioral_data)
        score = compute_weighted_score(normalized)
        label = generate_training_label(score)

        if label == target_label:
            return behavioral_data, normalized, score, label


class Command(BaseCommand):
    help = 'Generates synthetic player sessions for OLR model training.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--count',
            type=int,
            default=150,
            help='Total number of synthetic records to generate (default: 150). '
                'Must be divisible by 3 for balanced labels.'
        )

    def handle(self, *args, **options):
        total_count = options['count']

        if total_count % 3 != 0:
            self.stdout.write(self.style.ERROR(
                f'--count must be divisible by 3 for balanced labels (Low/Moderate/High). '
                f'Got: {total_count}'
            ))
            return

        per_label = total_count // 3
        label_targets = [0] * per_label + [1] * per_label + [2] * per_label
        random.shuffle(label_targets)

        label_map = {0: 'Low', 1: 'Moderate', 2: 'High'}
        label_counts = {0: 0, 1: 0, 2: 0}

        self.stdout.write(f'\nGenerating {total_count} synthetic records '
                        f'({per_label} per label)...\n')

        for i, target_label in enumerate(label_targets, start=1):

            # ----------------------------------------------------------------
            # 1. Create synthetic Session
            # ----------------------------------------------------------------
            age = generate_age()
            sex = random.choice(['male', 'female'])
            location = random.choice(CEBU_LOCATIONS) if random.random() > 0.2 else None
            started_at = timezone.now() - timedelta(
                minutes=random.randint(30, 90)
            )
            ended_at = started_at + timedelta(
                minutes=random.randint(30, 90)
            )

            session = Session.objects.create(
                sess_token=f"synthetic-{uuid.uuid4()}",
                sess_nickname=f"synthetic_player_{i}",
                sess_age=age,
                sess_sex=sex,
                sess_location=location,
                sess_tone=None,
                sess_is_active=False,  # synthetic sessions are not active
                sess_started_at=started_at,
                sess_ended_at=ended_at,
                sess_is_synthetic=True,
                thread_id=1,
            )

            # ----------------------------------------------------------------
            # 2. Generate behavioral data targeting the label
            # ----------------------------------------------------------------
            behavioral_data, normalized, score, label = generate_behavioral_payload(
                target_label
            )

            # ----------------------------------------------------------------
            # 3. Save Assessment
            # ----------------------------------------------------------------
            assessment = Assessment.objects.create(
                sess=session,
                assess_input_features_json=behavioral_data,
                assess_normalized_features_json=normalized,
                assess_is_success=False,
            )

            # ----------------------------------------------------------------
            # 4. Save PilotData
            # ----------------------------------------------------------------
            PilotData.objects.create(
                assess=assessment,
                pilot_weighted_score=score,
                pilot_training_label=label,
            )

            label_counts[label] += 1

            if i % 10 == 0 or i == total_count:
                self.stdout.write(f'  Progress: {i}/{total_count} records created')

        # ----------------------------------------------------------------
        # 5. Summary
        # ----------------------------------------------------------------
        self.stdout.write('\n' + '=' * 50)
        self.stdout.write(self.style.SUCCESS('Synthetic data generation complete\n'))
        self.stdout.write(f'  Total records : {total_count}')
        self.stdout.write(f'  Low     (0)   : {label_counts[0]}')
        self.stdout.write(f'  Moderate (1)  : {label_counts[1]}')
        self.stdout.write(f'  High    (2)   : {label_counts[2]}')
        self.stdout.write('=' * 50 + '\n')