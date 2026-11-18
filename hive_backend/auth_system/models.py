from django.db import models
from django.contrib.auth.models import User, Group
from django.utils import timezone

class UserProfile(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending Verification'),
        ('active', 'Active'),
        ('disabled', 'Disabled by Admin'),
        ('deactivated', 'User Deactivated'),
        ('approved', 'Approved Clinic User'),
        ('disapproved', 'Disapproved Clinic User'),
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

    def get_role_ids(self):
        """Get all role IDs (group IDs) for this user"""
        return list(self.user_id.groups.values_list('id', flat=True))

    def get_primary_role(self):
        """Get the primary (first) role for this user"""
        roles = self.get_roles()
        return roles[0] if roles else None
    
    def is_admin(self):
        """Check if user is in admin group (ID=1)"""
        return 1 in self.get_role_ids()
    
    def is_clinic(self):
        """Check if user is in clinic group (ID=3)"""
        return 3 in self.get_role_ids()
    
    def is_community(self):
        """Check if user is in community group (ID=2)"""
        return 2 in self.get_role_ids()
    
    def disable_by_admin(self):
        """Admin disables user account and disables all associated active clinics"""
        self.user_id.is_active = False
        self.user_id.save()

        self.user_status = 'disabled'
        self.user_deactivated_at = timezone.now()
        self.save()

        if self.is_clinic():
            for clinic in self.clinics.filter(clinic_status='active'):
                clinic.disable_by_admin()
    
    def enable_by_admin(self):
        """Admin enables user account and re-enables all admin-disabled clinics"""
        self.user_id.is_active = True
        self.user_id.save()

        self.user_status = 'active'
        self.user_deactivated_at = None
        self.save()

        if self.is_clinic():
            for clinic in self.clinics.filter(clinic_status='disabled'):
                clinic.enable_by_admin()
    
    def deactivate_self(self):
        """User self-deactivates (only if no active clinics)"""
        # Clinic users cannot self-deactivate if they have active clinics
        if self.is_clinic():
            active_clinics = self.clinics.filter(clinic_status='active').count()
            if active_clinics > 0:
                raise ValueError(
                    f"Cannot deactivate account while {active_clinics} clinic(s) are active. "
                    "Please deactivate all clinics first."
                )
        
        self.user_status = 'deactivated'
        self.user_deactivated_at = timezone.now()
        self.save()
    
    def reactivate_self(self):
        """User reactivates their account"""
        self.user_status = 'active'
        self.user_deactivated_at = None
        self.save()
    
    def disapprove_clinic_user(self):
        """Admin disapproves clinic user, changing status to 'disapproved'"""
        self.user_id.is_active = False
        self.user_id.save()

        self.user_status = 'disapproved'
        self.save()
    
    def __str__(self):
        fname = self.user_fname or ''
        lname = self.user_lname or ''
        full_name = f"{fname} {lname}".strip()
        return full_name if full_name else self.user_id.email

class Password_Reset(models.Model):
    pr_id = models.AutoField(primary_key=True)
    token = models.CharField(max_length=128, unique=True)
    email = models.EmailField(max_length=254)
    expires_at = models.DateTimeField()
    is_used = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Password Reset for {self.email} - Used: {self.is_used}"
    
class Invitation_Code(models.Model):
    ic_id = models.AutoField(primary_key=True)
    code = models.CharField(max_length=64, unique=True)
    invited_email = models.EmailField(max_length=254, blank=True, null=True)
    is_used = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    used_at = models.DateTimeField(blank=True, null=True)
    status = models.CharField(max_length=20, default='pending')

    user_id = models.ForeignKey(User, on_delete=models.CASCADE, related_name='codes', default=None, null=True)

    def __str__(self):
        return f"Invitation Code {self.code} - Used: {self.is_used}"
    
class Proof(models.Model):
    proof_id = models.AutoField(primary_key=True)
    proof_name = models.CharField(max_length=255)
    proof_document = models.FileField(upload_to='proofs/', max_length=500,)
    proof_is_signup = models.BooleanField(default=False)  # True if uploaded during sign-up, False if for clinic updates
    proof_created_at = models.DateTimeField(auto_now_add=True)

    up_id = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='proofs', default=None, null=True)
    
    def __str__(self):
        return f"Proof {self.proof_id} for User {self.up_id.user_id.email}"

