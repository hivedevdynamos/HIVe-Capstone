from django.db import models
from django.contrib.auth.models import User, Group
from django.utils import timezone

class UserProfile(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending Verification'),
        ('active', 'Active'),
        ('suspended', 'Temporarily Suspended'),
        ('disabled', 'Disabled by Admin'),
        ('deactivated', 'User Deactivated'),
    ]

    up_id = models.AutoField(primary_key=True)
    user_fname = models.CharField(max_length=150, blank=True, null=True)
    user_mname = models.CharField(max_length=150, blank=True, null=True)
    user_lname = models.CharField(max_length=150, blank=True, null=True)
    user_contact_no = models.CharField(max_length=12, unique=True, blank=True, null=True)
    user_address = models.TextField(blank=True, null=True)
    user_sex = models.CharField(max_length=10, blank=True, null=True)
    user_dob = models.DateField(blank=True, null=True)
    user_profile_pic = models.TextField(blank=True, null=True)
    user_status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending',
        help_text='Account status (pending, active, suspended, disabled, deactivated)'
    )
    user_deactivated_at = models.DateTimeField(blank=True, null=True)

    user_id = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='userprofile',
        default=None,
        null=True
    )
    
    class Meta:
        verbose_name = 'User Profile'
        verbose_name_plural = 'User Profiles'
        ordering = ['-user_id__date_joined']
    
    def get_roles(self):
        """Get all roles (groups) for this user"""
        return list(self.user_id.groups.values_list('name', flat=True))

    def get_primary_role(self):
        """Get the primary (first) role for this user"""
        roles = self.get_roles()
        return roles[0] if roles else None
    
    def is_admin(self):
        """Check if user is in admin group"""
        return 'admin' in self.get_roles()
    
    def is_clinic(self):
        """Check if user is in clinic group"""
        return 'clinic' in self.get_roles()
    
    def is_community(self):
        """Check if user is in community group"""
        return 'community' in self.get_roles()
    
    def disable_by_admin(self):
        """Admin disables user account"""
        self.user_id.is_active = False
        self.user_id.save()
        
        self.user_status = 'disabled'
        self.user_deactivated_at = timezone.now()
        self.save()
    
    def enable_by_admin(self):
        """Admin enables user account"""
        self.user_id.is_active = True
        self.user_id.save()

        self.user_status = 'active'
        self.user_deactivated_at = None
        self.save()
    
    def deactivate_self(self):
        """User self-deactivates"""
        self.user_status = 'deactivated'
        self.user_deactivated_at = timezone.now()
        self.save()
    
    def reactivate_self(self):
        """User reactivates their account"""
        self.user_status = 'active'
        self.user_deactivated_at = None
        self.save()
    
    def suspend(self):
        """Admin temporarily suspends user"""
        self.user_status = 'suspended'
        self.user_deactivated_at = timezone.now()
        self.save()
    
    def unsuspend(self):
        """Admin removes suspension"""
        self.user_status = 'active'
        self.user_deactivated_at = None
        self.save()

    def __str__(self):
        return f"{self.user_fname} {self.user_mname} {self.user_lname}".strip()

class Password_Reset(models.Model):
    pr_id = models.AutoField(primary_key=True)
    token = models.CharField(max_length=128, unique=True)
    email = models.EmailField(max_length=254)
    expires_at = models.DateTimeField()
    is_used = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Password Reset for {self.email} - Used: {self.is_used}"
    
class Proof(models.Model):
    proof_id = models.AutoField(primary_key=True)
    proof_name = models.CharField(max_length=255)
    proof_document = models.FileField(upload_to='proofs/')
    proof_created_at = models.DateTimeField(auto_now_add=True)

    up_id = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='proofs', default=None, null=True)
    
    def __str__(self):
        return f"Proof {self.proof_id} for User {self.up_id.user_id.email}"
