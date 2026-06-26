# Manual UI Execution Guide - Phase 6.8.2b

Purpose: run safe manual UI regression by role and record evidence without changing business data.

Rules for this pass:

- Do not run migrations or seed scripts.
- Do not run mutation business flows.
- Do not Create/Edit/Delete records.
- Do not Approve/Reject.
- Do not Generate Payroll.
- Do not Close Period.
- Do not Mark Paid.
- Do not Resolve/Appeal.
- Do not Create Leave.
- Capture screenshots or notes as evidence.
- Mark PASS only when the step was actually checked.
- Mark BLOCKED when the expected record/state is missing.
- Keep NOT RUN in `FINAL_TEST_RESULTS.md` for anything not checked.

Suggested evidence folders:

- `qa/final-regression/evidence/driver/`
- `qa/final-regression/evidence/hr/`
- `qa/final-regression/evidence/manager/`
- `qa/final-regression/evidence/accountant/`
- `qa/final-regression/evidence/admin/`
- `qa/final-regression/evidence/i18n/`
- `qa/final-regression/evidence/responsive/`

## A. DRIVER - `driver01`

Account: `driver01 / Admin123`

| Step | Related Test ID | URL/Page | Action | Expected Result | Evidence | PASS | FAIL | BLOCKED |
| ---: | --- | --- | --- | --- | --- | :--: | :--: | :--: |
| 1 | PORTAL-01, RBAC-DRV-01 | `/login` | Login as `driver01` | Redirects to `/driver-portal` | Screenshot: driver redirect | [ ] | [ ] | [ ] |
| 2 | PORTAL-01, RBAC-DRV-01 | `/driver-portal` | Inspect sidebar | Only My Portal is visible; no global Dashboard/Reports/Drivers/Attendance/Payroll/Training/Evaluations/Leave/Violations modules | Screenshot: DRIVER sidebar | [ ] | [ ] | [ ] |
| 3 | PORTAL-02, SEC-06 | Driver Portal profile | Inspect profile card | Linked driver profile is shown; citizen ID is masked; no password fields visible | Screenshot: profile | [ ] | [ ] | [ ] |
| 4 | PORTAL-02 | Driver Portal profile | Inspect license area | License information is shown when available | Screenshot: license | [ ] | [ ] | [ ] |
| 5 | PORTAL-03 | Attendance tab | Open tab and optionally filter/paginate | Personal attendance tab loads without error | Screenshot: attendance tab | [ ] | [ ] | [ ] |
| 6 | PORTAL-04, SEC-07 | Payroll tab | Open tab | Payroll rows load; draft/pending/rejected rows are not visible | Screenshot: payroll tab | [ ] | [ ] | [ ] |
| 7 | PORTAL-05 | Leave Requests tab | Open tab and optionally filter/paginate | Own leave requests load without error | Screenshot: leave tab | [ ] | [ ] | [ ] |
| 8 | PORTAL-08 | Training Results tab | Open tab and optionally filter/paginate | Own training results load without error | Screenshot: training tab | [ ] | [ ] | [ ] |
| 9 | PORTAL-09 | Violations tab | Open tab and optionally filter/paginate | Own violations load read-only without error | Screenshot: violations tab | [ ] | [ ] | [ ] |
| 10 | PORTAL-03, PORTAL-04, PORTAL-05, PORTAL-08, PORTAL-09 | Driver Portal | Click Refresh | Current tab/profile refreshes without changing data | Screenshot or note | [ ] | [ ] | [ ] |
| 11 | RBAC-DRV-02, PORTAL-10, DASH-03 | `/dashboard` | Navigate directly | Forbidden or safe redirect; global page is not mounted | Screenshot: forbidden dashboard | [ ] | [ ] | [ ] |
| 12 | RBAC-DRV-02, PORTAL-10 | `/reports` | Navigate directly | Forbidden or safe redirect; Reports is not mounted | Screenshot | [ ] | [ ] | [ ] |
| 13 | RBAC-DRV-02, PORTAL-10 | `/drivers` | Navigate directly | Forbidden or safe redirect; Drivers is not mounted | Screenshot | [ ] | [ ] | [ ] |
| 14 | RBAC-DRV-02, PORTAL-10 | `/attendance` | Navigate directly | Forbidden or safe redirect; Attendance is not mounted | Screenshot | [ ] | [ ] | [ ] |
| 15 | RBAC-DRV-02, PORTAL-10 | `/payroll/periods` | Navigate directly | Forbidden or safe redirect; Payroll is not mounted | Screenshot | [ ] | [ ] | [ ] |
| 16 | RBAC-DRV-02, PORTAL-10 | `/leave-requests` | Navigate directly | Forbidden or safe redirect; global Leave page is not mounted | Screenshot | [ ] | [ ] | [ ] |
| 17 | RBAC-DRV-02, PORTAL-10 | `/violations` | Navigate directly | Forbidden or safe redirect; global Violations page is not mounted | Screenshot | [ ] | [ ] | [ ] |

