from pydantic import BaseModel, field_validator, model_validator

from datetime import date, datetime
from typing import Optional


class UserInfo(BaseModel):
    username: str
    email: Optional[str]
    status: Optional[str] = None


class DriverCreate(BaseModel):
    driver_code: str
    full_name: str
    date_of_birth: date
    citizen_id: str
    phone: str
    hire_date: date

    gender: Optional[str] = "male"
    email: Optional[str] = None
    address: Optional[str] = None
    emergency_contact: Optional[str] = None
    emergency_phone: Optional[str] = None
    user_id: Optional[int] = None
    termination_date: Optional[date] = None

    @model_validator(mode="after")
    def validate_age(self):
        if self.date_of_birth and self.hire_date:
            age = self.hire_date.year - self.date_of_birth.year
            if (self.hire_date.month, self.hire_date.day) < (self.date_of_birth.month, self.date_of_birth.day):
                age -= 1
            if age < 18:
                raise ValueError("Tài xế phải đủ 18 tuổi tại ngày vào làm")
        return self

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str):
        if not value.isdigit() or len(value) not in (10, 11):
            raise ValueError("Số điện thoại phải 10-11 chữ số")
        return value


class DriverUpdate(BaseModel):
    driver_code: Optional[str] = None
    full_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    citizen_id: Optional[str] = None
    phone: Optional[str] = None
    hire_date: Optional[date] = None
    gender: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    emergency_contact: Optional[str] = None
    emergency_phone: Optional[str] = None
    user_id: Optional[int] = None
    termination_date: Optional[date] = None
    status: Optional[str] = None

    @model_validator(mode="after")
    def validate_age(self):
        if self.date_of_birth and self.hire_date:
            age = self.hire_date.year - self.date_of_birth.year
            if (self.hire_date.month, self.hire_date.day) < (self.date_of_birth.month, self.date_of_birth.day):
                age -= 1
            if age < 18:
                raise ValueError("Tài xế phải đủ 18 tuổi tại ngày vào làm")
        return self

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str | None):
        if value is None:
            return value
        if not value.isdigit() or len(value) not in (10, 11):
            raise ValueError("Số điện thoại phải 10-11 chữ số")
        return value


class DriverOut(BaseModel):
    id: int
    user_id: Optional[int]
    driver_code: str
    full_name: str
    date_of_birth: date
    gender: str
    citizen_id: str
    phone: str
    email: Optional[str]
    address: Optional[str]
    emergency_contact: Optional[str]
    emergency_phone: Optional[str]
    hire_date: date
    termination_date: Optional[date]
    status: str
    created_at: Optional[datetime]
    updated_at: Optional[datetime]
    user_info: Optional[UserInfo] = None

    class Config:
        from_attributes = True


class DriverLinkUser(BaseModel):
    user_id: Optional[int] = None