from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.auth.dependencies import require_permission
from app.schemas.employment_contract import (
    EmploymentContractCreate,
    EmploymentContractUpdate,
    EmploymentContractOut,
)
from app.services.employment_contract_service import (
    list_contracts,
    get_contract,
    create_contract,
    update_contract,
    soft_delete_contract,
)

router = APIRouter()


@router.get("", response_model=List[EmploymentContractOut])
def list_driver_contracts(
    driver_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.view"))
):
    return list_contracts(db, driver_id)


@router.get("/{contract_id}", response_model=EmploymentContractOut)
def get_driver_contract(
    driver_id: int,
    contract_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.view"))
):
    return get_contract(db, driver_id, contract_id)


@router.post("", response_model=EmploymentContractOut, status_code=201)
def create_driver_contract(
    driver_id: int,
    data: EmploymentContractCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.update"))
):
    return create_contract(db, driver_id, data, created_by=current_user.id)


@router.put("/{contract_id}", response_model=EmploymentContractOut)
def update_driver_contract(
    driver_id: int,
    contract_id: int,
    data: EmploymentContractUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.update"))
):
    return update_contract(db, driver_id, contract_id, data, updated_by=current_user.id)


@router.delete("/{contract_id}", status_code=204)
def delete_driver_contract(
    driver_id: int,
    contract_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("driver.delete"))
):
    soft_delete_contract(db, driver_id, contract_id, deleted_by=current_user.id)
