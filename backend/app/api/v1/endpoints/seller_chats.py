from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.core.roles import UserRole
from app.db.database import get_db
from app.models.seller_chat import SellerChatMessage, SellerChatRead
from app.models.user import User
from app.schemas.seller_chat import (
    SellerChatConversationRead,
    SellerChatMessageCreate,
    SellerChatMessageRead,
)

router = APIRouter(prefix="/seller-chats", tags=["Seller chats"])
STAFF_ROLES = (UserRole.ADMIN.value, UserRole.MANAGER.value)


def _role(user: User) -> str:
    return user.role.value if hasattr(user.role, "value") else str(user.role)


def _require_staff(user: User) -> None:
    if _role(user) not in STAFF_ROLES:
        raise HTTPException(status_code=403, detail="Only managers and administrators can access the seller inbox.")


def _seller_or_404(db: Session, seller_id: UUID) -> User:
    seller = db.scalar(select(User).where(
        User.id == seller_id,
        User.role == UserRole.SALES.value,
    ))
    if seller is None:
        raise HTTPException(status_code=404, detail="Seller conversation not found.")
    return seller


@router.get("/me/messages", response_model=list[SellerChatMessageRead])
def get_my_messages(
    limit: int = Query(default=150, ge=1, le=300),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if _role(current_user) != UserRole.SALES.value:
        raise HTTPException(status_code=403, detail="This endpoint is for sales users.")
    rows = db.scalars(
        select(SellerChatMessage)
        .where(SellerChatMessage.seller_id == current_user.id)
        .order_by(SellerChatMessage.created_at.desc())
        .limit(limit)
    ).all()
    return list(reversed(rows))


@router.post("/me/messages", response_model=SellerChatMessageRead, status_code=201)
def send_my_message(
    payload: SellerChatMessageCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if _role(current_user) != UserRole.SALES.value:
        raise HTTPException(status_code=403, detail="This endpoint is for sales users.")
    message = SellerChatMessage(
        seller_id=current_user.id, author_id=current_user.id,
        author_name=current_user.full_name, author_role=_role(current_user),
        content=payload.content,
    )
    db.add(message)
    db.commit()
    db.refresh(message)
    return message


@router.get("", response_model=list[SellerChatConversationRead])
def list_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_staff(current_user)
    sellers = db.scalars(
        select(User).where(
            User.role == UserRole.SALES.value,
            User.is_active.is_(True),
        ).order_by(User.full_name.asc())
    ).all()
    result = []
    for seller in sellers:
        latest = db.scalar(
            select(SellerChatMessage)
            .where(SellerChatMessage.seller_id == seller.id)
            .order_by(SellerChatMessage.created_at.desc())
            .limit(1)
        )
        read_at = db.scalar(select(SellerChatRead.last_read_at).where(
            SellerChatRead.seller_id == seller.id,
            SellerChatRead.user_id == current_user.id,
        ))
        unread_query = select(func.count(SellerChatMessage.id)).where(
            SellerChatMessage.seller_id == seller.id,
            SellerChatMessage.author_id != current_user.id,
        )
        if read_at is not None:
            unread_query = unread_query.where(SellerChatMessage.created_at > read_at)
        unread = db.scalar(unread_query) or 0
        result.append(SellerChatConversationRead(
            seller_id=seller.id,
            seller_name=seller.full_name,
            seller_nickname=seller.nickname,
            last_message=latest.content if latest else None,
            last_message_at=latest.created_at if latest else None,
            unread_count=unread,
        ))
    result.sort(key=lambda item: item.last_message_at or datetime.min.replace(tzinfo=timezone.utc), reverse=True)
    return result


@router.get("/{seller_id}/messages", response_model=list[SellerChatMessageRead])
def get_seller_messages(
    seller_id: UUID,
    limit: int = Query(default=150, ge=1, le=300),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_staff(current_user)
    _seller_or_404(db, seller_id)
    rows = db.scalars(
        select(SellerChatMessage)
        .where(SellerChatMessage.seller_id == seller_id)
        .order_by(SellerChatMessage.created_at.desc())
        .limit(limit)
    ).all()
    # Advance this staff member's read marker only to the newest message
    # actually included in this response. This avoids marking a concurrently
    # arriving message as read before the client has received it.
    if rows:
        latest_returned_at = rows[0].created_at
        read_row = db.scalar(select(SellerChatRead).where(
            SellerChatRead.seller_id == seller_id,
            SellerChatRead.user_id == current_user.id,
        ))
        if read_row is None:
            db.add(SellerChatRead(
                seller_id=seller_id,
                user_id=current_user.id,
                last_read_at=latest_returned_at,
            ))
            db.commit()
        elif read_row.last_read_at < latest_returned_at:
            read_row.last_read_at = latest_returned_at
            db.commit()
    return list(reversed(rows))


@router.post("/{seller_id}/messages", response_model=SellerChatMessageRead, status_code=201)
def reply_to_seller(
    seller_id: UUID,
    payload: SellerChatMessageCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_staff(current_user)
    _seller_or_404(db, seller_id)
    message = SellerChatMessage(
        seller_id=seller_id, author_id=current_user.id,
        author_name=current_user.full_name, author_role=_role(current_user),
        content=payload.content,
    )
    db.add(message)
    db.commit()
    db.refresh(message)
    return message
