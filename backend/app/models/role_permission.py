from sqlalchemy import Column, Integer, DateTime, ForeignKey, PrimaryKeyConstraint, text

from app.database import Base


class RolePermission(Base):
    __tablename__ = "role_permissions"
    __table_args__ = (
        PrimaryKeyConstraint("role_id", "permission_id"),
        {"schema": "security"}
    )

    role_id = Column(Integer, ForeignKey("security.roles.id"), nullable=False)
    permission_id = Column(Integer, ForeignKey("security.permissions.id"), nullable=False)
    granted_at = Column(DateTime, server_default=text("SYSDATETIME()"), nullable=False)
    granted_by = Column(Integer, ForeignKey("security.users.id"), nullable=True)
