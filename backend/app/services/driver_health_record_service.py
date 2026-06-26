from datetime import datetime, timezone

from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.models.driver import Driver
from app.models.driver_health_record import DriverHealthRecord
from app.schemas.driver_health_record import DriverHealthRecordCreate, DriverHealthRecordUpdate


def _get_driver_or_404(db: Session, driver_id: int) -> Driver:
    driver = db.query(Driver).filter(Driver.id == driver_id, Driver.is_deleted == False).first()
    if not driver:
        raise HTTPException(
            status_code=404,
            detail={"code": "DRIVER_NOT_FOUND", "message": "Không tìm thấy tài xế"}
        )
    return driver


def list_health_records(db: Session, driver_id: int):
    _get_driver_or_404(db, driver_id)
    return (
        db.query(DriverHealthRecord)
        .filter(DriverHealthRecord.driver_id == driver_id, DriverHealthRecord.is_deleted == False)
        .order_by(DriverHealthRecord.id)
        .all()
    )


def get_health_record(db: Session, driver_id: int, record_id: int) -> DriverHealthRecord:
    record = (
        db.query(DriverHealthRecord)
        .filter(
            DriverHealthRecord.id == record_id,
            DriverHealthRecord.driver_id == driver_id,
            DriverHealthRecord.is_deleted == False,
        )
        .first()
    )
    if not record:
        raise HTTPException(
            status_code=404,
            detail={"code": "HEALTH_RECORD_NOT_FOUND", "message": "Không tìm thấy hồ sơ sức khỏe"}
        )
    return record


def _check_duplicate(db: Session, record_id: int | None, cert_code: str | None):
    if not cert_code:
        return
    q = db.query(DriverHealthRecord).filter(DriverHealthRecord.health_cert_code == cert_code)
    if record_id:
        q = q.filter(DriverHealthRecord.id != record_id)
    if q.first():
        raise HTTPException(
            status_code=409,
            detail={"code": "DUPLICATE_HEALTH_CERT", "message": "Mã giấy khám đã tồn tại"}
        )


def create_health_record(db: Session, driver_id: int, data: DriverHealthRecordCreate, created_by: int) -> DriverHealthRecord:
    _get_driver_or_404(db, driver_id)
    _check_duplicate(db, None, data.health_cert_code)

    record = DriverHealthRecord(**data.model_dump())
    record.driver_id = driver_id
    record.created_by = created_by

    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def update_health_record(db: Session, driver_id: int, record_id: int, data: DriverHealthRecordUpdate, updated_by: int) -> DriverHealthRecord:
    record = get_health_record(db, driver_id, record_id)

    if data.health_cert_code:
        _check_duplicate(db, record_id, data.health_cert_code)

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(record, key, value)

    record.updated_at = datetime.now(timezone.utc)
    record.updated_by = updated_by

    db.commit()
    db.refresh(record)
    return record


def soft_delete_health_record(db: Session, driver_id: int, record_id: int, deleted_by: int) -> None:
    record = get_health_record(db, driver_id, record_id)

    record.is_deleted = True
    record.deleted_at = datetime.now(timezone.utc)
    record.updated_by = deleted_by

    db.commit()