class Clinic(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending Approval'),
        ('active', 'Active'),
        ('disabled', 'Disabled by Admin'),
        ('deactivated', 'Deactivated by User'),
        ('disapproved', 'Disapproved'),
    ]
    
    clinic_id = models.AutoField(primary_key=True)
    clinic_name = models.CharField(max_length=255)
    clinic_desc = models.TextField(blank=True, null=True)
    clinic_address = models.TextField(blank=True, null=True)
    clinic_contact_info = models.CharField(max_length=20, blank=True, null=True)
    clinic_status = models.CharField(
        max_length=20, 
        choices=STATUS_CHOICES,
        default='pending'
    )
    clinic_created_at = models.DateTimeField(auto_now_add=True)
    clinic_deactivated_at = models.DateTimeField(blank=True, null=True)
    user_profile = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='clinics', null=True, blank=True)
    
    class Meta:
        verbose_name = 'Clinic'
        verbose_name_plural = 'Clinics'
        ordering = ['-clinic_created_at']
    
    def __str__(self):
        return f"{self.clinic_name}"
    
    def approve(self):
        """Admin approves pending clinic"""
        self.clinic_status = 'active'
        self.clinic_deactivated_at = None
        self.save()
    
    def disable_by_admin(self):
        self.clinic_status = 'disabled'
        self.clinic_deactivated_at = timezone.now()
        self.save()

    def enable_by_admin(self):
        self.clinic_status = 'active'
        self.clinic_deactivated_at = None
        self.save()

    def deactivate_by_user(self):
        if self.clinic_status == 'disabled':
            raise ValueError("This clinic has been disabled by an administrator.")
        self.clinic_status = 'deactivated'
        self.clinic_deactivated_at = timezone.now()
        self.save()

    def reactivate_by_user(self):
        if self.clinic_status == 'disabled':
            raise ValueError("This clinic has been disabled by an administrator.")
        self.clinic_status = 'active'
        self.clinic_deactivated_at = None
        self.save()
    
    def has_pending_updates(self):
        """Check if clinic has pending updates awaiting approval"""
        return self.updates.filter(update_status='pending').exists()

