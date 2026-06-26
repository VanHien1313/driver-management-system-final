from pydantic import BaseModel
from typing import Optional

class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type:   str = "bearer"
    user_id:      int
    full_name:    str
    role:         str

class UserOut(BaseModel):
    id:        int
    username:  str
    email:     str
    full_name: Optional[str]

    class Config:
        from_attributes = True