Data-dependent DRIVER checks that may be BLOCKED:

- License display if no license exists.
- Payroll approved/paid visibility if no visible payroll exists.
- Training and violation tabs if no rows exist.

Do not create leave in this pass.

## B. HR - `hr01`

Account: `hr01 / Admin123`

| Step | Related Test ID | URL/Page | Action | Expected Result | Evidence | PASS | FAIL | BLOCKED |
| ---: | --- | --- | --- | --- | --- | :--: | :--: | :--: |
| 1 | RBAC-HR-01 | `/login` | Login as `hr01` | Login succeeds and app opens an allowed page | Screenshot | [ ] | [ ] | [ ] |
| 2 | RBAC-HR-01 | Main layout | Inspect sidebar | Dashboard, Reports, Drivers, Training Courses, Training Results, Driver Evaluations, Leave Requests are visible as permitted | Screenshot: HR sidebar | [ ] | [ ] | [ ] |
| 3 | RBAC-HR-01 | Main layout | Inspect sidebar | Attendance, Payroll, and Violations are hidden when not granted | Screenshot: HR sidebar | [ ] | [ ] | [ ] |
| 4 | DASH-01 | `/dashboard` | Open page | Dashboard loads | Screenshot | [ ] | [ ] | [ ] |
| 5 | DRV-01 | `/drivers` | Open page, search/filter/paginate only | Drivers page loads and read operations work | Screenshot | [ ] | [ ] | [ ] |
| 6 | DRV-04 | Driver Detail | Open an existing driver detail | Driver detail sections load | Screenshot | [ ] | [ ] | [ ] |
| 7 | TRN-01 | `/training/courses` | Open page, filter/paginate only | Training Courses loads | Screenshot | [ ] | [ ] | [ ] |
| 8 | TRN-03 | `/training/results` | Open page, filter/paginate only | Training Results loads | Screenshot | [ ] | [ ] | [ ] |
| 9 | EVAL-01 | `/training/evaluations` | Open page, filter/paginate only | Driver Evaluations loads | Screenshot | [ ] | [ ] | [ ] |
| 10 | LEAVE-01, RBAC-HR-02 | `/leave-requests` | Open page | Leave page loads; Create/Edit/Delete are visible if allowed | Screenshot: HR leave actions | [ ] | [ ] | [ ] |
| 11 | RBAC-HR-02 | `/leave-requests` | Inspect pending leave row | Approve/Reject are hidden because HR lacks `leave.approve` | Screenshot | [ ] | [ ] | [ ] |
| 12 | REPORT-03, REPORT-10 | `/reports` | Inspect report options/export area | Only permitted report types are shown; export is hidden/blocked without `report.export` | Screenshot | [ ] | [ ] | [ ] |
| 13 | RBAC-HR-03 | `/payroll/periods` | Navigate directly | Forbidden page or blocked access | Screenshot: forbidden payroll | [ ] | [ ] | [ ] |
| 14 | RBAC-HR-04 | `/attendance` | Navigate directly | Forbidden page or blocked access | Screenshot | [ ] | [ ] | [ ] |
| 15 | RBAC-HR-01 | `/violations` | Navigate directly if hidden | Forbidden page or blocked access when not granted | Screenshot | [ ] | [ ] | [ ] |

Data-dependent HR checks that may be BLOCKED:

- Pending leave action visibility if no pending leave exists.
- Driver detail sections if no detail data exists.

Do not click Create/Edit/Delete.

## C. MANAGER - `manager01`

Account: `manager01 / Admin123`

