from sqlalchemy import Column, Integer, String, DateTime, text

from app.database import Base


class Permission(Base):
    __tablename__ = "permissions"
    __table_args__ = {"schema": "security"}

    id = Column(Integer, primary_key=True)
    permission_name = Column(String(100), unique=True, nullable=False)
    module = Column(String(50), nullable=False)
    description = Column(String(255), nullable=True)
    created_at = Column(DateTime, server_default=text("SYSDATETIME()"), nullable=False)
