from django.db import models
from auth_system.models import UserProfile


class CasesProvince(models.Model):
    STATUS_CHOICES = [
        ("active",   "Active"),
        ("archived", "Archived"),
    ]

    case_prov_id          = models.AutoField(primary_key=True)
    case_prov_title       = models.CharField(max_length=255)
    case_prov_start_date  = models.DateField()
    case_prov_end_date    = models.DateField()
    case_prov_total       = models.IntegerField(default=0)
    case_prov_source      = models.CharField(max_length=255)
    case_prov_proof       = models.FileField(upload_to='doh_proofs/', null=True, blank=True)
    case_prov_status      = models.CharField(max_length=20, choices=STATUS_CHOICES, default="active")
    case_prov_created_at  = models.DateTimeField(auto_now_add=True)
    case_prov_archived_at = models.DateTimeField(null=True, blank=True)
    case_prov_updated_at  = models.DateTimeField(auto_now=True)
    updated_by            = models.ForeignKey(
        UserProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="province_cases_updated",
    )

    class Meta:
        verbose_name         = "Cases Province"
        verbose_name_plural  = "Cases Provinces"

    def __str__(self):
        return self.case_prov_title


class PerProvince(models.Model):
    per_prov_id       = models.AutoField(primary_key=True)
    per_prov_location = models.CharField(max_length=255)
    per_prov_year     = models.IntegerField()
    per_prov_cases    = models.IntegerField(default=0)
    case_prov         = models.ForeignKey(
        CasesProvince,
        on_delete=models.CASCADE,
        related_name="per_province",
        db_column="case_prov_id",
    )

    class Meta:
        verbose_name        = "Per Province"
        verbose_name_plural = "Per Provinces"

    def __str__(self):
        return f"{self.per_prov_location} - {self.per_prov_year}"


class CasesAgeGroup(models.Model):
    STATUS_CHOICES = [
        ("active",   "Active"),
        ("archived", "Archived"),
    ]

    case_ag_id          = models.AutoField(primary_key=True)
    case_ag_title       = models.CharField(max_length=255)
    case_ag_start_date  = models.DateField()
    case_ag_end_date    = models.DateField()
    case_ag_total       = models.IntegerField(default=0)
    case_ag_source      = models.CharField(max_length=255)
    case_ag_proof       = models.FileField(upload_to='doh_proofs/', null=True, blank=True)
    case_ag_status      = models.CharField(max_length=20, choices=STATUS_CHOICES, default="active")
    case_ag_created_at  = models.DateTimeField(auto_now_add=True)
    case_ag_archived_at = models.DateTimeField(null=True, blank=True)
    case_ag_updated_at  = models.DateTimeField(auto_now=True)
    updated_by          = models.ForeignKey(
        UserProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="age_group_cases_updated",
    )

    class Meta:
        verbose_name        = "Cases Age Group"
        verbose_name_plural = "Cases Age Groups"

    def __str__(self):
        return self.case_ag_title


class PerAgeGroup(models.Model):
    per_ag_id        = models.AutoField(primary_key=True)
    per_ag_age_group = models.CharField(max_length=100)
    per_ag_female    = models.IntegerField(default=0)
    per_ag_male      = models.IntegerField(default=0)
    per_ag_total     = models.IntegerField(default=0)
    case_ag          = models.ForeignKey(
        CasesAgeGroup,
        on_delete=models.CASCADE,
        related_name="per_age_group",
        db_column="case_ag_id",
    )

    class Meta:
        verbose_name        = "Per Age Group"
        verbose_name_plural = "Per Age Groups"

    def __str__(self):
        return f"{self.per_ag_age_group}"