"""
Upload endpoint for survey datasets used to train the OLR model (local use only).

The survey mirrors the game choices. The "Export" tab of HIVe_OLR_Tally_Mapping.xlsx
produces the 7 columns this endpoint expects:

    Timestamp | Nickname | Age | Gender | City | JSON tally | JSON Tally by Location

For every valid row it creates the same records the game pipeline would:
Session -> Assessment (raw + normalized features) -> PilotData (weighted score + label).
Optionally it then trains the OLR (same logic as `manage.py train_olr_model --data real`).

Rows are real data (sess_is_synthetic=False) and are recognisable by a "survey-" token prefix.
"""
import hashlib
import io
import json
import logging
import re

import pandas as pd
from django.conf import settings
from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import transaction
from django.utils import timezone

from rest_framework import status
from rest_framework.decorators import api_view, parser_classes, permission_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response

from .models import Assessment, MlModel, PilotData, Session
from .serializers import BehavioralDataSerializer, FeatsByLocationSerializer
from .views import (
    LABEL_MAP,
    compute_weighted_score,
    generate_training_label,
    normalize_behavioral_data,
)

logger = logging.getLogger(__name__)

MAX_UPLOAD_BYTES = 5 * 1024 * 1024
MAX_ROWS = 5000
MAX_ERRORS_SHOWN = 100
TOKEN_PREFIX = 'survey-'

# Header (lower-cased, letters/digits only) -> internal column name
COLUMN_ALIASES = {
    'timestamp':           'timestamp',
    'nickname':            'nickname',
    'age':                 'age',
    'gender':              'gender',
    'city':                'city',
    'jsontally':           'tally',
    'jsontallybylocation': 'by_location',
}
EXPECTED_HEADERS = 'Timestamp, Nickname, Age, Gender, City, JSON tally, JSON Tally by Location'


class DatasetError(Exception):
    """File-level problem: nothing can be imported."""


class RowError(Exception):
    """Row-level problem: only that row is affected."""


# ============================================================================
# FILE PARSING
# ============================================================================

def read_dataset(upload):
    """Reads a .csv / .xlsx / .xls upload into a DataFrame of strings with normalized headers."""
    name = (getattr(upload, 'name', '') or '').lower()
    raw = upload.read()

    try:
        if name.endswith('.csv'):
            df = pd.read_csv(io.BytesIO(raw), dtype=str, keep_default_na=False, encoding='utf-8-sig')
        elif name.endswith(('.xlsx', '.xls')):
            xls = pd.ExcelFile(io.BytesIO(raw))
            # If the whole workbook is uploaded, use its Export tab; otherwise the first sheet.
            sheet = 'Export' if 'Export' in xls.sheet_names else xls.sheet_names[0]
            df = xls.parse(sheet, dtype=str, keep_default_na=False)
        else:
            raise DatasetError('Upload a .csv, .xlsx or .xls file.')
    except DatasetError:
        raise
    except ImportError as e:
        raise DatasetError(f'A library needed to read this file type is not installed: {e}')
    except Exception as e:
        raise DatasetError(f'Could not read the file: {e}')

    df.columns = [re.sub(r'[^a-z0-9]', '', str(c).lower()) for c in df.columns]
    df = df.rename(columns=COLUMN_ALIASES)

    if 'tally' not in df.columns:
        raise DatasetError(f'Missing the "JSON tally" column. Expected columns: {EXPECTED_HEADERS}.')
    if len(df) > MAX_ROWS:
        raise DatasetError(f'Too many rows ({len(df)}). The limit is {MAX_ROWS}.')

    for col in ('timestamp', 'nickname', 'age', 'gender', 'city', 'by_location'):
        if col not in df.columns:
            df[col] = ''
    return df


# ============================================================================
# ROW PARSING
# ============================================================================

def _errors_text(errors):
    """Flattens DRF serializer errors into one readable line."""
    parts = []
    for key, value in errors.items():
        if isinstance(value, dict):
            parts.append(f'{key}: {_errors_text(value)}')
        elif isinstance(value, (list, tuple)):
            parts.append(f'{key}: {" ".join(str(v) for v in value)}')
        else:
            parts.append(f'{key}: {value}')
    return '; '.join(parts)


def _load_json(raw, label):
    try:
        data = json.loads(raw)
    except (TypeError, ValueError):
        raise RowError(f'{label} is not valid JSON.')
    if not isinstance(data, dict):
        raise RowError(f'{label} must be a JSON object.')
    return data


