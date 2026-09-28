from django.contrib import admin
from .models import DataRequestType, DataRequest, Feedback, FlaggedContent

admin.register(DataRequestType)
admin.register(DataRequest)
admin.register(Feedback)
admin.register(FlaggedContent)