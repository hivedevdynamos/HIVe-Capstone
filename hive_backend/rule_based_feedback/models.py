from django.db import models

class FeatureVariable(models.Model):
    variable_id = models.AutoField(primary_key=True)
    variable_name = models.CharField(max_length=255)
    variable_risk_weight = models.DecimalField(
        max_digits=10,
        decimal_places=4,
        null=True,
        blank=True
    )
    variable_is_created_at = models.DateTimeField(auto_now_add=True)
    variable_deactivated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        verbose_name = "Feature Variable"
        verbose_name_plural = "Feature Variables"

    def __str__(self):
        return self.variable_name