# Driver Management System

Driver Management System is a full-stack web application for managing drivers, attendance, payroll, training, leave requests, violations, reports, and driver self-service.

The current working application uses:

- `backend-node/`: NestJS backend, the active backend for the project.
- `frontend/`: React/Vite frontend.
- `backend/`: legacy FastAPI backend kept only as reference/backup.
- SQL Server `DriverManagementDB`: existing schema, introspected by Prisma.

Do not run Prisma migrations for this project. The SQL Server schema remains the source of truth.

## Architecture

```text
React/Vite frontend
  -> Axios API client with JWT token
  -> NestJS backend at /api
  -> Prisma Client
  -> Existing SQL Server schema and stored procedures
```

The frontend enforces permission-aware navigation and action visibility for user experience. The backend remains the source of truth through JWT guards, permission decorators, and ownership-scoped self-service APIs.

## Tech Stack

Backend:

- NestJS
- Prisma Client
- SQL Server
- JWT authentication
- Permission-based RBAC
- Excel export with `exceljs`
- PDF export with `pdfkit`

Frontend:

- React
- Vite
- React Router
- Axios
- Tailwind CSS
- Custom EN/VI i18n context

## Implemented Modules

- Authentication and `/auth/me`
- Users lookup
- Drivers, driver detail, licenses, health records, contracts
- Attendance
- Payroll periods, summary, detail, audit, approve/reject/mark-paid, close period
- Violations with appeal/resolve workflows
- Training courses and training results
- Driver evaluations
- Leave requests with approve/reject workflow
- Dashboard
- Reports JSON, Excel, and PDF exports
- Driver Portal and ownership-scoped `/api/me/*`
- EN/VI language switcher and locale-aware date/number/VND formatting
- Shared UI primitives and responsive UI polish

## Role Matrix Summary

| Role | Main access |
| --- | --- |
| ADMIN | Full access according to the permission catalog. |
| HR | Drivers, training, evaluations, leave CRUD, dashboard, and permitted reports. No leave approve/reject. No payroll/attendance unless granted. |
| MANAGER | Leave approve/reject, violation resolve, dashboard/reports as permitted. No leave CRUD, violation CRUD/appeal, payroll, or attendance. |
| ACCOUNTANT | Attendance, payroll, attendance/payroll reports, and exports according to permissions. |
| DRIVER | No global module permissions. Uses Driver Portal and ownership-scoped `/api/me/*` only. |

## Driver Portal

The Driver Portal is available at `/driver-portal`.

Implemented self-service features:

- Profile and active license display.
- Personal attendance list.
- Personal payroll list, limited by the backend to `approved` and `paid`.
- Personal leave requests and create leave request.
- Personal training results.
- Personal violations, read-only.

Security behavior:

- DRIVER does not receive global module permissions.
- `/api/me/*` resolves `req.user.id -> core.drivers.user_id` on the backend.
- The frontend does not send `driver_id` for self-service leave creation.

## Reports And Exports

Reports are available through `/reports` for roles with `report.view` plus the related domain permission.

Implemented report types:

- Attendance
- Payroll
- Leave Requests
- Violations
- Training Results

Exports:

- Excel: `GET /api/reports/<type>/export`
- PDF: `GET /api/reports/<type>/export/pdf`

Exports additionally require `report.export`.

## Personal Repository Backup & New Machine Setup

It is a standard and highly professional practice to create a personal backup (fork/clone) of this group repository. This allows you to have a safe sandbox for experimentation, safeguards your work, and serves as a portfolio piece.

### How to backup to a personal repository (Without Conflicts)

To safely push this codebase to your own GitHub/GitLab account without messing up the group's origin:

1. Create a new empty repository on your personal GitHub/GitLab (e.g., `driver-management-system-backup`). **Do not initialize it with a README or .gitignore.**
2. In your local terminal, add your personal repo as a new remote named `personal`:
   ```powershell
   git remote add personal https://github.com/yourusername/driver-management-system-backup.git
   ```
3. Push the entire codebase (including all branches and tags) to your personal remote:
   ```powershell
   git push personal --all
   git push personal --tags
   ```
4. Now, your standard `git push` will still go to the group repo (`origin`), while `git push personal` will go to your backup.

### Setting up on a new machine (Onboarding)

If you are a new team member or setting this up on a new computer:

1. **Clone the repository:**
   ```powershell
   git clone https://github.com/your-group/driver-management-system.git
   cd driver-management-system
   ```
2. **Database Setup:** 
   Ensure you have SQL Server installed. Restore the `Database.sql` file provided in the root directory to your local SQL Server instance to create the `DriverManagementDB` database.
3. **Environment Variables:**
   - In `backend-node/`, copy `.env.example` to `.env` and update `DATABASE_URL` to point to your local SQL Server.
   - In `frontend/`, copy `.env.example` to `.env`.
4. Proceed to the **Quick Setup** section below to install dependencies and run the project.

