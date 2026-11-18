import os
import warnings
import joblib
import numpy as np
import pandas as pd
from datetime import date
from django.conf import settings    
from django.db import transaction
from django.utils import timezone
from django.core.management.base import BaseCommand, CommandError

from statsmodels.miscmodels.ordinal_model import OrderedModel
from statsmodels.tools.sm_exceptions import ConvergenceWarning

from risk_pipeline.models import PilotData, MlModel
# Single source of truth: training and prediction must use the same order/weights.
from risk_pipeline.views import FEATURE_ORDER, RISK_WEIGHTS


# ============================================================================
# CONSTANTS
# ============================================================================

MODEL_DIR = os.path.join(settings.BASE_DIR, 'risk_pipeline', 'ml_models')

# Keep in sync with generate_training_label() in views.py.
LABEL_THRESHOLDS = {'low_max': 0.33, 'moderate_max': 0.66}

# Below this many records a held-out split is too noisy to be useful.
MIN_RECORDS_FOR_SPLIT = 30

# Coefficients this large mean the optimizer ran off toward infinity,
# which is what happens when the classes are perfectly separable.
SEPARATION_COEF_LIMIT = 25.0


# ============================================================================
# HELPERS
# ============================================================================

def fit_olr(X, labels):
    """
    Fits the ordinal logit. Returns (result, converged, fit_notes).
    Warnings are captured (not hidden) so they can be reported and stored.
    """
    y = pd.Categorical(labels, categories=[0, 1, 2], ordered=True)
    model = OrderedModel(y, X, distr='logit')

    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter('always')
        result = model.fit(method='bfgs', maxiter=1000, disp=False)

    retvals = getattr(result, 'mle_retvals', None) or {}
    converged = bool(retvals.get('converged', True))
    notes = sorted({
        str(w.message) for w in caught
        if issubclass(w.category, (ConvergenceWarning, RuntimeWarning))
    })
    return result, converged, notes


def predict_labels(result, X):
    probs = np.asarray(result.predict(X))
    return np.argmax(probs, axis=1)


def confusion_matrix(actual, predicted):
    matrix = np.zeros((3, 3), dtype=int)
    for a, p in zip(actual, predicted):
        matrix[int(a)][int(p)] += 1
    return matrix


