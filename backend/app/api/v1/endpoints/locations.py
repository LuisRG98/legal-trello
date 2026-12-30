from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.core.roles import UserRole
from app.db.database import get_db
from app.models.location import Location
from app.models.user import User
from app.schemas.location import LocationCreate, LocationRead, LocationUpdate

router = APIRouter(prefix="/locations", tags=["Locations"])


@router.get("", response_model=list[LocationRead])
def list_locations(
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return db.scalars(
        select(Location)
        .where(Location.is_active.is_(True))
        .order_by(Location.name.asc())
    ).all()


@router.get("/admin/all", response_model=list[LocationRead], dependencies=[Depends(require_roles(UserRole.ADMIN.value))])
def list_all_locations(
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return db.scalars(select(Location).order_by(Location.name.asc())).all()


@router.post("", response_model=LocationRead, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_roles(UserRole.ADMIN.value))])
def create_location(
    payload: LocationCreate,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing = db.scalar(select(Location).where(Location.name.ilike(payload.name)))
    if existing:
        if not existing.is_active:
            existing.is_active = True
            existing.name = payload.name
            db.commit()
            db.refresh(existing)
            return existing
        raise HTTPException(status_code=409, detail="A location with this name already exists.")
    location = Location(name=payload.name)
    db.add(location)
    try:
        db.commit()
        db.refresh(location)
        return location
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="A location with this name already exists.") from None


@router.put("/{location_id}", response_model=LocationRead, dependencies=[Depends(require_roles(UserRole.ADMIN.value))])
def update_location(
    location_id: UUID,
    payload: LocationUpdate,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    location = db.get(Location, location_id)
    if location is None or not location.is_active:
        raise HTTPException(status_code=404, detail="Location not found.")
    duplicate = db.scalar(select(Location).where(Location.name.ilike(payload.name), Location.id != location_id))
    if duplicate:
        raise HTTPException(status_code=409, detail="A location with this name already exists.")
    location.name = payload.name
    try:
        db.commit()
        db.refresh(location)
        return location
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="A location with this name already exists.") from None


@router.delete("/{location_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_roles(UserRole.ADMIN.value))])
def delete_location(
    location_id: UUID,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    location = db.get(Location, location_id)
    if location is None or not location.is_active:
        raise HTTPException(status_code=404, detail="Location not found.")
    # Soft delete the catalog entry. Cases retain their original text snapshot,
    # but deleted locations disappear from all active selectors and reports.
    location.is_active = False
    db.commit()
