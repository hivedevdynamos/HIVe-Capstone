from allauth.account.adapter import DefaultAccountAdapter
from allauth.socialaccount.adapter import DefaultSocialAccountAdapter
from allauth.core.exceptions import ImmediateHttpResponse
from django.core.mail import EmailMultiAlternatives, send_mail
from django.template.loader import render_to_string
from django.template import TemplateDoesNotExist
from django.conf import settings
from django.shortcuts import redirect
from .models import UserProfile
import threading
import logging
from django.contrib.auth.models import User, Group
import requests
from supabase import create_client
import mimetypes
from urllib.parse import quote

logger = logging.getLogger(__name__)

class AsyncAccountAdapter(DefaultAccountAdapter):

    def respond_user_inactive(self, request, user):
        frontend_url = (settings.FRONTEND_URL or "").rstrip("/")
        message = quote("Your account has been disabled. Contact support to re-enable it.")
        url = f"{frontend_url}/auth/google/callback?error={message}"

        profile = UserProfile.objects.filter(user_id=user).first()
        if profile and profile.user_status == "disabled":
            url += f"&code=account_disabled&email={quote(user.email)}"

        return redirect(url)

    def _safe_render(self, template_name, context):
     
        try:
            return render_to_string(template_name, context)
        except TemplateDoesNotExist:
            # Try a likely alternative location by swapping the folder name
            alt = template_name.replace('/email/', '/email_verification/')
            try:
                return render_to_string(alt, context)
            except TemplateDoesNotExist:
                logger.debug('Template not found: %s or %s', template_name, alt)
                return ''

    def send_mail(self, template_prefix, email, context):
        subject = self._safe_render(f"{template_prefix}_subject.txt", context).strip() or 'Please confirm your email'
        body_txt = self._safe_render(f"{template_prefix}_message.txt", context)
        body_html = self._safe_render(f"{template_prefix}_message.html", context)

        msg = EmailMultiAlternatives(subject, body_txt, to=[email])
        if body_html:
            msg.attach_alternative(body_html, "text/html")

        def _send(m):
            try:
                m.send(fail_silently=False)
            except Exception:
                # Swallow exceptions so they don't affect the HTTP response
                logger.exception('Failed to send email to %s', email)

        threading.Thread(target=_send, args=(msg,), daemon=True).start()


