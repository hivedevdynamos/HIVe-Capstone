import json
import math
import mimetypes
from pathlib import Path
from uuid import uuid4

from django.db import transaction
from django.db.models import Q
from django.utils.dateparse import parse_date
from django.utils import timezone

from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from supabase import create_client
from django.conf import settings

from .models import CasesProvince, PerProvince, CasesAgeGroup, PerAgeGroup
from .serializers import CasesProvinceSerializer, CasesAgeGroupSerializer
from notif_activity.services import log_activity_and_notify
from notif_activity.models import Notification, ActivityLog
from admin_account.views import get_all_admins

# ── Constants ─────────────────────────────────────────────────────────────────

ADMIN_GROUP_ID = 1
VALID_STATUSES = ["active", "archived"]

# ── Permission ────────────────────────────────────────────────────────────────

class IsAdminUser(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        return request.user.is_superuser or request.user.groups.filter(id=ADMIN_GROUP_ID).exists()

# ── Helpers ───────────────────────────────────────────────────────────────────

def get_actor(request):
    return getattr(request.user, 'userprofile', None)


def _safe_upload_name(filename):
    suffix = Path(filename).suffix.lower() or ".bin"
    return f"{uuid4().hex}{suffix}"


def _upload_doh_proof_file(supabase, uploaded_file):
    ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".pdf", ".doc", ".docx"}
    ALLOWED_MIME_TYPES = {
        "image/jpeg", "image/png", "image/webp",
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }

    content_type = (
        getattr(uploaded_file, "content_type", None)
        or mimetypes.guess_type(uploaded_file.name)[0]
        or "application/octet-stream"
    )
    extension = Path(uploaded_file.name).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS or content_type not in ALLOWED_MIME_TYPES:
        raise RuntimeError("Unsupported file type.")

    storage_path = f"doh_proofs/{_safe_upload_name(uploaded_file.name)}"
    uploaded_file.seek(0)

    try:
        supabase.storage.from_("doh_documents").upload(
            storage_path,
            uploaded_file.read(),
            {"upsert": "true", "content-type": content_type},
        )
    except Exception as e:
        raise RuntimeError(f"Failed to upload DOH proof file: {e}")

    return f"doh_documents/{storage_path}"


def _delete_doh_proof_file(supabase, proof_path):
    try:
        storage_path = proof_path.replace("doh_documents/", "", 1)
        supabase.storage.from_("doh_documents").remove([storage_path])
    except Exception:
        pass


