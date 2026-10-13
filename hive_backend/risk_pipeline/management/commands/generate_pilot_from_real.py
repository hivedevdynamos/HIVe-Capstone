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

    def handle(self, *args, **options):
        thread_id = options['thread']
        overwrite = options['overwrite']

        # Fetch real, successful assessments with normalized features
        assessments = Assessment.objects.select_related(
            'sess'
        ).filter(
            assess_is_success=True,
            assess_final_risk_level__isnull=False,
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

        created_count  = 0
        skipped_count  = 0
        overwritten_count = 0
        error_count    = 0

        for assessment in assessments:
            try:
                normalized = assessment.assess_normalized_features_json
                weighted_score  = compute_weighted_score(normalized)
                training_label  = generate_training_label(weighted_score)

                existing = PilotData.objects.filter(assess=assessment).first()

                if existing:
                    if overwrite:
                        existing.pilot_weighted_score = weighted_score
                        existing.pilot_training_label = training_label
                        existing.save()
                        overwritten_count += 1
                    else:
                        skipped_count += 1
                    continue

                PilotData.objects.create(
                    assess=assessment,
                    pilot_weighted_score=weighted_score,
                    pilot_training_label=training_label,
                )
                created_count += 1

            except Exception as e:
                self.stdout.write(self.style.ERROR(
                    f'  Error processing assessment {assessment.assess_id}: {str(e)}'
                ))
                error_count += 1

        label_map = {0: 'Low', 1: 'Moderate', 2: 'High'}

        # Summary
        self.stdout.write('\n' + '=' * 50)
        self.stdout.write(self.style.SUCCESS('Pilot data generation complete\n'))
        self.stdout.write(f'  Total processed : {total}')
        self.stdout.write(f'  Created         : {created_count}')
        self.stdout.write(f'  Skipped         : {skipped_count}')
        self.stdout.write(f'  Overwritten     : {overwritten_count}')
        self.stdout.write(f'  Errors          : {error_count}')

        # Label distribution of what was created/overwritten
        if created_count + overwritten_count > 0:
            self.stdout.write('\nLabel distribution (created + overwritten):')
            for label_int, label_str in label_map.items():
                count = PilotData.objects.filter(
                    assess__sess__sess_is_synthetic=False,
                    pilot_training_label=label_int,
                ).count()
                self.stdout.write(f'  {label_str:10}: {count}')

        self.stdout.write('=' * 50 + '\n')