from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('public_hive', '0006_officialpost_officialpostline_and_more'),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[],
            state_operations=[
                migrations.AlterModelTable(
                    name='communitypostreport',
                    table='public_hive_communitypostreport',
                ),
            ],
        ),
    ]