from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

from pydantic_settings import BaseSettings
from dotenv import load_dotenv

import os

# Đọc file .env
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

# Tạo kết nối đến database
engine = create_engine(
    DATABASE_URL,
    echo=True,          # Đặt True để xem câu SQL được tạo ra (debug)
    pool_pre_ping=True   # Tự kiểm tra kết nối còn sống không
)

# Tạo session làm việc với database
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

# Base để tạo model
Base = declarative_base()

# Dependency:
# Mỗi request sẽ nhận 1 session và tự đóng khi hoàn thành
def get_db():
    db = SessionLocal()
    
    try:
        yield db
    finally:
        db.close()