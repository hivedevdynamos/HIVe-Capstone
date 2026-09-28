from django.db import models
from risk_pipeline.models import Session

class GameThread(models.Model):
    thread_id = models.AutoField(primary_key=True)
    thread_name = models.CharField(max_length=128, unique=True)
    thread_desc = models.CharField(max_length=256, null=True, blank=True)
    thread_is_active = models.BooleanField(default=True)
    thread_created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.thread_name}"

class GameLocation(models.Model):
    game_loc_id = models.AutoField(primary_key=True)
    game_loc_name = models.CharField(max_length=128, unique=True)
    game_loc_created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.game_loc_name}"

class GameBeat(models.Model):
    beat_id = models.AutoField(primary_key=True)
    beat_name = models.CharField(max_length=128, unique=True)
    beat_objective = models.TextField()
    beat_order_index = models.IntegerField()
    beat_filter_condition = models.CharField(max_length=256, null=True, blank=True)
    beat_created_at = models.DateTimeField(auto_now_add=True)

    game_loc_id = models.ForeignKey(
        GameLocation, 
        on_delete=models.CASCADE, 
        related_name='location_beats'
    )
    
    thread_id = models.ForeignKey(
        GameThread, 
        on_delete=models.CASCADE, 
        related_name='thread_beats'
    )

    class Meta:
        indexes = [
            models.Index(fields=['thread_id', 'beat_order_index']),
        ]

    def __str__(self):
        return (
            f"{self.thread_id.thread_name} -\n"
            f"{self.game_loc_id.game_loc_name} -\n"
            f"Beat: {self.beat_order_index} -\n"
            f"Title: {self.beat_name}"
        )

class BeatProgress(models.Model):
    prog_id = models.AutoField(primary_key=True)
    prog_is_completed = models.BooleanField(default=False)
    prog_completed_at = models.DateTimeField(null=True, blank=True)

    beat_id = models.ForeignKey(
        GameBeat,
        on_delete=models.CASCADE,
        related_name='beat_progress'
    )

    sess_id = models.ForeignKey(
        Session,
        on_delete=models.CASCADE,
        related_name='session_progress'
    )

class Npc(models.Model):
    npc_id = models.AutoField(primary_key=True)
    npc_name = models.CharField(max_length=128, unique=True)
    npc_created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.npc_name}"

class Dialogue(models.Model):
    dia_id = models.AutoField(primary_key=True)
    dia_dialogue_text = models.TextField()
    dia_order_index = models.IntegerField(null=True, blank=True)
    dia_filter_condition = models.CharField(max_length=256, null=True, blank=True)
    dia_created_at = models.DateTimeField(auto_now_add=True)

    npc_id = models.ForeignKey(
        Npc,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='npc_dialogues'
    )

    beat_id = models.ForeignKey(
        GameBeat,
        on_delete=models.CASCADE,
        related_name='beat_dialogues'
    )

    dt_id = models.ForeignKey(
        'DialogueType',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='npc_dialogues'
    )

    # The option that triggered this dialogue
    opt_id = models.ForeignKey(
        'GameOption',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='option_dialogues'
    )

    def __str__(self):

        npc_name = (
            self.npc_id.npc_name
            if self.npc_id else "Narrator"
        )
        
        dialogue_type = (
            self.dt_id.dt_type_name
            if self.dt_id else "Normal Dialogue"
        )

        option_label = (
            self.opt_id.opt_label
            if self.opt_id else "None"
        )
    
        option_dialogue = (
            self.opt_id.opt_dialogue
            if self.opt_id else "None"
        )

        return (
            f"Order: {self.dia_order_index if self.dia_order_index is not None else 'N/A'} -\n"
            f"{self.beat_id.thread_id.thread_name} -\n"
            f"{self.beat_id.game_loc_id.game_loc_name} -\n"
            f"Title: {self.beat_id.beat_name} -\n"
            f"NPC: {npc_name} -\n"
            f"Dialogue: {self.dia_dialogue_text} -\n"
            f"Dialogue Type: {dialogue_type} -\n"
            f"{option_label} -\n"
            f"{option_dialogue}"
        )

class DialogueType(models.Model):
    dt_id = models.AutoField(primary_key=True)
    dt_type_name = models.CharField(max_length=128, unique=True)
    dt_created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.dt_type_name}"

class GameOption(models.Model):
    opt_id = models.AutoField(primary_key=True)
    opt_order_index = models.IntegerField()
    opt_label = models.CharField(max_length=20)
    opt_dialogue = models.TextField()
    opt_created_at = models.DateTimeField(auto_now_add=True)

    # The dialogue that presents this option
    dia_id = models.ForeignKey(
        Dialogue,
        on_delete=models.CASCADE,
        related_name='dialogue_options'
    )

    def __str__(self):
        return (
            f"{self.dia_id.beat_id.thread_id.thread_name} -\n"
            f"{self.dia_id.beat_id.game_loc_id.game_loc_name} -\n" 
            f"Title: {self.dia_id.beat_id.beat_name} -\n" 
            f"NPC: {self.dia_id.npc_id.npc_name} -\n"
            f"{self.opt_label} -\n" 
            f"{self.opt_dialogue}"
        )

class OptionVariable(models.Model):
    ov_id = models.AutoField(primary_key=True)
    ov_value = models.IntegerField()

    opt_id = models.ForeignKey(
        GameOption,
        on_delete=models.CASCADE,
        related_name='option_variables'
    )

    variable_id = models.ForeignKey(
        'rule_based_feedback.FeatureVariable',
        on_delete=models.CASCADE,
        related_name='variable_options'
    )

    def __str__(self):
        return (
            f"{self.opt_id.opt_label} -\n"
            f"{self.opt_id.opt_dialogue} -\n"
            f"Feature Variable: {self.variable_id.variable_name} -\n"
            f"Value: {self.ov_value}"
        )

class SessionLog(models.Model):
    log_id = models.AutoField(primary_key=True)
    log_created_at = models.DateTimeField(auto_now_add=True)

    ov_id = models.ForeignKey(
        OptionVariable,
        on_delete=models.CASCADE,
        related_name='option_variable_logs'
    )

    sess_id = models.ForeignKey(
        'risk_pipeline.Session',
        on_delete=models.CASCADE,
        related_name='session_logs'
    )
