
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.config import get_settings
from app.core.roles import UserRole
from app.db.database import get_db
from app.models.user import User
from app.schemas.user import (
    AssigneeRead,
    PasswordResetResponse,
    SalesUserRead,
    TemporaryPasswordResetResponse,
    UserCreate,
    UserProfileUpdate,
    UserRead,
    UserRoleUpdate,
    UserStatusUpdate,
)
from app.services.email import EmailDeliveryError
from app.services.password_reset import (
    generate_temporary_password,
    prepare_temporary_password,
    send_temporary_password_email,
)

router = APIRouter(prefix="/users", tags=["Users"])


def _get_user_or_404(db: Session, user_id: UUID) -> User:
    user = db.scalar(
        select(User).where(User.id == user_id, User.deleted_at.is_(None))
    )
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )
    return user


def get_active_admins(db: Session) -> list[User]:
    statement = (
        select(User)
        .where(
            User.role == UserRole.ADMIN.value,
            User.is_active.is_(True),
            User.deleted_at.is_(None),
        )
        .with_for_update()
    )
    return list(db.scalars(statement).all())


@router.get(
    "",
    response_model=list[UserRead],
    dependencies=[Depends(require_roles(UserRole.ADMIN.value))],
)
def list_users(db: Session = Depends(get_db)) -> list[User]:
    statement = select(User).where(User.deleted_at.is_(None)).order_by(User.full_name)
    return list(db.scalars(statement).all())


@router.get(
    "/sales",
    response_model=list[SalesUserRead],
    dependencies=[
        Depends(
            require_roles(
                UserRole.ADMIN.value,
                UserRole.MANAGER.value,
            )
        )
    ],
)
def list_sales_users(db: Session = Depends(get_db)) -> list[User]:
    statement = (
        select(User)
        .where(
            User.role == UserRole.SALES.value,
            User.is_active.is_(True),
            User.deleted_at.is_(None),
        )
        .order_by(User.full_name.asc())
    )
    return list(db.scalars(statement).all())


@router.get(
    "/report-agents",
    response_model=list[AssigneeRead],
    dependencies=[
        Depends(
            require_roles(
                UserRole.ADMIN.value,
                UserRole.MANAGER.value,
            )
        )
    ],
)
def list_report_agents(db: Session = Depends(get_db)) -> list[User]:
    """
    Return active report agents to managers and administrators.
    """
    statement = (
        select(User)
        .where(
            User.is_active.is_(True),
            User.deleted_at.is_(None),
            User.role.in_(
                [
                    UserRole.SALES.value,
                    UserRole.MANAGER.value,
                    UserRole.ADMIN.value,
                ]
            ),
        )
        .order_by(User.full_name.asc())
    )
    return list(db.scalars(statement).all())


@router.get(
    "/assignees",
    response_model=list[AssigneeRead],
)
def get_assignees(
    search: str = Query(..., min_length=2, max_length=100),
    limit: int = Query(default=10, ge=1, le=20),
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(
            UserRole.MANAGER,
            UserRole.ADMIN,
        )
    ),
) -> list[User]:
    search_term = search.strip()

    if len(search_term) < 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Search must contain at least 2 characters.",
        )

    pattern = f"%{search_term}%"

    statement = (
        select(User)
        .where(
            User.is_active.is_(True),
            User.deleted_at.is_(None),
            or_(
                User.full_name.ilike(pattern),
                User.nickname.ilike(pattern),
                User.email.ilike(pattern),
            ),
        )
        .order_by(User.full_name.asc())
        .limit(limit)
    )

    return list(db.scalars(statement).all())


@router.post(
    "",
    response_model=UserRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(UserRole.ADMIN.value))],
)
def create_user(
    payload: UserCreate,
    db: Session = Depends(get_db),
) -> User:
    email = str(payload.email).strip().lower()
    nickname = payload.nickname.strip()

    user = User(
        full_name=payload.full_name,
        email=email,
        nickname=nickname,
        role=payload.role.value,
        is_active=True,
        token_version=0,
    )

    prepare_temporary_password(
        user=user,
        temporary_password=payload.password,
    )

    try:
        db.add(user)
        db.commit()
        db.refresh(user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this email or nickname already exists",
        ) from None

    return user


