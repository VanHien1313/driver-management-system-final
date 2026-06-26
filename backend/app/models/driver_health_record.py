from sqlalchemy import Column, Integer, String, Date, DateTime, Boolean, ForeignKey, text

from app.database import Base


class DriverHealthRecord(Base):
    __tablename__ = "driver_health_records"
    __table_args__ = {"schema": "core"}

    id = Column(Integer, primary_key=True)
    driver_id = Column(Integer, ForeignKey("core.drivers.id"), nullable=False)
    health_cert_code = Column(String(50), nullable=False, unique=True)
    hospital_name = Column(String(150), nullable=False)
    doctor_name = Column(String(100), nullable=True)
    issue_date = Column(Date, nullable=False)
    expiry_date = Column(Date, nullable=False)
    result = Column(String(20), nullable=False, server_default=text("'pass'"))
    note = Column(String(500), nullable=True)
    is_deleted = Column(Boolean, nullable=False, server_default=text("0"))
    deleted_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=text("SYSDATETIME()"))
    updated_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, ForeignKey("security.users.id"), nullable=True)
    updated_by = Column(Integer, ForeignKey("security.users.id"), nullable=True)