| Step | Related Test ID | URL/Page | Action | Expected Result | Evidence | PASS | FAIL | BLOCKED |
| ---: | --- | --- | --- | --- | --- | :--: | :--: | :--: |
| 1 | RBAC-MGR-01 | `/login` | Login as `manager01` | Login succeeds and app opens an allowed page | Screenshot | [ ] | [ ] | [ ] |
| 2 | RBAC-MGR-01 | Main layout | Inspect sidebar | Dashboard, Reports, Drivers view, Evaluations, Leave Requests, and Violations are visible as permitted | Screenshot: Manager sidebar | [ ] | [ ] | [ ] |
| 3 | RBAC-MGR-01 | Main layout | Inspect sidebar | Attendance, Payroll, and Training are hidden when not granted | Screenshot | [ ] | [ ] | [ ] |
| 4 | DASH-01 | `/dashboard` | Open page | Dashboard loads | Screenshot | [ ] | [ ] | [ ] |
| 5 | DRV-01 | `/drivers` | Open page, read only | Drivers view loads without unauthorized actions | Screenshot | [ ] | [ ] | [ ] |
| 6 | EVAL-01 | `/training/evaluations` | Open page, filter/paginate only | Driver Evaluations loads as permitted | Screenshot | [ ] | [ ] | [ ] |
| 7 | LEAVE-01, RBAC-MGR-02 | `/leave-requests` | Open page | Leave page loads | Screenshot | [ ] | [ ] | [ ] |
| 8 | RBAC-MGR-02 | `/leave-requests` | Inspect pending leave row | Approve/Reject visible for pending rows; Create/Edit/Delete hidden if `leave.manage` is missing | Screenshot: Manager leave actions | [ ] | [ ] | [ ] |
| 9 | VIO-01, RBAC-MGR-02 | `/violations` | Open page | Violations page loads | Screenshot | [ ] | [ ] | [ ] |
| 10 | VIO-03, RBAC-MGR-02 | `/violations` | Inspect resolvable row | Resolve visible when valid; Create/Edit/Delete/Appeal hidden if `violation.manage` is missing | Screenshot: Manager violation actions | [ ] | [ ] | [ ] |
| 11 | REPORT-03, REPORT-10 | `/reports` | Inspect report options/export area | Only permitted report types are shown; export is hidden/blocked without `report.export` | Screenshot | [ ] | [ ] | [ ] |
| 12 | RBAC-MGR-03 | `/payroll/periods` | Navigate directly | Forbidden page or blocked access | Screenshot: forbidden payroll | [ ] | [ ] | [ ] |
| 13 | RBAC-MGR-04 | `/attendance` | Navigate directly | Forbidden page or blocked access | Screenshot | [ ] | [ ] | [ ] |

Data-dependent MANAGER checks that may be BLOCKED:

- Leave Approve/Reject visibility if no pending leave exists.
- Violation Resolve visibility if no valid open/resolvable violation exists.

Do not Approve/Reject or Resolve.

## D. ACCOUNTANT - `accountant01`

Account: `accountant01 / Admin123`

| Step | Related Test ID | URL/Page | Action | Expected Result | Evidence | PASS | FAIL | BLOCKED |
| ---: | --- | --- | --- | --- | --- | :--: | :--: | :--: |
| 1 | RBAC-ACC-01 | `/login` | Login as `accountant01` | Login succeeds and app opens an allowed page | Screenshot | [ ] | [ ] | [ ] |
| 2 | RBAC-ACC-01 | Main layout | Inspect sidebar | Dashboard, Reports, Attendance, and Payroll Periods are visible | Screenshot: Accountant sidebar | [ ] | [ ] | [ ] |
| 3 | RBAC-ACC-01 | Main layout | Inspect sidebar | Drivers management, Training, Evaluations, Leave Requests, and Violations are hidden when not granted | Screenshot | [ ] | [ ] | [ ] |
| 4 | ATT-01 | `/attendance` | Open page, filter/paginate only | Attendance loads and filters work | Screenshot | [ ] | [ ] | [ ] |
| 5 | ATT-02 | `/attendance` | Inspect action buttons only | Attendance actions follow `attendance.manage`; do not click mutations | Screenshot | [ ] | [ ] | [ ] |
| 6 | PAY-01 | `/payroll/periods` | Open page, filter/paginate only | Payroll Periods loads | Screenshot | [ ] | [ ] | [ ] |
| 7 | PAY-02 | `/payroll/periods` | Inspect open period actions only | Generate Payroll appears only by `payroll.calculate` and open-period condition; do not click | Screenshot | [ ] | [ ] | [ ] |
| 8 | PAY-02 | `/payroll/periods` | Inspect close/create/edit/delete actions only | Period actions follow `payroll.create` and `payroll.approve`; do not click | Screenshot | [ ] | [ ] | [ ] |
| 9 | PAY-03 | Payroll Summary | Open an existing period summary | Summary and records load | Screenshot | [ ] | [ ] | [ ] |
| 10 | PAY-04, PAY-05 | Payroll Detail | Open an existing payroll detail | Detail loads; Approve/Reject/Mark Paid visibility follows permissions and status | Screenshot | [ ] | [ ] | [ ] |
| 11 | REPORT-01, REPORT-02, RBAC-ACC-02 | `/reports` | Generate Attendance/Payroll report if safe | JSON report renders summary/table | Screenshot | [ ] | [ ] | [ ] |
| 12 | REPORT-05, REPORT-06, RBAC-ACC-02 | `/reports` | Inspect export buttons | Excel/PDF export buttons are visible due `report.export`; download is optional because API evidence exists | Screenshot | [ ] | [ ] | [ ] |
| 13 | RBAC-ACC-01 | A hidden HR module route | Navigate to one unavailable module, e.g. `/leave-requests` if hidden | Forbidden page or blocked access | Screenshot | [ ] | [ ] | [ ] |

