import os
from dotenv import load_dotenv

from app.database import SessionLocal
from app.auth.service import hash_password
from app.models.role import Role
from app.models.user import User


def main() -> None:
    load_dotenv(".env")

    admin_username = os.getenv("ADMIN_USERNAME", "admin")
    admin_full_name = os.getenv("ADMIN_FULL_NAME", "Administrator")
    admin_role_name = os.getenv("ADMIN_ROLE_NAME", "admin")
    admin_email = os.getenv("ADMIN_EMAIL")
    admin_password = os.getenv("ADMIN_PASSWORD")
    force_reset = os.getenv("ADMIN_FORCE_RESET", "0") == "1"

    if not admin_password:
        raise SystemExit("Missing ADMIN_PASSWORD in backend/.env")

    db = SessionLocal()
    try:
        role = db.query(Role).filter(Role.role_name == admin_role_name).first()
        if not role:
            role = Role(role_name=admin_role_name, description="System administrator", is_system=True)
            db.add(role)
            db.commit()
            db.refresh(role)

        user = db.query(User).filter(User.username == admin_username).first()
        password_hash, password_salt = hash_password(admin_password)

        if user and not force_reset:
            print("Admin user already exists. No changes made.")
            return

        if user and force_reset:
            user.password_hash = password_hash
            user.password_salt = password_salt
            user.full_name = admin_full_name
            user.email = admin_email
            user.role_id = role.id
            user.status = "active"
            user.is_deleted = False
            user.must_change_password = False
            user.failed_login_count = 0
            db.commit()
            print("Admin user updated.")
            return

        user = User(
            username=admin_username,
            password_hash=password_hash,
            password_salt=password_salt,
            full_name=admin_full_name,
            email=admin_email,
            role_id=role.id,
            status="active",
            is_deleted=False,
            must_change_password=False,
            failed_login_count=0,
        )
        db.add(user)
        db.commit()
        print("Admin user created.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
