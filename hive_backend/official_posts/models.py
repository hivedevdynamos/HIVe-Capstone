from django.db import models
from auth_system.models import UserProfile


class OfficialPost(models.Model):
    STATUS_CHOICES = [
        ("active", "Active"),
        ("inactive", "Inactive"),
    ]

    SECTION_KEYS = [
        ("what_is_hiv", "What is HIV?"),
        ("how_it_spreads", "How HIV Spreads?"),
        ("prevention_methods", "Prevention Methods"),
        ("testing_information", "Testing Information"),
        ("living_with_hiv", "Living with HIV"),
        ("myth_busters", "Myth Busters"),
        ("updates_from_doh", "Updates from DOH"),
        ("sources", "Sources"),
    ]

    offpost_id = models.AutoField(primary_key=True)

    offpost_section_key = models.CharField(
        max_length=50,
        choices=SECTION_KEYS,
    )

    offpost_image = models.TextField(
        null=True,
        blank=True,
    )

    offpost_title = models.CharField(max_length=255)

    offpost_text = models.TextField()

    offpost_status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="active",
    )

    offpost_created_at = models.DateTimeField(auto_now_add=True)

    offpost_updated_at = models.DateTimeField(auto_now=True)

    offpost_deleted_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    offpost_updated_by = models.ForeignKey(
        UserProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="official_posts_updated",
    )

    class Meta:
        verbose_name = "Official Post"
        verbose_name_plural = "Official Posts"
        ordering = ["offpost_id"]

    def __str__(self):
        return self.offpost_title


class OfficialPostLine(models.Model):
    line_id = models.AutoField(primary_key=True)

    line_order = models.PositiveIntegerField(default=1)

    line_content = models.TextField()

    offpost = models.ForeignKey(
        OfficialPost,
        on_delete=models.CASCADE,
        related_name="lines",
    )

    class Meta:
        verbose_name = "Official Post Line"
        verbose_name_plural = "Official Post Lines"
        ordering = ["line_order"]

    def __str__(self):
        return f"{self.offpost.offpost_title} - Line {self.line_order}"