from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.core.roles import UserRole
from app.db.database import get_db
from app.models.organization import Organization
from app.models.user import User
from app.schemas.organization import OrganizationCreate, OrganizationRead, OrganizationUpdate

router = APIRouter(prefix="/organizations", tags=["Organizations"])


@router.get("", response_model=list[OrganizationRead])
def list_organizations(
    type: str | None = None,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = select(Organization).order_by(Organization.created_at.desc())
    if type is not None:
        query = query.where(Organization.type == type.upper())
    return db.scalars(query).all()


@router.post(
    "",
    response_model=OrganizationRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(UserRole.ADMIN.value))],
)
def create_organization(
    payload: OrganizationCreate,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    data = payload.model_dump()
    # The UI submits empty strings for optional fields; store them as NULL.
    for field in ("correo", "numero"):
        if data[field] is not None:
            data[field] = data[field].strip() or None
    organization = Organization(**data)
    db.add(organization)
    db.commit()
    db.refresh(organization)
    return organization


@router.put("/{organization_id}", response_model=OrganizationRead, dependencies=[Depends(require_roles(UserRole.ADMIN.value))])
def update_organization(
    organization_id: UUID,
    payload: OrganizationUpdate,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    organization = db.get(Organization, organization_id)
    if organization is None:
        raise HTTPException(status_code=404, detail="Organization not found.")
    for field, value in payload.model_dump().items():
        setattr(organization, field, value.strip() or None if isinstance(value, str) else value)
    db.commit()
    db.refresh(organization)
    return organization


@router.delete("/{organization_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_roles(UserRole.ADMIN.value))])
def delete_organization(
    organization_id: UUID,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    organization = db.get(Organization, organization_id)
    if organization is None:
        raise HTTPException(status_code=404, detail="Organization not found.")
    db.delete(organization)
    db.commit()