Data-dependent ACCOUNTANT checks that may be BLOCKED:

- Payroll Summary/Detail if no period/payroll record exists.
- Status-specific payroll actions if no matching status exists.

Do not Generate Payroll, Close Period, Approve/Reject, or Mark Paid.

## E. ADMIN - `admin`

Account: `admin / Admin123`

| Step | Related Test ID | URL/Page | Action | Expected Result | Evidence | PASS | FAIL | BLOCKED |
| ---: | --- | --- | --- | --- | --- | :--: | :--: | :--: |
| 1 | RBAC-ADMIN-01 | `/login` | Login as `admin` | Login succeeds and app opens an allowed page | Screenshot | [ ] | [ ] | [ ] |
| 2 | RBAC-ADMIN-01 | Main layout | Inspect sidebar | All implemented main modules are visible | Screenshot: Admin sidebar | [ ] | [ ] | [ ] |
| 3 | DASH-01 | `/dashboard` | Open page | Dashboard loads | Screenshot | [ ] | [ ] | [ ] |
| 4 | DRV-01, RBAC-ADMIN-02 | `/drivers` | Open page; inspect action buttons only | Drivers loads and valid actions are visible | Screenshot | [ ] | [ ] | [ ] |
| 5 | DRV-03, DRV-04 | Driver Detail | Open an existing driver detail | Profile/account/license/health/contract sections load | Screenshot: Driver Detail | [ ] | [ ] | [ ] |
| 6 | ATT-01, RBAC-ADMIN-02 | `/attendance` | Open page; inspect actions only | Attendance loads and valid actions are visible | Screenshot | [ ] | [ ] | [ ] |
| 7 | PAY-01, RBAC-ADMIN-02 | `/payroll/periods` | Open page; inspect actions only | Payroll Periods loads and valid actions are visible by status | Screenshot | [ ] | [ ] | [ ] |
| 8 | PAY-03 | Payroll Summary | Open summary | Summary and records load | Screenshot | [ ] | [ ] | [ ] |
| 9 | PAY-04, PAY-05 | Payroll Detail | Open detail; inspect workflow actions only | Workflow actions are visible only for valid statuses | Screenshot: Payroll page | [ ] | [ ] | [ ] |
| 10 | VIO-01, RBAC-ADMIN-02 | `/violations` | Open page; inspect actions only | Violations loads and valid actions are visible | Screenshot | [ ] | [ ] | [ ] |
| 11 | TRN-01, TRN-03 | Training pages | Open courses and results | Training pages load | Screenshot | [ ] | [ ] | [ ] |
| 12 | EVAL-01 | `/training/evaluations` | Open page | Driver Evaluations loads | Screenshot | [ ] | [ ] | [ ] |
| 13 | LEAVE-01, LEAVE-03 | `/leave-requests` | Open page; inspect actions only | Leave page loads and valid actions are visible by status | Screenshot | [ ] | [ ] | [ ] |
| 14 | REPORT-01, REPORT-02, REPORT-05, REPORT-06 | `/reports` | Open page and inspect/generate safe report if desired | Reports loads; export actions available | Screenshot: Reports | [ ] | [ ] | [ ] |

Data-dependent ADMIN checks that may be BLOCKED:

- Driver Detail sections when no linked section records exist.
- Payroll status-specific actions if no matching status exists.
- Leave/Violation status-specific actions if no matching status exists.

