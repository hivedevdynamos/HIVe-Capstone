from django.db import models
from risk_pipeline.models import Session
from rule_based_feedback.models import FeatureVariable

class GameThread(models.Model):
    thread_id = models.AutoField(primary_key=True)
    thread_name = models.CharField(max_length=128, unique=True)
    thread_desc = models.CharField(max_length=256, null=True, blank=True)
    thread_is_active = models.BooleanField(default=True)
    thread_created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Thread: {self.thread_name}"

class GameLocation(models.Model):
    game_loc_id = models.AutoField(primary_key=True)
    game_loc_name = models.CharField(max_length=128, unique=True)
    game_loc_created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Location: {self.game_loc_name}"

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

    def __str__(self):
        return f"Beat: {self.beat_name} - Objective: {self.beat_objective} - Order: {self.beat_order_index} - Game Location: {self.game_loc_id.game_loc_name} - Thread: {self.thread_id.thread_name}"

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
        return f"NPC: {self.npc_name}"

class NpcDialogue(models.Model):
    dia_id = models.AutoField(primary_key=True)
    dia_dialogue_text = models.TextField()
    dia_order_index = models.IntegerField(null=True, blank=True)
    dia_filter_condition = models.CharField(max_length=256, null=True, blank=True)
    dia_created_at = models.DateTimeField(auto_now_add=True)

    npc_id = models.ForeignKey(
        Npc,
        on_delete=models.CASCADE,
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
        dialogue_type = (
            self.dt_id.dt_type_name
            if self.dt_id else "None"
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
            f"Order: {self.dia_order_index if self.dia_order_index is not None else 'N/A'} - "
            f"Thread: {self.beat_id.thread_id.thread_name} - "
            f"Location: {self.beat_id.game_loc_id.game_loc_name} - "
            f"Beat: {self.beat_id.beat_name} - "
            f"NPC: {self.npc_id.npc_name} - "
            f"Dialogue: {self.dia_dialogue_text} - "
            f"Dialogue Type: {dialogue_type} - "
            f"Option Label: {option_label} - "
            f"Option Dialogue: {option_dialogue}"
        )

class DialogueType(models.Model):
    dt_id = models.AutoField(primary_key=True)
    dt_type_name = models.CharField(max_length=128, unique=True)
    dt_created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Dialogue Type: {self.dt_type_name}"

class GameNarrator(models.Model):
    gn_id = models.AutoField(primary_key=True)
    gn_dialogue_text = models.TextField()
    gn_order_index = models.IntegerField()
    gn_filter_condition = models.CharField(max_length=256, null=True, blank=True)
    gn_created_at = models.DateTimeField(auto_now_add=True)

    beat_id = models.ForeignKey(
        GameBeat,
        on_delete=models.CASCADE,
        related_name='beat_narrators'
    )

    dt_id = models.ForeignKey(
        'DialogueType',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='narrator_dialogues'
    )

    def __str__(self):
        dialogue_type = self.dt_id.dt_type_name if self.dt_id else "None"
        return f"Order: {self.gn_order_index} - Thread: {self.beat_id.thread_id.thread_name} - Location: {self.beat_id.game_loc_id.game_loc_name} - Beat: {self.beat_id.beat_name} - Narrator Dialogue: {self.gn_dialogue_text} - Dialogue Type: {dialogue_type}"

class GameOption(models.Model):
    opt_id = models.AutoField(primary_key=True)
    opt_label = models.CharField(max_length=20)
    opt_dialogue = models.TextField()
    opt_created_at = models.DateTimeField(auto_now_add=True)

    # The dialogue that presents this option
    dia_id = models.ForeignKey(
        NpcDialogue,
        on_delete=models.CASCADE,
        related_name='dialogue_options'
    )

    def __str__(self):
        return f"Thread: {self.dia_id.beat_id.thread_id.thread_name} - Location: {self.dia_id.beat_id.game_loc_id.game_loc_name} - Beat: {self.dia_id.beat_id.beat_name} - NPC: {self.dia_id.npc_id.npc_name} - Option: {self.opt_label} - Dialogue: {self.opt_dialogue}"

class OptionVariable(models.Model):
    ov_id = models.AutoField(primary_key=True)
    ov_value = models.IntegerField()

    opt_id = models.ForeignKey(
        GameOption,
        on_delete=models.CASCADE,
        related_name='option_variables'
    )

    variable_id = models.ForeignKey(
        FeatureVariable,
        on_delete=models.CASCADE,
        related_name='variable_options'
    )

    def __str__(self):
        return f"OptionVariable: Option label {self.opt_id.opt_label}- OptionVariable: Dialogue {self.opt_id.opt_dialogue} - Variable {self.variable_id.variable_name} - Value {self.ov_value}"

class SessionLog(models.Model):
    log_id = models.AutoField(primary_key=True)
    log_created_at = models.DateTimeField(auto_now_add=True)

    ov_id = models.ForeignKey(
        OptionVariable,
        on_delete=models.CASCADE,
        related_name='option_variable_logs'
    )

    sess_id = models.ForeignKey(
        Session,
        on_delete=models.CASCADE,
        related_name='session_logs'
    )
