from sqlalchemy.orm import Session
from datetime import datetime, timezone
import bcrypt
from app.models.user import User

def _to_bytes(value: str) -> bytes:
    return value.encode("utf-8")

def verify_password(plain: str, hashed: str, salt: str | None) -> bool:
    if not salt:
        return bcrypt.checkpw(_to_bytes(plain), _to_bytes(hashed))
    recomputed = bcrypt.hashpw(_to_bytes(plain), _to_bytes(salt))
    return recomputed == _to_bytes(hashed)

def hash_password(password: str) -> tuple[str, str]:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(_to_bytes(password), salt)
    return hashed.decode("utf-8"), salt.decode("utf-8")

def authenticate_user(db: Session, username: str, password: str):
    user = db.query(User).filter(
        (User.username == username) | (User.email == username),
        User.is_deleted == False,
        User.status == "active"
    ).first()

    if not user:
        return None

    if user.locked_until and user.locked_until > datetime.now(timezone.utc):
        return "locked"

    if not verify_password(password, user.password_hash, user.password_salt):
        user.failed_login_count = (user.failed_login_count or 0) + 1
        db.commit()
        return None

    user.failed_login_count = 0
    user.last_login = datetime.now(timezone.utc)
    db.commit()
    return user