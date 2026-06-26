# Demo Script - Final Phase 6.8

Target duration: 10-15 minutes.

Use a dev/test database. Do not run new mutation workflows during the demo unless the reviewer explicitly asks and QA data has been prepared.

## Preparation

Start backend:

```powershell
cd backend-node
npm run start:dev
```

Start frontend:

```powershell
cd frontend
npm run dev
```

URLs:

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:8001/api`
- Swagger: `http://localhost:8001/api/docs`
- Health: `http://localhost:8001/api/health`

Approved demo accounts:

| Role | Account |
| --- | --- |
| ADMIN | `admin` / `Admin123` |
| HR | `hr01` / `Admin123` |
| MANAGER | `manager01` / `Admin123` |
| ACCOUNTANT | `accountant01` / `Admin123` |
| DRIVER | `driver01` / `Admin123` |

Do not show access tokens, environment secrets, database passwords, or raw credentials beyond the approved demo account list.

## Demo Flow

### 1. Architecture And Roles

- Account: none.
- Page: project overview or code tree.
- Action: briefly explain React/Vite frontend, NestJS backend, SQL Server database, JWT, permission-based RBAC, Driver Portal, reports, i18n, and responsive polish.
- Expected result: reviewer understands the system boundary and role model.
- Data/fallback: use README and PROJECT_REPORT if live services are unavailable.
- Talking point: backend permission guards are the source of truth; frontend gating improves UX.

### 2. Login As ADMIN

- Account: `admin`.
- Page: `/login`.
- Action: sign in.
- Expected result: redirect to Dashboard or first authorized route.
- Data/fallback: if the first route differs, explain it follows `getDefaultAuthorizedPath(user)`.
- Talking point: ADMIN has full access according to the permission catalog.

### 3. Dashboard

- Account: `admin`.
- Page: `/dashboard`.
- Action: review KPI cards and monthly filter.
- Expected result: dashboard summary loads.
- Data/fallback: if current month has sparse data, select a month/year with data or explain empty/zero states.
- Talking point: dashboard is permission-protected by `dashboard.view`.

### 4. Drivers And Driver Detail

- Account: `admin`.
- Page: `/drivers`, then `/drivers/:id`.
- Action: open driver list, search/filter if useful, open a driver detail.
- Expected result: profile, license, health, contract, and account sections are visible.
- Data/fallback: use an existing driver such as `DRV001` if available.
- Talking point: action buttons are hidden unless the user has driver permissions.

### 5. HR Workflow

- Account: `hr01`.
- Pages:
  - `/training/courses`
  - `/training/results`
  - `/training/evaluations`
  - `/leave-requests`
- Action:
  - Show training and evaluation modules.
  - Show Leave CRUD visibility.
  - Point out that Approve/Reject is hidden for HR.
- Expected result: HR sees management screens but not leave approval actions.
- Data/fallback: use existing rows or screenshots/evidence if QA records were cleaned up.
- Talking point: HR has `leave.manage` but not `leave.approve`.

### 6. MANAGER Workflow

- Account: `manager01`.
- Pages:
  - `/leave-requests`
  - `/violations`
- Action:
  - Show Leave Approve/Reject visibility on pending leave when available.
  - Show Violation Resolve visibility.
  - Show Create/Edit/Delete/Appeal are hidden where the manager lacks permission.
- Expected result: workflow actions are visible only for allowed status and role.
- Data/fallback:
  - Use screenshots `qa/final-regression/evidence/manager/manager-leave-action-visibility.png`.
  - Use screenshots `qa/final-regression/evidence/manager/manager-violation-action-visibility.png`.
- Talking point: manager permissions are workflow-oriented, not CRUD-oriented.

### 7. ACCOUNTANT Workflow

- Account: `accountant01`.
- Pages:
  - `/attendance`
  - `/payroll/periods`
  - `/payroll/periods/:periodId`
  - `/payrolls/:payrollId`
  - `/reports`
- Action:
  - Show Attendance page.
  - Open Payroll Periods and Summary.
  - Open Payroll Detail and explain approve/reject/mark-paid conditions.
  - Show Attendance/Payroll reports and export buttons.
- Expected result: accounting modules and report exports are available.
- Data/fallback:
  - Payroll regression QA period ID `5` / `05/2027` can be referenced as evidence.
  - Payroll IDs `11-17` were retained as QA evidence.
- Talking point: payroll workflow was regression-tested end to end with generate, approve, reject, paid, and close.

### 8. Reports Export

- Account: `accountant01` or `admin`.
- Page: `/reports`.
- Action:
  - Generate Attendance or Payroll report.
  - Click Export Excel.
  - Click Export PDF.
- Expected result: exports download according to current filters.
- Data/fallback: if opening files is slow, show API smoke evidence and explain export limits.
- Talking point: exports require `report.export` plus the domain view permission.

### 9. DRIVER Portal

- Account: `driver01`.
- Page: `/driver-portal`.
- Action:
  - Login as driver and confirm redirect.
  - Inspect sidebar: only My Portal.
  - Show profile/license.
  - Open Attendance, Payroll, Leave Requests, Training Results, and Violations tabs.
  - Open Create Leave Request modal without submitting unless safe QA dates are prepared.
- Expected result: only personal data appears; payroll shows approved/paid only.
- Data/fallback:
  - Use existing driver portal evidence under `qa/final-regression/evidence/driver/`.
- Talking point: DRIVER has no global permissions; `/api/me/*` resolves ownership on the backend.

### 10. DRIVER Forbidden Global Route

- Account: `driver01`.
- Page: `/dashboard`, `/attendance`, or `/reports`.
- Action: enter a global route directly.
- Expected result: Forbidden page or blocked route.
- Data/fallback: `qa/final-regression/evidence/driver/driver-forbidden-dashboard.png`.
- Talking point: frontend route protection and backend API guards both protect global data.

### 11. EN/VI Switch

- Account: any.
- Page: login or any authenticated page.
- Action: toggle English/Vietnamese.
- Expected result: menu, shell, page labels, status labels, and formatting update.
- Data/fallback: refresh the page to show language persistence.
- Talking point: language is stored in localStorage and formatting is locale-aware.

### 12. Conclusion

- Account: none.
- Page: project report or final regression summary.
- Action: summarize final state.
- Expected result: reviewer sees implemented scope and limitations clearly.
- Talking points:
  - Final regression: 98 total, 78 PASS, 0 FAIL, 0 BLOCKED, 20 NOT RUN.
  - Safe API smoke: 29/29 PASS.
  - Defects: 0.
  - Backend and frontend builds passed.
  - Known limitations are documented.

## Demo Do/Don't

Do:

- Use read-only screens when possible.
- Use prepared QA evidence for workflow mutation examples.
- Explain permission differences clearly.
- Keep the demo inside the active NestJS + React application.

Don't:

- Run payroll generate again.
- Run direct SQL mutation.
- Create new production-like records.
- Show tokens, `.env`, secrets, or database passwords.
- Claim all tests passed; 20 regression tests are still NOT RUN.

## Limitations To Mention

- 20 regression tests remain NOT RUN.
- Frontend build has a non-blocking Vite chunk-size warning.
- PDF Unicode output may require bundled fonts in deployment.
- Driver Portal is basic self-service.
- Driver leave edit/cancel, payslip PDF, violation appeal, profile update request, and notifications are future work.
- Automated frontend/E2E coverage is limited.