def _parse_age(value):
    try:
        age = int(float(str(value).strip()))
    except ValueError:
        raise RowError('Age is missing or not a number.')
    if not 0 < age < 120:
        raise RowError(f'Age {age} is out of range.')
    return age


def _parse_timestamp(value):
    value = str(value).strip()
    if not value:
        return None
    ts = pd.to_datetime(value, errors='coerce')
    if pd.isna(ts):
        return None
    dt = ts.to_pydatetime()
    if settings.USE_TZ and timezone.is_naive(dt):
        dt = timezone.make_aware(dt)
    return dt


def parse_row(row, row_number):
    """
    Validates one row with the same serializers the game pipeline uses.
    Returns a dict ready to import, or None for a blank row (e.g. a game-only respondent).
    Raises RowError when the row is invalid.
    """
    tally_raw = str(row.get('tally', '')).strip()
    if not tally_raw:
        return None

    tally = _load_json(tally_raw, 'JSON tally')
    serializer = BehavioralDataSerializer(data=tally)
    if not serializer.is_valid():
        raise RowError(_errors_text(serializer.errors))
    overall = json.loads(json.dumps(serializer.validated_data))

    by_location = {}
    loc_raw = str(row.get('by_location', '')).strip()
    if loc_raw:
        loc_data = _load_json(loc_raw, 'JSON Tally by Location')
        loc_serializer = FeatsByLocationSerializer(data=loc_data)
        if not loc_serializer.is_valid():
            raise RowError(f'Tally by Location: {_errors_text(loc_serializer.errors)}')
        by_location = json.loads(json.dumps(loc_serializer.validated_data))

    age = _parse_age(row.get('age', ''))
    nickname = str(row.get('nickname', '')).strip()[:100] or f'survey-row-{row_number}'
    sex = str(row.get('gender', '')).strip()[:20] or 'unknown'
    city = str(row.get('city', '')).strip()[:255] or None
    timestamp_raw = str(row.get('timestamp', '')).strip()

    normalized = normalize_behavioral_data(overall)
    score = compute_weighted_score(normalized)
    label = generate_training_label(score)

    # Deterministic token: re-uploading the same file never creates duplicates.
    fingerprint = f'{timestamp_raw}|{nickname}|{json.dumps(overall, sort_keys=True)}'
    token = TOKEN_PREFIX + hashlib.sha1(fingerprint.encode('utf-8')).hexdigest()[:24]

    return {
        'row': row_number,
        'token': token,
        'nickname': nickname,
        'age': age,
        'sex': sex,
        'location': city,
        'timestamp': _parse_timestamp(timestamp_raw),
        'overall': overall,
        'by_location': by_location,
        'normalized': normalized,
        'score': score,
        'label': label,
    }


# ============================================================================
# DATABASE WRITES
# ============================================================================

def import_rows(items):
    """Creates Session + Assessment + PilotData for every item, all or nothing."""
    with transaction.atomic():
        for item in items:
            ended_at = item['timestamp'] or timezone.now()
            session = Session.objects.create(
                sess_token=item['token'],
                sess_nickname=item['nickname'],
                sess_age=item['age'],
                sess_sex=item['sex'],
                sess_location=item['location'],
                sess_is_active=False,
                sess_is_synthetic=False,
                sess_ended_at=ended_at,
            )
            if item['timestamp']:
                # sess_started_at is auto_now_add, so it can only be set after creation.
                Session.objects.filter(pk=session.pk).update(sess_started_at=item['timestamp'])

            # No completed_at / success flag: these are training rows, not game results,
            # so they should not show up as completed assessments in reports.
            assessment = Assessment.objects.create(
                sess=session,
                assess_input_features_json=item['overall'],
                assess_normalized_features_json=item['normalized'],
                assess_features_by_location_json=item['by_location'],
                assess_is_success=False,
            )
            PilotData.objects.create(
                assess=assessment,
                pilot_weighted_score=item['score'],
                pilot_training_label=item['label'],
            )


def run_training():
    """Trains the OLR on all real PilotData (same as `train_olr_model --data real`)."""
    out = io.StringIO()
    try:
        call_command('train_olr_model', data='real', stdout=out)
    except CommandError as e:
        return {'status': 'failed', 'error': str(e)}
    except Exception as e:
        logger.exception('OLR training failed after dataset upload')
        return {'status': 'failed', 'error': f'{type(e).__name__}: {e}'}

    model = MlModel.objects.filter(ml_model_is_active=True).order_by('-ml_model_id').first()
    if model is None:
        return {'status': 'failed', 'error': 'Training finished but no active model was found.'}
    return {
        'status': 'trained',
        'version': model.ml_model_ver_no,
        'data_used': model.ml_model_data_used,
        'metrics': model.ml_model_confidence_metrics,
    }