def stratified_split(labels, test_frac, seed):
    """Per-class shuffle so every class appears in both train and test."""
    rng = np.random.default_rng(seed)
    labels = np.asarray(labels)
    test_idx = []
    for cls in (0, 1, 2):
        idx = np.where(labels == cls)[0]
        rng.shuffle(idx)
        n_test = max(1, int(round(len(idx) * test_frac)))
        test_idx.extend(idx[:n_test])
    test_idx = np.array(sorted(test_idx))
    train_idx = np.setdiff1d(np.arange(len(labels)), test_idx)
    return train_idx, test_idx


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
        parser.add_argument(
            '--min-per-class',
            type=int,
            default=5,
            help='Minimum PilotData rows required in EACH class (default: 5).'
        )
        parser.add_argument(
            '--test-size',
            type=float,
            default=0.2,
            help='Fraction held out for evaluation (default: 0.2).'
        )
        parser.add_argument(
            '--seed',
            type=int,
            default=42,
            help='Random seed for the train/test split (default: 42).'
        )

    def handle(self, *args, **options):
        data_used = options['data']
        min_per_class = options['min_per_class']
        test_size = options['test_size']
        seed = options['seed']

        # ----------------------------------------------------------------
        # 1. Query PilotData based on --data flag
        # ----------------------------------------------------------------
        self.stdout.write(f'\nLoading PilotData ({data_used})...')

        base_qs = PilotData.objects.select_related('assess__sess')
        if data_used == 'synthetic':
            pilot_qs = base_qs.filter(assess__sess__sess_is_synthetic=True)
        elif data_used == 'real':
            pilot_qs = base_qs.filter(assess__sess__sess_is_synthetic=False)
        else:  # mix
            pilot_qs = base_qs.all()

        if not pilot_qs.exists():
            hint = (
                'Run generate_pilot_from_real first.'
                if data_used != 'synthetic'
                else 'Generate synthetic data first.'
            )
            raise CommandError(f'No PilotData found for data type: {data_used}. {hint}')

        # ----------------------------------------------------------------
        # 2. Build X and y
        # ----------------------------------------------------------------
        self.stdout.write('Building feature matrix...')

        rows, labels, skipped = [], [], 0
        for pilot in pilot_qs:
            normalized = pilot.assess.assess_normalized_features_json
            if not normalized or any(f not in normalized for f in FEATURE_ORDER):
                skipped += 1
                continue
            rows.append([normalized[f] for f in FEATURE_ORDER])
            labels.append(pilot.pilot_training_label)

        if skipped:
            self.stdout.write(self.style.WARNING(
                f'  Skipped {skipped} record(s) with missing normalized features.'
            ))

        total_records = len(labels)
        X = pd.DataFrame(rows, columns=FEATURE_ORDER)
        labels = np.array(labels)

        label_counts = pd.Series(labels).value_counts().sort_index()
        class_counts = {c: int(label_counts.get(c, 0)) for c in (0, 1, 2)}
        self.stdout.write(f'  Records      : {total_records}')
        self.stdout.write(f'  Low (0)      : {class_counts[0]}')
        self.stdout.write(f'  Moderate (1) : {class_counts[1]}')
        self.stdout.write(f'  High (2)     : {class_counts[2]}\n')

        # ----------------------------------------------------------------
        # 3. Safety checks — nothing is modified if these fail
        # ----------------------------------------------------------------
        too_small = {c: n for c, n in class_counts.items() if n < min_per_class}
        if too_small:
            names = {0: 'Low', 1: 'Moderate', 2: 'High'}
            detail = ', '.join(f'{names[c]}={n}' for c, n in too_small.items())
            raise CommandError(
                f'Not enough rows per class (need at least {min_per_class}): {detail}. '
                'Existing active model was left unchanged.'
            )

        constant = [f for f in FEATURE_ORDER if X[f].nunique() <= 1]
        if constant:
            self.stdout.write(self.style.WARNING(
                f'  Features with no variation (coefficient will be unreliable): {constant}\n'
            ))

        # ----------------------------------------------------------------
        # 4. Held-out evaluation (skipped when the dataset is too small)
        # ----------------------------------------------------------------
        use_split = total_records >= MIN_RECORDS_FOR_SPLIT
        test_accuracy = None
        test_confusion = None
        split_info = None

        if use_split:
            train_idx, test_idx = stratified_split(labels, test_size, seed)
            self.stdout.write(
                f'Evaluating on a held-out split '
                f'({len(train_idx)} train / {len(test_idx)} test, seed={seed})...'
            )
            eval_result, eval_converged, _ = fit_olr(
                X.iloc[train_idx].reset_index(drop=True), labels[train_idx]
            )
            X_test = X.iloc[test_idx].reset_index(drop=True)
            test_pred = predict_labels(eval_result, X_test)
            test_accuracy = float((test_pred == labels[test_idx]).mean())
            test_confusion = confusion_matrix(labels[test_idx], test_pred)
            split_info = {
                'train_size': int(len(train_idx)),
                'test_size': int(len(test_idx)),
                'seed': seed,
            }
            self.stdout.write(f'  Held-out accuracy: {test_accuracy * 100:.2f}%')
            if not eval_converged:
                self.stdout.write(self.style.WARNING(
                    '  The evaluation fit did not converge.'
                ))
        else:
            self.stdout.write(self.style.WARNING(
                f'Only {total_records} records (< {MIN_RECORDS_FOR_SPLIT}): '
                'skipping held-out split; reporting training accuracy only.'
            ))

        # ----------------------------------------------------------------
        # 5. Final model: refit on ALL data
        # ----------------------------------------------------------------
        self.stdout.write('\nTraining final OLR model on all records...')
        result, converged, fit_notes = fit_olr(X, labels)

        self.stdout.write('\n' + '=' * 60)
        self.stdout.write('MODEL SUMMARY')
        self.stdout.write('=' * 60)
        self.stdout.write(str(result.summary()))

        train_pred = predict_labels(result, X)
        train_accuracy = float((train_pred == labels).mean())
        train_confusion = confusion_matrix(labels, train_pred)

        coefs = np.asarray(result.params)[:len(FEATURE_ORDER)]
        max_abs_coef = float(np.max(np.abs(coefs)))
        separable_warning = (not converged) or max_abs_coef > SEPARATION_COEF_LIMIT

        self.stdout.write('\n' + '=' * 60)
        self.stdout.write('MODEL EVALUATION')
        self.stdout.write('=' * 60)
        self.stdout.write(f'\n  Training accuracy : {train_accuracy * 100:.2f}%')
        if test_accuracy is not None:
            self.stdout.write(f'  Held-out accuracy : {test_accuracy * 100:.2f}%')

        shown = test_confusion if test_confusion is not None else train_confusion
        shown_title = 'held-out' if test_confusion is not None else 'training'
        self.stdout.write(f'\n  Confusion Matrix ({shown_title}):')
        self.stdout.write('               Pred Low  Pred Mod  Pred High')
        self.stdout.write(f'  Actual Low  :   {shown[0][0]:4d}      {shown[0][1]:4d}      {shown[0][2]:4d}')
        self.stdout.write(f'  Actual Mod  :   {shown[1][0]:4d}      {shown[1][1]:4d}      {shown[1][2]:4d}')
        self.stdout.write(f'  Actual High :   {shown[2][0]:4d}      {shown[2][1]:4d}      {shown[2][2]:4d}')

        if not converged:
            self.stdout.write(self.style.WARNING(
                '\n  WARNING: optimizer did not converge.'
            ))
        if separable_warning:
            self.stdout.write(self.style.WARNING(
                '\n  WARNING: the data looks (nearly) perfectly separable '
                f'(largest |coefficient| = {max_abs_coef:.1f}). Labels come from a weighted '
                'threshold of the same features, so this is expected: probabilities will be '
                'very close to 0 or 1 and the model mostly reproduces the rule.'
            ))
        for note in fit_notes:
            self.stdout.write(self.style.WARNING(f'  Fit note: {note}'))

        # accuracy_type tells readers which number "accuracy" is.
        accuracy_type = 'held_out' if test_accuracy is not None else 'training'
        reported_accuracy = test_accuracy if test_accuracy is not None else train_accuracy

        confidence_metrics = {
            # Existing key kept so the admin list and rerun command keep working.
            'accuracy': round(float(reported_accuracy), 4),
            'accuracy_type': accuracy_type,
            'train_accuracy': round(train_accuracy, 4),
            'test_accuracy': round(test_accuracy, 4) if test_accuracy is not None else None,
            'confusion_matrix': (test_confusion if test_confusion is not None else train_confusion).tolist(),
            'train_confusion_matrix': train_confusion.tolist(),
            'split': split_info,
            'total_records': total_records,
            'label_distribution': {
                'low': class_counts[0],
                'moderate': class_counts[1],
                'high': class_counts[2],
            },
            'converged': converged,
            'separable_warning': separable_warning,
            'max_abs_coefficient': round(max_abs_coef, 4),
            'label_rule': {
                'weights': RISK_WEIGHTS,
                'thresholds': LABEL_THRESHOLDS,
            },
        }

        # ----------------------------------------------------------------
        # 6. Save file + deactivate old + create new, atomically
        # ----------------------------------------------------------------
        os.makedirs(MODEL_DIR, exist_ok=True)
        file_path = None

        try:
            with transaction.atomic():
                last_model = MlModel.objects.order_by('-ml_model_id').first()
                if last_model:
                    last_ver = int(last_model.ml_model_ver_no.replace('v', ''))
                    new_ver = f'v{last_ver + 1}'
                else:
                    new_ver = 'v1'

                file_name = f'olr_model_{new_ver}.pkl'
                file_path = os.path.join(MODEL_DIR, file_name)
                relative_path = '/'.join(['risk_pipeline', 'ml_models', file_name])

                joblib.dump(result, file_path)

                MlModel.objects.filter(ml_model_is_active=True).update(
                    ml_model_is_active=False
                )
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
        except Exception as e:
            # DB changes are rolled back; also remove the orphaned .pkl.
            if file_path and os.path.exists(file_path):
                os.remove(file_path)
            raise CommandError(
                f'Model activation failed, previous active model left unchanged: {e}'
            )

        self.stdout.write(f'\n  Model saved to: {file_path}')

        # ----------------------------------------------------------------
        # 7. Summary
        # ----------------------------------------------------------------
        self.stdout.write('\n' + '=' * 60)
        self.stdout.write(self.style.SUCCESS('OLR model training complete\n'))
        self.stdout.write(f'  Version      : {new_ver}')
        self.stdout.write(f'  Data used    : {data_used}')
        self.stdout.write(f'  Records      : {total_records}')
        self.stdout.write(f'  Accuracy     : {reported_accuracy * 100:.2f}% ({accuracy_type})')
        self.stdout.write(f'  File         : {relative_path}')
        self.stdout.write(f'  MlModel ID   : {ml_model.ml_model_id}')
        self.stdout.write('=' * 60 + '\n')