from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, model_validator


class DriverHealthRecordCreate(BaseModel):
    health_cert_code: str
    hospital_name: str
    doctor_name: Optional[str] = None
    issue_date: date
    expiry_date: date
    result: str = "pass"
    note: Optional[str] = None

    @model_validator(mode="after")
    def validate_dates(self):
        if self.expiry_date <= self.issue_date:
            raise ValueError("expiry_date phải lớn hơn issue_date")
        return self


class DriverHealthRecordUpdate(BaseModel):
    health_cert_code: Optional[str] = None
    hospital_name: Optional[str] = None
    doctor_name: Optional[str] = None
    issue_date: Optional[date] = None
    expiry_date: Optional[date] = None
    result: Optional[str] = None
    note: Optional[str] = None

    @model_validator(mode="after")
    def validate_dates(self):
        if self.issue_date and self.expiry_date and self.expiry_date <= self.issue_date:
            raise ValueError("expiry_date phải lớn hơn issue_date")
        return self


class DriverHealthRecordOut(BaseModel):
    id: int
    driver_id: int
    health_cert_code: str
    hospital_name: str
    doctor_name: Optional[str]
    issue_date: date
    expiry_date: date
    result: str
    note: Optional[str]
    created_at: Optional[datetime]
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True
