# Driver Management System - Project Report

## 1. Context And Goals

Driver Management System is a web application for managing driver operations across HR, attendance, payroll, training, leave, violations, reporting, and driver self-service.

The project migrated the active backend to NestJS, integrated a React/Vite frontend, normalized role-based authorization, added ownership-scoped driver self-service, translated the frontend to English/Vietnamese, polished the UI, and completed final regression execution.

## 2. System Architecture

```text
React/Vite frontend
  -> JWT-authenticated Axios API calls
  -> NestJS backend
  -> Prisma Client
  -> Existing SQL Server database and stored procedures
```

Repository structure:

- `backend-node/`: active NestJS backend.
- `frontend/`: active React/Vite frontend.
- `backend/`: legacy FastAPI backend kept as reference/backup only.
- `qa/final-regression/`: final regression plans, results, and evidence.

The backend is the source of truth for authorization and ownership checks. The frontend mirrors permissions for navigation, route protection, and action visibility.

## 3. Database

- Database: SQL Server `DriverManagementDB`.
- Prisma is used for introspection and client generation.
- Prisma migrations are not used.
- Existing stored procedures are used for payroll, leave approval, violation recording, and reports where applicable.

Important stored procedures:

- `payroll.usp_GeneratePayroll`
- `payroll.usp_GetPayrollSummary`
- `payroll.usp_ClosePayrollPeriod`
- `payroll.usp_ApprovePayroll`
- `training.usp_ApproveLeaveRequest`

## 4. Backend

Active backend: `backend-node`.

Implemented backend modules:

- Auth/JWT and `/auth/me`
- Users
- Drivers, licenses, health records, contracts
- Attendance
- Payroll periods, summary, detail, items, audit, approve/reject/mark-paid, close period
- Violations with appeal/resolve workflows
- Training courses and results
- Driver evaluations
- Leave requests with approve/reject workflow
- Dashboard summary
- Reports JSON, Excel, PDF
- Driver Self-Service through `MeModule`

## 5. Frontend

Active frontend: `frontend`.

Implemented pages:

- Login and Forbidden
- Dashboard
- Reports
- Drivers and Driver Detail
- Attendance
- Payroll Periods, Payroll Summary, Payroll Detail
- Violations
- Training Courses
- Training Results
- Driver Evaluations
- Leave Requests
- Driver Portal

Frontend improvements:

- Permission-based menu, routes, and command buttons.
- Shared UI primitives.
- Responsive shell, tables, filters, cards, and modals.
- EN/VI language switcher.
- Locale-aware date/time/number/VND formatting.

## 6. Auth And RBAC

Authentication uses JWT. Authorization uses normalized permissions and backend guards/decorators.

Permission groups:

- Users: `user.view`, `user.manage`
- Drivers: `driver.view`, `driver.create`, `driver.update`, `driver.delete`
- Attendance: `attendance.view`, `attendance.manage`
- Payroll: `payroll.view`, `payroll.create`, `payroll.calculate`, `payroll.approve`, `payroll.pay`
- Violations: `violation.view`, `violation.manage`, `violation.resolve`
- Training: `training.view`, `training.manage`
- Evaluations: `evaluation.view`, `evaluation.manage`
- Leave: `leave.view`, `leave.manage`, `leave.approve`
- Dashboard: `dashboard.view`
- Reports: `report.view`, `report.export`

Role summary:

| Role | Access summary |
| --- | --- |
| ADMIN | Full access according to the permission catalog. |
| HR | Drivers, training, evaluations, leave CRUD, dashboard, and permitted reports. No leave approve/reject. No payroll/attendance unless granted. |
| MANAGER | Leave approve/reject and violation resolve. No leave CRUD, violation CRUD/appeal, payroll, or attendance. |
| ACCOUNTANT | Attendance, payroll, attendance/payroll reports, and exports. |
| DRIVER | No global permissions. Uses Driver Portal and `/api/me/*` only. |

## 7. Dashboard And Reports

Dashboard:

- `GET /api/dashboard/summary`
- Monthly operational KPIs and module summaries.

Reports:

