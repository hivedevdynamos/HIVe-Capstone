from rest_framework import serializers
from django.contrib.auth.models import User
from django.db.models import Case, When, IntegerField
from django.contrib.contenttypes.models import ContentType
from auth_system.models import Proof, UserProfile, Clinic, ClinicUpdates
from notif_activity.models import ActivityLog
from public_hive.models import ClinicService, ClinicServiceDocument
from submission.models import AccountAppeal        

class ProofSerializer(serializers.ModelSerializer):
    class Meta:
        model = Proof
        fields = ['proof_id', 'proof_name', 'proof_document', 'proof_created_at']
        
class UserProfileSerializer(serializers.Serializer):
    """Serializer for users with User and UserProfile data (excludes password)"""
    user_id = serializers.IntegerField(source='id', read_only=True)
    email = serializers.EmailField(read_only=True)
    username = serializers.CharField(read_only=True)
    is_active = serializers.BooleanField(read_only=True)
    date_joined = serializers.DateTimeField(read_only=True)
    last_login = serializers.DateTimeField(read_only=True, allow_null=True)
    
    # UserProfile fields
    full_name = serializers.SerializerMethodField(read_only=True)
    fname = serializers.CharField(source='userprofile.user_fname', read_only=True, allow_null=True)
    mname = serializers.CharField(source='userprofile.user_mname', read_only=True, allow_null=True)
    lname = serializers.CharField(source='userprofile.user_lname', read_only=True, allow_null=True)
    contact_no = serializers.CharField(source='userprofile.user_contact_no', read_only=True, allow_null=True)
    address = serializers.CharField(source='userprofile.user_address', read_only=True, allow_null=True)
    sex = serializers.CharField(source='userprofile.user_sex', read_only=True, allow_null=True)
    dob = serializers.DateField(source='userprofile.user_dob', read_only=True, allow_null=True)
    profile_pic = serializers.CharField(source='userprofile.user_profile_pic', read_only=True, allow_null=True)
    status = serializers.SerializerMethodField(read_only=True)
    deactivated_at = serializers.DateTimeField(source='userprofile.user_deactivated_at', read_only=True, allow_null=True)
    # Sign-up proof for clinic users
    signup_proof = serializers.SerializerMethodField(read_only=True) 
    clinics_count = serializers.SerializerMethodField(read_only=True)
    approved_by = serializers.SerializerMethodField(read_only=True)
    # Include full clinic objects with their pending updates info
    clinics = serializers.SerializerMethodField(read_only=True)

    pending_appeal_id = serializers.SerializerMethodField(read_only=True)
    
    def get_full_name(self, obj):
        """Get the full name from UserProfile attributes"""
        if hasattr(obj, 'userprofile') and obj.userprofile:
            profile = obj.userprofile
            fname = profile.user_fname or ''
            mname = profile.user_mname or ''
            lname = profile.user_lname or ''
            
            # Only include mname if it's not null/empty
            if mname:
                return f"{fname} {mname} {lname}".strip()
            return f"{fname} {lname}".strip()
        return f"{obj.first_name} {obj.last_name}".strip()
    
    def get_status(self, obj):
        """Get status from UserProfile, default to 'active' if no profile"""
        if hasattr(obj, 'userprofile') and obj.userprofile:
            return obj.userprofile.user_status
        return 'active'

    def get_signup_proof(self, obj):
        if hasattr(obj, 'userprofile') and obj.userprofile:
            proofs = obj.userprofile.proofs.filter(
                proof_is_signup=True
            ).order_by('proof_created_at')
            return ProofSerializer(proofs, many=True).data
        return []
    
    def get_approved_by(self, obj):
        if not hasattr(obj, 'userprofile') or not obj.userprofile:
            return None

        try:
            ct = ContentType.objects.get_for_model(obj.userprofile.__class__)
            log = (
                ActivityLog.objects.filter(
                    log_content_type=ct,
                    log_object_id=obj.userprofile.pk,
                    log_action=ActivityLog.Action.APPROVE,
                )
                .select_related('log_actor')
                .order_by('log_created_at')
                .first()
            )

            if not log or not log.log_actor:
                return None

            fname     = log.log_actor.user_fname or ''
            lname     = log.log_actor.user_lname or ''
            full_name = f"{fname} {lname}".strip() or 'Admin'
            role      = (log.log_actor.get_primary_role() or 'Admin').capitalize()

            return {
                'role':        role,
                'full_name':   full_name,
                'reviewed_at': log.log_created_at,
            }
        except Exception:
            return None
    
    def get_clinics_count(self, obj):
        if hasattr(obj, 'userprofile') and obj.userprofile:
            return obj.userprofile.clinics.filter(clinic_status='active').count()
        return 0
    
    def get_clinics(self, obj):
        if hasattr(obj, 'userprofile') and obj.userprofile:
            clinics = obj.userprofile.clinics.all().order_by(
                Case(
                    When(clinic_status='disapproved', then=1),
                    default=0,
                    output_field=IntegerField(),
                ),
                '-clinic_created_at'
            )
            return ClinicSerializer(clinics, many=True).data
        return []

    def get_pending_appeal_id(self, obj):
        """Id of this account's pending appeal, if any. Only disabled accounts can have one."""
        profile = getattr(obj, 'userprofile', None)
        if not profile or profile.user_status != 'disabled':
            return None
        appeal = (
            AccountAppeal.objects
            .filter(user=profile, appeal_status='pending')
            .order_by('-appeal_created_at')
            .first()
        )
        return appeal.appeal_id if appeal else None

