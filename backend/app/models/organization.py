from datetime import datetime, timezone
from uuid import UUID, uuid4

from sqlalchemy import DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.database import Base


class Organization(Base):
    __tablename__ = "organizations"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    type: Mapped[str] = mapped_column(String(30), nullable=False, index=True)
    nombre: Mapped[str] = mapped_column(String(255), nullable=False)
    correo: Mapped[str | None] = mapped_column(String(255), nullable=True)
    direccion: Mapped[str] = mapped_column(String(500), nullable=False)
    numero: Mapped[str | None] = mapped_column(String(50), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
