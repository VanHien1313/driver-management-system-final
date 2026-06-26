import os
from dotenv import load_dotenv

from app.database import SessionLocal
from app.models.permission import Permission
from app.models.role import Role
from app.models.role_permission import RolePermission


PERMISSIONS = [
    ("license.view", "license", "Xem bang lai"),
    ("license.create", "license", "Tao bang lai"),
    ("license.update", "license", "Cap nhat bang lai"),
    ("license.delete", "license", "Xoa bang lai"),
    ("health.view", "health", "Xem ho so suc khoe"),
    ("health.create", "health", "Tao ho so suc khoe"),
    ("health.update", "health", "Cap nhat ho so suc khoe"),
    ("health.delete", "health", "Xoa ho so suc khoe"),
    ("contract.view", "contract", "Xem hop dong"),
    ("contract.create", "contract", "Tao hop dong"),
    ("contract.update", "contract", "Cap nhat hop dong"),
    ("contract.delete", "contract", "Xoa hop dong"),
]


def main() -> None:
    load_dotenv(".env")

    role_name = "admin"

    db = SessionLocal()
    try:
        role = db.query(Role).filter(Role.role_name == role_name).first()
        if not role:
            raise SystemExit("Role 'admin' not found")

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
