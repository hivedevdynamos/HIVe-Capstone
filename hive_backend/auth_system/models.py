from django.db import models
from django.contrib.auth.models import User, Group

class UserProfile(models.Model):
    up_id = models.AutoField(primary_key=True)
    user_fname = models.CharField(max_length=150, blank=True, null=True)
    user_mname = models.CharField(max_length=150, blank=True, null=True)
    user_lname = models.CharField(max_length=150, blank=True, null=True)
    user_contact_no = models.CharField(max_length=12, unique=True, blank=True, null=True)
    user_address = models.TextField(blank=True, null=True)
    user_sex = models.CharField(max_length=10, blank=True, null=True)
    user_dob = models.DateField(blank=True, null=True)
    user_profile_pic = models.TextField(blank=True, null=True)
    user_status = models.CharField(max_length=20, blank=True, null=True)
    user_deactivated_at = models.DateTimeField(blank=True, null=True)

    user_id = models.OneToOneField(
        User,
        on_delete=models.CASCADE, 
        default=None,
        null=True
    )
    
    def get_roles(self):
        """Get all roles (groups) for this user"""
        return list(self.user_id.groups.values_list('name', flat=True))

    def get_primary_role(self):
        """Get the primary (first) role for this user"""
        roles = self.get_roles()
        return roles[0] if roles else None

    def __str__(self):
        return f"{self.user_fname} {self.user_mname} {self.user_lname}"

class Password_Reset(models.Model):
    pr_id = models.AutoField(primary_key=True)
    token = models.CharField(max_length=128, unique=True)
    email = models.EmailField(max_length=254)
    expires_at = models.DateTimeField()
    is_used = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Password Reset for {self.email} - Used: {self.is_used}"