from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, model_validator


class EmploymentContractCreate(BaseModel):
    contract_code: str
    contract_type: str = "definite"
    start_date: date
    end_date: Optional[date] = None
    probation_end_date: Optional[date] = None
    base_salary: float
    position: Optional[str] = None
    signed_at: Optional[date] = None
    status: str = "active"

    @model_validator(mode="after")
    def validate_dates(self):
        if self.base_salary <= 0:
            raise ValueError("base_salary phải lớn hơn 0")
        if self.end_date and self.end_date <= self.start_date:
            raise ValueError("end_date phải lớn hơn start_date")
        if self.probation_end_date and self.probation_end_date < self.start_date:
            raise ValueError("probation_end_date không hợp lệ")
        return self


class EmploymentContractUpdate(BaseModel):
    contract_code: Optional[str] = None
    contract_type: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    probation_end_date: Optional[date] = None
    base_salary: Optional[float] = None
    position: Optional[str] = None
    signed_at: Optional[date] = None
    status: Optional[str] = None

    @model_validator(mode="after")
    def validate_dates(self):
        if self.base_salary is not None and self.base_salary <= 0:
            raise ValueError("base_salary phải lớn hơn 0")
        if self.start_date and self.end_date and self.end_date <= self.start_date:
            raise ValueError("end_date phải lớn hơn start_date")
        if self.start_date and self.probation_end_date and self.probation_end_date < self.start_date:
            raise ValueError("probation_end_date không hợp lệ")
        return self


class EmploymentContractOut(BaseModel):
    id: int
    driver_id: int
    contract_code: str
    contract_type: str
    start_date: date
    end_date: Optional[date]
    probation_end_date: Optional[date]
    base_salary: float
    position: Optional[str]
    signed_at: Optional[date]
    status: str
    created_at: Optional[datetime]
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True
