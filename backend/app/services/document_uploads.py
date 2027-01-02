
import logging
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.case import Case
from app.models.case_document import CaseDocument
from app.models.case_status import CaseStatus
from app.models.user import User
from app.models.location import Location

from app.services.activity import record_case_activity
from app.services.case_numbers import generate_case_number
logger = logging.getLogger(__name__)


from app.services.documents import (
    PreparedDocument,
    store_pdf_file,
    delete_stored_file,
)


class DuplicateFilenameError(Exception):
    """Raised when a document filename already exists on a case."""

    def __init__(self, case_number: str):
        self.case_number = case_number
        super().__init__(case_number)


def create_case_with_document(
    db: Session,
    prepared_document: PreparedDocument,
    current_user: User,
    location: str | None = None,
) -> tuple[Case, CaseDocument]:
    """
    Create one case and associate one PDF document.

    Case, document metadata and activities are committed
    in one database transaction.
    """

    stored_file_path: Path | None = None
    transaction_committed = False

    try:
        if location is not None:
            active_location = db.scalar(
                select(Location).where(
                    Location.name == location,
                    Location.is_active.is_(True),
                )
            )
            if active_location is None:
                raise ValueError("The selected location does not exist or is inactive.")

        existing_case_number = db.scalar(
            select(Case.case_number)
            .join(
                CaseDocument,
                CaseDocument.case_id == Case.id,
            )
            .where(
                CaseDocument.normalized_filename
                == prepared_document.normalized_filename
            )
        )

        if existing_case_number is not None:
            raise DuplicateFilenameError(existing_case_number)

        initial_status = db.scalar(
            select(CaseStatus).where(
                CaseStatus.code == "OK_TO_CALL",
                CaseStatus.is_active.is_(True),
            )
        )

        if initial_status is None:
            raise RuntimeError(
                "The OK_TO_CALL status has not been initialized. "
                "Verify that the current case status catalog is initialized."
            )

        case = Case(
            case_number=generate_case_number(db),
            status_id=initial_status.id,
            assigned_to_id=None,
            location=location,
            visible_to_all_sales=False,
            created_by_id=current_user.id,
        )

        db.add(case)
        db.flush()

        storage_key, stored_file_path = store_pdf_file(
            prepared_document.content
        )

        document = CaseDocument(
            case_id=case.id,
            original_filename=prepared_document.original_filename,
            normalized_filename=prepared_document.normalized_filename,
            storage_key=storage_key,
            content_type="application/pdf",
            file_size=prepared_document.file_size,
            sha256_hash=prepared_document.sha256_hash,
            uploaded_by_id=current_user.id,
        )

        db.add(document)
        db.flush()

        record_case_activity(
            db,
            case_id=case.id,
            actor_id=current_user.id,
            action="CASE_CREATED",
            new_value={
                "case_number": case.case_number,
                "status": initial_status.code,
                "source": "DOCUMENT_UPLOAD",
                "location": location,
            },
        )

        record_case_activity(
            db,
            case_id=case.id,
            actor_id=current_user.id,
            action="DOCUMENT_UPLOADED",
            new_value={
                "document_id": str(document.id),
                "filename": document.original_filename,
                "file_size": document.file_size,
                "content_type": document.content_type,
            },
        )

        db.commit()
        transaction_committed = True

        db.refresh(case)
        db.refresh(document)

        return case, document

    except Exception:
        logger.exception(
            "Failed to create case and document for uploaded file %s",
            prepared_document.original_filename,
        )
        db.rollback()

        if (
            not transaction_committed
            and stored_file_path is not None
        ):
            delete_stored_file(stored_file_path)

        raise
