from datetime import datetime, timezone

from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.models.driver import Driver
from app.models.employment_contract import EmploymentContract
from app.schemas.employment_contract import EmploymentContractCreate, EmploymentContractUpdate


def _get_driver_or_404(db: Session, driver_id: int) -> Driver:
    driver = db.query(Driver).filter(Driver.id == driver_id, Driver.is_deleted == False).first()
    if not driver:
        raise HTTPException(
            status_code=404,
            detail={"code": "DRIVER_NOT_FOUND", "message": "Không tìm thấy tài xế"}
        )
    return driver


def list_contracts(db: Session, driver_id: int):
    _get_driver_or_404(db, driver_id)
    return (
        db.query(EmploymentContract)
        .filter(EmploymentContract.driver_id == driver_id, EmploymentContract.is_deleted == False)
        .order_by(EmploymentContract.id)
        .all()
    )


def get_contract(db: Session, driver_id: int, contract_id: int) -> EmploymentContract:
    contract = (
        db.query(EmploymentContract)
        .filter(
            EmploymentContract.id == contract_id,
            EmploymentContract.driver_id == driver_id,
            EmploymentContract.is_deleted == False,
        )
        .first()
    )
    if not contract:
        raise HTTPException(
            status_code=404,
            detail={"code": "CONTRACT_NOT_FOUND", "message": "Không tìm thấy hợp đồng"}
        )
    return contract


def _check_duplicate(db: Session, contract_id: int | None, contract_code: str | None):
    if not contract_code:
        return
    q = db.query(EmploymentContract).filter(EmploymentContract.contract_code == contract_code)
    if contract_id:
        q = q.filter(EmploymentContract.id != contract_id)
    if q.first():
        raise HTTPException(
            status_code=409,
            detail={"code": "DUPLICATE_CONTRACT", "message": "Mã hợp đồng đã tồn tại"}
        )


def create_contract(db: Session, driver_id: int, data: EmploymentContractCreate, created_by: int) -> EmploymentContract:
    _get_driver_or_404(db, driver_id)
    _check_duplicate(db, None, data.contract_code)

    contract = EmploymentContract(**data.model_dump())
    contract.driver_id = driver_id
    contract.created_by = created_by

    db.add(contract)
    db.commit()
    db.refresh(contract)
    return contract


def update_contract(db: Session, driver_id: int, contract_id: int, data: EmploymentContractUpdate, updated_by: int) -> EmploymentContract:
    contract = get_contract(db, driver_id, contract_id)

    if data.contract_code:
        _check_duplicate(db, contract_id, data.contract_code)

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(contract, key, value)

    contract.updated_at = datetime.now(timezone.utc)
    contract.updated_by = updated_by

    db.commit()
    db.refresh(contract)
    return contract


def soft_delete_contract(db: Session, driver_id: int, contract_id: int, deleted_by: int) -> None:
    contract = get_contract(db, driver_id, contract_id)

    contract.is_deleted = True
    contract.deleted_at = datetime.now(timezone.utc)
    contract.updated_by = deleted_by

    db.commit()
