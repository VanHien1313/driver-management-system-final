from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.auth.jwt_handler import verify_token

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> User:
    exc = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Token không hợp lệ hoặc đã hết hạn",
        headers={"WWW-Authenticate": "Bearer"},
    )
    payload = verify_token(token)
    if not payload:
        raise exc
    user_id = payload.get("sub")
    if not user_id:
        raise exc
    user = db.query(User).filter(
        User.id == int(user_id),
        User.status == "active",
        User.is_deleted == False
    ).first()
    if not user:
        raise exc
    return user

def require_roles(*allowed_roles: str):
    def checker(
        current_user: User = Depends(get_current_user),
        db: Session = Depends(get_db)
    ):
        from app.models.role import Role
        role = db.query(Role).filter(Role.id == current_user.role_id).first()
        role_name = role.role_name if role else "user"
        if role_name not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Cần role: {', '.join(allowed_roles)}"
            )
        return current_user
    return checker


def require_permissions(*permission_names: str):
    def checker(
        current_user: User = Depends(get_current_user),
        db: Session = Depends(get_db)
    ):
        from app.models.permission import Permission
        from app.models.role_permission import RolePermission

        if not permission_names:
            return current_user

        q = (
            db.query(Permission.permission_name)
            .join(RolePermission, RolePermission.permission_id == Permission.id)
            .filter(RolePermission.role_id == current_user.role_id)
        )
        allowed = {row.permission_name for row in q.all()}
        missing = [p for p in permission_names if p not in allowed]

        if missing:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Thiếu quyền: {', '.join(missing)}"
            )
        return current_user

    return checker


def require_permission(permission_name: str):
    def checker(
        current_user: User = Depends(get_current_user),
        db: Session = Depends(get_db)
    ):
        from app.models.permission import Permission
        from app.models.role_permission import RolePermission

        if not permission_name:
            return current_user

        q = (
            db.query(Permission.id)
            .join(RolePermission, RolePermission.permission_id == Permission.id)
            .filter(
                RolePermission.role_id == current_user.role_id,
                Permission.permission_name == permission_name,
            )
        )
        if not q.first():
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Thiếu quyền: {permission_name}"
            )
        return current_user

    return checker