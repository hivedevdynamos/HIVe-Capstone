import os
import joblib
import numpy as np
import pandas as pd
from datetime import date
from django.conf import settings
from django.utils import timezone
from django.core.management.base import BaseCommand

from statsmodels.miscmodels.ordinal_model import OrderedModel

from risk_pipeline.models import Assessment, PilotData, MlModel


# ============================================================================
# CONSTANTS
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


MODEL_DIR = os.path.join(settings.BASE_DIR, 'risk_pipeline', 'ml_models')


class Command(BaseCommand):
    help = 'Trains the OLR model on PilotData and saves it to disk.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--data',
            type=str,
            choices=['synthetic', 'real', 'mix'],
            default='synthetic',
            help='Which data to train on: synthetic, real, or mix (default: synthetic)'
        )

    def handle(self, *args, **options):
        data_used = options['data']

        # ----------------------------------------------------------------
        # 1. Query PilotData based on --data flag
        # ----------------------------------------------------------------
        self.stdout.write(f'\nLoading PilotData ({data_used})...')

        if data_used == 'synthetic':
            pilot_qs = PilotData.objects.select_related('assess__sess').filter(
                assess__sess__sess_is_synthetic=True
            )
        elif data_used == 'real':
            pilot_qs = PilotData.objects.select_related('assess__sess').filter(
                assess__sess__sess_is_synthetic=False
            )
        else:  # mix
            pilot_qs = PilotData.objects.select_related('assess__sess').all()

        if not pilot_qs.exists():
            self.stdout.write(self.style.ERROR(
                f'No PilotData found for data type: {data_used}. '
                f'Run generate_synthetic_data first.'
            ))
            return

        total_records = pilot_qs.count()
        self.stdout.write(f'  Found {total_records} PilotData records\n')

        # ----------------------------------------------------------------
        # 2. Build X and y
        # ----------------------------------------------------------------
        self.stdout.write('Building feature matrix...')

        rows = []
        labels = []

        for pilot in pilot_qs:
            normalized = pilot.assess.assess_normalized_features_json
            row = [normalized[feature] for feature in FEATURE_ORDER]
            rows.append(row)
            labels.append(pilot.pilot_training_label)

        X = pd.DataFrame(rows, columns=FEATURE_ORDER)
        y = pd.Categorical(
            labels,
            categories=[0, 1, 2],
            ordered=True
        )

        label_counts = pd.Series(labels).value_counts().sort_index()
        self.stdout.write(f'  Low (0)      : {label_counts.get(0, 0)}')
        self.stdout.write(f'  Moderate (1) : {label_counts.get(1, 0)}')
        self.stdout.write(f'  High (2)     : {label_counts.get(2, 0)}\n')

        # ----------------------------------------------------------------
        # 3. Train OLR model
        # ----------------------------------------------------------------
        self.stdout.write('Training OLR model...')

        model = OrderedModel(y, X, distr='logit')
        result = model.fit(method='bfgs', disp=False)

        self.stdout.write('\n' + '=' * 60)
        self.stdout.write('MODEL SUMMARY')
        self.stdout.write('=' * 60)
        self.stdout.write(str(result.summary()))

        # ----------------------------------------------------------------
        # 4. Evaluate — accuracy + confusion matrix
        # ----------------------------------------------------------------
        self.stdout.write('\n' + '=' * 60)
        self.stdout.write('MODEL EVALUATION')
        self.stdout.write('=' * 60)

        predicted_probs = result.predict()
        predicted_labels = np.argmax(predicted_probs, axis=1)
        actual_labels = np.array(labels)

        accuracy = (predicted_labels == actual_labels).mean()
        self.stdout.write(f'\n  Accuracy: {accuracy:.4f} ({accuracy * 100:.2f}%)')

        # Confusion matrix
        confusion = np.zeros((3, 3), dtype=int)
        for actual, predicted in zip(actual_labels, predicted_labels):
            confusion[actual][predicted] += 1

        self.stdout.write('\n  Confusion Matrix:')
        self.stdout.write('               Pred Low  Pred Mod  Pred High')
        self.stdout.write(f'  Actual Low  :   {confusion[0][0]:4d}      {confusion[0][1]:4d}      {confusion[0][2]:4d}')
        self.stdout.write(f'  Actual Mod  :   {confusion[1][0]:4d}      {confusion[1][1]:4d}      {confusion[1][2]:4d}')
        self.stdout.write(f'  Actual High :   {confusion[2][0]:4d}      {confusion[2][1]:4d}      {confusion[2][2]:4d}')

        confidence_metrics = {
            'accuracy': round(float(accuracy), 4),
            'confusion_matrix': confusion.tolist(),
            'total_records': total_records,
            'label_distribution': {
                'low': int(label_counts.get(0, 0)),
                'moderate': int(label_counts.get(1, 0)),
                'high': int(label_counts.get(2, 0)),
            }
        }

        # ----------------------------------------------------------------
        # 5. Determine version number
        # ----------------------------------------------------------------
        last_model = MlModel.objects.order_by('-ml_model_id').first()

        if last_model:
            last_ver = int(last_model.ml_model_ver_no.replace('v', ''))
            new_ver = f'v{last_ver + 1}'
        else:
            new_ver = 'v1'

        # ----------------------------------------------------------------
        # 6. Save model to disk
        # ----------------------------------------------------------------
        os.makedirs(MODEL_DIR, exist_ok=True)
        file_name = f'olr_model_{new_ver}.pkl'
        file_path = os.path.join(MODEL_DIR, file_name)
        # relative_path = os.path.join(
        #     'risk_pipeline', 'ml_models', file_name
        # )
        relative_path = '/'.join(['risk_pipeline', 'ml_models', file_name])

        joblib.dump(result, file_path)
        self.stdout.write(f'\n  Model saved to: {file_path}')

        # ----------------------------------------------------------------
        # 7. Deactivate previous active model
        # ----------------------------------------------------------------
        MlModel.objects.filter(ml_model_is_active=True).update(
            ml_model_is_active=False
        )

        # ----------------------------------------------------------------
        # 8. Create MlModel record
        # ----------------------------------------------------------------
        ml_model = MlModel.objects.create(
            ml_model_ver_no=new_ver,
            ml_model_trained_date=date.today(),
            ml_model_features_used_json=FEATURE_ORDER,
            ml_model_confidence_metrics=confidence_metrics,
            ml_model_is_active=True,
            ml_model_deployed_at=timezone.now(),
            ml_model_file_path=relative_path,
            ml_model_data_used=data_used,
        )

        # ----------------------------------------------------------------
        # 9. Summary
        # ----------------------------------------------------------------
        self.stdout.write('\n' + '=' * 60)
        self.stdout.write(self.style.SUCCESS('OLR model training complete\n'))
        self.stdout.write(f'  Version      : {new_ver}')
        self.stdout.write(f'  Data used    : {data_used}')
        self.stdout.write(f'  Records      : {total_records}')
        self.stdout.write(f'  Accuracy     : {accuracy * 100:.2f}%')
        self.stdout.write(f'  File         : {relative_path}')
        self.stdout.write(f'  MlModel ID   : {ml_model.ml_model_id}')
        self.stdout.write('=' * 60 + '\n')