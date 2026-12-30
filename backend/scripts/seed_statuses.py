from sqlalchemy import select

from app.db.database import SessionLocal
from app.models.case_status import CaseStatus
from app.services.case_statuses import DEFAULT_STATUSES


def main() -> None:
    with SessionLocal() as db:
        try:
            existing = {
                item.code: item
                for item in db.scalars(select(CaseStatus)).all()
            }
            for data in DEFAULT_STATUSES:
                item = existing.get(data["code"])
                if item is None:
                    db.add(CaseStatus(**data, is_active=True))
                else:
                    item.name = data["name"]
                    item.position = data["position"]
                    item.is_active = True
            db.commit()
            print("H&H case statuses initialized successfully.")
        except Exception:
            db.rollback()
            raise


if __name__ == "__main__":
    main()