def _parse_date_param(request, name):
    """Returns (date | None, error_response | None) for a YYYY-MM-DD query param."""
    raw = request.query_params.get(name, "").strip()
    if not raw:
        return None, None
    try:
        value = parse_date(raw)
    except ValueError:
        value = None
    if value is None:
        return None, Response(
            {"error": f"Invalid {name}. Use YYYY-MM-DD."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return value, None


@api_view(["GET"])
@permission_classes([AllowAny])
def get_public_age_group_latest(request):
    """Returns the latest active age-group dataset for the public community page."""
    try:
        age_group = (
            CasesAgeGroup.objects.filter(case_ag_status="active")
            .prefetch_related("per_age_group")
            .order_by("-case_ag_updated_at", "-case_ag_created_at")
            .first()
        )

        if not age_group:
            return Response(
                {"error": "No published age-group dataset is available yet."},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(
            {
                "data": CasesAgeGroupSerializer(age_group).data,
                "success": True,
            },
            status=status.HTTP_200_OK,
        )
    except Exception as e:
        return Response(
            {"error": f"An error occurred while retrieving public data: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

# ── Combined List ─────────────────────────────────────────────────────────────

@api_view(["GET"])
@permission_classes([IsAdminUser])
def get_doh_data_list(request):
    """
    Returns both province and age group datasets combined in one paginated list.

    Query Parameters:
        - search:     Search by title
        - status:     Filter by status (active, archived)
        - date:       Filter by start_date (YYYY-MM-DD)
        - page:       Page number (default: 1)
        - page_size:  Results per page (default: 10, max: 100)
    """
    try:
        search        = request.query_params.get("search", "").strip()
        status_filter = request.query_params.get("status", "").strip()

        province_qs  = CasesProvince.objects.prefetch_related("per_province")
        age_group_qs = CasesAgeGroup.objects.prefetch_related("per_age_group")

        # Search: every word must match the title, or the type label shown
        # in the table ("province", "age group").
        for term in search.split():
            t = term.lower()
            prov_q = Q(case_prov_title__icontains=term)
            ag_q   = Q(case_ag_title__icontains=term)
            if len(t) >= 3 and t in "province":
                prov_q |= Q(pk__isnull=False)      # whole type matches
            if len(t) >= 3 and t in "age group":
                ag_q |= Q(pk__isnull=False)
            province_qs  = province_qs.filter(prov_q)
            age_group_qs = age_group_qs.filter(ag_q)


        if status_filter:
            if status_filter not in VALID_STATUSES:
                return Response(
                    {"error": f"Invalid status. Must be one of: {', '.join(VALID_STATUSES)}"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            province_qs  = province_qs.filter(case_prov_status=status_filter)
            age_group_qs = age_group_qs.filter(case_ag_status=status_filter)

        # Date range on start date (inclusive)
        date_start, err = _parse_date_param(request, "date_start")
        if err:
            return err
        date_end, err = _parse_date_param(request, "date_end")
        if err:
            return err
        if date_start and date_end and date_start > date_end:
            return Response(
                {"error": "date_start cannot be later than date_end."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if date_start:
            province_qs  = province_qs.filter(case_prov_start_date__gte=date_start)
            age_group_qs = age_group_qs.filter(case_ag_start_date__gte=date_start)
        if date_end:
            province_qs  = province_qs.filter(case_prov_start_date__lte=date_end)
            age_group_qs = age_group_qs.filter(case_ag_start_date__lte=date_end)

        # Serialize both and tag with type
        province_data  = [
            {**CasesProvinceSerializer(p).data,  "type": "province",   "_sort": p.case_prov_created_at}
            for p in province_qs
        ]
        age_group_data = [
            {**CasesAgeGroupSerializer(a).data, "type": "age_group", "_sort": a.case_ag_created_at}
            for a in age_group_qs
        ]

        combined = sorted(
            province_data + age_group_data,
            key=lambda x: x["_sort"],
            reverse=True,
        )
        for item in combined:
            item.pop("_sort")

        # Pagination
        try:
            page      = max(1, int(request.query_params.get("page", 1)))
            page_size = min(100, max(1, int(request.query_params.get("page_size", 10))))
        except (ValueError, TypeError):
            return Response(
                {"error": "page and page_size must be valid integers"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        total_count = len(combined)
        total_pages = math.ceil(total_count / page_size) if total_count > 0 else 1
        page        = min(page, total_pages)
        offset      = (page - 1) * page_size

        return Response(
            {
                "count":        total_count,
                "total_pages":  total_pages,
                "current_page": page,
                "page_size":    page_size,
                "results":      combined[offset: offset + page_size],
                "success":      True,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"An error occurred while retrieving DOH data: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

# ── Province Endpoints ────────────────────────────────────────────────────────

@api_view(["POST"])
@permission_classes([IsAdminUser])
@parser_classes([MultiPartParser, FormParser])
def add_province_data(request):
    """
    Create a new province dataset with child rows and optional proof file.

    Body (multipart/form-data):
        - title, start_date, end_date, source
        - proof_file: file (optional)
        - rows: JSON string — [{"location": "Bohol", "year": 2021, "cases": 773}, ...]
    """
    try:
        title      = request.data.get("title",      "").strip()
        start_date = request.data.get("start_date", "").strip()
        end_date   = request.data.get("end_date",   "").strip()
        source     = request.data.get("source",     "").strip()
        proof_file = request.FILES.get("proof_file")

        if not all([title, start_date, end_date, source]):
            return Response(
                {"error": "title, start_date, end_date, and source are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            rows = json.loads(request.data.get("rows", "[]"))
        except json.JSONDecodeError:
            return Response(
                {"error": "rows must be a valid JSON array."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not rows:
            return Response(
                {"error": "At least one row is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        proof_path = None
        supabase   = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY)

        if proof_file:
            try:
                proof_path = _upload_doh_proof_file(supabase, proof_file)
            except RuntimeError as e:
                return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        try:
            with transaction.atomic():
                total    = sum(r.get("cases", 0) for r in rows)
                province = CasesProvince.objects.create(
                    case_prov_title      = title,
                    case_prov_start_date = start_date,
                    case_prov_end_date   = end_date,
                    case_prov_total      = total,
                    case_prov_source     = source,
                    case_prov_proof      = proof_path,
                    updated_by           = get_actor(request),
                )
                PerProvince.objects.bulk_create([
                    PerProvince(
                        per_prov_location = r["location"],
                        per_prov_year     = r["year"],
                        per_prov_cases    = r.get("cases", 0),
                        case_prov         = province,
                    )
                    for r in rows
                ])
        except Exception as e:
            if proof_path:
                _delete_doh_proof_file(supabase, proof_path)
            return Response(
                {"error": f"Failed to save data: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        province = CasesProvince.objects.prefetch_related("per_province").get(
            case_prov_id=province.case_prov_id
        )

        actor = get_actor(request)
        log_activity_and_notify(
            action=ActivityLog.Action.ADD,
            object_repr=province.case_prov_title,  
            notif_type=Notification.NotifType.DOH_DATA_ADDED,
            recipients=get_all_admins(),
            message=f'New DOH dataset added: "{province.case_prov_title}".',
            actor=actor,
            obj=province,   
        )

        return Response(
            {
                "data":    CasesProvinceSerializer(province).data,
                "message": "Province dataset added successfully.",
                "success": True,
            },
            status=status.HTTP_201_CREATED,
        )

    except Exception as e:
        return Response(
            {"error": f"An unexpected error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(["GET"])
@permission_classes([IsAdminUser])
def get_province_detail(request, case_prov_id):
    """Returns a single province dataset with all its rows."""
    try:
        try:
            province = CasesProvince.objects.prefetch_related("per_province").get(
                case_prov_id=case_prov_id
            )
        except CasesProvince.DoesNotExist:
            return Response(
                {"error": "Province dataset not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(
            {"data": CasesProvinceSerializer(province).data, "success": True},
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"An error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(["PUT"])
@permission_classes([IsAdminUser])
@parser_classes([MultiPartParser, FormParser])
def update_province_data(request, case_prov_id):
    """
    Update an existing province dataset and replace all child rows.

    Body (multipart/form-data):
        - title, start_date, end_date, source (all optional)
        - proof_file: file (optional — replaces existing proof)
        - rows: JSON string (optional — replaces all existing rows)
    """
    try:
        try:
            province = CasesProvince.objects.prefetch_related("per_province").get(
                case_prov_id=case_prov_id
            )
        except CasesProvince.DoesNotExist:
            return Response(
                {"error": "Province dataset not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        title      = request.data.get("title",      "").strip() or province.case_prov_title
        start_date = request.data.get("start_date", "").strip() or province.case_prov_start_date
        end_date   = request.data.get("end_date",   "").strip() or province.case_prov_end_date
        source     = request.data.get("source",     "").strip() or province.case_prov_source
        proof_file = request.FILES.get("proof_file")
        rows_raw   = request.data.get("rows")
        rows       = json.loads(rows_raw) if rows_raw else None

        old_proof_path = province.case_prov_proof.name if province.case_prov_proof else None
        proof_path     = old_proof_path
        supabase       = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY)

        if proof_file:
            try:
                proof_path = _upload_doh_proof_file(supabase, proof_file)
            except RuntimeError as e:
                return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        try:
            with transaction.atomic():
                province.case_prov_title      = title
                province.case_prov_start_date = start_date
                province.case_prov_end_date   = end_date
                province.case_prov_source     = source
                province.case_prov_proof      = proof_path
                province.updated_by           = get_actor(request)

                if rows is not None:
                    province.case_prov_total = sum(r.get("cases", 0) for r in rows)
                    province.per_province.all().delete()
                    PerProvince.objects.bulk_create([
                        PerProvince(
                            per_prov_location = r["location"],
                            per_prov_year     = r["year"],
                            per_prov_cases    = r.get("cases", 0),
                            case_prov         = province,
                        )
                        for r in rows
                    ])

                province.save()

        except Exception as e:
            if proof_file and proof_path:
                _delete_doh_proof_file(supabase, proof_path)
            return Response(
                {"error": f"Failed to update data: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        # Delete old proof only after successful save
        if proof_file and old_proof_path:
            _delete_doh_proof_file(supabase, old_proof_path)

        province = CasesProvince.objects.prefetch_related("per_province").get(
            case_prov_id=case_prov_id
        )

        actor = get_actor(request)
        log_activity_and_notify(
            action=ActivityLog.Action.UPDATE,
            object_repr=province.case_prov_title,  
            notif_type=Notification.NotifType.DOH_DATA_UPDATED,
            recipients=get_all_admins(),
            message=f'DOH dataset updated: "{province.case_prov_title}".',  
            actor=actor,
            obj=province,   
        )

        return Response(
            {
                "data":    CasesProvinceSerializer(province).data,
                "message": "Province dataset updated successfully.",
                "success": True,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"An unexpected error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(["POST"])
@permission_classes([IsAdminUser])
def archive_province_data(request, case_prov_id):
    """Archives a province dataset."""
    try:
        try:
            province = CasesProvince.objects.get(case_prov_id=case_prov_id)
        except CasesProvince.DoesNotExist:
            return Response(
                {"error": "Province dataset not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if province.case_prov_status == "archived":
            return Response(
                {"error": "Dataset is already archived."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        province.case_prov_status      = "archived"
        province.case_prov_archived_at = timezone.now()
        province.updated_by            = get_actor(request)
        province.save()

        actor = get_actor(request)
        log_activity_and_notify(
            action=ActivityLog.Action.DEACTIVATE,
            object_repr=province.case_prov_title,   
            notif_type=Notification.NotifType.DOH_DATA_ARCHIVED,
            recipients=get_all_admins(),
            message=f'DOH dataset archived: "{province.case_prov_title}".', 
            actor=actor,
            obj=province,  
        )

        return Response(
            {
                "message": f'Province dataset "{province.case_prov_title}" has been archived.',
                "success": True,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"An error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

# ── Age Group Endpoints ───────────────────────────────────────────────────────

@api_view(["POST"])
@permission_classes([IsAdminUser])
@parser_classes([MultiPartParser, FormParser])
def add_age_group_data(request):
    """
    Create a new age group dataset with child rows and optional proof file.

    Body (multipart/form-data):
        - title, start_date, end_date, source
        - proof_file: file (optional)
        - rows: JSON string — [{"age_group": "15-24", "female": 10, "male": 20}, ...]
    """
    try:
        title      = request.data.get("title",      "").strip()
        start_date = request.data.get("start_date", "").strip()
        end_date   = request.data.get("end_date",   "").strip()
        source     = request.data.get("source",     "").strip()
        proof_file = request.FILES.get("proof_file")

        if not all([title, start_date, end_date, source]):
            return Response(
                {"error": "title, start_date, end_date, and source are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            rows = json.loads(request.data.get("rows", "[]"))
        except json.JSONDecodeError:
            return Response(
                {"error": "rows must be a valid JSON array."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not rows:
            return Response(
                {"error": "At least one row is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        proof_path = None
        supabase   = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY)

        if proof_file:
            try:
                proof_path = _upload_doh_proof_file(supabase, proof_file)
            except RuntimeError as e:
                return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        try:
            with transaction.atomic():
                total     = sum(r.get("female", 0) + r.get("male", 0) for r in rows)
                age_group = CasesAgeGroup.objects.create(
                    case_ag_title      = title,
                    case_ag_start_date = start_date,
                    case_ag_end_date   = end_date,
                    case_ag_total      = total,
                    case_ag_source     = source,
                    case_ag_proof      = proof_path,
                    updated_by         = get_actor(request),
                )
                PerAgeGroup.objects.bulk_create([
                    PerAgeGroup(
                        per_ag_age_group = r["age_group"],
                        per_ag_female    = r.get("female", 0),
                        per_ag_male      = r.get("male",   0),
                        per_ag_total     = r.get("female", 0) + r.get("male", 0),
                        case_ag          = age_group,
                    )
                    for r in rows
                ])
        except Exception as e:
            if proof_path:
                _delete_doh_proof_file(supabase, proof_path)
            return Response(
                {"error": f"Failed to save data: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        age_group = CasesAgeGroup.objects.prefetch_related("per_age_group").get(
            case_ag_id=age_group.case_ag_id
        )

        actor = get_actor(request)
        log_activity_and_notify(
            action=ActivityLog.Action.ADD,
            object_repr=age_group.case_ag_title,   
            notif_type=Notification.NotifType.DOH_DATA_ADDED,
            recipients=get_all_admins(),
            message=f'New DOH dataset added: "{age_group.case_ag_title}".',  
            actor=actor,
            obj=age_group,
        )

        return Response(
            {
                "data":    CasesAgeGroupSerializer(age_group).data,
                "message": "Age group dataset added successfully.",
                "success": True,
            },
            status=status.HTTP_201_CREATED,
        )

    except Exception as e:
        return Response(
            {"error": f"An unexpected error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(["GET"])
@permission_classes([IsAdminUser])
def get_age_group_detail(request, case_ag_id):
    """Returns a single age group dataset with all its rows."""
    try:
        try:
            age_group = CasesAgeGroup.objects.prefetch_related("per_age_group").get(
                case_ag_id=case_ag_id
            )
        except CasesAgeGroup.DoesNotExist:
            return Response(
                {"error": "Age group dataset not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(
            {"data": CasesAgeGroupSerializer(age_group).data, "success": True},
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"An error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(["PUT"])
@permission_classes([IsAdminUser])
@parser_classes([MultiPartParser, FormParser])
def update_age_group_data(request, case_ag_id):
    """
    Update an existing age group dataset and replace all child rows.

    Body (multipart/form-data):
        - title, start_date, end_date, source (all optional)
        - proof_file: file (optional — replaces existing proof)
        - rows: JSON string (optional — replaces all existing rows)
    """
    try:
        try:
            age_group = CasesAgeGroup.objects.prefetch_related("per_age_group").get(
                case_ag_id=case_ag_id
            )
        except CasesAgeGroup.DoesNotExist:
            return Response(
                {"error": "Age group dataset not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        title      = request.data.get("title",      "").strip() or age_group.case_ag_title
        start_date = request.data.get("start_date", "").strip() or age_group.case_ag_start_date
        end_date   = request.data.get("end_date",   "").strip() or age_group.case_ag_end_date
        source     = request.data.get("source",     "").strip() or age_group.case_ag_source
        proof_file = request.FILES.get("proof_file")
        rows_raw   = request.data.get("rows")
        rows       = json.loads(rows_raw) if rows_raw else None

        old_proof_path = age_group.case_ag_proof.name if age_group.case_ag_proof else None
        proof_path     = old_proof_path
        supabase       = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY)

        if proof_file:
            try:
                proof_path = _upload_doh_proof_file(supabase, proof_file)
            except RuntimeError as e:
                return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        try:
            with transaction.atomic():
                age_group.case_ag_title      = title
                age_group.case_ag_start_date = start_date
                age_group.case_ag_end_date   = end_date
                age_group.case_ag_source     = source
                age_group.case_ag_proof      = proof_path
                age_group.updated_by         = get_actor(request)

                if rows is not None:
                    age_group.case_ag_total = sum(r.get("female", 0) + r.get("male", 0) for r in rows)
                    age_group.per_age_group.all().delete()
                    PerAgeGroup.objects.bulk_create([
                        PerAgeGroup(
                            per_ag_age_group = r["age_group"],
                            per_ag_female    = r.get("female", 0),
                            per_ag_male      = r.get("male",   0),
                            per_ag_total     = r.get("female", 0) + r.get("male", 0),
                            case_ag          = age_group,
                        )
                        for r in rows
                    ])

                age_group.save()

        except Exception as e:
            if proof_file and proof_path:
                _delete_doh_proof_file(supabase, proof_path)
            return Response(
                {"error": f"Failed to update data: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        if proof_file and old_proof_path:
            _delete_doh_proof_file(supabase, old_proof_path)

        age_group = CasesAgeGroup.objects.prefetch_related("per_age_group").get(
            case_ag_id=case_ag_id
        )

        actor = get_actor(request)
        log_activity_and_notify(
            action=ActivityLog.Action.UPDATE,
            object_repr=age_group.case_ag_title,   
            notif_type=Notification.NotifType.DOH_DATA_UPDATED,
            recipients=get_all_admins(),
            message=f'DOH dataset updated: "{age_group.case_ag_title}".',  
            actor=actor,
            obj=age_group,
        )

        return Response(
            {
                "data":    CasesAgeGroupSerializer(age_group).data,
                "message": "Age group dataset updated successfully.",
                "success": True,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"An unexpected error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(["POST"])
@permission_classes([IsAdminUser])
def archive_age_group_data(request, case_ag_id):
    """Archives an age group dataset."""
    try:
        try:
            age_group = CasesAgeGroup.objects.get(case_ag_id=case_ag_id)
        except CasesAgeGroup.DoesNotExist:
            return Response(
                {"error": "Age group dataset not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if age_group.case_ag_status == "archived":
            return Response(
                {"error": "Dataset is already archived."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        age_group.case_ag_status      = "archived"
        age_group.case_ag_archived_at = timezone.now()
        age_group.updated_by          = get_actor(request)
        age_group.save()

        actor = get_actor(request)
        log_activity_and_notify(
            action=ActivityLog.Action.DEACTIVATE,
            object_repr=age_group.case_ag_title,   
            notif_type=Notification.NotifType.DOH_DATA_ARCHIVED,
            recipients=get_all_admins(),
            message=f'DOH dataset archived: "{age_group.case_ag_title}".',  
            actor=actor,
            obj=age_group,
        )

        return Response(
            {
                "message": f'Age group dataset "{age_group.case_ag_title}" has been archived.',
                "success": True,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"An error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

@api_view(["POST"])
@permission_classes([IsAdminUser])
def reactivate_province_data(request, case_prov_id):
    """Reactivates an archived province dataset."""
    try:
        try:
            province = CasesProvince.objects.get(case_prov_id=case_prov_id)
        except CasesProvince.DoesNotExist:
            return Response(
                {"error": "Province dataset not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if province.case_prov_status == "active":
            return Response(
                {"error": "Dataset is already active."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        province.case_prov_status      = "active"
        province.case_prov_archived_at = None
        province.updated_by            = get_actor(request)
        province.save()

        actor = get_actor(request)
        log_activity_and_notify(
            action=ActivityLog.Action.ACTIVATE,
            object_repr=province.case_prov_title,   
            notif_type=Notification.NotifType.DOH_DATA_REACTIVATED,
            recipients=get_all_admins(),
            message=f'DOH dataset reactivated: "{province.case_prov_title}".',  
            actor=actor,
            obj=province,   
        )

        return Response(
            {
                "message": f'Province dataset "{province.case_prov_title}" has been reactivated.',
                "success": True,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"An error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(["POST"])
@permission_classes([IsAdminUser])
def reactivate_age_group_data(request, case_ag_id):
    """Reactivates an archived age group dataset."""
    try:
        try:
            age_group = CasesAgeGroup.objects.get(case_ag_id=case_ag_id)
        except CasesAgeGroup.DoesNotExist:
            return Response(
                {"error": "Age group dataset not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if age_group.case_ag_status == "active":
            return Response(
                {"error": "Dataset is already active."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        age_group.case_ag_status      = "active"
        age_group.case_ag_archived_at = None
        age_group.updated_by          = get_actor(request)
        age_group.save()

        actor = get_actor(request)
        log_activity_and_notify(
            action=ActivityLog.Action.ACTIVATE,
            object_repr=age_group.case_ag_title,   
            notif_type=Notification.NotifType.DOH_DATA_REACTIVATED,
            recipients=get_all_admins(),
            message=f'DOH dataset reactivated: "{age_group.case_ag_title}".',  
            actor=actor,
            obj=age_group,
        )

        return Response(
            {
                "message": f'Age group dataset "{age_group.case_ag_title}" has been reactivated.',
                "success": True,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        return Response(
            {"error": f"An error occurred: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    