@router.patch("/{user_id}/profile", response_model=UserRead)
def update_user_profile(
    user_id: UUID,
    payload: UserProfileUpdate,
    current_user: User = Depends(
        require_roles(UserRole.ADMIN.value)
    ),
    db: Session = Depends(get_db),
) -> User:
    user = _get_user_or_404(db, user_id)

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You can only edit another user's profile",
        )

    user.full_name = " ".join(payload.full_name.split())
    user.email = str(payload.email).strip().lower()
    user.nickname = payload.nickname.strip()

    try:
        db.commit()
        db.refresh(user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this email or nickname already exists",
        ) from None
    except Exception:
        db.rollback()
        raise

    return user


@router.patch("/{user_id}/role", response_model=UserRead)
def update_user_role(
    user_id: UUID,
    payload: UserRoleUpdate,
    current_user: User = Depends(
        require_roles(UserRole.ADMIN.value)
    ),
    db: Session = Depends(get_db),
) -> User:
    user = _get_user_or_404(db, user_id)

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot change your own role",
        )

    if (
        user.role == UserRole.ADMIN.value
        and user.is_active
        and payload.role != UserRole.ADMIN
    ):
        active_admins = get_active_admins(db)

        if len(active_admins) <= 1:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The system must have at least one active administrator",
            )

    user.role = payload.role.value

    try:
        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        raise

    return user


@router.patch("/{user_id}/status", response_model=UserRead)
def update_user_status(
    user_id: UUID,
    payload: UserStatusUpdate,
    current_user: User = Depends(
        require_roles(UserRole.ADMIN.value)
    ),
    db: Session = Depends(get_db),
) -> User:
    user = _get_user_or_404(db, user_id)

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if user.id == current_user.id and not payload.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot deactivate your own account",
        )

    if (
        user.role == UserRole.ADMIN.value
        and user.is_active
        and not payload.is_active
    ):
        active_admins = get_active_admins(db)

        if len(active_admins) <= 1:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The system must have at least one active administrator",
            )

    user.is_active = payload.is_active

    try:
        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        raise

    return user


@router.post(
    "/{user_id}/password-reset",
    response_model=PasswordResetResponse,
)
def admin_reset_user_password(
    user_id: UUID,
    current_user: User = Depends(
        require_roles(UserRole.ADMIN.value)
    ),
    db: Session = Depends(get_db),
) -> PasswordResetResponse:
    user = _get_user_or_404(db, user_id)

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot reset the password of an inactive user",
        )

    temporary_password = generate_temporary_password()

    prepare_temporary_password(
        user=user,
        temporary_password=temporary_password,
    )

    try:
        db.flush()

        send_temporary_password_email(
            email=user.email,
            full_name=user.full_name,
            temporary_password=temporary_password,
        )

        db.commit()

    except EmailDeliveryError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to deliver the temporary password email",
        ) from None
    except Exception:
        db.rollback()
        raise

    return PasswordResetResponse(
        message=(
            "A temporary password has been generated "
            "and sent to the user's email address."
        )
    )


@router.post(
    "/{user_id}/password-reset/manual",
    response_model=TemporaryPasswordResetResponse,
)
def admin_generate_temporary_password(
    user_id: UUID,
    current_user: User = Depends(
        require_roles(UserRole.ADMIN.value)
    ),
    db: Session = Depends(get_db),
) -> TemporaryPasswordResetResponse:
    user = _get_user_or_404(db, user_id)

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot reset the password of an inactive user",
        )

    temporary_password = generate_temporary_password()

    prepare_temporary_password(
        user=user,
        temporary_password=temporary_password,
    )

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise

    settings = get_settings()

    return TemporaryPasswordResetResponse(
        message=(
            "Temporary password generated. "
            "The user must change it after signing in."
        ),
        temporary_password=temporary_password,
        expires_in_minutes=settings.temporary_password_expire_minutes,
    )


@router.delete(
    "/{user_id}",
    response_model=UserRead,
)
def delete_user(
    user_id: UUID,
    current_user: User = Depends(
        require_roles(UserRole.ADMIN.value)
    ),
    db: Session = Depends(get_db),
) -> User:
    """
    Hide a user from operational lists without breaking historical references.

    The user is deactivated, marked as deleted, and all existing sessions
    are invalidated. Historical cases, comments, chats and reports remain.
    """
    user = _get_user_or_404(db, user_id)

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot delete your own account",
        )

    if user.role == UserRole.ADMIN.value and user.is_active:
        active_admins = get_active_admins(db)
        if len(active_admins) <= 1:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The system must have at least one active administrator",
            )

    user.is_active = False
    user.deleted_at = datetime.now(timezone.utc)
    user.token_version += 1
    user.last_heartbeat_at = None
    user.last_activity_at = None

    try:
        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        raise

    return user
