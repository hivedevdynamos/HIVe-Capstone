from django.core.management.base import BaseCommand
from risk_pipeline.models import Assessment, PilotData
from risk_pipeline.views import compute_weighted_score, generate_training_label


class Command(BaseCommand):
    help = 'Generates PilotData records from real (non-synthetic) Assessment records.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--thread',
            type=int,
            default=None,
            help='Filter by thread ID (default: all threads).'
        )
        parser.add_argument(
            '--overwrite',
            action='store_true',
            default=False,
            help='Overwrite existing PilotData records (default: skip existing).'
        )
        parser.add_argument(
            '--dry-run',
            action='store_true',
            default=False,
            help='Preview what would be created without writing to the database.'
        )

    def handle(self, *args, **options):
        thread_id = options['thread']
        overwrite = options['overwrite']
        dry_run   = options['dry_run']

        if dry_run:
            self.stdout.write(self.style.WARNING('\n[DRY RUN] No records will be written.\n'))

        # ----------------------------------------------------------------
        # Fetch real, successful assessments with normalized features
        # ----------------------------------------------------------------
        assessments = Assessment.objects.select_related(
            'sess'
        ).filter(
            assess_is_success=True,
            assess_normalized_features_json__isnull=False,
            sess__sess_is_synthetic=False,
        )

        if thread_id:
            assessments = assessments.filter(sess__thread_id=thread_id)

        total = assessments.count()

        if total == 0:
            self.stdout.write(self.style.WARNING(
                'No eligible real assessments found. '
                'Make sure real sessions have been processed through run_pipeline.'
            ))
            return

        self.stdout.write(f'\nFound {total} real assessment(s) to process...\n')

        created_count     = 0
        skipped_count     = 0
        overwritten_count = 0
        error_count       = 0

        label_map = {0: 'Low', 1: 'Moderate', 2: 'High'}

        for assessment in assessments:
            try:
                normalized     = assessment.assess_normalized_features_json
                weighted_score = compute_weighted_score(normalized)
                training_label = generate_training_label(weighted_score)

                # Warn if label differs from what was shown to the player
                if assessment.assess_final_risk_level is not None:
                    player_label = assessment.assess_final_risk_level
                    computed_label_str = label_map[training_label].lower()
                    if player_label != computed_label_str:
                        self.stdout.write(self.style.WARNING(
                            f'  Assessment {assessment.assess_id}: '
                            f'player saw "{player_label}" but computed label is '
                            f'"{computed_label_str}" — using computed label for training.'
                        ))

                existing = PilotData.objects.filter(assess=assessment).first()

                if existing:
                    if overwrite:
                        if not dry_run:
                            existing.pilot_weighted_score = weighted_score
                            existing.pilot_training_label = training_label
                            existing.save()
                        overwritten_count += 1
                        self.stdout.write(
                            f'  [OVERWRITE] Assessment {assessment.assess_id} '
                            f'→ {label_map[training_label]}'
                        )
                    else:
                        skipped_count += 1
                    continue

                if not dry_run:
                    PilotData.objects.create(
                        assess=assessment,
                        pilot_weighted_score=weighted_score,
                        pilot_training_label=training_label,
                    )
                created_count += 1
                self.stdout.write(
                    f'  [CREATE] Assessment {assessment.assess_id} '
                    f'→ {label_map[training_label]}'
                )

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
            self.style.SUCCESS('Pilot data generation complete (DRY RUN)\n')
            if dry_run else
            self.style.SUCCESS('Pilot data generation complete\n')
        )
        self.stdout.write(f'  Total processed : {total}')
        self.stdout.write(f'  Created         : {created_count}')
        self.stdout.write(f'  Skipped         : {skipped_count}')
        self.stdout.write(f'  Overwritten     : {overwritten_count}')
        self.stdout.write(f'  Errors          : {error_count}')

        # Label distribution
        if not dry_run and (created_count + overwritten_count > 0):
            self.stdout.write('\nLabel distribution (all real PilotData):')
            for label_int, label_str in label_map.items():
                count = PilotData.objects.filter(
                    assess__sess__sess_is_synthetic=False,
                    pilot_training_label=label_int,
                ).count()
                self.stdout.write(f'  {label_str:10}: {count}')

        self.stdout.write('=' * 50 + '\n')