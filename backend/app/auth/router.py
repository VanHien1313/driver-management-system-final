from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth.service import authenticate_user
from app.auth.jwt_handler import create_access_token
from app.auth.dependencies import get_current_user
from app.schemas.auth import LoginRequest, TokenResponse, UserOut
from app.models.user import User
from app.models.role import Role

router = APIRouter()

@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, db: Session = Depends(get_db)):
    result = authenticate_user(db, data.username, data.password)
    if result == "locked":
        raise HTTPException(status_code=423, detail="Tài khoản bị khóa")
    if not result:
        raise HTTPException(status_code=401, detail="Sai tên đăng nhập hoặc mật khẩu")
    user: User = result
    role = db.query(Role).filter(Role.id == user.role_id).first()
    role_name = role.role_name if role else "user"
    token = create_access_token({"sub": str(user.id), "role_id": user.role_id})
    return TokenResponse(
        access_token=token,
        user_id=user.id,
        full_name=user.full_name or user.username,
        role=role_name
    )

@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.post("/logout")
def logout(current_user: User = Depends(get_current_user)):
    return {"message": "Đăng xuất thành công"}