
from django.db import migrations


SECTION_DATA = [
    ("what_is_hiv", "What is HIV?"),
    ("how_it_spreads", "How HIV Spreads?"),
    ("prevention_methods", "Prevention Methods"),
    ("testing_information", "Testing Information"),
    ("living_with_hiv", "Living with HIV"),
    ("myth_busters", "Myth Busters"),
    ("updates_from_doh", "Updates from DOH"),
    ("sources", "Sources"),
]


def populate_official_post_sections(apps, schema_editor):
    OfficialPostSection = apps.get_model(
        "official_posts",
        "OfficialPostSection"
    )

    OfficialPost = apps.get_model(
        "official_posts",
        "OfficialPost"
    )

    database = schema_editor.connection.alias

    for section_key, section_name in SECTION_DATA:
        section, created = OfficialPostSection.objects.using(
            database
        ).get_or_create(
            offsection_key=section_key,
            defaults={
                "offsection_name": section_name,
                "offsection_status": "active",
            }
        )

        OfficialPost.objects.using(database).filter(
            offpost_section_key=section_key
        ).update(
            offpost_section_id=section.offsection_id
        )


def reverse_populate_official_post_sections(apps, schema_editor):
    OfficialPost = apps.get_model(
        "official_posts",
        "OfficialPost"
    )

    database = schema_editor.connection.alias

    OfficialPost.objects.using(database).update(
        offpost_section_id=None
    )


class Migration(migrations.Migration):

    dependencies = [
        ("official_posts", "0005_officialpost_offpost_section"),
    ]

    operations = [
        migrations.RunPython(
            populate_official_post_sections,
            reverse_populate_official_post_sections,
        ),
    ]
