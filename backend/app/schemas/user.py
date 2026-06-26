from pydantic import BaseModel
from typing import Optional


class UserListOut(BaseModel):
    id: int
    username: str
    email: Optional[str]
    role_id: int

    class Config:
        from_attributes = True
