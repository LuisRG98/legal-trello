from datetime import date, datetime
from uuid import UUID, uuid4

from sqlalchemy import Date, DateTime, ForeignKey, Integer, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.database import Base


class UserPresenceDaily(Base):
    __tablename__ = "user_presence_daily"
    __table_args__ = (
        UniqueConstraint("user_id", "activity_date", name="uq_user_presence_daily_user_date"),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    activity_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    online_seconds: Mapped[int] = mapped_column(Integer, default=0, server_default="0", nullable=False)
    away_seconds: Mapped[int] = mapped_column(Integer, default=0, server_default="0", nullable=False)
    absent_seconds: Mapped[int] = mapped_column(Integer, default=0, server_default="0", nullable=False)
    sessions_count: Mapped[int] = mapped_column(Integer, default=0, server_default="0", nullable=False)
    first_seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    last_seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )
