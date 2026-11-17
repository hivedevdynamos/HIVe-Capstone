from django.core.management.base import BaseCommand
from django.utils import timezone
import pandas as pd
import numpy as np

from risk_pipeline.models import Assessment, MlModel
from risk_pipeline.views import (
    load_active_model,
    get_rule_feedback,
    FEATURE_ORDER,
    LABEL_MAP,
)


class Command(BaseCommand):
    help = (
        'Re-evaluates all rule-based assessments (assess_is_rulebased=True) '
        'against the active OLR model and updates their results.'
    )

    def add_arguments(self, parser):
        parser.add_argument(
            '--thread',
            type=int,
            default=None,
            help='Filter by thread ID (default: all threads).'
        )
        parser.add_argument(
            '--dry-run',
            action='store_true',
            default=False,
            help='Preview what would be updated without writing to the database.'
        )

    def handle(self, *args, **options):
        thread_id = options['thread']
        dry_run   = options['dry_run']

        if dry_run:
            self.stdout.write(self.style.WARNING('\n[DRY RUN] No records will be updated.\n'))

        # ----------------------------------------------------------------
        # 1. Confirm active OLR model exists
        # ----------------------------------------------------------------
        try:
            olr_result, ml_model = load_active_model()
        except ValueError as e:
            self.stdout.write(self.style.ERROR(
                f'\nNo active OLR model found: {str(e)}\n'
                'Train and activate a model first with: '
                'python manage.py train_olr_model --data real'
            ))
            return

        self.stdout.write(
            f'\nActive model: {ml_model.ml_model_ver_no} '
            f'(trained on: {ml_model.ml_model_data_used}, '
            f'accuracy: {ml_model.ml_model_confidence_metrics.get("accuracy", "N/A")})\n'
        )

        # ----------------------------------------------------------------
        # 2. Fetch rule-based assessments
        # ----------------------------------------------------------------
        assessments = Assessment.objects.select_related('sess').filter(
            assess_is_rulebased=True,
            assess_is_success=True,
            assess_normalized_features_json__isnull=False,
            sess__sess_is_synthetic=False,
        )

        if thread_id:
            assessments = assessments.filter(sess__thread_id=thread_id)

        total = assessments.count()

        if total == 0:
            self.stdout.write(self.style.SUCCESS(
                'No rule-based assessments found. Nothing to rerun.'
            ))
            return

        self.stdout.write(f'Found {total} rule-based assessment(s) to rerun...\n')

        updated_count = 0
        error_count   = 0
        label_changes = 0

        for assessment in assessments:
            try:
                normalized = assessment.assess_normalized_features_json

                # ----------------------------------------------------------------
                # 3. Build feature vector + predict with OLR
                # ----------------------------------------------------------------
                feature_vector = pd.DataFrame(
                    [[normalized[feature] for feature in FEATURE_ORDER]],
                    columns=FEATURE_ORDER
                )

                probs = olr_result.predict(feature_vector).iloc[0].values
                low_prob      = round(float(probs[0]), 4)
                moderate_prob = round(float(probs[1]), 4)
                high_prob     = round(float(probs[2]), 4)

                predicted_label  = int(np.argmax([low_prob, moderate_prob, high_prob]))
                new_risk_level   = LABEL_MAP[predicted_label]
                old_risk_level   = assessment.assess_final_risk_level

                # Track label changes
                if new_risk_level != old_risk_level:
                    label_changes += 1
                    self.stdout.write(
                        f'  Assessment {assessment.assess_id}: '
                        f'{old_risk_level} → {new_risk_level}'
                    )

                # ----------------------------------------------------------------
                # 4. Get updated rule-based feedback
                # ----------------------------------------------------------------
                feedback = get_rule_feedback(new_risk_level, normalized)

                # ----------------------------------------------------------------
                # 5. Update assessment
                # ----------------------------------------------------------------
                if not dry_run:
                    assessment.assess_low_prob         = low_prob
                    assessment.assess_moderate_prob    = moderate_prob
                    assessment.assess_high_prob        = high_prob
                    assessment.assess_final_risk_level = new_risk_level
                    assessment.assess_feedback         = feedback
                    # assess_completed_at is intentionally NOT updated: reports are built from the
                    # completion date, so a rerun must not move an assessment into another period.
                    assessment.assess_is_rulebased     = False
                    assessment.ml_model                = ml_model
                    assessment.save()

                updated_count += 1

            except Exception as e:
                self.stdout.write(self.style.ERROR(
                    f'  Error processing assessment {assessment.assess_id}: {str(e)}'
                ))
                error_count += 1

        # ----------------------------------------------------------------
        # Summary
        # ----------------------------------------------------------------
        self.stdout.write('\n' + '=' * 50)
        self.stdout.write(
            self.style.SUCCESS('Rerun complete (DRY RUN)\n')
            if dry_run else
            self.style.SUCCESS('Rerun complete\n')
        )
        self.stdout.write(f'  Total processed : {total}')
        self.stdout.write(f'  Updated         : {updated_count}')
        self.stdout.write(f'  Label changes   : {label_changes}')
        self.stdout.write(f'  Errors          : {error_count}')

        if not dry_run and updated_count > 0:
            remaining = Assessment.objects.filter(
                assess_is_rulebased=True,
                sess__sess_is_synthetic=False,
            ).count()
            self.stdout.write(f'  Still pending   : {remaining}')
            if remaining == 0:
                self.stdout.write(self.style.SUCCESS(
                    '\n  All rule-based assessments have been rerun. '
                    'Safe to generate reports.'
                ))

        self.stdout.write('=' * 50 + '\n')