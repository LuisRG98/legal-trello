
import logging
from datetime import datetime, timezone
from pathlib import Path
from uuid import UUID

from sqlalchemy import delete, or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.core.roles import UserRole
from app.models.case import Case
from app.models.case_status import CaseStatus
from app.models.case_document import CaseDocument
from app.models.case_comment import CaseComment
from app.models.case_comment_history import CaseCommentHistory
from app.models.user import User
from app.models.location import Location

from app.services.activity import record_case_activity
from app.services.case_numbers import generate_case_number

logger = logging.getLogger(__name__)


# =========================================================
# ROLE HELPERS
# =========================================================

def get_role_value(user: User) -> str:
    role = user.role
    return role.value if hasattr(role, "value") else str(role)


def is_manager_or_admin(user: User) -> bool:
    return get_role_value(user) in {
        UserRole.MANAGER.value,
        UserRole.ADMIN.value,
    }


# =========================================================
# CASE PERMISSIONS
# =========================================================

def can_access_case(case: Case, current_user: User) -> bool:
    role = get_role_value(current_user)

    if role in {
        UserRole.MANAGER.value,
        UserRole.ADMIN.value,
    }:
        return True

    if role == UserRole.SALES.value:
        return (
            case.assigned_to_id == current_user.id
            or case.visible_to_all_sales is True
        )

    return False


# =========================================================
# CASE QUERIES
# =========================================================

def get_case_or_none(db: Session, case_id: UUID) -> Case | None:
    statement = (
        select(Case)
        .options(
            joinedload(Case.status),
            joinedload(Case.assigned_to),
        )
        .where(Case.id == case_id)
    )
    return db.scalar(statement)


def get_visible_case_or_none(
    db: Session,
    case_id: UUID,
    current_user: User,
) -> Case | None:
    role = get_role_value(current_user)

    if role not in {
        UserRole.SALES.value,
        UserRole.MANAGER.value,
        UserRole.ADMIN.value,
    }:
        return None

    statement = (
        select(Case)
        .options(
            joinedload(Case.status),
            joinedload(Case.assigned_to),
        )
        .where(Case.id == case_id)
    )

    if role == UserRole.SALES.value:
        statement = statement.where(
            or_(
                Case.assigned_to_id == current_user.id,
                Case.visible_to_all_sales.is_(True),
            )
        )

    return db.scalar(statement)


# =========================================================
# CASE CREATION
# =========================================================

def create_case(
    db: Session,
    current_user: User,
    location: str | None = None,
) -> Case:
    if location is not None:
        active_location = db.scalar(select(Location).where(Location.name == location, Location.is_active.is_(True)))
        if active_location is None:
            raise ValueError("The selected location does not exist or is inactive.")

    default_status = db.scalar(
        select(CaseStatus).where(
            CaseStatus.code == "OK_TO_CALL",
            CaseStatus.is_active.is_(True),
        )
    )

    if default_status is None:
        raise ValueError(
            "The OK_TO_CALL status has not been initialized."
        )

    case = Case(
        case_number=generate_case_number(db),
        status_id=default_status.id,
        assigned_to_id=None,
        location=location,
        visible_to_all_sales=False,
        created_by_id=current_user.id,
    )

    try:
        db.add(case)
        db.flush()

        record_case_activity(
            db,
            case_id=case.id,
            actor_id=current_user.id,
            action="CASE_CREATED",
            old_value=None,
            new_value={
                "case_number": case.case_number,
                "status": "PENDING",
                "location": location,
            },
        )

        db.commit()
        db.refresh(case)
        return case

    except Exception:
        db.rollback()
        raise


# =========================================================
# CASE STATUS
# =========================================================

def update_case_status(
    db: Session,
    case: Case,
    status_code: str,
    actor: User,
) -> Case:
    new_status = db.scalar(
        select(CaseStatus).where(
            CaseStatus.code == status_code.strip().upper(),
            CaseStatus.is_active.is_(True),
        )
    )

    if new_status is None:
        raise ValueError("Invalid or inactive case status.")

    old_status = case.status

    if old_status.code == new_status.code:
        return case

    record_case_activity(
        db,
        case_id=case.id,
        actor_id=actor.id,
        action="STATUS_CHANGED",
        old_value={"status": old_status.code},
        new_value={"status": new_status.code},
    )

    case.status_id = new_status.id

    if new_status.code == "SIGNED":
        case.completed_at = datetime.now(timezone.utc)
    else:
        case.completed_at = None

    try:
        db.commit()
        db.refresh(case)
        return case
    except Exception:
        db.rollback()
        raise


# =========================================================
# CASE ASSIGNMENT HELPERS
# =========================================================

def _get_valid_assignee(
    db: Session,
    assigned_to_id: UUID | None,
) -> User | None:
    if assigned_to_id is None:
        return None

    assignee = db.get(User, assigned_to_id)

    allowed_roles = {
        UserRole.SALES.value,
        UserRole.MANAGER.value,
        UserRole.ADMIN.value,
    }

    if assignee is None:
        raise ValueError("The selected assignee does not exist.")

    if not assignee.is_active:
        raise ValueError("The selected assignee is inactive.")

    if get_role_value(assignee) not in allowed_roles:
        raise ValueError("The selected assignee has an invalid role.")

    return assignee


