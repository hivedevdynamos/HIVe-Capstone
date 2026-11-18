from django.db import models
from auth_system.models import UserProfile


class DataRequestType(models.Model):
    req_type_id    = models.AutoField(primary_key=True)
    req_desc       = models.CharField(max_length=255)
    req_created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name        = "Data Request Type"
        verbose_name_plural = "Data Request Types"

    def __str__(self):
        return self.req_desc
    
    


class DataRequest(models.Model):
    STATUS_CHOICES = [
        ("pending",   "Pending"),
        ("completed", "Completed"),
    ]

    req_id           = models.AutoField(primary_key=True)
    req_title = models.CharField(
    max_length=200,
    blank=True,
    default="",
    )

    req_requested_data = models.TextField(
        blank=True,
        default="",
    )

    req_location = models.CharField(
        max_length=255,
        blank=True,
        default="",
    )

    req_date_coverage = models.CharField(
        max_length=255,
        blank=True,
        default="",
    )

    req_description = models.TextField(
        blank=True,
        default="",
    )
    req_purpose      = models.TextField()
    req_email        = models.EmailField()
    req_status       = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    req_created_at   = models.DateTimeField(auto_now_add=True)
    req_completed_at = models.DateTimeField(null=True, blank=True)
    req_responded_by = models.ForeignKey(
        UserProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="data_requests_responded",
    )
    user             = models.ForeignKey(
        UserProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="data_requests_submitted",
    )
    req_type         = models.ForeignKey(
        DataRequestType,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="data_requests",
    )

    class Meta:
        verbose_name        = "Data Request"
        verbose_name_plural = "Data Requests"

    def __str__(self):
        return f"DataRequest #{self.req_id} — {self.req_email}"


class Feedback(models.Model):
    STATUS_CHOICES = [
        ("pending",   "Pending"),
        ("completed", "Completed"),
    ]

    fd_id           = models.AutoField(primary_key=True)
    fd_message      = models.TextField()
    fd_email        = models.EmailField(blank=True, default="")
    # NEW: Star rating from 1 to 5
    fd_rating = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
    )
    fd_status       = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    fd_created_at   = models.DateTimeField(auto_now_add=True)
    fd_completed_at = models.DateTimeField(null=True, blank=True)
    fd_responded_by = models.ForeignKey(
        UserProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="feedbacks_responded",
    )
    user            = models.ForeignKey(
        UserProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="feedbacks_submitted",
    )

    class Meta:
        verbose_name        = "Feedback"
        verbose_name_plural = "Feedbacks"

    def __str__(self):
        return f"Feedback #{self.fd_id} — {self.fd_email or 'anonymous'}"


class FlaggedContent(models.Model):
    CONTENT_TYPE_CHOICES = [
        ("post",    "Post"),
        ("comment", "Comment"),
    ]

    STATUS_CHOICES = [
        ("pending",   "Pending"),
        ("completed", "Completed"),
    ]

    flag_id           = models.AutoField(primary_key=True)
    flag_content_type = models.CharField(max_length=10, choices=CONTENT_TYPE_CHOICES)
    flag_object_id    = models.PositiveIntegerField()
    flag_count        = models.PositiveIntegerField(default=0)
    flag_content_by   = models.CharField(max_length=255, blank=True, default="")
    flag_display_name = models.CharField(max_length=255, blank=True, default="")
    flag_status       = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    flag_created_at   = models.DateTimeField(auto_now_add=True)
    flag_completed_at = models.DateTimeField(null=True, blank=True)
    flag_responded_by = models.ForeignKey(
        UserProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="flagged_content_responded",
    )

    class Meta:
        verbose_name        = "Flagged Content"
        verbose_name_plural = "Flagged Content"
        unique_together     = [("flag_content_type", "flag_object_id")]

    def __str__(self):
        return f"Flagged {self.flag_content_type} #{self.flag_object_id} (count: {self.flag_count})"


class AccountAppeal(models.Model):
    STATUS_CHOICES = [
        ("pending",   "Pending"),
        ("completed", "Completed"),
    ]

    appeal_id           = models.AutoField(primary_key=True)
    appeal_email        = models.EmailField()
    appeal_message      = models.TextField()
    appeal_status       = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    appeal_created_at   = models.DateTimeField(auto_now_add=True)
    appeal_completed_at = models.DateTimeField(null=True, blank=True)
    appeal_responded_by = models.ForeignKey(
        UserProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="appeals_responded",
    )
    # The disabled account this appeal is about (null if the email didn't match)
    user = models.ForeignKey(
        UserProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="appeals_submitted",
    )

    class Meta:
        verbose_name        = "Account Appeal"
        verbose_name_plural = "Account Appeals"

    def __str__(self):
        return f"AccountAppeal #{self.appeal_id} — {self.appeal_email}"