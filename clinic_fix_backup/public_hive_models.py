
from django.db import models
from django.conf import settings


# =========================================================
# CLINIC APPOINTMENTS
# =========================================================

class ClinicAppointment(models.Model):
    STATUS_SCHEDULED = "scheduled"
    STATUS_COMPLETED = "completed"
    STATUS_CANCELLED = "cancelled"
    STATUS_NO_SHOW = "no_show"

    STATUS_CHOICES = [
        (STATUS_SCHEDULED, "Scheduled"),
        (STATUS_COMPLETED, "Completed"),
        (STATUS_CANCELLED, "Cancelled"),
        (STATUS_NO_SHOW, "No Show"),
    ]

    patient_name = models.CharField(max_length=150, blank=True)
    
        # Community account that booked the appointment
    patient_profile = models.ForeignKey(
        "auth_system.UserProfile",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="clinic_appointments",
    )

    # Email used for the appointment
    patient_email = models.EmailField(
        max_length=254,
        blank=True,
        default="",
    )

    # Clinic selected by the patient
    clinic = models.ForeignKey(
        "auth_system.Clinic",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="appointments",
    )

    # Specific clinic service selected
    clinic_service = models.ForeignKey(
        "ClinicService",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="appointments",
    )
    appointment_date = models.DateField(null=True, blank=True)
    appointment_time = models.CharField(max_length=20, blank=True)
    service = models.CharField(max_length=150, blank=True)
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_SCHEDULED,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-appointment_date", "-created_at"]

    def __str__(self):
        label = self.patient_name or "Unassigned appointment"
        return f"{label} ({self.get_status_display()})"


# =========================================================
# COMMUNITY POSTS
# =========================================================

class CommunityPost(models.Model):
    CATEGORY_CHOICES = [
        ("Awareness", "Awareness"),
        ("Prevention", "Prevention"),
        ("Support", "Support"),
        ("Testing", "Testing"),
        ("General", "General"),
        ("Others", "Others"),
    ]

    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="community_posts",
    )
    title = models.CharField(max_length=200)
    content = models.TextField()
    category = models.CharField(
        max_length=20,
        choices=CATEGORY_CHOICES,
        default="General",
    )
    is_anonymous = models.BooleanField(default=True)
    author_name = models.CharField(max_length=150, blank=True)

    # Moderation and soft deletion
    flagged_count = models.PositiveIntegerField(default=0)

    deleted_at = models.DateTimeField(null=True, blank=True)
    deleted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="deleted_community_posts",
    )

    archived_at = models.DateTimeField(null=True, blank=True)
    archived_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="archived_community_posts",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title


# =========================================================
# COMMUNITY POST MEDIA
# One post can have multiple media attachments.
# =========================================================

class CommunityPostMedia(models.Model):
    post = models.ForeignKey(
        CommunityPost,
        on_delete=models.CASCADE,
        related_name="media_items",
    )
    media_link = models.URLField(max_length=1000)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"Media for post {self.post_id}"


# =========================================================
# CLINIC SERVICES
# =========================================================

class ClinicService(models.Model):
    STATUS_PENDING = "pending"
    STATUS_APPROVED = "approved"
    STATUS_REJECTED = "rejected"

    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending Approval"),
        (STATUS_APPROVED, "Approved"),
        (STATUS_REJECTED, "Rejected"),
    ]

    clinic = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="clinic_services",
    )
    title = models.CharField(max_length=150)
    category = models.CharField(max_length=50)
    description = models.TextField(max_length=1000)
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_PENDING,
    )
    rejection_reason = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} - {self.get_status_display()}"


class ClinicServiceDocument(models.Model):
    service = models.ForeignKey(
        ClinicService,
        on_delete=models.CASCADE,
        related_name="documents",
    )

    # Keep these old columns temporarily for existing records.
    file = models.FileField(
        upload_to="clinic_service_documents/",
        blank=True,
        default="",
    )
    original_name = models.CharField(
        max_length=255,
        blank=True,
    )
    uploaded_at = models.DateTimeField(auto_now_add=True)

    # New relationship to the existing Proof table.
    # Nullable temporarily while we transfer the old documents.
    proof = models.OneToOneField(
        "auth_system.Proof",
        on_delete=models.CASCADE,
        related_name="clinic_service_document",
        null=True,
        blank=True,
    )
    
# =========================================================
# SCHEDULE SERVICES
# =========================================================

