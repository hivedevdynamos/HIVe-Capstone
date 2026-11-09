from pathlib import Path
import mimetypes
import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "hive_backend.settings")
django.setup()

from django.conf import settings
from django.db import transaction
from supabase import create_client

from auth_system.models import Proof
from public_hive.models import ClinicServiceDocument


supabase = create_client(
    settings.SUPABASE_URL,
    settings.SUPABASE_SERVICE_ROLE_KEY
)

bucket_name = "clinic_documents"
folder_name = "clinic_documents"

documents = list(
    ClinicServiceDocument.objects
    .select_related("service__clinic", "proof")
    .order_by("id")
)

if len(documents) != 3:
    raise Exception(f"Expected 3 documents, found {len(documents)}.")

prepared = []

for doc in documents:
    source = (
        Path(settings.BASE_DIR)
        / "clinic_service_documents"
        / Path(doc.file.name).name
    )

    if not source.exists():
        raise FileNotFoundError(f"Missing original file: {source}")

    prepared.append((doc, source))

print("Preflight successful: all three files exist.")

for doc, source in prepared:

    if doc.proof_id:
        print(f"SKIPPED: Document {doc.id} already has Proof {doc.proof_id}.")
        continue

    user_profile = doc.service.clinic.userprofile

    filename = source.name
    storage_path = f"{folder_name}/{filename}"
    proof_storage_name = f"{bucket_name}/{storage_path}"

    file_bytes = source.read_bytes()
    content_type = mimetypes.guess_type(filename)[0] or "application/octet-stream"

    print(f"Uploading {filename}...")

    supabase.storage.from_(bucket_name).upload(
        storage_path,
        file_bytes,
        {
            "upsert": "true",
            "content-type": content_type,
        }
    )

    with transaction.atomic():
        proof = Proof.objects.create(
            proof_name=doc.original_name or filename,
            proof_document=proof_storage_name,
            proof_is_signup=False,
            up_id=user_profile,
        )

        Proof.objects.filter(pk=proof.pk).update(
            proof_created_at=doc.uploaded_at
        )

        doc.proof = proof
        doc.save(update_fields=["proof"])

    print(
        f"SUCCESS: Document {doc.id} | "
        f"Service {doc.service_id} | "
        f"Proof {proof.pk} | "
        f"{proof_storage_name}"
    )

print("TRANSFER PROCESS FINISHED.")