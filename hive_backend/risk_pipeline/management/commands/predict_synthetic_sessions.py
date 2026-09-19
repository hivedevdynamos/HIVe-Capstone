from django.core.management.base import BaseCommand
from risk_pipeline.models import Assessment
from risk_pipeline.views import load_active_model, get_rule_feedback, FEATURE_ORDER, LABEL_MAP
from django.utils import timezone
import numpy as np
import pandas as pd


class Command(BaseCommand):
    help = 'Runs OLR prediction on all unpredicted synthetic assessments.'

    def handle(self, *args, **options):

        # Only synthetic, only unpredicted
        assessments = Assessment.objects.select_related('sess').filter(
            sess__sess_is_synthetic=True,
            assess_final_risk_level__isnull=True,
            assess_normalized_features_json__isnull=False,
        )

        total = assessments.count()

        if total == 0:
            self.stdout.write(self.style.WARNING(
                'No unpredicted synthetic assessments found.'
            ))
            return

        self.stdout.write(f'\nRunning predictions on {total} synthetic assessments...\n')

        try:
            olr_result, ml_model = load_active_model()
        except ValueError as e:
            self.stdout.write(self.style.ERROR(str(e)))
            return

        success_count = 0
        fail_count = 0

        for assessment in assessments:
            try:
                normalized = assessment.assess_normalized_features_json
                feature_vector = pd.DataFrame(
                    [[normalized[feature] for feature in FEATURE_ORDER]],
                    columns=FEATURE_ORDER
                )

                probs = olr_result.predict(feature_vector)[0]
                low_prob      = round(float(probs[0]), 4)
                moderate_prob = round(float(probs[1]), 4)
                high_prob     = round(float(probs[2]), 4)

                predicted_label   = int(np.argmax([low_prob, moderate_prob, high_prob]))
                final_risk_level  = LABEL_MAP[predicted_label]

                feedback = get_rule_feedback(final_risk_level, normalized)

                assessment.assess_low_prob         = low_prob
                assessment.assess_moderate_prob    = moderate_prob
                assessment.assess_high_prob        = high_prob
                assessment.assess_final_risk_level = final_risk_level
                assessment.assess_feedback         = feedback
                assessment.assess_completed_at     = timezone.now()
                assessment.assess_is_success       = True
                assessment.ml_model                = ml_model
                assessment.save()

                success_count += 1

            except Exception as e:
                fail_count += 1
                self.stdout.write(
                    self.style.ERROR(
                        f'  Failed assessment {assessment.assess_id}: {str(e)}'
                    )
                )

        self.stdout.write('\n' + '=' * 50)
        self.stdout.write(self.style.SUCCESS('Prediction run complete\n'))
        self.stdout.write(f'  Total     : {total}')
        self.stdout.write(f'  Success   : {success_count}')
        self.stdout.write(f'  Failed    : {fail_count}')
        self.stdout.write('=' * 50 + '\n')