# Backend Node

`backend-node` is the active NestJS backend for the Driver Management System.

The legacy FastAPI backend remains in `../backend` only as reference/backup. New application work targets this NestJS backend and the React frontend.

## Technology

- NestJS
- Prisma Client
- SQL Server
- JWT authentication
- Permission guards and decorators
- Excel export with `exceljs`
- PDF export with `pdfkit`

## Environment

Create a local `.env` file from the example:

```powershell
copy .env.example .env
```

Required variables:

```env
PORT=8001
NODE_ENV=development
DATABASE_URL="sqlserver://username:password@server:1433;database=DriverManagementDB;trustServerCertificate=true"
SECRET_KEY=change-me
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=15
```

Use a real secret locally or in deployment. Do not commit credentials.

## Commands

```powershell
npm install
npm run prisma:generate
npm run start:dev
npm run build
```

Useful URLs:

- API base: `http://localhost:8001/api`
- Swagger: `http://localhost:8001/api/docs`
- Health: `http://localhost:8001/api/health`

## Database And Prisma

This backend uses an existing SQL Server schema.

- Do not run `prisma migrate`.
- Use `npm run prisma:pull` only when the existing schema must be introspected.
- Use `npm run prisma:generate` after schema/client refresh.
- Stored procedures remain part of the business workflow.

## Main Modules

- `src/auth`
- `src/users`
- `src/drivers`
- `src/attendance`
- `src/payroll`
- `src/training`
- `src/leave`
- `src/dashboard`
- `src/reports`
- `src/me`
- `src/health`

`AppModule` imports the active modules directly.

## Auth And RBAC

Authentication uses JWT. Protected endpoints use `JwtAuthGuard`, and global business endpoints use permission decorators/guards.

Permission groups include:

- `user.view`, `user.manage`
- `driver.view`, `driver.create`, `driver.update`, `driver.delete`
- `attendance.view`, `attendance.manage`
- `payroll.view`, `payroll.create`, `payroll.calculate`, `payroll.approve`, `payroll.pay`
- `violation.view`, `violation.manage`, `violation.resolve`
- `training.view`, `training.manage`
- `evaluation.view`, `evaluation.manage`
- `leave.view`, `leave.manage`, `leave.approve`
- `dashboard.view`
- `report.view`, `report.export`

Roles currently used by the application:

- `ADMIN`
- `HR`
- `MANAGER`
- `ACCOUNTANT`
- `DRIVER`

DRIVER has no global module permissions and uses ownership-scoped `/api/me/*` endpoints.

## Core APIs

Auth:

- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`

Drivers:

- `GET/POST /api/drivers`
- `GET/PUT/DELETE /api/drivers/:driver_id`
- `PATCH /api/drivers/:driver_id/link-user`
- `GET/POST/PUT/DELETE /api/drivers/:driver_id/licenses`
- `GET/POST/PUT/DELETE /api/drivers/:driver_id/health-records`
- `GET/POST/PUT/DELETE /api/drivers/:driver_id/contracts`

Attendance:

- `GET/POST /api/attendance`
- `GET/PUT/DELETE /api/attendance/:id`

Training and evaluations:

- `GET/POST/PUT/DELETE /api/training/courses`
- `GET/POST/PUT/DELETE /api/training/results`
- `GET/POST/PUT/DELETE /api/training/evaluations`

Leave:

- `GET/POST/PUT/DELETE /api/leave-requests`
- `POST /api/leave-requests/:id/approve`
- `POST /api/leave-requests/:id/reject`

Violations:

- `GET/POST/PUT/DELETE /api/violations`
- `POST /api/violations/:id/appeal`
- `POST /api/violations/:id/resolve`

## Payroll Workflow

Payroll endpoints:

- `GET/POST /api/payroll/periods`
- `GET/PUT/DELETE /api/payroll/periods/:id`
- `POST /api/payroll/periods/:period_id/generate`
- `GET /api/payroll/periods/:period_id/summary`
- `POST /api/payroll/periods/:id/close`
- `GET /api/payrolls`
- `GET /api/payrolls/:id`
- `GET /api/payrolls/:id/items`
- `GET /api/payrolls/:id/audit`
- `POST /api/payrolls/:id/approve`
- `POST /api/payrolls/:id/reject`
- `POST /api/payrolls/:id/mark-paid`

Permissions:

- `payroll.view`: list/detail/summary/items/audit.
- `payroll.create`: manage payroll periods.
- `payroll.calculate`: generate payroll.
- `payroll.approve`: close periods and approve/reject payroll.
- `payroll.pay`: mark approved payroll as paid.

Stored procedures:

- `payroll.usp_GeneratePayroll`
- `payroll.usp_GetPayrollSummary`
- `payroll.usp_ClosePayrollPeriod`
- `payroll.usp_ApprovePayroll`

Final regression verified a controlled QA payroll workflow:

- Period ID: 5, period 05/2027.
- Payroll IDs: 11-17.
- Generate called exactly once.
- Approve, reject, mark-paid, and close-period workflows passed.
- QA records are retained as evidence.

## Dashboard API

- `GET /api/dashboard/summary`
  - Query: `year`, `month`
  - Permission: `dashboard.view`
  - Error code: `DASHBOARD_SUMMARY_FAILED`

## Reports APIs

JSON reports:

- `GET /api/reports/attendance`
- `GET /api/reports/payroll`
- `GET /api/reports/leave`
- `GET /api/reports/violations`
- `GET /api/reports/training-results`

Excel exports:

- `GET /api/reports/attendance/export`
- `GET /api/reports/payroll/export`
- `GET /api/reports/leave/export`
- `GET /api/reports/violations/export`
- `GET /api/reports/training-results/export`

PDF exports:

- `GET /api/reports/attendance/export/pdf`
- `GET /api/reports/payroll/export/pdf`
- `GET /api/reports/leave/export/pdf`
- `GET /api/reports/violations/export/pdf`
- `GET /api/reports/training-results/export/pdf`

Report rules:

- JSON reports return `meta`, `summary`, and `rows`.
- Exports use all matching rows after filters and ignore pagination.
- Excel exports allow up to `10000` rows.
- PDF exports allow up to `500` rows.
- Export requires `report.view`, `report.export`, and the matching domain view permission.

PDF font note:

- PDF rendering checks for bundled Noto Sans files in `assets/fonts`.
- Current fallback is Arial on Windows, then Helvetica.
- Bundle a Unicode font for stable multilingual deployment output.

## MeModule / Driver Self-Service

Ownership-scoped endpoints:

- `GET /api/me/profile`
- `GET /api/me/attendance`
- `GET /api/me/payrolls`
- `GET /api/me/leave-requests`
- `POST /api/me/leave-requests`
- `GET /api/me/training-results`
- `GET /api/me/violations`

Security behavior:

- Endpoints use `JwtAuthGuard`.
- They do not require global business `@Permissions`.
- Ownership resolver maps `req.user.id` to `core.drivers.user_id`.
- Client-supplied `driver_id` is not trusted or needed.
- Self-service payroll returns only `approved` or `paid` records.
- Self-service leave creation always uses the current driver and status `pending`.

Primary self-service error codes:

- `DRIVER_PROFILE_NOT_FOUND`
- `DRIVER_PROFILE_LINK_CONFLICT`
- `INVALID_SELF_SERVICE_QUERY`
- `LEAVE_DATE_OVERLAP`
- `SELF_SERVICE_QUERY_FAILED`
- `CREATE_MY_LEAVE_REQUEST_FAILED`

## Error Response Convention

Most business errors use:

```json
{
  "code": "ERROR_CODE",
  "message": "Readable error message"
}
```

Clients should prefer `code` over `message` because messages may change or be localized.

Common report/payroll/leave error codes include:

- `VALIDATION_ERROR`
- `PERMISSION_DENIED`
- `INVALID_REPORT_QUERY`
- `REPORT_EXPORT_TOO_LARGE`
- `REPORT_EXPORT_FAILED`
- `REPORT_PDF_EXPORT_FAILED`
- `LEAVE_DATE_OVERLAP`
- `INVALID_PAYROLL_STATUS`
- `PAYROLL_GENERATE_FAILED`
- `PAYROLL_PAYMENT_FAILED`

## Final Regression Note

Final recorded backend/API regression:

- Backend build: PASS.
- Safe API smoke: 29/29 PASS.
- Controlled CRUD, Leave, Violation, and Payroll workflows were executed on QA records.
- Defects recorded: 0.

See `../qa/final-regression/` for execution evidence and result tables.
