from sqlalchemy import Column, Integer, String, Boolean, DateTime, SmallInteger, ForeignKey, text
from app.database import Base

class User(Base):
    __tablename__ = "users"
    __table_args__ = {"schema": "security"}

    id = Column(Integer, primary_key=True)
    username = Column(String(50), unique=True, nullable=False)
    password_hash = Column(String(512), nullable=False)
    password_salt = Column(String(128), nullable=False)
    full_name = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, nullable=True)
    phone = Column(String(20), nullable=True)
    role_id = Column(Integer, ForeignKey("security.roles.id"), nullable=False)
    status = Column(String(20), server_default=text("'active'"), nullable=False)
    failed_login_count = Column(SmallInteger, server_default=text("0"), nullable=False)
    locked_until = Column(DateTime, nullable=True)
    last_login = Column(DateTime, nullable=True)
    refresh_token_hash = Column(String(512), nullable=True)
    must_change_password = Column(Boolean, server_default=text("0"), nullable=False)
    is_deleted = Column(Boolean, server_default=text("0"), nullable=False)
    deleted_at = Column(DateTime, nullable=True)
    deleted_by = Column(Integer, ForeignKey("security.users.id"), nullable=True)
    created_at = Column(DateTime, server_default=text("SYSDATETIME()"), nullable=False)
    updated_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, ForeignKey("security.users.id"), nullable=True)
    updated_by = Column(Integer, ForeignKey("security.users.id"), nullable=True)