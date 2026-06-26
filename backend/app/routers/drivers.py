from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.auth.dependencies import require_permission
from app.schemas.driver import (
    DriverOut,
    DriverCreate,
    DriverUpdate,
    DriverLinkUser
)
from app.services.driver_service import (
    list_drivers as service_list_drivers,
    get_driver as service_get_driver,
    create_driver as service_create_driver,
    update_driver as service_update_driver,
    soft_delete_driver as service_soft_delete_driver,
    link_driver_user as service_link_driver_user,
)

router = APIRouter()


def attach_user_info(driver):
    if driver and driver.user:
        driver.user_info = {
            "username": driver.user.username,
            "email": driver.user.email,
            "status": driver.user.status,
        }
    return driver


@router.get("", response_model=List[DriverOut])
def get_all_drivers(
    skip: int = 0,
    limit: int = 50,
    search: str | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.view"))
):
    drivers = service_list_drivers(
        db,
        skip=skip,
        limit=limit,
        search=search,
        status=status
    )

    for driver in drivers:
        attach_user_info(driver)

    return drivers


@router.get("/{driver_id}", response_model=DriverOut)
def get_driver_detail(
    driver_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.view"))
):
    driver = service_get_driver(db, driver_id)

    if not driver:
        raise HTTPException(
            status_code=404,
            detail={"code": "DRIVER_NOT_FOUND", "message": "Không tìm thấy tài xế"}
        )

    attach_user_info(driver)
    return driver


@router.post("", response_model=DriverOut, status_code=201)
def create_driver_handler(
    data: DriverCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.create"))
):
    driver = service_create_driver(db, data, created_by=current_user.id)

    attach_user_info(driver)
    return driver


@router.put("/{driver_id}", response_model=DriverOut)
def update_driver_handler(
    driver_id: int,
    data: DriverUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.update"))
):
    driver = service_update_driver(
        db,
        driver_id,
        data,
        updated_by=current_user.id
    )

    if not driver:
        raise HTTPException(
            status_code=404,
            detail={"code": "DRIVER_NOT_FOUND", "message": "Không tìm thấy tài xế"}
        )

    attach_user_info(driver)
    return driver


@router.delete("/{driver_id}", status_code=204)
def delete_driver_handler(
    driver_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.delete"))
):
    service_soft_delete_driver(
        db,
        driver_id,
        deleted_by=current_user.id
    )
    return None


@router.patch("/{driver_id}/link-user", response_model=DriverOut)
def link_user_handler(
    driver_id: int,
    data: DriverLinkUser,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.update"))
):
    driver = service_link_driver_user(
        db,
        driver_id,
        data.user_id,
        updated_by=current_user.id
    )

    if not driver:
        raise HTTPException(
            status_code=404,
            detail={"code": "DRIVER_NOT_FOUND", "message": "Không tìm thấy tài xế"}
        )

    attach_user_info(driver)
    return driver