class ClinicUpdatesSerializer(serializers.ModelSerializer):
    """Serializer for Clinic Updates with reviewer information"""
    # Include reviewer (admin who approved/rejected) full name and username
    reviewed_by_username = serializers.CharField(source='reviewed_by.username', read_only=True, allow_null=True)
    reviewed_by_email = serializers.CharField(source='reviewed_by.email', read_only=True, allow_null=True)

    reviewed_by_full_name = serializers.SerializerMethodField()
    reviewed_by_role      = serializers.SerializerMethodField()

    service_details  = serializers.SerializerMethodField()
    proof_name       = serializers.SerializerMethodField()
    proof_document   = serializers.SerializerMethodField()
    proof_created_at = serializers.SerializerMethodField()

    def _get_proof(self, obj):
        """The update's own proof. Service requests have none, so fall back
        to the first document uploaded for that service."""
        if hasattr(obj, "_resolved_proof"):
            return obj._resolved_proof

        proof = obj.proof_id
        if proof is None and obj.request_type == "service" and obj.service_id:
            doc = (
                ClinicServiceDocument.objects
                .filter(service_id=obj.service_id, proof__isnull=False)
                .select_related("proof")
                .order_by("id")
                .first()
            )
            proof = doc.proof if doc else None

        obj._resolved_proof = proof
        return proof

    def get_proof_name(self, obj):
        proof = self._get_proof(obj)
        return proof.proof_name if proof else None

    def get_proof_document(self, obj):
        proof = self._get_proof(obj)
        return proof.proof_document.name if proof and proof.proof_document else None

    def get_proof_created_at(self, obj):
        proof = self._get_proof(obj)
        return proof.proof_created_at if proof else None

    def get_service_details(self, obj):
        if obj.request_type != "service" or not obj.service_id:
            return None
        service = ClinicService.objects.filter(pk=obj.service_id).first()
        return AdminClinicServiceSerializer(service).data if service else None


    def get_reviewed_by_full_name(self, obj):
        if not obj.reviewed_by:
            return None
        try:
            p = obj.reviewed_by.userprofile
            fname = p.user_fname or ''
            lname = p.user_lname or ''
            return f"{fname} {lname}".strip() or obj.reviewed_by.username
        except Exception:
            return obj.reviewed_by.username

    def get_reviewed_by_role(self, obj):
        if not obj.reviewed_by:
            return None
        try:
            role = obj.reviewed_by.userprofile.get_primary_role() or 'Admin'
            return role.capitalize()
        except Exception:
            return 'Admin'
    
    class Meta:
        model = ClinicUpdates
        fields = [
            'update_id',
            'update_desc',
            'update_status',
            'update_reviewed_at',
            'update_created_at',
            'proof_id',
            'clinic_id',
            'reviewed_by_username',
            'reviewed_by_email',
            'reviewed_by_full_name', 
            'reviewed_by_role', 
            'proof_name', 
            'proof_document', 
            'proof_created_at',
            'request_type',
            'proposed_data',
            'service_id',
            'service_details',
        ]
        read_only_fields = fields


class ClinicSerializer(serializers.ModelSerializer):
    """Serializer for Clinic with associated updates"""
    user_name = serializers.SerializerMethodField(read_only=True)
    user_email = serializers.SerializerMethodField(read_only=True)
    has_pending_updates = serializers.SerializerMethodField(read_only=True)
    pending_updates = serializers.SerializerMethodField(read_only=True)
    activation_approval = serializers.SerializerMethodField(read_only=True)  
    
    class Meta:
        model = Clinic
        fields = [
            'clinic_id',
            'clinic_name',
            'clinic_desc',
            'clinic_address',
            'clinic_contact_info',
            'clinic_status',
            'clinic_created_at',
            'clinic_deactivated_at',
            'user_profile',
            'user_name',
            'user_email',
            'has_pending_updates',
            'pending_updates',
            'activation_approval',  
        ]
        read_only_fields = fields
    
    def get_user_name(self, obj):
        """Get clinic user's full name"""
        if obj.user_profile:
            profile = obj.user_profile
            fname = profile.user_fname or ''
            lname = profile.user_lname or ''
            return f"{fname} {lname}".strip()
        return "-"
    
    def get_user_email(self, obj):
        """Get clinic user's email"""
        if obj.user_profile and obj.user_profile.user_id:
            return obj.user_profile.user_id.email
        return "-"
    
    def get_has_pending_updates(self, obj):
        """Check if clinic has pending updates"""
        return obj.has_pending_updates()
    
    def get_pending_updates(self, obj):
        """Get pending updates for this clinic"""
        updates = obj.updates.filter(update_status='pending')
        return ClinicUpdatesSerializer(updates, many=True).data

    def get_activation_approval(self, obj):
        first = (
            obj.updates
            .filter(update_status='approved')
            .select_related('reviewed_by__userprofile')
            .order_by('update_created_at')
            .first()
        )
        if not first or not first.reviewed_by:
            return None

        reviewer = first.reviewed_by
        try:
            profile = reviewer.userprofile
            fname = profile.user_fname or ''
            lname = profile.user_lname or ''
            full_name = f"{fname} {lname}".strip()
            role = profile.get_primary_role() or 'Admin'
            role = role.capitalize()
        except Exception:
            full_name = reviewer.username
            role = 'Admin'

        return {
            'role': role,
            'full_name': full_name,
            'reviewed_at': first.update_reviewed_at,
        }


class AdminClinicServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClinicService
        fields = [
            'id',
            'title',
            'category',
            'description',
            'status',
            'created_at',
            'updated_at',
        ]
        read_only_fields = fields
