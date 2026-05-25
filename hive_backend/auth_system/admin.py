from django.contrib import admin
from .models import UserProfile, Password_Reset, Proof

admin.register(UserProfile)
admin.register(Password_Reset)
admin.register(Proof)