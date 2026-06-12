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


class Rule(models.Model):
    rule_id = models.AutoField(primary_key=True)
    rule_name = models.CharField(max_length=255)
    rule_priority = models.IntegerField()
    rule_created_at = models.DateTimeField(auto_now_add=True)
    rule_deactivated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "rule"
        verbose_name = "Rule"
        verbose_name_plural = "Rules"

    def __str__(self):
        return self.rule_name
    

class RuleCondition(models.Model):
    con_id = models.AutoField(primary_key=True)
    con_risk_level = models.CharField(max_length=50)
    con_operator = models.CharField(max_length=20)
    con_value = models.DecimalField(max_digits=10, decimal_places=4)
    con_logical_group = models.CharField(max_length=50)
    rule = models.ForeignKey(
        Rule,
        on_delete=models.CASCADE,
        related_name="conditions",
        db_column="rule_id"
    )
    variable = models.ForeignKey(
        FeatureVariable,
        on_delete=models.PROTECT,
        related_name="conditions",
        db_column="variable_id"
    )

    class Meta:
        db_table = "rule_condition"
        verbose_name = "Rule Condition"
        verbose_name_plural = "Rule Conditions"

    def __str__(self):
        return f"Condition {self.con_id} for Rule {self.rule_id}"
    

class FeedbackTemplate(models.Model):
    feed_id = models.AutoField(primary_key=True)
    feed_risk_level = models.CharField(max_length=50)
    feed_cause = models.TextField()
    feed_reco = models.TextField()
    rule = models.ForeignKey(
        Rule,
        on_delete=models.CASCADE,
        related_name="feedback_templates",
        db_column="rule_id"
    )

    class Meta:
        db_table = "feedback_template"
        verbose_name = "Feedback Template"
        verbose_name_plural = "Feedback Templates"

    def __str__(self):
        return f"Feedback {self.feed_id} — {self.feed_risk_level}"