## Hướng dẫn Cài đặt & Chạy dự án (Step-by-Step Guide)

Phần này hướng dẫn chi tiết cách để một người mới hoàn toàn có thể tải mã nguồn về và chạy dự án thành công trên máy cá nhân.

### Yêu cầu hệ thống (Prerequisites)
1. **Node.js**: Phiên bản 18.x trở lên.
2. **SQL Server**: Phiên bản 2019 hoặc mới hơn (SQL Server Express là đủ). Có cài đặt SQL Server Management Studio (SSMS).
3. **Git**: Để tải mã nguồn.

### Bước 1: Chuẩn bị Cơ sở dữ liệu (Database)
1. Mở SQL Server Management Studio (SSMS) và kết nối vào local server của bạn.
2. Tạo một Database trống mới mang tên `DriverManagementDB`.
3. Mở file `Database.sql` (nằm ở thư mục gốc của dự án này) bằng SSMS.
4. Chọn database `DriverManagementDB` và nhấn **Execute** để chạy toàn bộ script. Thao tác này sẽ tạo toàn bộ cấu trúc bảng (schema), các Stored Procedures và dữ liệu mẫu cần thiết.

### Bước 2: Cài đặt Backend (NestJS)
1. Mở Terminal/Command Prompt và di chuyển vào thư mục backend:
   ```powershell
   cd backend-node
   ```
2. Cài đặt các thư viện phụ thuộc:
   ```powershell
   npm install
   ```
3. Cấu hình biến môi trường:
   * Copy file `.env.example` thành file mới tên là `.env`.
   * Mở file `.env` vừa tạo và sửa chuỗi kết nối `DATABASE_URL` sao cho khớp với cấu hình SQL Server của máy bạn. Ví dụ:
     `DATABASE_URL="sqlserver://localhost:1433;database=DriverManagementDB;integratedSecurity=true;trustServerCertificate=true;"`
4. Khởi tạo Prisma Client (Bắt buộc):
   ```powershell
   npm run prisma:generate
   ```
5. Chạy Backend server:
   ```powershell
   npm run start:dev
   ```
   *Backend sẽ chạy tại: `http://localhost:8001/api`*

### Bước 3: Cài đặt Frontend (React/Vite)
1. Mở một cửa sổ Terminal/Command Prompt mới và di chuyển vào thư mục frontend:
   ```powershell
   cd frontend
   ```
2. Cài đặt các thư viện phụ thuộc:
   ```powershell
   npm install
   ```
3. Cấu hình biến môi trường:
   * Copy file `.env.example` thành file mới tên là `.env`.
   * Chắc chắn rằng biến `VITE_API_URL` trong file `.env` đang trỏ tới `http://localhost:8001/api`.
4. Chạy Frontend server:
   ```powershell
   npm run dev
   ```
   *Giao diện web sẽ hiển thị tại: `http://localhost:5173`*

### Tóm tắt các đường dẫn (URLs) quan trọng:
- **Giao diện Web (Frontend):** `http://localhost:5173`
- **Tài liệu API (Swagger):** `http://localhost:8001/api/docs`
- **Kiểm tra trạng thái Backend (Health):** `http://localhost:8001/api/health`

Tới đây, bạn đã cài đặt thành công và có thể bắt đầu sử dụng hệ thống!

## Final Regression Artifacts

QA artifacts live under [qa/final-regression](qa/final-regression/README.md).

Final recorded regression status:

- Total: 98
- PASS: 78
- FAIL: 0
- BLOCKED: 0
- NOT RUN: 20
- Defects: 0
- Safe API smoke: 29/29 PASS

Payroll regression evidence:

- QA period ID: 5
- Period: 05/2027
- Payroll IDs: 11-17
- Generate called exactly once
- Approve, reject, mark-paid, and close-period workflows passed
- QA records retained as regression evidence

## Limitations

- 20 regression tests are still recorded as NOT RUN.
- Frontend production build has a non-blocking Vite chunk-size warning over 500 kB.
- PDF Unicode output can depend on deployment font availability; bundle a Unicode font for production.
- Driver Portal currently provides basic self-service only.
- Driver Portal does not yet support leave edit/cancel, personal payslip PDF, or violation appeal.
- There are no automated frontend tests yet.
- Backend automated E2E coverage is limited.
- QA payroll/leave/violation records may remain in the dev database as evidence.
- Production deployment hardening is not complete.

## Future Roadmap

Planned future work:

- My Schedule/Shifts.
- Leave edit/cancel.
- Personal payslip PDF.
- Driver violation appeal.
- Profile update request.
- Notifications.
- Audit/admin improvements.
- Automated E2E and frontend tests.
- Deployment, performance, and observability hardening.

## Git Workflow

- Branch from `dev`.
- Use `feature/...` or `chore/...` branches.
- Keep commits small and scoped.
- Do not commit `.env`, `node_modules`, `dist`, logs, or secrets.
- Do not push directly to `main`.
