# Use Case Diagram Explanation

## 1. Phạm Vi Hệ Thống

Tài liệu này mô tả Use Case Diagram cho **Hệ thống quản lý tài xế (Driver Management System)** ở trạng thái hiện tại của source code.

Phạm vi được đối chiếu từ:

- Backend NestJS modules và controller permission decorators.
- Frontend routes, menu filtering, route protection và action gating.
- Driver Self-Service endpoints `/api/me/*`.
- Dashboard, Reports JSON, Excel export và PDF export.
- Tài liệu hiện có: `README.md`, `PROJECT_REPORT.md`, `DEMO_SCRIPT.md`, `backend-node/README.md`, `frontend/README.md`.

Không đưa vào sơ đồ các thành phần hạ tầng như SQL Server, JWT, Prisma hoặc frontend/backend như actor. Những thành phần này là cơ chế kỹ thuật nội bộ, không phải tác nhân nghiệp vụ.

## 2. Actors

| Actor | Vai trò nghiệp vụ |
| --- | --- |
| Quản trị viên (ADMIN) | Toàn quyền vận hành các module đã triển khai. |
| Nhân sự (HR) | Quản lý hồ sơ tài xế, đào tạo, đánh giá và đơn nghỉ phép. |
| Quản lý (MANAGER) | Theo dõi tài xế, đánh giá, duyệt nghỉ phép và giải quyết vi phạm. |
| Kế toán (ACCOUNTANT) | Quản lý chấm công, lương, báo cáo lương/chấm công và xuất báo cáo. |
| Tài xế (DRIVER) | Chỉ sử dụng Cổng tự phục vụ tài xế theo phạm vi dữ liệu cá nhân. |

Các actor đều có các use case chung: đăng nhập, đăng xuất, xem thông tin tài khoản hiện tại và chuyển đổi ngôn ngữ Anh/Việt.

## 3. Quy Tắc RBAC Chính

Hệ thống sử dụng permission catalog và decorators ở backend, đồng thời frontend lọc menu, route và action theo permissions nhận từ `/api/auth/me`.

Các permission chính:

- `driver.view`, `driver.create`, `driver.update`, `driver.delete`
- `attendance.view`, `attendance.manage`
- `payroll.view`, `payroll.create`, `payroll.calculate`, `payroll.approve`, `payroll.pay`
- `violation.view`, `violation.manage`, `violation.resolve`
- `training.view`, `training.manage`
- `evaluation.view`, `evaluation.manage`
- `leave.view`, `leave.manage`, `leave.approve`
- `dashboard.view`
- `report.view`, `report.export`
- `user.view`

`user.manage` và `system.config` có trong catalog/tài liệu database cũ, nhưng source hiện tại không có màn vận hành hoặc controller CRUD tương ứng, vì vậy không mô hình hóa thành use case quản trị độc lập.

## 4. Ma Trận Đối Chiếu Vai Trò

| Nhóm chức năng | ADMIN | HR | MANAGER | ACCOUNTANT | DRIVER |
| -------------- | ----: | -: | ------: | ---------: | -----: |
| Xác thực và tài khoản | Toàn quyền | Toàn quyền | Toàn quyền | Toàn quyền | Toàn quyền |
| Người dùng / liên kết tài khoản | Toàn quyền | Không có quyền | Không có quyền | Không có quyền | Không có quyền |
| Tài xế và hồ sơ | Toàn quyền | Toàn quyền | Chỉ xem | Không có quyền | Self-service |
| Chấm công | Toàn quyền | Không có quyền | Không có quyền | Toàn quyền | Self-service |
| Lương | Toàn quyền | Không có quyền | Không có quyền | Toàn quyền | Self-service |
| Vi phạm | Toàn quyền | Không có quyền | Quyền giới hạn | Không có quyền | Self-service |
| Đào tạo | Toàn quyền | Toàn quyền | Không có quyền | Không có quyền | Self-service |
| Đánh giá tài xế | Toàn quyền | Toàn quyền | Toàn quyền | Không có quyền | Không có quyền |
| Nghỉ phép | Toàn quyền | Quyền giới hạn | Quyền giới hạn | Không có quyền | Self-service |
| Dashboard | Toàn quyền | Toàn quyền | Toàn quyền | Toàn quyền | Không có quyền |
| Báo cáo | Toàn quyền | Quyền giới hạn | Quyền giới hạn | Toàn quyền | Không có quyền |

Ghi chú:

