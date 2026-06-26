"""create security auth schema

Revision ID: 0001_security_schema
Revises: 
Create Date: 2026-05-18
"""
from alembic import op
import sqlalchemy as sa

revision = "0001_security_schema"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("IF NOT EXISTS (SELECT 1 FROM sys.schemas WHERE name = 'security') EXEC('CREATE SCHEMA security')")

    op.create_table(
        "permissions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("permission_name", sa.String(length=100), nullable=False, unique=True),
        sa.Column("module", sa.String(length=50), nullable=False),
        sa.Column("description", sa.String(length=255), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("SYSDATETIME()")),
        schema="security",
    )

    op.create_table(
        "roles",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("role_name", sa.String(length=50), nullable=False, unique=True),
        sa.Column("description", sa.String(length=255), nullable=True),
        sa.Column("is_system", sa.Boolean(), nullable=False, server_default=sa.text("0")),
        sa.Column("is_deleted", sa.Boolean(), nullable=False, server_default=sa.text("0")),
        sa.Column("deleted_at", sa.DateTime(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("SYSDATETIME()")),
        schema="security",
    )

    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("username", sa.String(length=50), nullable=False, unique=True),
        sa.Column("password_hash", sa.String(length=512), nullable=False),
        sa.Column("password_salt", sa.String(length=128), nullable=False),
        sa.Column("full_name", sa.String(length=100), nullable=False),
        sa.Column("email", sa.String(length=100), nullable=True, unique=True),
        sa.Column("phone", sa.String(length=20), nullable=True),
        sa.Column("role_id", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False, server_default=sa.text("'active'")),
        sa.Column("failed_login_count", sa.SmallInteger(), nullable=False, server_default=sa.text("0")),
        sa.Column("locked_until", sa.DateTime(), nullable=True),
        sa.Column("last_login", sa.DateTime(), nullable=True),
        sa.Column("refresh_token_hash", sa.String(length=512), nullable=True),
        sa.Column("must_change_password", sa.Boolean(), nullable=False, server_default=sa.text("0")),
        sa.Column("is_deleted", sa.Boolean(), nullable=False, server_default=sa.text("0")),
        sa.Column("deleted_at", sa.DateTime(), nullable=True),
        sa.Column("deleted_by", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("SYSDATETIME()")),
        sa.Column("updated_at", sa.DateTime(), nullable=True),
        sa.Column("created_by", sa.Integer(), nullable=True),
        sa.Column("updated_by", sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(["role_id"], ["security.roles.id"], name="FK_users_roles"),
        sa.ForeignKeyConstraint(["deleted_by"], ["security.users.id"], name="FK_users_deleted_by"),
        sa.ForeignKeyConstraint(["created_by"], ["security.users.id"], name="FK_users_created_by"),
        sa.ForeignKeyConstraint(["updated_by"], ["security.users.id"], name="FK_users_updated_by"),
        sa.CheckConstraint("status IN ('active', 'inactive', 'locked')", name="CK_users_status"),
        sa.CheckConstraint("failed_login_count BETWEEN 0 AND 10", name="CK_users_failed_login"),
        schema="security",
    )

    op.create_table(
        "role_permissions",
        sa.Column("role_id", sa.Integer(), nullable=False),
        sa.Column("permission_id", sa.Integer(), nullable=False),
        sa.Column("granted_at", sa.DateTime(), nullable=False, server_default=sa.text("SYSDATETIME()")),
        sa.Column("granted_by", sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(["role_id"], ["security.roles.id"], name="FK_rp_roles"),
        sa.ForeignKeyConstraint(["permission_id"], ["security.permissions.id"], name="FK_rp_permissions"),
        sa.ForeignKeyConstraint(["granted_by"], ["security.users.id"], name="FK_rp_granted_by"),
        sa.PrimaryKeyConstraint("role_id", "permission_id", name="PK_role_permissions"),
        schema="security",
    )

    op.create_table(
        "user_sessions",
        sa.Column("id", sa.BigInteger(), primary_key=True),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("session_token", sa.String(length=512), nullable=False, unique=True),
        sa.Column("device_info", sa.String(length=255), nullable=True),
        sa.Column("ip_address", sa.String(length=45), nullable=True),
        sa.Column("login_at", sa.DateTime(), nullable=False, server_default=sa.text("SYSDATETIME()")),
        sa.Column("expires_at", sa.DateTime(), nullable=False),
        sa.Column("logout_at", sa.DateTime(), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("1")),
        sa.ForeignKeyConstraint(["user_id"], ["security.users.id"], name="FK_sessions_users"),
        schema="security",
    )


def downgrade() -> None:
    op.drop_table("user_sessions", schema="security")
    op.drop_table("role_permissions", schema="security")
    op.drop_table("users", schema="security")
    op.drop_table("roles", schema="security")
    op.drop_table("permissions", schema="security")
