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
