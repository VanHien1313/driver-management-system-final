from datetime import datetime, timezone

from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.models.driver import Driver
from app.models.driver_license import DriverLicense
from app.schemas.driver_license import DriverLicenseCreate, DriverLicenseUpdate


def _get_driver_or_404(db: Session, driver_id: int) -> Driver:
    driver = db.query(Driver).filter(Driver.id == driver_id, Driver.is_deleted == False).first()
    if not driver:
        raise HTTPException(
            status_code=404,
            detail={"code": "DRIVER_NOT_FOUND", "message": "Không tìm thấy tài xế"}
        )
    return driver


def list_licenses(db: Session, driver_id: int):
    _get_driver_or_404(db, driver_id)
    return (
        db.query(DriverLicense)
        .filter(DriverLicense.driver_id == driver_id, DriverLicense.is_deleted == False)
        .order_by(DriverLicense.id)
        .all()
    )


def get_license(db: Session, driver_id: int, license_id: int) -> DriverLicense:
    license_obj = (
        db.query(DriverLicense)
        .filter(
            DriverLicense.id == license_id,
            DriverLicense.driver_id == driver_id,
            DriverLicense.is_deleted == False,
        )
        .first()
    )
    if not license_obj:
        raise HTTPException(
            status_code=404,
            detail={"code": "LICENSE_NOT_FOUND", "message": "Không tìm thấy bằng lái"}
        )
    return license_obj


def _check_duplicate(db: Session, license_id: int | None, license_number: str | None):
    if not license_number:
        return
    q = db.query(DriverLicense).filter(DriverLicense.license_number == license_number)
    if license_id:
        q = q.filter(DriverLicense.id != license_id)
    if q.first():
        raise HTTPException(
            status_code=409,
            detail={"code": "DUPLICATE_LICENSE", "message": "Số bằng lái đã tồn tại"}
        )


def create_license(db: Session, driver_id: int, data: DriverLicenseCreate, created_by: int) -> DriverLicense:
    _get_driver_or_404(db, driver_id)
    _check_duplicate(db, None, data.license_number)

    license_obj = DriverLicense(**data.model_dump())
    license_obj.driver_id = driver_id
    license_obj.created_by = created_by

    db.add(license_obj)
    db.commit()
    db.refresh(license_obj)
    return license_obj


def update_license(db: Session, driver_id: int, license_id: int, data: DriverLicenseUpdate, updated_by: int) -> DriverLicense:
    license_obj = get_license(db, driver_id, license_id)

    if data.license_number:
        _check_duplicate(db, license_id, data.license_number)

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(license_obj, key, value)

    license_obj.updated_at = datetime.now(timezone.utc)
    license_obj.updated_by = updated_by

    db.commit()
    db.refresh(license_obj)
    return license_obj


def soft_delete_license(db: Session, driver_id: int, license_id: int, deleted_by: int) -> None:
    license_obj = get_license(db, driver_id, license_id)

    license_obj.is_deleted = True
    license_obj.deleted_at = datetime.now(timezone.utc)
    license_obj.updated_by = deleted_by

    db.commit()
