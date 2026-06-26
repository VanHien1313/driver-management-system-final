from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.auth.dependencies import require_permission
from app.schemas.user import UserListOut
from app.services.user_service import list_users

router = APIRouter()


@router.get("", response_model=List[UserListOut])
def get_users(
    search: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.update"))
):
    return list_users(db, search)
