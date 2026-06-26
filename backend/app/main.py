from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.auth import router as auth_router   # thêm

from app.routers import drivers
from app.routers import driver_contracts
from app.routers import driver_licenses
from app.routers import driver_health_records
from app.routers import users


app = FastAPI(
    title="Driver Management API",
    description="Hệ thống quản lý tài xế",
    version="1.0.0",
    redirect_slashes=False,
)

# Cho phép frontend React (chạy ở port 5173) gọi API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {
        "message": "Driver Management API đang chạy ✓"
    }

app.include_router(auth_router.router, prefix="/api/auth", tags=["Auth"])
app.include_router(drivers.router, prefix="/api/drivers", tags=["Drivers"])
app.include_router(
    driver_contracts.router,
    prefix="/api/drivers/{driver_id}/contracts",
    tags=["Driver Contracts"]
)
app.include_router(
    driver_licenses.router,
    prefix="/api/drivers/{driver_id}/licenses",
    tags=["Driver Licenses"]
)
app.include_router(
    driver_health_records.router,
    prefix="/api/drivers/{driver_id}/health-records",
    tags=["Driver Health Records"]
)
app.include_router(users.router, prefix="/api/users", tags=["Users"])
