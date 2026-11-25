from django.db import models


class Period(models.Model):
    PERIOD_CHOICES = [
        ('monthly', 'Monthly'),
        ('half_yearly', 'Half-Yearly'),
        ('yearly', 'Yearly'),
    ]

    period_id = models.AutoField(primary_key=True)
    period_name = models.CharField(
        max_length=20,
        choices=PERIOD_CHOICES,
        unique=True
    )
    period_is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Period"
        verbose_name_plural = "Periods"

    def __str__(self):
        return self.get_period_name_display()



class Report(models.Model):
    report_id = models.AutoField(primary_key=True)
    report_date_start = models.DateField()
    report_date_end = models.DateField()
    report_created_at = models.DateTimeField(auto_now_add=True)
    period = models.ForeignKey(
        Period,
        on_delete=models.PROTECT,
        related_name='reports'
    )

    class Meta:
        verbose_name = "Report"
        verbose_name_plural = "Reports"
        unique_together = [['period', 'report_date_start', 'report_date_end']]

    def __str__(self):
        return f"Report {self.report_id} — {self.report_date_start} to {self.report_date_end}"



class PromptVersion(models.Model):
    prompt_id = models.AutoField(primary_key=True)
    prompt_text = models.TextField()
    prompt_created_at = models.DateTimeField(auto_now_add=True)
    prompt_deactivated_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        verbose_name = "Prompt Version"
        verbose_name_plural = "Prompt Versions"

    def __str__(self):
        return f"Prompt v{self.prompt_id} ({'active' if not self.prompt_deactivated_at else 'inactive'})"



class AggregatedData(models.Model):
    agg_id = models.AutoField(primary_key=True)

    # Date range this aggregation covers
    agg_date_start = models.DateField()
    agg_date_end = models.DateField()

    # Session counts
    agg_total_session = models.IntegerField(default=0)
    agg_high_risk_count = models.IntegerField(default=0)
    agg_moderate_risk_count = models.IntegerField(default=0)
    agg_low_risk_count = models.IntegerField(default=0)

    # Average probabilities of the final risk level per session
    agg_high_risk_prob_avg = models.FloatField(default=0.0)
    agg_moderate_risk_prob_avg = models.FloatField(default=0.0)
    agg_low_risk_prob_avg = models.FloatField(default=0.0)

    
    agg_mean_risk_index = models.FloatField(default=0.0)

    # FK
    report = models.ForeignKey(
        Report,
        on_delete=models.CASCADE,
        related_name='aggregated_data'
    )

    # Thread from game module
    thread = models.ForeignKey(
        'gameplay_data.GameThread',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column='thread_id'
    )

    class Meta:
        verbose_name = "Aggregated Data"
        verbose_name_plural = "Aggregated Data"
        unique_together = [['report', 'thread']]

    def __str__(self):
        return f"AggData — Report {self.report_id} / Thread {self.thread_id}"



class AgeGroup(models.Model):
    AGE_GROUP_CHOICES = [
        ('<15', 'Under 15'),
        ('15-24', '15 - 24'),
        ('25-34', '25 - 34'),
        ('35-49', '35 - 49'),
        ('50+', '50 & Older'),
    ]

    age_group_id = models.AutoField(primary_key=True)
    age_group_name = models.CharField(max_length=10, choices=AGE_GROUP_CHOICES)

    # Session counts
    age_group_total_session = models.IntegerField(default=0)
    age_group_high_risk_count = models.IntegerField(default=0)
    age_group_moderate_risk_count = models.IntegerField(default=0)
    age_group_low_risk_count = models.IntegerField(default=0)

    # Average probabilities
    age_group_high_risk_prob_avg = models.FloatField(default=0.0)
    age_group_moderate_risk_prob_avg = models.FloatField(default=0.0)
    age_group_low_risk_prob_avg = models.FloatField(default=0.0)

    # FK
    agg = models.ForeignKey(
        AggregatedData,
        on_delete=models.CASCADE,
        related_name='age_groups'
    )

    class Meta:
        verbose_name = "Age Group"
        verbose_name_plural = "Age Groups"
        unique_together = [['agg', 'age_group_name']]

    def __str__(self):
        return f"{self.age_group_name} — AggData {self.agg_id}"



class Sex(models.Model):
    SEX_CHOICES = [
        ('male', 'Male'),
        ('female', 'Female'),
    ]

    sex_id = models.AutoField(primary_key=True)
    sex_name = models.CharField(max_length=10, choices=SEX_CHOICES)

    # Session counts
    sex_total_session = models.IntegerField(default=0)
    sex_high_risk_count = models.IntegerField(default=0)
    sex_moderate_risk_count = models.IntegerField(default=0)
    sex_low_risk_count = models.IntegerField(default=0)

    # Average probabilities
    sex_high_risk_prob_avg = models.FloatField(default=0.0)
    sex_moderate_risk_prob_avg = models.FloatField(default=0.0)
    sex_low_risk_prob_avg = models.FloatField(default=0.0)

    # FK
    agg = models.ForeignKey(
        AggregatedData,
        on_delete=models.CASCADE,
        related_name='sexes'
    )

    class Meta:
        verbose_name = "Sex"
        verbose_name_plural = "Sexes"
        unique_together = [['agg', 'sex_name']]

    def __str__(self):
        return f"{self.sex_name} — AggData {self.agg_id}"