- Attendance
- Payroll
- Leave Requests
- Violations
- Training Results

Report formats:

- JSON with `meta`, `summary`, and `rows`.
- Excel export with `Summary` and `Data` worksheets.
- PDF export with title, filters, summary, and table.

Export access requires `report.view`, `report.export`, and the matching domain view permission.

## 8. Driver Self-Service

Driver Self-Service avoids granting global module permissions to DRIVER.

Backend endpoints:

- `GET /api/me/profile`
- `GET /api/me/attendance`
- `GET /api/me/payrolls`
- `GET /api/me/leave-requests`
- `POST /api/me/leave-requests`
- `GET /api/me/training-results`
- `GET /api/me/violations`

Security behavior:

- Uses `JwtAuthGuard`.
- Resolves ownership from authenticated user to `core.drivers.user_id`.
- Does not accept trusted `driver_id` from the client.
- Returns `DRIVER_PROFILE_NOT_FOUND` when no linked driver exists.
- Returns `DRIVER_PROFILE_LINK_CONFLICT` when a user links to multiple active driver records.
- Payroll self-service returns only approved/paid records.
- Leave creation creates pending leave for the current driver.

Frontend:

- `/driver-portal`
- `My Portal` navigation for DRIVER.
- Profile/license, attendance, payroll, leave, training, violations tabs.
- Create Leave Request modal.

## 9. i18n And UI Polish

Implemented:

- Custom EN/VI i18n provider.
- Language switcher on login and app shell.
- Persistent language selection.
- Translated shell, auth, dashboard, reports, driver portal, CRUD pages, payroll, violations, and driver detail.
- Locale-aware formatting.
- Shared UI primitives for consistent layout and states.
- Responsive table/modal behavior.

## 10. Security Improvements

Key improvements:

- DRIVER has no global module permissions.
- Global APIs return `403` for unauthorized roles.
- Frontend menu/routes/actions are permission-aware.
- Backend guards remain authoritative.
- `/api/me` endpoints are ownership-scoped.
- Self-service leave creation does not trust client `driver_id`.
- Password/hash fields are not exposed through profile APIs.
- Citizen ID in driver profile is masked where returned.

## 11. Testing And Regression

Builds:

- Backend build: PASS.
- Frontend build: PASS.

Final regression:

- Safe API smoke: 29/29 PASS.
- Controlled CRUD workflows tested.
- Leave and Violation workflows tested.
- Payroll workflow tested.
- Manual UI role checks tested.
- i18n and responsive checks tested.

Final recorded statistics:

- Total: 98
- PASS: 78
- FAIL: 0
- BLOCKED: 0
- NOT RUN: 20
- Defects: 0

Payroll regression detail:

- QA period ID: 5.
- Period: 05/2027.
- Payroll IDs: 11-17.
- Generate called exactly once.
- Payroll 11 approved.
- Payroll 12 rejected.
- Payroll 13 approved then paid.
- Payroll 14-17 approved to satisfy close prerequisites.
- Period final status: closed.
- System logs for generate/close: 2.
- Payroll audit: approved=6, rejected=1, paid=1.

Evidence is stored in `qa/final-regression/evidence/`.

## 12. Limitations

- 20 regression tests are still NOT RUN.
- Frontend bundle currently has a non-blocking Vite warning over 500 kB.
- PDF Unicode output may depend on deployment font availability.
- Driver Portal is basic self-service.
- Leave edit/cancel is not implemented in Driver Portal.
- Driver personal payslip PDF is not implemented.
- Driver violation appeal is not implemented.
- Profile update request is not implemented.
- Notifications UI is not implemented.
- Automated frontend tests are not implemented.
- Backend automated E2E coverage is limited.
- QA payroll/leave/violation records may remain in the dev database as evidence.
- Production deployment hardening is not complete.

## 13. Future Work

Planned/future items:

- My Schedule/Shifts.
- Leave edit/cancel.
- Personal payslip PDF.
- Driver violation appeal.
- Profile update request.
- Notifications.
- Audit/admin improvements.
- Automated E2E and frontend tests.
- Deployment/performance hardening.

These roadmap items are not implemented in the current release.
