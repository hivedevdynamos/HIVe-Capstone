import uuid
from django.db import models


class Session(models.Model):
    sess_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    sess_token = models.CharField(max_length=255, unique=True)
    sess_tone = models.CharField(max_length=50, blank=True, null=True)
    sess_nickname = models.CharField(max_length=100)
    sess_age = models.PositiveIntegerField()
    sess_sex = models.CharField(max_length=20)
    sess_location = models.CharField(max_length=255, blank=True, null=True)
    sess_is_active = models.BooleanField(default=True)
    sess_is_synthetic = models.BooleanField(default=False)
    sess_started_at = models.DateTimeField(auto_now_add=True)
    sess_ended_at = models.DateTimeField(blank=True, null=True)
    thread = models.ForeignKey(
        'gameplay_data.GameThread',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column='thread_id'
    )

    class Meta:
        verbose_name = "Session"
        verbose_name_plural = "Sessions"
        indexes = [
            # For resolve_session (no thread filter)
            models.Index(
                fields=["sess_token", "sess_is_active", "sess_started_at"],
                name="sess_token_active_idx",
            ),
            # For save_player_demographics and get_assessment_feedback
            models.Index(
                fields=["sess_token", "thread", "sess_is_active", "sess_started_at"],
                name="sess_token_thread_idx",
            ),
        ]

    def __str__(self):
        return f"Session {self.sess_nickname} ({self.sess_id})"


class MlModel(models.Model):

    DATA_USED_CHOICES = [
        ('synthetic', 'Synthetic'),
        ('mix', 'Mix'),
        ('real', 'Real'),
    ]

    ml_model_id = models.AutoField(primary_key=True)
    ml_model_ver_no = models.CharField(max_length=50, unique=True)
    ml_model_trained_date = models.DateField()
    ml_model_features_used_json = models.JSONField()
    ml_model_confidence_metrics = models.JSONField(blank=True, null=True)
    ml_model_is_active = models.BooleanField(default=False)
    ml_model_deployed_at = models.DateTimeField(blank=True, null=True)
    ml_model_file_path = models.CharField(max_length=255, default="")   # path to .pkl file
    ml_model_data_used = models.CharField(                              # training data type
        max_length=10,
        choices=DATA_USED_CHOICES,
        default='synthetic'
    )

    class Meta:
        verbose_name = "ML Model"
        verbose_name_plural = "ML Models"

    def __str__(self):
        return f"MLModel v{self.ml_model_ver_no} ({'active' if self.ml_model_is_active else 'inactive'}) — {self.ml_model_data_used}"


class Assessment(models.Model):
    RISK_LEVELS = [
        ('low', 'Low'),
        ('moderate', 'Moderate'),
        ('high', 'High'),
    ]

    assess_id = models.AutoField(primary_key=True)

    # Phase 1 fields
    assess_input_features_json = models.JSONField()
    assess_normalized_features_json = models.JSONField(blank=True, null=True)
    assess_features_by_location_json = models.JSONField(blank=True, null=True) 
    
    # Phase 4 fields — nullable until OLR is trained
    assess_low_prob = models.FloatField(blank=True, null=True)
    assess_moderate_prob = models.FloatField(blank=True, null=True)
    assess_high_prob = models.FloatField(blank=True, null=True)
    assess_final_risk_level = models.CharField(
        max_length=10,
        choices=RISK_LEVELS,
        blank=True,
        null=True
    )
    assess_feedback = models.TextField(blank=True, null=True)

    assess_is_rulebased = models.BooleanField(default=False)
    assess_completed_at = models.DateTimeField(blank=True, null=True)
    assess_is_success = models.BooleanField(default=False)

    # FKs
    sess = models.ForeignKey(
        Session,
        on_delete=models.CASCADE,
        related_name='assessments'
    )
    
    ml_model = models.ForeignKey(
        MlModel,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name='assessments'
    )

    class Meta:
        verbose_name = "Assessment"
        verbose_name_plural = "Assessments"

    def __str__(self):
        return f"Assessment {self.assess_id} — {self.assess_final_risk_level or 'pending'}"


class PilotData(models.Model):
    """
    Stores rule-based weighted score and training label for pilot session records only.
    Used exclusively for OLR training data — not populated for post-training assessments.
    """
    pilot_id = models.AutoField(primary_key=True)
    assess = models.OneToOneField(
        Assessment,
        on_delete=models.CASCADE,
        related_name='pilot_data'
    )
    pilot_weighted_score = models.FloatField()
    pilot_training_label = models.IntegerField()  # 0=Low, 1=Moderate, 2=High

    class Meta:
        verbose_name = "Pilot Data"
        verbose_name_plural = "Pilot Data"

    def __str__(self):
        return f"PilotData for Assessment {self.assess.assess_id} — Label: {self.pilot_training_label}"