def _apply_case_assignment(
    db: Session,
    case: Case,
    assigned_to_id: UUID | None,
    visible_to_all_sales: bool,
    actor: User,
) -> bool:
    """
    Apply an assignment without committing.

    Returns True when the case assignment actually changed.
    """

    if visible_to_all_sales and assigned_to_id is not None:
        raise ValueError(
            "A case cannot have an individual assignee and ALL visibility."
        )

    old_value = {
        "assigned_to_id": (
            str(case.assigned_to_id)
            if case.assigned_to_id is not None
            else None
        ),
        "visible_to_all_sales": bool(case.visible_to_all_sales),
    }

    new_value = {
        "assigned_to_id": (
            str(assigned_to_id)
            if assigned_to_id is not None
            else None
        ),
        "visible_to_all_sales": visible_to_all_sales,
    }

    if old_value == new_value:
        return False

    record_case_activity(
        db,
        case_id=case.id,
        actor_id=actor.id,
        action="ASSIGNMENT_CHANGED",
        old_value=old_value,
        new_value=new_value,
    )

    case.assigned_to_id = assigned_to_id
    case.visible_to_all_sales = visible_to_all_sales

    return True


# =========================================================
# SINGLE CASE ASSIGNMENT
# =========================================================

def assign_case(
    db: Session,
    case: Case,
    assigned_to_id: UUID | None,
    actor: User,
    visible_to_all_sales: bool = False,
) -> Case:
    if visible_to_all_sales and assigned_to_id is not None:
        raise ValueError(
            "A case cannot have an individual assignee and ALL visibility."
        )

    new_assignee = _get_valid_assignee(db, assigned_to_id)

    effective_assignee_id = (
        new_assignee.id if new_assignee is not None else None
    )

    try:
        _apply_case_assignment(
            db=db,
            case=case,
            assigned_to_id=effective_assignee_id,
            visible_to_all_sales=visible_to_all_sales,
            actor=actor,
        )

        db.commit()
        db.refresh(case)
        return case

    except Exception:
        db.rollback()
        raise


# =========================================================
# BULK CASE ASSIGNMENT
# =========================================================

def assign_cases(
    db: Session,
    case_ids: list[UUID],
    assigned_to_id: UUID | None,
    actor: User,
    visible_to_all_sales: bool = False,
) -> int:
    unique_case_ids = list(dict.fromkeys(case_ids))

    if not unique_case_ids:
        raise ValueError("At least one case must be selected.")

    if visible_to_all_sales and assigned_to_id is not None:
        raise ValueError(
            "A case cannot have an individual assignee and ALL visibility."
        )

    new_assignee = _get_valid_assignee(db, assigned_to_id)

    effective_assignee_id = (
        new_assignee.id if new_assignee is not None else None
    )

    cases = list(
        db.scalars(
            select(Case).where(Case.id.in_(unique_case_ids))
        ).all()
    )

    if len(cases) != len(unique_case_ids):
        raise ValueError(
            "One or more selected cases could not be found."
        )

    updated_count = 0

    try:
        for case in cases:
            changed = _apply_case_assignment(
                db=db,
                case=case,
                assigned_to_id=effective_assignee_id,
                visible_to_all_sales=visible_to_all_sales,
                actor=actor,
            )

            if changed:
                updated_count += 1

        db.commit()
        return updated_count

    except Exception:
        db.rollback()
        raise


# =========================================================
# CASE DELETION
# =========================================================

def delete_cases(
    db: Session,
    case_ids: list[UUID],
) -> int:
    unique_case_ids = list(dict.fromkeys(case_ids))

    if not unique_case_ids:
        return 0

    cases = list(
        db.scalars(
            select(Case).where(Case.id.in_(unique_case_ids))
        ).all()
    )

    if len(cases) != len(unique_case_ids):
        raise ValueError(
            "One or more selected cases could not be found."
        )

    document_keys = list(
        db.scalars(
            select(CaseDocument.storage_key).where(
                CaseDocument.case_id.in_(unique_case_ids)
            )
        ).all()
    )

    comment_ids = select(CaseComment.id).where(
        CaseComment.case_id.in_(unique_case_ids)
    )

    try:
        db.execute(
            delete(CaseCommentHistory).where(
                CaseCommentHistory.comment_id.in_(comment_ids)
            )
        )

        db.execute(
            delete(CaseComment).where(
                CaseComment.case_id.in_(unique_case_ids)
            )
        )

        for case in cases:
            db.delete(case)

        db.commit()

    except Exception:
        db.rollback()
        raise

    storage_root = Path(get_settings().storage_path).resolve()

    for storage_key in document_keys:
        file_path = (storage_root / storage_key).resolve()

        try:
            file_path.relative_to(storage_root)
        except ValueError:
            logger.error(
                "Skipping unsafe storage path while deleting case document: %s",
                storage_key,
            )
            continue

        try:
            file_path.unlink(missing_ok=True)
        except OSError:
            logger.exception(
                "Could not remove stored PDF after deleting a case: %s",
                file_path,
            )

    return len(cases)
