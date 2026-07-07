from django.contrib import admin
from .models import UserProfile, Password_Reset, Invitation_Code, Proof, Clinic, ClinicUpdates

admin.register(UserProfile)
admin.register(Password_Reset)
admin.register(Invitation_Code)
admin.register(Proof)
admin.register(Clinic)
admin.register(ClinicUpdates)

