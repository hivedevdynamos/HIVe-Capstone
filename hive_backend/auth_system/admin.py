from django.contrib import admin
from .models import UserProfile, Password_Reset, Invitation_Code, Proof, Clinic, ClinicUpdates

admin.site.register(UserProfile)
admin.site.register(Password_Reset)
admin.site.register(Invitation_Code)
admin.site.register(Proof)
admin.site.register(Clinic)
admin.site.register(ClinicUpdates)