class Schedule(models.Model):
    DAY_CHOICES = [
        ("mon", "Monday"),
        ("tue", "Tuesday"),
        ("wed", "Wednesday"),
        ("thu", "Thursday"),
        ("fri", "Friday"),
        ("sat", "Saturday"),
        ("sun", "Sunday"),
    ]

    sched_id = models.AutoField(
        primary_key=True,
        db_column="SCHED_ID"
    )

    sched_day_of_week = models.CharField(
        max_length=3,
        choices=DAY_CHOICES,
        db_column="SCHED_DAY_OF_WEEK"
    )

    sched_start_time = models.TimeField(
        db_column="SCHED_START_TIME"
    )

    sched_end_time = models.TimeField(
        db_column="SCHED_END_TIME"
    )

    sched_slot_duration = models.PositiveIntegerField(
        db_column="SCHED_SLOT_DURATION"
    )

    sched_max_patients_per_slot = models.PositiveIntegerField(
        db_column="SCHED_MAX_PATIENTS_PER_SLOT"
    )

    # Schedule note displayed in Book Appointment
    sched_note = models.TextField(
        blank=True,
        null=True,
        db_column="SCHED_NOTE"
    )

    # Database-configured break period
    sched_break_start_time = models.TimeField(
        null=True,
        blank=True,
        db_column="SCHED_BREAK_START_TIME"
    )

    sched_break_end_time = models.TimeField(
        null=True,
        blank=True,
        db_column="SCHED_BREAK_END_TIME"
    )

    sched_created_at = models.DateTimeField(
        auto_now_add=True,
        db_column="SCHED_CREATED_AT"
    )

    sched_deactivated_at = models.DateTimeField(
        null=True,
        blank=True,
        db_column="SCHED_DEACTIVATED_AT"
    )

    service = models.ForeignKey(
        ClinicService,
        on_delete=models.CASCADE,
        related_name="schedules",
        db_column="SERVICE_ID"
    )

    class Meta:
        db_table = '"SCHEDULE"'
        ordering = ["sched_day_of_week", "sched_start_time"]
        
    def __str__(self):
        return (
            f"{self.service.title} - "
            f"{self.get_sched_day_of_week_display()}"
        )

# =========================================================
# COMMUNITY COMMENTS AND REPLIES
# =========================================================

class CommunityComment(models.Model):
    post = models.ForeignKey(
        CommunityPost,
        on_delete=models.CASCADE,
        related_name="comments",
    )
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="community_comments",
    )

    # A reply points to its parent comment.
    parent_comment = models.ForeignKey(
        "self",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="replies",
    )

    # Optional link to a specific image/video attachment.
    media = models.ForeignKey(
        CommunityPostMedia,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="comments",
    )

    text = models.TextField()
    is_anonymous = models.BooleanField(default=True)

    # These fields describe the type of comment.
    is_reply = models.BooleanField(default=False)
    is_media_specific = models.BooleanField(default=False)

    # Moderation
    flagged_count = models.PositiveIntegerField(default=0)

    deleted_at = models.DateTimeField(null=True, blank=True)
    deleted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="deleted_community_comments",
    )

    archived_at = models.DateTimeField(null=True, blank=True)
    archived_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="archived_community_comments",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["created_at"]

    def save(self, *args, **kwargs):
        # Keep these fields consistent with the relationships.
        self.is_reply = self.parent_comment_id is not None
        self.is_media_specific = self.media_id is not None
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Comment on post {self.post_id}"


# =========================================================
# COMMUNITY REACTIONS
# =========================================================

class CommunityReaction(models.Model):
    REACTION_LIKE = "like"

    REACTION_CHOICES = [
        (REACTION_LIKE, "Like"),
    ]

    post = models.ForeignKey(
        CommunityPost,
        on_delete=models.CASCADE,
        related_name="reactions",
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="community_reactions",
    )
    reaction_type = models.CharField(
        max_length=20,
        choices=REACTION_CHOICES,
        default=REACTION_LIKE,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["post", "user"],
                name="unique_community_post_reaction",
            ),
        ]

    def __str__(self):
        return f"{self.user_id} reacted to post {self.post_id}"


# =========================================================
# COMMUNITY POST REPORTS
# =========================================================