class AgeSexGroup(models.Model):
    age_sex_id = models.AutoField(primary_key=True)
    age_sex_age_group_name = models.CharField(
        max_length=10, choices=AgeGroup.AGE_GROUP_CHOICES
    )
    age_sex_sex_name = models.CharField(
        max_length=10, choices=Sex.SEX_CHOICES
    )

    # Session counts
    age_sex_total_session = models.IntegerField(default=0)
    age_sex_high_risk_count = models.IntegerField(default=0)
    age_sex_moderate_risk_count = models.IntegerField(default=0)
    age_sex_low_risk_count = models.IntegerField(default=0)

    # Average probabilities
    age_sex_high_risk_prob_avg = models.FloatField(default=0.0)
    age_sex_moderate_risk_prob_avg = models.FloatField(default=0.0)
    age_sex_low_risk_prob_avg = models.FloatField(default=0.0)

    # FK
    agg = models.ForeignKey(
        AggregatedData,
        on_delete=models.CASCADE,
        related_name='age_sex_groups'
    )

    class Meta:
        verbose_name = "Age-Sex Group"
        verbose_name_plural = "Age-Sex Groups"
        unique_together = [['agg', 'age_sex_age_group_name', 'age_sex_sex_name']]

    def __str__(self):
        return f"{self.age_sex_age_group_name}/{self.age_sex_sex_name} — AggData {self.agg_id}"



class Location(models.Model):
    loc_id = models.AutoField(primary_key=True)
    loc_region = models.CharField(max_length=255, default='Region VII')
    loc_city = models.CharField(max_length=255)
    loc_barangay = models.CharField(max_length=255, blank=True, null=True)

    # Session counts
    loc_total_session = models.IntegerField(default=0)
    loc_high_risk_count = models.IntegerField(default=0)
    loc_moderate_risk_count = models.IntegerField(default=0)
    loc_low_risk_count = models.IntegerField(default=0)

    # Average probabilities
    loc_high_risk_prob_avg = models.FloatField(default=0.0)
    loc_moderate_risk_prob_avg = models.FloatField(default=0.0)
    loc_low_risk_prob_avg = models.FloatField(default=0.0)

    # FK
    agg = models.ForeignKey(
        AggregatedData,
        on_delete=models.CASCADE,
        related_name='locations'
    )

    class Meta:
        verbose_name = "Location"
        verbose_name_plural = "Locations"
        unique_together = [['agg', 'loc_city']]

    def __str__(self):
        return f"{self.loc_city} — AggData {self.agg_id}"



class RiskLevelFeatureAverage(models.Model):
    RISK_LEVEL_CHOICES = [
        ('low', 'Low'),
        ('moderate', 'Moderate'),
        ('high', 'High'),
    ]

    risk_lvl_id = models.AutoField(primary_key=True)
    risk_lvl_name = models.CharField(max_length=10, choices=RISK_LEVEL_CHOICES)

    # JSON structure:
    # {
    #     "safe_risk": 0.82,
    #     "condom_refusals": 0.75,
    #     "casual_encounters": 0.68,
    #     "skip_testing": 0.71,
    #     "substance_use": 0.65,
    #     "peer_pressure": 0.77,
    #     "delay_help": 0.69
    # }
    risk_lvl_features_ave_json = models.JSONField()

    # FK
    agg = models.ForeignKey(
        AggregatedData,
        on_delete=models.CASCADE,
        related_name='risk_level_feature_averages'
    )

    class Meta:
        verbose_name = "Risk Level Feature Average"
        verbose_name_plural = "Risk Level Feature Averages"
        unique_together = [['agg', 'risk_lvl_name']]

    def __str__(self):
        return f"{self.risk_lvl_name} — AggData {self.agg_id}"

class GameLocationBehavior(models.Model):
    loc_behavior_id = models.AutoField(primary_key=True)
    loc_behavior_name = models.CharField(max_length=100)
    loc_behavior_features_json = models.JSONField()

    # JSON structure per feature:
        # {
        #     "condom_refusals": { "rate": 0.38, "times_chosen": 45, "total_opportunities": 120 },
        #     "casual_encounters": { ... },
        #     ...
        # }

    agg = models.ForeignKey(
        AggregatedData,
        on_delete=models.CASCADE,
        related_name='game_location_behaviors'
    )

    class Meta:
        verbose_name = "Game Location Behavior"
        verbose_name_plural = "Game Location Behaviors"
        unique_together = [['agg', 'loc_behavior_name']]

    def __str__(self):
        return f"{self.loc_behavior_name} — AggData {self.agg_id}"


class LlmInsight(models.Model):
    insight_id = models.AutoField(primary_key=True)

    # Structured JSON — insights per chart per thread + overall summary
    insight_json = models.JSONField(blank=True, null=True)
    insight_edited_json = models.JSONField(blank=True, null=True)       # new

    # Cache key format: report_<report_id>_prompt_<prompt_id>
    insight_cache_key = models.CharField(max_length=255, unique=True)

    # e.g. "2026-03", "2026-01_2026-06", "2026"
    insight_period_value = models.CharField(max_length=50)

    insight_created_at = models.DateTimeField(auto_now_add=True)
    insight_edited_at = models.DateTimeField(blank=True, null=True)     # new 
    insight_is_success = models.BooleanField(default=False)

    # FKs
    report = models.OneToOneField(
        Report,
        on_delete=models.CASCADE,
        related_name='llm_insight'
    )
    prompt = models.ForeignKey(
        PromptVersion,
        on_delete=models.PROTECT,
        related_name='insights'
    )

    insight_edited_by = models.ForeignKey(    
            'auth_system.UserProfile',
            on_delete=models.SET_NULL,
            null=True,
            blank=True,
            related_name='edited_insights'
        )      

    class Meta:
        verbose_name = "LLM Insight"
        verbose_name_plural = "LLM Insights"

    def __str__(self):
        return f"Insight for Report {self.report_id} ({'success' if self.insight_is_success else 'failed'})"