class ClinicUpdates(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending Review'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    REQUEST_TYPE_CHOICES = [
        ('general', 'General Update'),
        ('profile', 'Clinic Profile Change'),
        ('service', 'New Clinic Service'),
        ('service_edit', 'Clinic Service Edit'),
    ]

    update_id = models.AutoField(primary_key=True)

    update_desc = models.TextField()

    update_status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending'
    )

    request_type = models.CharField(
        max_length=20,
        choices=REQUEST_TYPE_CHOICES,
        default='general'
    )

    # Stores the proposed clinic profile changes.
    proposed_data = models.JSONField(
        default=dict,
        blank=True
    )

    # References an existing ClinicService record.
    # This is an ID reference, NOT another service record.
    service_id = models.PositiveIntegerField(
        null=True,
        blank=True,
        db_index=True
    )

    update_reviewed_at = models.DateTimeField(
        blank=True,
        null=True
    )

    update_created_at = models.DateTimeField(
        auto_now_add=True
    )

    proof_id = models.ForeignKey(
        Proof,
        on_delete=models.DO_NOTHING,
        null=True,
        blank=True,
        related_name='clinic_updates'
    )

    clinic_id = models.ForeignKey(
        Clinic,
        on_delete=models.DO_NOTHING,
        related_name='updates'
    )

    reviewed_by = models.ForeignKey(
        User,
        on_delete=models.DO_NOTHING,
        null=True,
        blank=True,
        related_name='reviewed_updates'
    )

    class Meta:
        verbose_name = 'Clinic Update'
        verbose_name_plural = 'Clinic Updates'
        ordering = ['-update_created_at']

    
    def approve(self):
        """Approve a clinic registration, profile change, new service, or service edit."""

        if self.request_type == 'profile':
            allowed_fields = {
                'clinic_name',
                'clinic_contact_info',
                'clinic_address',
                'clinic_desc',
            }

            for field, value in (self.proposed_data or {}).items():
                if field in allowed_fields:
                    setattr(self.clinic_id, field, value or None)

            self.clinic_id.save()

        elif self.request_type == 'service' and self.service_id:
            from django.apps import apps

            ClinicService = apps.get_model(
                'public_hive',
                'ClinicService'
            )

            clinic = self.clinic_id
            user_profile = clinic.user_profile if clinic else None
            clinic_user = (
                user_profile.user_id
                if user_profile else None
            )

            if clinic_user:
                ClinicService.objects.filter(
                    pk=self.service_id,
                    clinic=clinic_user
                ).update(
                    status='approved',
                    rejection_reason=''
                )

        elif self.request_type == 'service_edit':
            from django.apps import apps

            ClinicService = apps.get_model(
                'public_hive',
                'ClinicService'
            )

            clinic = self.clinic_id
            user_profile = clinic.user_profile if clinic else None
            clinic_user = (
                user_profile.user_id
                if user_profile else None
            )

            if not clinic_user or not self.service_id:
                raise ValueError(
                    "The clinic or service associated with this edit request is invalid."
                )

            # Confirm that this service belongs to the selected clinic,
            # not merely to another clinic under the same account.
            has_clinic_mapping = ClinicUpdates.objects.filter(
                clinic_id=clinic,
                request_type='service',
                service_id=self.service_id,
            ).exists()

            if not has_clinic_mapping:
                raise ValueError(
                    "This service is not associated with the requesting clinic."
                )

            service = ClinicService.objects.filter(
                pk=self.service_id,
                clinic=clinic_user
            ).first()

            if not service:
                raise ValueError(
                    "The service associated with this edit request was not found."
                )

            proposed_data = self.proposed_data or {}

            title_change = proposed_data.get('title', {})
            description_change = proposed_data.get('description', {})

            new_title = title_change.get('new')
            new_description = description_change.get('new')

            if not isinstance(new_title, str) or not new_title.strip():
                raise ValueError("The proposed service name is invalid.")

            if not isinstance(new_description, str) or not new_description.strip():
                raise ValueError("The proposed service description is invalid.")

            # Only update the service name and description.
            # Category and service approval status remain unchanged.
            service.title = new_title.strip()
            service.description = new_description.strip()

            service.save(
                update_fields=[
                    'title',
                    'description',
                    'updated_at',
                ]
            )

        self.update_status = 'approved'
        self.update_reviewed_at = timezone.now()
        self.save()

        # Preserve existing first-registration approval behavior.
        if self.clinic_id.clinic_status == 'pending':
            self.clinic_id.approve()
            
    def reject(self):
        """Reject a clinic registration, profile change, new service, or service edit."""

        if self.request_type == 'service' and self.service_id:
            from django.apps import apps

            ClinicService = apps.get_model(
                'public_hive',
                'ClinicService'
            )

            clinic = self.clinic_id
            user_profile = clinic.user_profile if clinic else None
            clinic_user = (
                user_profile.user_id
                if user_profile else None
            )

            if clinic_user:
                ClinicService.objects.filter(
                    pk=self.service_id,
                    clinic=clinic_user
                ).update(
                    status='rejected'
                )

        # A rejected service_edit request must not modify
        # the existing service's name, description, category, or status.

        self.update_status = 'rejected'
        self.update_reviewed_at = timezone.now()
        self.save()

        # Preserve existing first-registration rejection behavior.
        if self.clinic_id.clinic_status == 'pending':
            self.clinic_id.clinic_status = 'disapproved'
            self.clinic_id.save()
