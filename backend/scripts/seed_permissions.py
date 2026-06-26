import os
from dotenv import load_dotenv

from app.database import SessionLocal
from app.models.permission import Permission
from app.models.role import Role
from app.models.role_permission import RolePermission


PERMISSIONS = [
    ("driver.view", "driver", "Xem danh sach tai xe"),
    ("driver.create", "driver", "Tao tai xe"),
    ("driver.delete", "driver", "Xoa tai xe"),
]


def main() -> None:
    load_dotenv(".env")

    admin_role_name = os.getenv("ADMIN_ROLE_NAME", "admin")

    db = SessionLocal()
    try:
        # Ensure admin role exists
        role = db.query(Role).filter(Role.role_name == admin_role_name).first()
        if not role:
            role = Role(role_name=admin_role_name, description="System administrator", is_system=True)
            db.add(role)
            db.commit()
            db.refresh(role)

        # Upsert permissions
        existing = {
            p.permission_name: p
            for p in db.query(Permission).filter(
                Permission.permission_name.in_([p[0] for p in PERMISSIONS])
            )
        }

        for perm_name, module, desc in PERMISSIONS:
            if perm_name in existing:
                continue
            db.add(Permission(permission_name=perm_name, module=module, description=desc))
        db.commit()

        # Grant permissions to admin role
        perm_rows = db.query(Permission).filter(
            Permission.permission_name.in_([p[0] for p in PERMISSIONS])
        ).all()

        existing_links = {
            (rp.role_id, rp.permission_id)
            for rp in db.query(RolePermission).filter(RolePermission.role_id == role.id)
        }

        new_links = 0
        for perm in perm_rows:
            key = (role.id, perm.id)
            if key in existing_links:
                continue
            db.add(RolePermission(role_id=role.id, permission_id=perm.id))
            new_links += 1

        db.commit()
        print(f"Seeded permissions: {len(perm_rows)}; new grants: {new_links}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