Do not execute mutations in this pass.

## F. Authentication and UI State

| Step | Related Test ID | Account | URL/Page | Action | Expected Result | Evidence | PASS | FAIL | BLOCKED |
| ---: | --- | --- | --- | --- | --- | --- | :--: | :--: | :--: |
| 1 | AUTH-05 | Any | App shell | Logout | Token/user state clears and login page is shown | Screenshot | [ ] | [ ] | [ ] |
| 2 | AUTH-06 | Two roles | Login flow | Login role A, logout, login role B | Menu and action state follows role B only | Screenshots | [ ] | [ ] | [ ] |
| 3 | AUTH-03 | Any logged-in role | Current page | Refresh browser | App calls `/auth/me` and keeps correct role/menu | Screenshot or note | [ ] | [ ] | [ ] |
| 4 | AUTH-07 | Any | Optional safe session case | Observe expired/session error only if naturally available | Login/session state is safe | Screenshot or note | [ ] | [ ] | [ ] |

Do not manually damage tokens unless explicitly planned.

## G. i18n

| Step | Related Test ID | URL/Page | Action | Expected Result | Evidence | PASS | FAIL | BLOCKED |
| ---: | --- | --- | --- | --- | --- | :--: | :--: | :--: |
| 1 | I18N-01 | `/login` | Switch EN/VI | Login labels change | Screenshot | [ ] | [ ] | [ ] |
| 2 | I18N-02 | Any page | Refresh after selecting language | Language persists | Screenshot | [ ] | [ ] | [ ] |
| 3 | I18N-03 | Login/logout flow | Logout and login again | Language persists | Screenshot | [ ] | [ ] | [ ] |
| 4 | I18N-04 | Dashboard, Reports, Driver Portal, Drivers, Payroll Detail, Violations | Navigate major pages | Menu/page labels translate | Screenshots | [ ] | [ ] | [ ] |
| 5 | I18N-05 | Pages with statuses | Inspect status badges | Status labels translate | Screenshot | [ ] | [ ] | [ ] |
| 6 | I18N-06 | Pages with dates/numbers/VND | Inspect formatting | Date/number/currency formatting follows selected language | Screenshot | [ ] | [ ] | [ ] |
| 7 | I18N-07 | Major pages | Scan labels | No raw keys and no mojibake visible | Screenshots or notes | [ ] | [ ] | [ ] |

## H. Responsive

Use browser DevTools at 375px, 768px, and desktop widths.

| Step | Related Test ID | Width | URL/Page | Action | Expected Result | Evidence | PASS | FAIL | BLOCKED |
| ---: | --- | --- | --- | --- | --- | --- | :--: | :--: | :--: |
| 1 | UI-01 | Desktop | MainLayout/Dashboard | Inspect layout | Layout is stable | Screenshot | [ ] | [ ] | [ ] |
| 2 | UI-02 | 768px | MainLayout/representative page | Inspect sidebar/topbar/header | Sidebar, topbar, and header actions wrap correctly | Screenshot | [ ] | [ ] | [ ] |
| 3 | UI-03 | 375px | Dashboard/Driver Portal | Inspect main flow | Pages remain usable on mobile | Screenshot | [ ] | [ ] | [ ] |
| 4 | UI-04 | 375px/768px | Drivers, Driver Detail, Leave Requests, Payroll Detail, Violations | Inspect wide tables | Tables use intentional horizontal scroll | Screenshots | [ ] | [ ] | [ ] |
| 5 | UI-05 | 375px/768px | Any modal page | Open modal without submitting | Modal max height and internal scroll work | Screenshot | [ ] | [ ] | [ ] |
| 6 | UI-06 | 375px | Driver Portal | Inspect tabs | Tabs scroll horizontally | Screenshot | [ ] | [ ] | [ ] |
| 7 | UI-07 | 375px/768px | Reports | Inspect action/export panel | Buttons wrap without overflow | Screenshot | [ ] | [ ] | [ ] |

## Recording Results After Execution

When the user provides manual UI results:

1. Update only the executed rows in `qa/final-regression/FINAL_TEST_RESULTS.md`.
2. Use the date of execution and tester `Manual UI regression`.
3. Set status to PASS, FAIL, or BLOCKED based on actual observation.
4. Keep NOT RUN for anything not checked.
5. Add evidence path or screenshot filename.
6. Do not infer PASS from unrelated API smoke checks.
7. Do not record tokens or passwords in evidence.
