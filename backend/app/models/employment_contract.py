from sqlalchemy import Column, Integer, String, Date, DateTime, Boolean, ForeignKey, Numeric, text

from app.database import Base


class EmploymentContract(Base):
    __tablename__ = "employment_contracts"
    __table_args__ = {"schema": "core"}

    id = Column(Integer, primary_key=True)
    driver_id = Column(Integer, ForeignKey("core.drivers.id"), nullable=False)
    contract_code = Column(String(50), nullable=False, unique=True)
    contract_type = Column(String(30), nullable=False, server_default=text("'definite'"))
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=True)
    probation_end_date = Column(Date, nullable=True)
    base_salary = Column(Numeric(18, 2), nullable=False)
    position = Column(String(100), nullable=True)
    signed_at = Column(Date, nullable=True)
    status = Column(String(20), nullable=False, server_default=text("'active'"))
    is_deleted = Column(Boolean, nullable=False, server_default=text("0"))
    deleted_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=text("SYSDATETIME()"))
    updated_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, ForeignKey("security.users.id"), nullable=True)
    updated_by = Column(Integer, ForeignKey("security.users.id"), nullable=True)
