from sqlalchemy import Column, Integer, String, Date, DateTime, Boolean, ForeignKey, text

from app.database import Base


class DriverLicense(Base):
    __tablename__ = "driver_licenses"
    __table_args__ = {"schema": "core"}

    id = Column(Integer, primary_key=True)
    driver_id = Column(Integer, ForeignKey("core.drivers.id"), nullable=False)
    license_number = Column(String(50), nullable=False, unique=True)
    license_class = Column(String(10), nullable=False)
    issue_date = Column(Date, nullable=False)
    expiry_date = Column(Date, nullable=False)
    issuing_authority = Column(String(150), nullable=True)
    status = Column(String(20), nullable=False, server_default=text("'valid'"))
    is_deleted = Column(Boolean, nullable=False, server_default=text("0"))
    deleted_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=text("SYSDATETIME()"))
    updated_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, ForeignKey("security.users.id"), nullable=True)
    updated_by = Column(Integer, ForeignKey("security.users.id"), nullable=True)
