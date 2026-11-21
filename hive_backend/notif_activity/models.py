from django.db import models
from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType

class Notification(models.Model):
    class NotifType(models.TextChoices):
        # System Monitoring
        # NEW_BEHAVIORAL_DATA     = 'new_behavioral_data', 'New Behavioral Data Available'
        AI_PROCESSING_COMPLETED = 'ai_processing_completed', 'AI Processing Completed'
        AI_PROCESSING_FAILED    = 'ai_processing_failed', 'AI Processing Failed'
        
        # Account Management    
        USER_ENABLED            = 'user_enabled', 'Account Enabled'          
        CLINIC_USER_APPROVED    = 'clinic_user_approved', 'Clinic User Approved'  
        CLINIC_USER_DISAPPROVED = 'clinic_user_disapproved', 'Clinic User Disapproved'
        CLINIC_USER_VERIFIED    = 'clinic_user_verified', 'Clinic User Verified'
        CLINIC_REGISTRATION     = 'clinic_registration', 'New Clinic Registration Pending'
        FLAGGED_CONTENT         = 'flagged_content', 'Flagged Community Content'
        
        # Clinic Appointments
        APPOINTMENT_BOOKED = 'appointment_booked', 'New Appointment Booked' 

        # Clinic Management
        CLINIC_UPDATE_APPROVED = 'clinic_update_approved', 'Clinic Update Approved'
        CLINIC_UPDATE_REJECTED = 'clinic_update_rejected', 'Clinic Update Rejected'
        CLINIC_DEACTIVATED     = 'clinic_deactivated',     'Clinic Deactivated'
        CLINIC_REACTIVATED     = 'clinic_reactivated',     'Clinic Reactivated'
        
        CLINIC_WELCOME = 'clinic_welcome', 'Welcome to HIVe Clinic'
        
        #michelle add
        CLINIC_SERVICE_SUBMITTED = 'clinic_service_submitted', 'New Clinic Service Pending Review'
        CLINIC_SERVICE_APPROVED = 'clinic_service_approved', 'Clinic Service Approved'
        CLINIC_SERVICE_REJECTED = 'clinic_service_rejected', 'Clinic Service Rejected'


        # DOH Public Data
        DOH_DATA_ADDED       = 'doh_data_added',       'DOH Dataset Added'
        DOH_DATA_UPDATED     = 'doh_data_updated',     'DOH Dataset Updated'
        DOH_DATA_ARCHIVED    = 'doh_data_archived',    'DOH Dataset Archived'
        DOH_DATA_REACTIVATED = 'doh_data_reactivated', 'DOH Dataset Reactivated'

        # Reports
        REPORT_GENERATED = 'report_generated', 'New Report Generated'
        REPORT_EXPORTED  = 'report_exported',  'Report Exported'
        REPORT_INSIGHT_EDITED = 'report_insight_edited', 'Report Insight Edited'
        
        # Submission
        DATA_REQUEST            = 'data_request', 'New Data Request Received'
        FEEDBACK_SUBMITTED      = 'feedback_submitted', 'New Feedback Submitted'
        SUBMISSION_UPDATED      = 'submission_updated', 'Submission Updated'
        APPEAL_SUBMITTED        = 'appeal_submitted', 'New Account Appeal Submitted'

        # Official Posts
        OFFICIAL_POST_UPDATED = 'official_post_updated', 'Official Post Updated'

        # Community Notifications
        COMMUNITY_POST_CREATED = 'community_post_created', 'New Community Post'
        COMMUNITY_POST_COMMENT = 'community_post_comment', 'New Comment on Your Post'
        COMMUNITY_POST_LIKE = 'community_post_like', 'Your Post Was Liked'
        COMMUNITY_COMMENT_REPLY = 'community_comment_reply', 'New Reply to Your Comment'
        COMMUNITY_COMMENT_LIKE = 'community_comment_like', 'Your Comment Was Liked'

    notif_id        = models.AutoField(primary_key=True)
    notif_type      = models.CharField(max_length=50, choices=NotifType.choices)
    notif_message   = models.TextField()
    notif_is_read   = models.BooleanField(default=False)
    notif_recipient = models.ForeignKey(
                        'auth_system.UserProfile', on_delete=models.CASCADE,
                        related_name='notifications'
                    )
    notif_actor           = models.ForeignKey(
                        'auth_system.UserProfile', on_delete=models.SET_NULL,
                        null=True, blank=True,   # null = system-triggered
                        related_name='triggered_notifications'
                    )
    # Generic FK to whatever object this notification is about
    notif_content_type    = models.ForeignKey(ContentType, on_delete=models.SET_NULL,
                        null=True, blank=True)
    notif_object_id       = models.PositiveIntegerField(null=True, blank=True)
    notif_content_object  = GenericForeignKey('notif_content_type', 'notif_object_id')

    notif_created_at      = models.DateTimeField(auto_now_add=True)
    
    notif_read_at = models.DateTimeField(
    null=True,
    blank=True
    )

    class Meta:
        verbose_name = "Notification"
        verbose_name_plural = "Notifications"
        ordering = ['-notif_created_at']


class ActivityLog(models.Model):
    class Action(models.TextChoices):
        ADD        = 'add',        'Added'
        UPDATE     = 'update',     'Updated'
        DELETE     = 'delete',     'Deleted'
        ACTIVATE   = 'activate',   'Activated'
        DEACTIVATE = 'deactivate', 'Deactivated'
        APPROVE   = 'approve',    'Approved'
        DISAPPROVE = 'disapprove', 'Disapproved'
        EXPORT     = 'export',     'Exported'

    log_id      = models.AutoField(primary_key=True)
    log_actor   = models.ForeignKey(
                    'auth_system.UserProfile', on_delete=models.SET_NULL,
                    null=True, blank=True,  # null = system action
                    related_name='activity_logs'
                )
    log_action   = models.CharField(max_length=20, choices=Action.choices)
    # What was acted upon
    log_content_type   = models.ForeignKey(ContentType, on_delete=models.SET_NULL,
                        null=True, blank=True)
    log_object_id      = models.PositiveIntegerField(null=True, blank=True)
    log_content_object = GenericForeignKey('log_content_type', 'log_object_id')
    log_object_repr    = models.CharField(max_length=255)  # e.g. "Cebu Testing Center" — snapshot in case object is deleted
    
    log_details     = models.JSONField(null=True, blank=True)  # optional diff / extra context
    log_created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Activity Log"
        verbose_name_plural = "Activity Logs"
        ordering = ['-log_created_at']
        

