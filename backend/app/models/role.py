from sqlalchemy import Column, Integer, String, Boolean, DateTime, text

from app.database import Base


class Role(Base):
    __tablename__ = "roles"
    __table_args__ = {"schema": "security"}

    id = Column(Integer, primary_key=True)
    role_name = Column(String(50), unique=True, nullable=False)
    description = Column(String(255), nullable=True)
    is_system = Column(Boolean, server_default=text("0"), nullable=False)
    is_deleted = Column(Boolean, server_default=text("0"), nullable=False)
    deleted_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, server_default=text("SYSDATETIME()"), nullable=False)
