from sqlalchemy import (
    Column,
    Integer,
    String,
    Date,
    Boolean,
    DateTime,
    ForeignKey,
    text
)
from sqlalchemy.orm import relationship

from app.database import Base


class Driver(Base):
    __tablename__ = "drivers"

    # Quan trọng:
    # Bảng thuộc schema "core"
    __table_args__ = {"schema": "core"}

    id = Column(Integer, primary_key=True, index=True)

    driver_code = Column(
        String(30),
        unique=True,
        nullable=False
    )

    full_name = Column(
        String(100),
        nullable=False
    )

    date_of_birth = Column(
        Date,
        nullable=False
    )

    gender = Column(
        String(10),
        server_default=text("'male'")
    )

    citizen_id = Column(
        String(20),
        unique=True,
        nullable=False
    )

    phone = Column(
        String(20),
        nullable=False
    )

    email = Column(
        String(100),
        nullable=True
    )

    address = Column(
        String(255),
        nullable=True
    )

    hire_date = Column(
        Date,
        nullable=False
    )

    termination_date = Column(
        Date,
        nullable=True
    )

    status = Column(
        String(30),
        server_default=text("'active'")
    )

    is_deleted = Column(
        Boolean,
        server_default=text("0")
    )

    created_at = Column(
        DateTime,
        server_default=text("SYSDATETIME()")
    )

    updated_at = Column(
        DateTime,
        nullable=True
    )

    user_id = Column(
        Integer,
        ForeignKey("security.users.id"),
        nullable=True
    )

    emergency_contact = Column(
        String(100),
        nullable=True
    )

    emergency_phone = Column(
        String(20),
        nullable=True
    )

    deleted_at = Column(
        DateTime,
        nullable=True
    )

    deleted_by = Column(
        Integer,
        ForeignKey("security.users.id"),
        nullable=True
    )

    created_by = Column(
        Integer,
        ForeignKey("security.users.id"),
        nullable=True
    )

    updated_by = Column(
        Integer,
        ForeignKey("security.users.id"),
        nullable=True
    )

    user = relationship("User", foreign_keys=[user_id])