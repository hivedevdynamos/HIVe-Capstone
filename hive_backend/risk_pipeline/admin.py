from django.contrib import admin
from .models import Session, MlModel, Assessment, PilotData

admin.register(Session)
admin.register(MlModel)
admin.register(Assessment)
admin.register(PilotData)