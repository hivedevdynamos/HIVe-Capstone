import numpy as np
import pandas as pd
from django.utils import timezone
from django.core.management.base import BaseCommand

from risk_pipeline.models import Assessment
from risk_pipeline.views import (
    load_active_model,
    get_rule_feedback,
    FEATURE_ORDER,
    LABEL_MAP,
)


class Command(BaseCommand):
    help = 'Runs OLR prediction on all unpredicted synthetic assessments.'

    def handle(self, *args, **options):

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

        # Load active model once — reuse for all assessments
        try:
            olr_result, ml_model = load_active_model()
        except ValueError as e:
            self.stdout.write(self.style.ERROR(str(e)))
            return

        success_count = 0
        fail_count = 0
        error_messages = []

        for assessment in assessments:
            try:
                normalized = assessment.assess_normalized_features_json

                # Build feature vector
                feature_vector = pd.DataFrame(
                    [[normalized[feature] for feature in FEATURE_ORDER]],
                    columns=FEATURE_ORDER
                )

                probs = olr_result.predict(feature_vector).iloc[0].values
                low_prob      = round(float(probs[0]), 4)
                moderate_prob = round(float(probs[1]), 4)
                high_prob     = round(float(probs[2]), 4)

                predicted_label  = int(np.argmax([low_prob, moderate_prob, high_prob]))
                final_risk_level = LABEL_MAP[predicted_label]

                # Get rule-based feedback
                feedback = get_rule_feedback(final_risk_level, normalized)

                # Update assessment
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

                if success_count % 10 == 0:
                    self.stdout.write(
                        f'  Progress: {success_count}/{total} predictions complete'
                    )

            except Exception as e:
                fail_count += 1
                error_messages.append(
                    f'  Assessment {assessment.assess_id}: {str(e)}'
                )

        # Print any errors
        if error_messages:
            self.stdout.write('\nErrors:')
            for msg in error_messages:
                self.stdout.write(self.style.ERROR(msg))

        self.stdout.write('\n' + '=' * 50)
        self.stdout.write(self.style.SUCCESS('Prediction run complete\n'))
        self.stdout.write(f'  Total     : {total}')
        self.stdout.write(self.style.SUCCESS(f'  Success   : {success_count}'))
        if fail_count > 0:
            self.stdout.write(self.style.ERROR(f'  Failed    : {fail_count}'))
        else:
            self.stdout.write(f'  Failed    : {fail_count}')
        self.stdout.write('=' * 50 + '\n')