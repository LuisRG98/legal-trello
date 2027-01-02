from datetime import date, datetime, time, timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.db.database import get_db
from app.models.user import User
from app.models.user_presence_daily import UserPresenceDaily
from app.schemas.presence import (
    PresenceHeartbeatRequest,
    PresenceHeartbeatResponse,
    PresenceOverviewResponse,
    UserPresenceItem,
)

router = APIRouter(prefix="/presence", tags=["User Activity"])

AWAY_AFTER = timedelta(minutes=10)
ABSENT_AFTER = timedelta(minutes=30)
OFFLINE_AFTER = timedelta(minutes=2)
MAX_RECORDED_HEARTBEAT_GAP = OFFLINE_AFTER


def _status_for(user: User, now: datetime) -> Literal["ONLINE", "AWAY", "ABSENT", "OFFLINE"]:
    if not user.is_active or user.last_heartbeat_at is None:
        return "OFFLINE"

    if now - user.last_heartbeat_at > OFFLINE_AFTER:
        return "OFFLINE"

    if user.last_activity_at is None:
        return "ABSENT"

    idle_for = now - user.last_activity_at
    if idle_for < AWAY_AFTER:
        return "ONLINE"
    if idle_for < ABSENT_AFTER:
        return "AWAY"
    return "ABSENT"


def _daily_row(db: Session, user_id, activity_date: date) -> UserPresenceDaily:
    row = db.scalar(
        select(UserPresenceDaily)
        .where(
            UserPresenceDaily.user_id == user_id,
            UserPresenceDaily.activity_date == activity_date,
        )
        .with_for_update()
    )
    if row is None:
        row = UserPresenceDaily(user_id=user_id, activity_date=activity_date)
        db.add(row)
        db.flush()
    return row


def _record_interval(
    db: Session,
    user: User,
    start: datetime,
    end: datetime,
    last_activity_at: datetime | None,
) -> None:
    """Accumulate the previous heartbeat interval, split at status and UTC-day boundaries."""
    cursor = start
    while cursor < end:
        next_boundary = datetime.combine(
            cursor.date() + timedelta(days=1),
            time.min,
            tzinfo=timezone.utc,
        )

        if last_activity_at is None:
            status_boundary = None
        else:
            status_boundary = (
                last_activity_at + AWAY_AFTER,
                last_activity_at + ABSENT_AFTER,
            )

        candidates = [end, next_boundary]
        if status_boundary:
            candidates.extend(point for point in status_boundary if cursor < point < end)

        segment_end = min(candidates)
        midpoint = cursor + (segment_end - cursor) / 2

        if last_activity_at is None:
            bucket = "absent_seconds"
        else:
            idle_for = midpoint - last_activity_at
            if idle_for < AWAY_AFTER:
                bucket = "online_seconds"
            elif idle_for < ABSENT_AFTER:
                bucket = "away_seconds"
            else:
                bucket = "absent_seconds"

        row = _daily_row(db, user.id, cursor.date())
        seconds = max(0, int((segment_end - cursor).total_seconds()))
        setattr(row, bucket, getattr(row, bucket) + seconds)
        cursor = segment_end


@router.post("/heartbeat", response_model=PresenceHeartbeatResponse)
def heartbeat(
    payload: PresenceHeartbeatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PresenceHeartbeatResponse:
    now = datetime.now(timezone.utc)
    user = db.scalar(
        select(User).where(User.id == current_user.id).with_for_update()
    )

    previous_heartbeat = user.last_heartbeat_at
    previous_activity = user.last_activity_at

    if previous_heartbeat is not None:
        gap = now - previous_heartbeat
        if timedelta(0) < gap <= MAX_RECORDED_HEARTBEAT_GAP:
            _record_interval(
                db=db,
                user=user,
                start=previous_heartbeat,
                end=now,
                last_activity_at=previous_activity,
            )

    # A gap over two minutes is treated as a new/reconnected session. We do not
    # invent presence time for a browser that was closed or disconnected.
    if previous_heartbeat is None or now - previous_heartbeat > OFFLINE_AFTER:
        today = _daily_row(db, user.id, now.date())
        today.sessions_count += 1

    if payload.has_interaction:
        user.last_activity_at = now

    user.last_heartbeat_at = now

    # Ensure the day has a row even before the first complete heartbeat interval.
    today = _daily_row(db, user.id, now.date())
    if today.first_seen_at is None:
        today.first_seen_at = now
    today.last_seen_at = now

    db.commit()
    db.refresh(user)

    return PresenceHeartbeatResponse(
        status=_status_for(user, now),
        last_activity_at=user.last_activity_at,
        last_heartbeat_at=user.last_heartbeat_at,
    )


@router.get("/overview", response_model=PresenceOverviewResponse)
def get_presence_overview(
    activity_date: date | None = Query(default=None),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_roles("ADMIN")),
) -> PresenceOverviewResponse:
    now = datetime.now(timezone.utc)
    selected_date = activity_date or now.date()
    users = list(
        db.scalars(
            select(User).where(User.deleted_at.is_(None)).order_by(User.full_name.asc())
        ).all()
    )

    daily_rows = list(
        db.scalars(
            select(UserPresenceDaily).where(
                UserPresenceDaily.activity_date == selected_date
            )
        ).all()
    )
    daily_by_user = {row.user_id: row for row in daily_rows}

    items: list[UserPresenceItem] = []
    counts = {"ONLINE": 0, "AWAY": 0, "ABSENT": 0, "OFFLINE": 0}

    for user in users:
        presence_status = _status_for(user, now)
        counts[presence_status] += 1
        daily = daily_by_user.get(user.id)

        items.append(
            UserPresenceItem(
                user_id=user.id,
                full_name=user.full_name,
                nickname=user.nickname,
                email=user.email,
                role=user.role,
                is_active=user.is_active,
                status=presence_status,
                last_activity_at=user.last_activity_at,
                last_heartbeat_at=user.last_heartbeat_at,
                online_seconds=daily.online_seconds if daily else 0,
                away_seconds=daily.away_seconds if daily else 0,
                absent_seconds=daily.absent_seconds if daily else 0,
                sessions_count=daily.sessions_count if daily else 0,
            )
        )

    return PresenceOverviewResponse(
        activity_date=selected_date,
        online_count=counts["ONLINE"],
        away_count=counts["AWAY"],
        absent_count=counts["ABSENT"],
        offline_count=counts["OFFLINE"],
        users=items,
    )
