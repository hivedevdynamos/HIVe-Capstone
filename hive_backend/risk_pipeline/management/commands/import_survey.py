"""
Imports the survey workbook (Export tab) as OLR training data and optionally trains the model.
Local use only: no HTTP, no auth. Reuses the exact validation/import logic of dataset_upload.py.

Place at: risk_pipeline/management/commands/import_survey.py

Usage:
    python manage.py import_survey HIVe_OLR_Tally_Mapping.xlsx --dry-run
    python manage.py import_survey HIVe_OLR_Tally_Mapping.xlsx --train
    python manage.py import_survey HIVe_OLR_Tally_Mapping.xlsx --skip-invalid --train
"""
import os

from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError

from risk_pipeline.dataset_upload import (
    DatasetError,
    RowError,
    import_rows,
    parse_row,
    read_dataset,
)
from risk_pipeline.models import Session
from risk_pipeline.views import LABEL_MAP


class Command(BaseCommand):
    help = 'Imports a survey dataset (.xlsx/.xls/.csv) as real PilotData and optionally trains the OLR.'

    def add_arguments(self, parser):
        parser.add_argument('file', type=str, help='Path to the workbook (uses its "Export" tab) or a CSV.')
        parser.add_argument('--dry-run', action='store_true',
                            help='Validate and report only; write nothing.')
        parser.add_argument('--skip-invalid', action='store_true',
                            help='Import valid rows and report the rest (default: any invalid row aborts).')
        parser.add_argument('--train', action='store_true',
                            help='Train the OLR on all real PilotData after importing.')
        parser.add_argument('--test-size', type=float, default=0.2,
                            help='Held-out fraction passed to train_olr_model (default 0.2).')
        parser.add_argument('--seed', type=int, default=42,
                            help='Split seed passed to train_olr_model (default 42).')

    def handle(self, *args, **options):
        path = options['file']
        if not os.path.isfile(path):
            raise CommandError(f'File not found: {path}')

        # ----------------------------------------------------------------
        # 1. Read the file
        # ----------------------------------------------------------------
        try:
            with open(path, 'rb') as fh:
                df = read_dataset(fh)
        except DatasetError as e:
            raise CommandError(str(e))

        # ----------------------------------------------------------------
        # 2. Validate every row before writing anything
        # ----------------------------------------------------------------
        parsed, rejected, blank = [], [], 0
        for index, row in enumerate(df.to_dict('records')):
            row_number = index + 2  # header row + 1-based spreadsheet rows
            try:
                item = parse_row(row, row_number)
            except RowError as e:
                rejected.append((row_number, str(e)))
                continue
            if item is None:
                blank += 1
            else:
                parsed.append(item)

        if rejected:
            self.stdout.write(self.style.WARNING(f'\n{len(rejected)} invalid row(s):'))
            for row_number, error in rejected[:50]:
                self.stdout.write(f'  Row {row_number}: {error}')
            if not options['skip_invalid']:
                raise CommandError(
                    'Nothing was imported. Fix the rows above, or rerun with --skip-invalid.'
                )

        # ----------------------------------------------------------------
        # 3. Drop rows already imported or repeated inside this file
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

        self.stdout.write('\n' + '=' * 50)
        self.stdout.write(f'  Rows in file        : {len(df)}')
        self.stdout.write(f'  Blank rows skipped  : {blank}')
        self.stdout.write(f'  Duplicates skipped  : {duplicates}')
        self.stdout.write(f'  Invalid rows        : {len(rejected)}')
        self.stdout.write(f'  To import           : {len(fresh)}')
        self.stdout.write(
            '  Label distribution  : '
            + ', '.join(f'{k}={v}' for k, v in distribution.items())
        )
        self.stdout.write('=' * 50 + '\n')

        if options['dry_run']:
            self.stdout.write(self.style.WARNING('Dry run: nothing was written.'))
            return

        # ----------------------------------------------------------------
        # 4. Import (all or nothing)
        # ----------------------------------------------------------------
        if fresh:
            try:
                import_rows(fresh)
            except Exception as e:
                raise CommandError(f'Import failed, nothing was saved: {e}')
            self.stdout.write(self.style.SUCCESS(f'Imported {len(fresh)} row(s).'))
        else:
            self.stdout.write('No new rows to import.')

        # ----------------------------------------------------------------
        # 5. Train (output goes straight to the console)
        # ----------------------------------------------------------------
        if options['train']:
            self.stdout.write('\nTraining OLR on all real PilotData...')
            call_command(
                'train_olr_model',
                data='real',
                test_size=options['test_size'],
                seed=options['seed'],
                stdout=self.stdout,
            )