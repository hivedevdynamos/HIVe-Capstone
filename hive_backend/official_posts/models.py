from django.db import models
from auth_system.models import UserProfile
from django.utils.text import slugify



        
class OfficialPostSection(models.Model):
    STATUS_CHOICES = [
        ("active", "Active"),
        ("inactive", "Inactive"),
    ]

    offsection_id = models.AutoField(primary_key=True)

    offsection_name = models.CharField(max_length=150)

    offsection_key = models.SlugField(
        max_length=180,
        unique=True,
        blank=True,
    )

    offsection_status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="active",
    )

    offsection_created_at = models.DateTimeField(auto_now_add=True)

    offsection_updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Official Post Section"
        verbose_name_plural = "Official Post Sections"
        ordering = ["offsection_name"]

    def save(self, *args, **kwargs):
        if not self.offsection_key:
            base_key = slugify(self.offsection_name)

            if not base_key:
                raise ValueError(
                    "Section name must contain valid characters."
                )

            candidate = base_key
            counter = 1

            while OfficialPostSection.objects.filter(
                offsection_key=candidate
            ).exclude(pk=self.pk).exists():
                counter += 1
                candidate = f"{base_key}-{counter}"

            self.offsection_key = candidate

        super().save(*args, **kwargs)

    def __str__(self):
        return self.offsection_name
    
    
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
    
    MEDIA_TYPE_CHOICES = [
        ("image", "Image"),
        ("video", "Video"),
    ]

    offpost_id = models.AutoField(primary_key=True)
    offpost_section = models.ForeignKey(
        OfficialPostSection,
        on_delete=models.PROTECT,
        related_name="posts",
        null=True,
        blank=True,
    )

    offpost_section_key = models.CharField(
        max_length=50,
        choices=SECTION_KEYS,
    )

    offpost_image = models.TextField(
        null=True,
        blank=True,
    )
    
    offpost_media_type = models.CharField(
        max_length=20,
        choices=MEDIA_TYPE_CHOICES,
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
    
class PreventionPostSection(models.Model):
    STATUS_CHOICES = [
        ("active", "Active"),
        ("inactive", "Inactive"),
    ]

    prevsection_id = models.AutoField(primary_key=True)

    prevsection_name = models.CharField(max_length=150)

    prevsection_key = models.SlugField(
        max_length=180,
        unique=True,
        blank=True,
    )

    prevsection_status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="active",
    )

    prevsection_created_at = models.DateTimeField(auto_now_add=True)

    prevsection_updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Prevention Post Section"
        verbose_name_plural = "Prevention Post Sections"
        ordering = ["prevsection_name"]

    def save(self, *args, **kwargs):
        if not self.prevsection_key:
            base_key = slugify(self.prevsection_name)

            if not base_key:
                raise ValueError(
                    "Section name must contain valid characters."
                )

            candidate = base_key
            counter = 1

            while PreventionPostSection.objects.filter(
                prevsection_key=candidate
            ).exclude(pk=self.pk).exists():
                counter += 1
                candidate = f"{base_key}-{counter}"

            self.prevsection_key = candidate

        super().save(*args, **kwargs)

    def __str__(self):
        return self.prevsection_name


class PreventionPost(models.Model):
    STATUS_CHOICES = [
        ("active", "Active"),
        ("inactive", "Inactive"),
    ]

    prevpost_id = models.AutoField(primary_key=True)

    prevpost_section = models.ForeignKey(
        PreventionPostSection,
        on_delete=models.PROTECT,
        related_name="posts",
    )

    prevpost_image = models.TextField(
        null=True,
        blank=True,
    )

    prevpost_title = models.CharField(max_length=255)

    prevpost_text = models.TextField()

    prevpost_status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="active",
    )

    prevpost_created_at = models.DateTimeField(auto_now_add=True)

    prevpost_updated_at = models.DateTimeField(auto_now=True)

    prevpost_deleted_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    prevpost_updated_by = models.ForeignKey(
        UserProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="prevention_posts_updated",
    )

    class Meta:
        verbose_name = "Prevention Post"
        verbose_name_plural = "Prevention Posts"
        ordering = ["prevpost_id"]

    def __str__(self):
        return self.prevpost_title


class PreventionPostLine(models.Model):
    prevline_id = models.AutoField(primary_key=True)

    prevline_order = models.PositiveIntegerField(default=1)

    prevline_content = models.TextField()

    prevpost = models.ForeignKey(
        PreventionPost,
        on_delete=models.CASCADE,
        related_name="lines",
    )

    class Meta:
        verbose_name = "Prevention Post Line"
        verbose_name_plural = "Prevention Post Lines"
        ordering = ["prevline_order"]

    def __str__(self):
        return (
            f"{self.prevpost.prevpost_title} "
            f"- Line {self.prevline_order}"
        )