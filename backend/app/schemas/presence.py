from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class PresenceHeartbeatRequest(BaseModel):
    has_interaction: bool = False


class PresenceHeartbeatResponse(BaseModel):
    status: str
    last_activity_at: datetime | None
    last_heartbeat_at: datetime


class UserPresenceItem(BaseModel):
    user_id: UUID
    full_name: str
    nickname: str
    email: str
    role: str
    is_active: bool
    status: str
    last_activity_at: datetime | None
    last_heartbeat_at: datetime | None
    online_seconds: int = 0
    away_seconds: int = 0
    absent_seconds: int = 0
    sessions_count: int = 0

    model_config = ConfigDict(from_attributes=True)


class PresenceOverviewResponse(BaseModel):
    activity_date: date
    online_count: int
    away_count: int
    absent_count: int
    offline_count: int
    users: list[UserPresenceItem]