class CommunityPostReport(models.Model):
    STATUS_PENDING = "pending"
    STATUS_REVIEWED = "reviewed"
    STATUS_RESOLVED = "resolved"

    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_REVIEWED, "Reviewed"),
        (STATUS_RESOLVED, "Resolved"),
    ]

    REASON_CHOICES = [
        ("spam", "Spam"),
        ("harassment", "Harassment or bullying"),
        ("misinformation", "Medical misinformation"),
        ("inappropriate", "Inappropriate content"),
        ("privacy", "Privacy concern"),
        ("other", "Other"),
    ]

    id = models.AutoField(primary_key=True)

    post = models.ForeignKey(
        CommunityPost,
        on_delete=models.CASCADE,
        related_name="reports",
        db_column="post_id",
    )

    reported_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="community_post_reports",
        db_column="reported_by_id",
    )

    reason = models.CharField(
        max_length=30,
        choices=REASON_CHOICES,
        db_column="reason",
    )

    details = models.TextField(
        blank=True,
        db_column="details",
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_PENDING,
        db_column="status",
    )

    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_community_reports",
        db_column="reviewed_by_id",
    )

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True,
        db_column="reviewed_at",
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
        db_column="created_at",
    )

    class Meta:
        db_table = "public_hive_communitypostreport"
        managed = False
        ordering = ["-created_at"]

    def __str__(self):
        return f"Report for post {self.post_id}: {self.reason}"

# =========================================================
# COMMUNITY COMMENT REPORTS
# =========================================================

class CommunityCommentReport(models.Model):
    STATUS_PENDING = "pending"
    STATUS_REVIEWED = "reviewed"
    STATUS_DISMISSED = "dismissed"

    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_REVIEWED, "Reviewed"),
        (STATUS_DISMISSED, "Dismissed"),
    ]

    REASON_CHOICES = [
        ("spam", "Spam"),
        ("harassment", "Harassment or bullying"),
        ("misinformation", "Medical misinformation"),
        ("inappropriate", "Inappropriate content"),
        ("privacy", "Privacy concern"),
        ("other", "Other"),
    ]

    comment = models.ForeignKey(
        CommunityComment,
        on_delete=models.CASCADE,
        related_name="reports",
    )
    reported_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="community_comment_reports",
    )
    reason = models.CharField(max_length=30, choices=REASON_CHOICES)
    details = models.TextField(blank=True)
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_PENDING,
    )
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_community_comment_reports",
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["comment", "reported_by"],
                name="unique_community_comment_reporter",
            ),
        ]

    def __str__(self):
        return f"Report for comment {self.comment_id}: {self.reason}"

class CommunityCommentReaction(models.Model):
    comment = models.ForeignKey(
        CommunityComment,
        on_delete=models.CASCADE,
        related_name="reactions",
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="community_comment_reactions",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["comment", "user"],
                name="unique_user_comment_reaction",
            )
        ]

    def __str__(self):
        return f"{self.user} liked comment {self.comment_id}"
    
    
class OfficialPost(models.Model):
    offpost_id = models.AutoField(
        primary_key=True,
        db_column="offpost_id",
    )
    offpost_section_key = models.CharField(
        max_length=100,
        db_column="offpost_section_key",
    )
    offpost_title = models.CharField(
        max_length=255,
        db_column="offpost_title",
    )
    offpost_status = models.CharField(
        max_length=50,
        db_column="offpost_status",
    )
    offpost_created_at = models.DateTimeField(
        db_column="offpost_created_at",
    )
    offpost_updated_at = models.DateTimeField(
        db_column="offpost_updated_at",
    )
    offpost_updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.DO_NOTHING,
        db_column="offpost_updated_by_id",
        null=True,
        blank=True,
        related_name="updated_official_posts",
        db_constraint=False,
    )
    offpost_deleted_at = models.DateTimeField(
        db_column="offpost_deleted_at",
        null=True,
        blank=True,
    )
    offpost_image = models.TextField(
        db_column="offpost_image",
        null=True,
        blank=True,
    )
    offpost_text = models.TextField(
        db_column="offpost_text",
        null=True,
        blank=True,
    )

    class Meta:
        managed = False
        db_table = '"OFFICIAL_POST"'
        ordering = ["offpost_section_key", "offpost_id"]

    def __str__(self):
        return self.offpost_title


class OfficialPostLine(models.Model):
    line_id = models.AutoField(
        primary_key=True,
        db_column="line_id",
    )
    line_order = models.IntegerField(
        db_column="line_order",
    )
    line_content = models.TextField(
        db_column="line_content",
    )
    offpost = models.ForeignKey(
        OfficialPost,
        on_delete=models.DO_NOTHING,
        db_column="offpost_id",
        related_name="lines",
        db_constraint=False,
    )

    class Meta:
        managed = False
        db_table = '"OFFICIAL_POST_LINE"'
        ordering = ["line_order"]

    def __str__(self):
        return f"Line {self.line_order} - Post {self.offpost_id}"