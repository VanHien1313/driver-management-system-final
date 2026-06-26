from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.auth.dependencies import require_permission
from app.schemas.driver_health_record import (
    DriverHealthRecordCreate,
    DriverHealthRecordUpdate,
    DriverHealthRecordOut,
)
from app.services.driver_health_record_service import (
    list_health_records,
    get_health_record,
    create_health_record,
    update_health_record,
    soft_delete_health_record,
)

router = APIRouter()


@router.get("", response_model=List[DriverHealthRecordOut])
def list_driver_health_records(
    driver_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.view"))
):
    return list_health_records(db, driver_id)


@router.get("/{record_id}", response_model=DriverHealthRecordOut)
def get_driver_health_record(
    driver_id: int,
    record_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.view"))
):
    return get_health_record(db, driver_id, record_id)


@router.post("", response_model=DriverHealthRecordOut, status_code=201)
def create_driver_health_record(
    driver_id: int,
    data: DriverHealthRecordCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.update"))
):
    return create_health_record(db, driver_id, data, created_by=current_user.id)


@router.put("/{record_id}", response_model=DriverHealthRecordOut)
def update_driver_health_record(
    driver_id: int,
    record_id: int,
    data: DriverHealthRecordUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.update"))
):
    return update_health_record(db, driver_id, record_id, data, updated_by=current_user.id)


@router.delete("/{record_id}", status_code=204)
def delete_driver_health_record(
    driver_id: int,
    record_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.delete"))
):
    soft_delete_health_record(db, driver_id, record_id, deleted_by=current_user.id)
