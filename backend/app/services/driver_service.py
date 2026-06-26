from datetime import datetime, timezone

from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.models.driver import Driver
from app.schemas.driver import DriverCreate, DriverUpdate
from fastapi import HTTPException


def list_drivers(db: Session, skip: int = 0, limit: int = 20, search: str | None = None, status: str | None = None):
    query = db.query(Driver).filter(Driver.is_deleted == False)

    if status:
        query = query.filter(Driver.status == status)

    if search:
        term = f"%{search}%"
        query = query.filter(
            or_(
                Driver.driver_code.ilike(term),
                Driver.full_name.ilike(term),
                Driver.phone.ilike(term),
            )
        )

    return (
        query.order_by(Driver.id)
        .offset(skip)
        .limit(limit)
        .all()
    )


def get_driver(db: Session, driver_id: int) -> Driver:
    driver = (
        db.query(Driver)
        .filter(Driver.id == driver_id, Driver.is_deleted == False)
        .first()
    )
    if not driver:
        raise HTTPException(
            status_code=404,
            detail={"code": "DRIVER_NOT_FOUND", "message": "Không tìm thấy tài xế"}
        )
    return driver


def _check_duplicate(db: Session, driver_id: int | None, driver_code: str | None, citizen_id: str | None, phone: str | None):
    if driver_code:
        q = db.query(Driver).filter(Driver.driver_code == driver_code)
        if driver_id:
            q = q.filter(Driver.id != driver_id)
        if q.first():
            raise HTTPException(
                status_code=409,
                detail={"code": "DUPLICATE_CODE", "message": "Mã tài xế đã tồn tại"}
            )

    if citizen_id:
        q = db.query(Driver).filter(Driver.citizen_id == citizen_id)
        if driver_id:
            q = q.filter(Driver.id != driver_id)
        if q.first():
            raise HTTPException(
                status_code=409,
                detail={"code": "DUPLICATE_CITIZEN_ID", "message": "CCCD/CMND đã tồn tại"}
            )

    if phone:
        q = db.query(Driver).filter(Driver.phone == phone)
        if driver_id:
            q = q.filter(Driver.id != driver_id)
        if q.first():
            raise HTTPException(
                status_code=409,
                detail={"code": "DUPLICATE_PHONE", "message": "Số điện thoại đã tồn tại"}
            )


def create_driver(db: Session, data: DriverCreate, created_by: int) -> Driver:
    _check_duplicate(db, None, data.driver_code, data.citizen_id, data.phone)

    driver = Driver(**data.model_dump())
    driver.created_by = created_by

    db.add(driver)
    db.commit()
    db.refresh(driver)
    return driver


def update_driver(db: Session, driver_id: int, data: DriverUpdate, updated_by: int) -> Driver:
    driver = get_driver(db, driver_id)

    if data.driver_code or data.citizen_id or data.phone:
        _check_duplicate(db, driver_id, data.driver_code, data.citizen_id, data.phone)

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(driver, key, value)

    driver.updated_at = datetime.now(timezone.utc)
    driver.updated_by = updated_by

    db.commit()
    db.refresh(driver)
    return driver


def soft_delete_driver(db: Session, driver_id: int, deleted_by: int) -> None:
    driver = get_driver(db, driver_id)

    driver.is_deleted = True
    driver.deleted_at = datetime.now(timezone.utc)
    driver.deleted_by = deleted_by

    db.commit()


def link_driver_user(db: Session, driver_id: int, user_id: int | None, updated_by: int) -> Driver:
    driver = get_driver(db, driver_id)

    driver.user_id = user_id
    driver.updated_at = datetime.now(timezone.utc)
    driver.updated_by = updated_by

    db.commit()
    db.refresh(driver)
    return driver