- HR có `leave.manage`, không có `leave.approve`, nên quản lý đơn nghỉ nhưng không duyệt/từ chối.
- HR có `driver.update` nhưng không có `user.view`, nên không được nối với use case liên kết tài khoản trong sơ đồ.
- MANAGER có `leave.approve`, không có `leave.manage`, nên duyệt/từ chối nhưng không CRUD đơn nghỉ.
- MANAGER có `violation.resolve`, không có `violation.manage`, nên giải quyết vi phạm nhưng không tạo/sửa/xóa/khiếu nại.
- ACCOUNTANT có các quyền attendance/payroll/report export.
- DRIVER không có global permissions; chỉ self-service qua `/driver-portal` và `/api/me`.

## 5. Danh Sách Use Case Chính

### Xác thực và tài khoản

- Đăng nhập
- Đăng xuất
- Xem thông tin tài khoản hiện tại
- Chuyển đổi ngôn ngữ Anh/Việt

### Tài xế và hồ sơ

- Quản lý tài xế
- Xem chi tiết hồ sơ tài xế
- Liên kết hoặc hủy liên kết tài khoản tài xế
- Quản lý bằng lái
- Quản lý hồ sơ sức khỏe
- Quản lý hợp đồng

### Chấm công

- Xem chấm công
- Tạo, cập nhật, xóa bản ghi chấm công

### Lương

- Quản lý kỳ lương
- Tạo hoặc tính bảng lương
- Xem bảng lương, chi tiết, items và audit
- Duyệt hoặc từ chối bảng lương
- Đánh dấu bảng lương đã thanh toán

### Vi phạm

- Xem vi phạm
- Tạo, cập nhật, xóa vi phạm
- Khiếu nại vi phạm
- Giải quyết vi phạm

### Đào tạo và đánh giá

- Quản lý khóa đào tạo
- Quản lý kết quả đào tạo
- Quản lý đánh giá tài xế

### Nghỉ phép

- Xem đơn nghỉ phép
- Tạo, cập nhật, xóa đơn nghỉ phép
- Duyệt đơn nghỉ phép
- Từ chối đơn nghỉ phép

### Dashboard và báo cáo

- Xem Dashboard
- Xem báo cáo chấm công, lương, nghỉ phép, vi phạm, kết quả đào tạo
- Xuất báo cáo Excel
- Xuất báo cáo PDF

### Cổng tự phục vụ tài xế

- Xem hồ sơ cá nhân
- Xem bằng lái cá nhân
- Xem chấm công cá nhân
- Xem bảng lương cá nhân đã duyệt hoặc đã thanh toán
- Xem đơn nghỉ phép cá nhân
- Tạo đơn nghỉ phép cá nhân
- Xem kết quả đào tạo cá nhân
- Xem vi phạm cá nhân
- Lọc và phân trang dữ liệu cá nhân

## 6. Quan Hệ Include / Extend

- `Quản lý hồ sơ tài xế` bao gồm quản lý bằng lái, hồ sơ sức khỏe, hợp đồng và liên kết tài khoản.
- `Tạo hoặc tính bảng lương`, `Duyệt hoặc từ chối bảng lương`, `Đánh dấu đã thanh toán` mở rộng use case xem/quản lý bảng lương.
- `Duyệt đơn nghỉ phép` và `Từ chối đơn nghỉ phép` mở rộng use case xem đơn nghỉ phép và chỉ áp dụng cho bản ghi phù hợp trạng thái.
- `Xuất Excel` và `Xuất PDF` mở rộng `Xem báo cáo`, đồng thời cần `report.export`.
- Các use case self-service của DRIVER đều bao gồm bước xác định hồ sơ tài xế từ tài khoản đăng nhập.

## 7. Quy Tắc Ownership Scope Của DRIVER

DRIVER không nhận các quyền global như `driver.view`, `attendance.view`, `payroll.view`, `leave.view`, `training.view`, `violation.view`, `dashboard.view` hoặc `report.view`.

Các endpoint `/api/me/*` dùng `JwtAuthGuard` và tự resolve:

```text
req.user.id -> core.drivers.user_id -> driver_id hiện tại
```

Frontend Driver Portal không gửi `driver_id`. Khi tạo đơn nghỉ phép cá nhân, payload chỉ gồm:

- `leave_type`
- `start_date`
- `end_date`
- `reason`

Backend luôn gán `driver_id` theo tài khoản hiện tại và đặt trạng thái ban đầu là `pending`.

## 8. Bảng Truy Vết Use Case Chính