class CustomSocialAccountAdapter(DefaultSocialAccountAdapter):
    """Custom adapter for OAuth signup/login with Google and Supabase image sync."""

    def get_login_redirect_url(self, request):
        return '/auth_system/oauth/callback/'
    
    def is_auto_signup_allowed(self, request, sociallogin):
        return True
    
    def save_user(self, request, sociallogin, form=None):
        """Save user from Google OAuth and sync profile picture."""

        user = super().save_user(request, sociallogin, form)

        extra = sociallogin.account.extra_data
        picture_url = extra.get("picture")
        given_name = extra.get("given_name", "")
        family_name = extra.get("family_name", "")

        user.first_name = given_name
        user.last_name = family_name
        user.username = user.email
        user.is_staff = False
        user.is_active = True

        # Add user to the Community group
        community_group, _ = Group.objects.get_or_create(name="Community")
        user.groups.add(community_group)
        user.save()

        # Create or get profile (use the User object for the OneToOneField)
        user_profile, created = UserProfile.objects.get_or_create(user_id=user)
        user_profile.user_fname = user.first_name
        user_profile.user_lname = user.last_name
        user_profile.user_status = "active"

        # Check if we should update the profile image from Google
        google_pic_changed = picture_url and picture_url != user_profile.user_profile_pic
        is_custom_uploaded = user_profile.user_profile_pic and "googleusercontent.com" not in user_profile.user_profile_pic

        if google_pic_changed and not is_custom_uploaded:
            # Only update if Google picture changed and the user didn't upload a custom image
            user_profile.user_profile_pic = picture_url
            self.save_user_profile(request, sociallogin, user_profile)
        elif not picture_url and not user_profile.user_profile_pic:
            # User has no Google picture and no profile image → leave it as null
            self.save_user_profile(request, sociallogin, user_profile, no_picture=True)

        user_profile.save()
        
        return user
    
    # Image Handling
    def save_user_profile(self, request, sociallogin, user_profile, no_picture=False):
        """Upload Google picture or default image to Supabase Storage."""

        def _folder_exists(supabase, bucket, folder):
            try:
                return bool(supabase.storage.from_(bucket).list(folder))
            except Exception:
                return False

        def _upload(up, url, no_pic=False):
            try:
                supabase_url = settings.SUPABASE_URL
                supabase_key = settings.SUPABASE_SERVICE_ROLE_KEY
                bucket = "images"
                # `UserProfile.user_id` is the OneToOneField to the User model
                folder = f"user_{up.user_id.id}"

                supabase = create_client(supabase_url, supabase_key)
                folder_exists = _folder_exists(supabase, bucket, folder)
                logger.debug("Images bucket folder %s exists for user %s: %s", folder, up.user_id.id, folder_exists)

                # If no Google picture → leave it as null.
                if no_pic or not url:
                    up.user_profile_pic = None
                    up.save()
                    return
                else:
                    # Fetch Google profile picture in better resolution
                    if url and "googleusercontent.com" in url:
                        url = url.split("=")[0] + "=s200-c"

                    resp = requests.get(url, timeout=10)
                    resp.raise_for_status()
                    content = resp.content                    

                path = f"{folder}/profile_picture.png"

                # --- Delete old image if it exists ---
                try:
                    old_url = up.user_profile_pic
                    if old_url:
                        old_path = old_url.split(f"{bucket}/")[-1]
                        supabase.storage.from_(bucket).remove([old_path])
                except Exception:
                    pass  # Ignore missing old file

                # --- Upload new one ---
                ctype = mimetypes.guess_type(path)[0] or "image/jpeg"
                supabase.storage.from_(bucket).upload(path, content, {"upsert": "true", "content-type": ctype})

                # --- Get public URL ---
                public = supabase.storage.from_(bucket).get_public_url(path)
                if isinstance(public, dict):
                    public_url = public.get("publicURL") or public.get("publicUrl")
                else:
                    public_url = public

                up.user_profile_pic = public_url
                up.save()

            except Exception as e:
                # Log numeric user id for clarity
                try:
                    uid = up.user_id.id
                except Exception:
                    uid = getattr(up, 'up_id', 'unknown')
                logger.exception(f"Failed to upload avatar for user {uid}: {e}")

        # Run upload in background
        image_url = None if no_picture else sociallogin.account.extra_data.get("picture")
        threading.Thread(target=_upload, args=(user_profile, image_url, no_picture), daemon=True).start()

    def pre_social_login(self, request, sociallogin):
        """
        Automatically link social account to existing user if emails match.
        """
        # Skip if user is already connected
        if sociallogin.is_existing:
            return

        email = sociallogin.account.extra_data.get('email')
        if not email:
            return

        try:
            user = User.objects.get(email=email)

            # Superusers can always link their social account
            if user.is_superuser:
                sociallogin.connect(request, user)
                return

            isAdmin = user.groups.filter(name="Admin").exists()
            isClinic = user.groups.filter(name="Clinic").exists()

            group = None

            if isAdmin:
                group = "Admin"
            elif isClinic:
                group = "Clinic"

            # Only link the social account if the existing user belongs to the community group.
            if not user.groups.filter(name="Community").exists():
                frontend_url = (settings.FRONTEND_URL or '').rstrip('/')
                message = quote(
                    f"This account is registered as a {group} account. Please use the {group} Portal to sign in."
                )
                error_url = (
                    f"{frontend_url}/auth/google/callback?error={message}"
                ) if frontend_url else f"/?error={message}"
                raise ImmediateHttpResponse(redirect(error_url))

            sociallogin.connect(request, user)
        except User.DoesNotExist:
            pass