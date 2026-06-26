from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, model_validator


class DriverLicenseCreate(BaseModel):
    license_number: str
    license_class: str
    issue_date: date
    expiry_date: date
    issuing_authority: Optional[str] = None
    status: str = "valid"

    @model_validator(mode="after")
    def validate_dates(self):
        if self.expiry_date <= self.issue_date:
            raise ValueError("expiry_date phải lớn hơn issue_date")
        return self


class DriverLicenseUpdate(BaseModel):
    license_number: Optional[str] = None
    license_class: Optional[str] = None
    issue_date: Optional[date] = None
    expiry_date: Optional[date] = None
    issuing_authority: Optional[str] = None
    status: Optional[str] = None

    @model_validator(mode="after")
    def validate_dates(self):
        if self.issue_date and self.expiry_date and self.expiry_date <= self.issue_date:
            raise ValueError("expiry_date phải lớn hơn issue_date")
        return self


class DriverLicenseOut(BaseModel):
    id: int
    driver_id: int
    license_number: str
    license_class: str
    issue_date: date
    expiry_date: date
    issuing_authority: Optional[str]
    status: str
    created_at: Optional[datetime]
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True
