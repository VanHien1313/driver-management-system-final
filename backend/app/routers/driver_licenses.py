from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.auth.dependencies import require_permission
from app.schemas.driver_license import (
    DriverLicenseCreate,
    DriverLicenseUpdate,
    DriverLicenseOut,
)
from app.services.driver_license_service import (
    list_licenses,
    get_license,
    create_license,
    update_license,
    soft_delete_license,
)

router = APIRouter()


@router.get("", response_model=List[DriverLicenseOut])
def list_driver_licenses(
    driver_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.view"))
):
    return list_licenses(db, driver_id)


@router.get("/{license_id}", response_model=DriverLicenseOut)
def get_driver_license(
    driver_id: int,
    license_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.view"))
):
    return get_license(db, driver_id, license_id)


@router.post("", response_model=DriverLicenseOut, status_code=201)
def create_driver_license(
    driver_id: int,
    data: DriverLicenseCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.update"))
):
    return create_license(db, driver_id, data, created_by=current_user.id)


@router.put("/{license_id}", response_model=DriverLicenseOut)
def update_driver_license(
    driver_id: int,
    license_id: int,
    data: DriverLicenseUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.update"))
):
    return update_license(db, driver_id, license_id, data, updated_by=current_user.id)


@router.delete("/{license_id}", status_code=204)
def delete_driver_license(
    driver_id: int,
    license_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.delete"))
):
    soft_delete_license(db, driver_id, license_id, deleted_by=current_user.id)
