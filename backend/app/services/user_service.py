from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.driver import Driver


def list_users(db: Session, search: str | None = None):
    query = db.query(User).filter(
        User.is_deleted == False,
        User.status == "active",
    )

    if search:
        term = f"%{search}%"
        query = query.filter(
            or_(
                User.username.ilike(term),
                User.email.ilike(term),
            )
        )

    linked_user_ids = (
        db.query(Driver.user_id)
        .filter(Driver.user_id.isnot(None), Driver.is_deleted == False)
        .subquery()
    )

    query = query.filter(~User.id.in_(linked_user_ids))
    return query.order_by(User.username).all()