# ============================================================================
# ENDPOINT
# ============================================================================

def _flag(request, name):
    return str(request.data.get(name, '')).strip().lower() in ('1', 'true', 'yes', 'on')


@api_view(['POST'])
@parser_classes([MultiPartParser])
@permission_classes([IsAuthenticated, IsAdminUser])
def upload_training_data(request):
    """
    Imports a survey dataset (.csv / .xlsx / .xls) as OLR training data. Local use only.

    Multipart form fields:
        - file:         the dataset — REQUIRED
        - dry_run:      true -> validate and report, write nothing
        - skip_invalid: true -> import the valid rows and report the rest
                        (default: any invalid row rejects the whole upload)
        - train:        true -> train the OLR after importing

    Disabled unless settings.ALLOW_DATASET_UPLOAD is true (defaults to settings.DEBUG).

    Returns:
        - 201: rows imported (and training result, if requested)
        - 200: dry run
        - 400: bad file, or invalid rows without skip_invalid
        - 403: uploads are disabled
    """
    if not getattr(settings, 'ALLOW_DATASET_UPLOAD', settings.DEBUG):
        return Response(
            {'error': 'Dataset upload is disabled. Set ALLOW_DATASET_UPLOAD = True in local settings.'},
            status=status.HTTP_403_FORBIDDEN
        )

    upload = request.FILES.get('file')
    if upload is None:
        return Response({'error': 'Attach the dataset as the "file" form field.'},
                        status=status.HTTP_400_BAD_REQUEST)
    if upload.size > MAX_UPLOAD_BYTES:
        return Response({'error': f'File is too large (limit {MAX_UPLOAD_BYTES // (1024 * 1024)} MB).'},
                        status=status.HTTP_400_BAD_REQUEST)

    dry_run = _flag(request, 'dry_run')
    skip_invalid = _flag(request, 'skip_invalid')
    train = _flag(request, 'train')

    try:
        df = read_dataset(upload)
    except DatasetError as e:
        return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    # ----------------------------------------------------------------
    # Validate every row before writing anything
    # ----------------------------------------------------------------
    parsed, rejected, blank = [], [], 0
    for index, row in enumerate(df.to_dict('records')):
        row_number = index + 2  # +1 for the header row, +1 for 1-based spreadsheet rows
        try:
            item = parse_row(row, row_number)
        except RowError as e:
            rejected.append({'row': row_number, 'error': str(e)})
            continue
        if item is None:
            blank += 1
        else:
            parsed.append(item)

    if rejected and not skip_invalid:
        return Response(
            {
                'error': (
                    f'{len(rejected)} row(s) failed validation, so nothing was imported. '
                    'Fix them, or resend with skip_invalid=true to import only the valid rows.'
                ),
                'rejected': rejected[:MAX_ERRORS_SHOWN],
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    # ----------------------------------------------------------------
    # Drop rows already imported (earlier upload) or repeated inside this file
    # ----------------------------------------------------------------
    existing = set(
        Session.objects.filter(sess_token__in=[p['token'] for p in parsed])
        .values_list('sess_token', flat=True)
    )
    seen, fresh, duplicates = set(), [], 0
    for item in parsed:
        if item['token'] in existing or item['token'] in seen:
            duplicates += 1
            continue
        seen.add(item['token'])
        fresh.append(item)

    distribution = {name: 0 for name in LABEL_MAP.values()}
    for item in fresh:
        distribution[LABEL_MAP[item['label']]] += 1

    summary = {
        'filename': upload.name,
        'rows_in_file': len(df),
        'blank_rows_skipped': blank,
        'duplicates_skipped': duplicates,
        'rejected': rejected[:MAX_ERRORS_SHOWN],
        'rejected_count': len(rejected),
        'to_import' if dry_run else 'imported': len(fresh),
        'label_distribution': distribution,
        'dry_run': dry_run,
    }

    if dry_run:
        return Response({'data': summary, 'message': 'Dry run: nothing was written.', 'success': True},
                        status=status.HTTP_200_OK)

    try:
        import_rows(fresh)
    except Exception as e:
        logger.exception('Dataset import failed')
        return Response({'error': f'Import failed, nothing was saved: {e}'},
                        status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    if train:
        summary['training'] = run_training()

    return Response({'data': summary, 'message': 'Dataset imported.', 'success': True},
                    status=status.HTTP_201_CREATED)