| Use case | Backend endpoint/controller | Permission | Frontend route/page |
| -------- | --------------------------- | ---------- | ------------------- |
| Đăng nhập | `AuthController POST /auth/login` | Public | `/login` - `LoginPage` |
| Xem tài khoản hiện tại | `AuthController GET /auth/me` | JWT | `AuthContext` bootstrap |
| Tra cứu người dùng để liên kết | `UsersController GET /users` | `user.view` | `DriverDetailPage` link account modal |
| Quản lý tài xế | `DriversController /drivers` | `driver.view/create/update/delete` | `/drivers` - `DriversPage` |
| Xem chi tiết hồ sơ tài xế | `DriversController GET /drivers/:id` | `driver.view` | `/drivers/:id` - `DriverDetailPage` |
| Quản lý bằng lái | `DriverLicensesController` | `driver.view/update/delete` | `DriverDetailPage` |
| Quản lý hồ sơ sức khỏe | `DriverHealthRecordsController` | `driver.view/update/delete` | `DriverDetailPage` |
| Quản lý hợp đồng | `DriverContractsController` | `driver.view/update/delete` | `DriverDetailPage` |
| Quản lý chấm công | `AttendanceController /attendance` | `attendance.view/manage` | `/attendance` - `AttendancePage` |
| Quản lý kỳ lương | `PeriodsController /payroll/periods` | `payroll.view/create/approve` | `/payroll/periods` - `PayrollPeriodsPage` |
| Tạo hoặc tính bảng lương | `PayrollsController POST /payroll/periods/:id/generate` | `payroll.calculate` | `PayrollPeriodsPage`, `PayrollSummaryPage` |
| Xem bảng lương | `PayrollsController GET /payrolls`, summary/detail/items/audit | `payroll.view` | `/payroll/periods/:periodId`, `/payrolls/:payrollId` |
| Duyệt hoặc từ chối bảng lương | `PayrollsController POST /payrolls/:id/approve|reject` | `payroll.approve` | `PayrollDetailPage` |
| Đánh dấu lương đã thanh toán | `PayrollsController POST /payrolls/:id/mark-paid` | `payroll.pay` | `PayrollDetailPage` |
| Quản lý vi phạm | `ViolationsController /violations` | `violation.view/manage` | `/violations` - `ViolationsPage` |
| Giải quyết vi phạm | `ViolationsController POST /violations/:id/resolve` | `violation.resolve` | `ViolationsPage` |
| Quản lý khóa đào tạo | `CoursesController /training/courses` | `training.view/manage` | `/training/courses` |
| Quản lý kết quả đào tạo | `ResultsController /training/results` | `training.view/manage` | `/training/results` |
| Quản lý đánh giá tài xế | `EvaluationsController /training/evaluations` | `evaluation.view/manage` | `/training/evaluations` |
| Quản lý đơn nghỉ phép | `LeaveRequestsController /leave-requests` | `leave.view/manage` | `/leave-requests` |
| Duyệt hoặc từ chối đơn nghỉ | `LeaveRequestsController POST /leave-requests/:id/approve|reject` | `leave.approve` | `LeaveRequestsPage` |
| Xem Dashboard | `DashboardController GET /dashboard/summary` | `dashboard.view` | `/dashboard` |
| Xem báo cáo | `ReportsController GET /reports/*` | `report.view` + domain view | `/reports` |
| Xuất báo cáo Excel | `ReportsController GET /reports/*/export` | `report.view` + `report.export` + domain view | `/reports` |
| Xuất báo cáo PDF | `ReportsController GET /reports/*/export/pdf` | `report.view` + `report.export` + domain view | `/reports` |
| Xem hồ sơ cá nhân | `MeController GET /me/profile` | JWT + ownership | `/driver-portal` |
| Xem dữ liệu cá nhân | `MeController GET /me/attendance|payrolls|leave-requests|training-results|violations` | JWT + ownership | `/driver-portal` |
| Tạo đơn nghỉ cá nhân | `MeController POST /me/leave-requests` | JWT + ownership | `/driver-portal` |

## 9. Chức Năng Chủ Động Loại Khỏi Sơ Đồ

Các chức năng sau chưa được mô hình hóa vì chưa có trong source hiện tại hoặc là kế hoạch tương lai:

- Cấu hình hệ thống qua giao diện vận hành.
- CRUD người dùng độc lập.
- Driver tự sửa/hủy đơn nghỉ phép.
- Driver khiếu nại vi phạm từ Driver Portal.
- Driver tải phiếu lương cá nhân PDF.
- Driver cập nhật hồ sơ cá nhân.
- Thông báo cá nhân trên frontend.
- Lịch làm việc hoặc ca làm riêng cho tài xế.

## 10. Các File Sơ Đồ

- `docs/diagrams/use-case-overview.puml`: sơ đồ Use Case tổng quát.
- `docs/diagrams/use-case-role-details.puml`: sơ đồ Use Case chi tiết cho ADMIN, HR, MANAGER, ACCOUNTANT.
- `docs/diagrams/use-case-driver-self-service.puml`: sơ đồ riêng cho DRIVER và ownership-scoped self-service.

Chưa render SVG/PNG trong bước này vì môi trường chưa được xác nhận có PlantUML/Java. Có thể render sau bằng PlantUML nếu công cụ đã được cài đặt.
