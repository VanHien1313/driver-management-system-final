# Final Regression Checklist - Phase 6.8.2

Use this checklist before acceptance and before opening Phase 7. Do not mark a test as PASS unless it was actually executed.

Legend:

- Priority: Critical / High / Medium
- Execution type: Build / API / UI / Database inspection
- Destructive or data-changing: Yes / No

## A. Environment

| Test ID | Priority | Role | Preconditions | Steps | Expected result | Execution type | Destructive or data-changing | Evidence required |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ENV-01 | Critical | N/A | Repository checked out | Run dependency install/check for backend if needed | Backend dependencies are available | Build | No | Terminal output |
| ENV-02 | Critical | N/A | Backend dependencies available | Run `npm run build` in `backend-node` | Backend build passes | Build | No | Terminal output |
| ENV-03 | Critical | N/A | Backend build/environment ready | Start backend with configured env | Backend starts on configured port, API responds | Build | No | Terminal output / health URL |
| ENV-04 | Critical | N/A | Repository checked out | Run dependency install/check for frontend if needed | Frontend dependencies are available | Build | No | Terminal output |
| ENV-05 | Critical | N/A | Frontend dependencies available | Run `npm run build` in `frontend` | Frontend build passes | Build | No | Terminal output |
| ENV-06 | High | N/A | Frontend env configured | Start frontend dev server | Frontend starts and opens login page | UI | No | Screenshot |
| ENV-07 | Critical | N/A | SQL Server available | Verify backend can query database | Database connection works | API | No | API response / logs |
| ENV-08 | Critical | N/A | Database connected | Verify seed/demo accounts exist | `admin`, `hr01`, `manager01`, `accountant01`, `driver01` are available | API / Database inspection | No | API response / query result |

## B. Authentication

| Test ID | Priority | Role | Preconditions | Steps | Expected result | Execution type | Destructive or data-changing | Evidence required |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AUTH-01 | Critical | All roles | Backend running | Login with valid credentials for all five roles | Login succeeds, token and user permissions are returned | API / UI | No | API output / screenshot |
| AUTH-02 | High | Any | Login page/API available | Login with wrong password | Login fails safely, no token stored | API / UI | No | Error response / screenshot |
| AUTH-03 | Critical | All roles | Valid token | Call `GET /api/auth/me` | Current user and permissions are returned | API | No | API output |
| AUTH-04 | Critical | Anonymous | No token | Call protected endpoint `/api/auth/me` | Returns `401` | API | No | API output |
| AUTH-05 | High | Any | Logged in | Click Logout or call logout flow | Token/user state cleared and login page shown | UI | No | Screenshot |
| AUTH-06 | High | Any two roles | Logged out between sessions | Login role A, logout, login role B | UI/menu/action state follows role B only | UI | No | Screenshots |
| AUTH-07 | Medium | Any | Expired token available or short-lived token configured | Access app/API with expired token | Session expires and redirects/shows login state | API / UI | No | Screenshot / API output |

## C. RBAC

| Test ID | Priority | Role | Preconditions | Steps | Expected result | Execution type | Destructive or data-changing | Evidence required |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| RBAC-ADMIN-01 | Critical | ADMIN | Login as admin | Inspect sidebar and direct routes | All implemented modules are accessible | UI | No | Screenshots |
| RBAC-ADMIN-02 | Critical | ADMIN | Login as admin | Inspect action buttons across representative pages | Valid create/edit/delete/workflow/export actions are visible | UI | No | Screenshots |
| RBAC-HR-01 | Critical | HR | Login as hr01 | Inspect menu | Drivers, Training, Evaluations, Leave, Dashboard, Reports as permitted; no Payroll/Attendance/Violations if not granted | UI | No | Screenshot |
| RBAC-HR-02 | Critical | HR | Pending leave exists | Open Leave Requests | CRUD visible as permitted; Approve/Reject hidden | UI | No | Screenshot |
| RBAC-HR-03 | High | HR | Login as hr01 | Direct URL `/payroll/periods` | Forbidden page or blocked access | UI | No | Screenshot |
| RBAC-MGR-01 | Critical | MANAGER | Login as manager01 | Inspect menu | Dashboard, Reports, Drivers view, Evaluations, Leave, Violations as permitted | UI | No | Screenshot |
| RBAC-MGR-02 | Critical | MANAGER | Pending leave and open violation exist | Inspect Leave and Violations actions | Leave Approve/Reject and Violation Resolve visible; CRUD/Appeal hidden | UI | No | Screenshot |
| RBAC-MGR-03 | High | MANAGER | Login as manager01 | Direct URL `/payroll/periods` | Forbidden page or blocked access | UI | No | Screenshot |
| RBAC-ACC-01 | Critical | ACCOUNTANT | Login as accountant01 | Inspect menu | Dashboard, Reports, Attendance, Payroll visible; HR modules hidden if not granted | UI | No | Screenshot |
| RBAC-ACC-02 | Critical | ACCOUNTANT | Login as accountant01 | Inspect Reports | Attendance/Payroll report types and export buttons available | UI | No | Screenshot |
| RBAC-DRV-01 | Critical | DRIVER | Login as driver01 | Inspect route and sidebar | Redirects to `/driver-portal`; only My Portal shown | UI | No | Screenshot |
| RBAC-DRV-02 | Critical | DRIVER | Login as driver01 | Direct `/dashboard`, `/drivers`, `/attendance`, `/reports` | Forbidden page | UI | No | Screenshots |
| RBAC-API-01 | Critical | DRIVER | Driver token | Call global module APIs | Forbidden APIs return `403` | API | No | API output |

## D. Core Modules

| Test ID | Priority | Role | Preconditions | Steps | Expected result | Execution type | Destructive or data-changing | Evidence required |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DRV-01 | High | ADMIN/HR | Driver data exists | Open Drivers, search/filter/paginate | Page loads and filters work | UI | No | Screenshot |
| DRV-02 | High | ADMIN/HR | Disposable driver data confirmed | Create/Edit/Delete driver | CRUD works according to permissions | UI | Yes | Screenshot / record ID |
| DRV-03 | High | ADMIN | Driver and user data exist | Open Driver Detail, link/unlink account | Account link flow works and is permission-gated | UI | Yes | Screenshot |
| DRV-04 | High | ADMIN/HR | Driver detail data exists | Manage licenses, health records, contracts | Sections load; CRUD works when permitted | UI | Yes | Screenshot |
| ATT-01 | High | ACCOUNTANT | Attendance data exists | Open Attendance, filter/paginate | Page loads and filters work | UI | No | Screenshot |
| ATT-02 | High | ACCOUNTANT | Disposable attendance data confirmed | Create/Edit/Delete attendance | CRUD works according to `attendance.manage` | UI | Yes | Screenshot |
| PAY-01 | Critical | ACCOUNTANT/ADMIN | Payroll periods exist | Open Payroll Periods, filter/paginate | Period list loads | UI | No | Screenshot |
| PAY-02 | Critical | ACCOUNTANT/ADMIN | Open payroll period confirmed | Generate payroll | Payroll generation succeeds | UI | Yes | Screenshot / record ID |
| PAY-03 | Critical | ACCOUNTANT/ADMIN | Payroll summary data exists | Open Payroll Summary | Summary and records load | UI | No | Screenshot |
| PAY-04 | Critical | ACCOUNTANT/ADMIN | Draft/pending payroll confirmed | Approve/Reject payroll | Status workflow works | UI | Yes | Screenshot |
| PAY-05 | Critical | ACCOUNTANT/ADMIN | Approved payroll confirmed | Mark Paid | Status changes to paid | UI | Yes | Screenshot |
| VIO-01 | High | ADMIN/MANAGER | Violations exist | Open Violations, filter/paginate | Page loads and filters work | UI | No | Screenshot |
| VIO-02 | High | ADMIN | Disposable violation confirmed | Create/Edit/Delete/Appeal violation | Manage actions work | UI | Yes | Screenshot |
| VIO-03 | High | MANAGER | Resolvable violation confirmed | Resolve violation | Resolve works without CRUD/Appeal access | UI | Yes | Screenshot |
| TRN-01 | High | HR/ADMIN | Course data exists | Open Training Courses, filter/paginate | Page loads and filters work | UI | No | Screenshot |
| TRN-02 | High | HR/ADMIN | Disposable course confirmed | Create/Edit/Delete course | CRUD works according to `training.manage` | UI | Yes | Screenshot |
| TRN-03 | High | HR/ADMIN | Training result data exists | Open Training Results, filter/paginate | Page loads and filters work | UI | No | Screenshot |
| TRN-04 | High | HR/ADMIN | Disposable result confirmed | Create/Edit/Delete result | CRUD works according to `training.manage` | UI | Yes | Screenshot |
| EVAL-01 | High | HR/MANAGER/ADMIN | Evaluation data exists | Open Driver Evaluations, filter/paginate | Page loads and filters work | UI | No | Screenshot |
| EVAL-02 | High | HR/MANAGER/ADMIN | Disposable evaluation confirmed | Create/Edit/Delete evaluation | CRUD works according to `evaluation.manage` | UI | Yes | Screenshot |
| LEAVE-01 | High | HR/ADMIN | Leave data exists | Open Leave Requests, filter/paginate | Page loads and filters work | UI | No | Screenshot |
| LEAVE-02 | High | HR/ADMIN | Disposable pending leave confirmed | Create/Edit/Delete leave | CRUD works according to `leave.manage` | UI | Yes | Screenshot |
| LEAVE-03 | Critical | MANAGER/ADMIN | Pending leave confirmed | Approve/Reject leave | Workflow works according to `leave.approve` | UI | Yes | Screenshot |

## E. Dashboard

| Test ID | Priority | Role | Preconditions | Steps | Expected result | Execution type | Destructive or data-changing | Evidence required |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DASH-01 | High | ADMIN/HR/MANAGER/ACCOUNTANT | `dashboard.view` role | Open Dashboard | Summary loads | UI / API | No | Screenshot |
| DASH-02 | High | ADMIN/HR/MANAGER/ACCOUNTANT | Dashboard open | Change year/month and Refresh | Summary refreshes for selected period | UI | No | Screenshot |
| DASH-03 | Medium | Any role without dashboard.view | Login role without permission if available | Direct `/dashboard` | Forbidden | UI / API | No | Screenshot |
| DASH-04 | Medium | ADMIN | Period with no data | Refresh dashboard | Numeric metrics show `0`, not `-` | UI | No | Screenshot |

## F. Reports

| Test ID | Priority | Role | Preconditions | Steps | Expected result | Execution type | Destructive or data-changing | Evidence required |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REPORT-01 | Critical | ACCOUNTANT/ADMIN | Report data exists | Generate Attendance report | JSON report renders summary/table | UI / API | No | Screenshot / API output |
| REPORT-02 | Critical | ACCOUNTANT/ADMIN | Report data exists | Generate Payroll report | JSON report renders summary/table | UI / API | No | Screenshot / API output |
| REPORT-03 | High | HR/MANAGER | Login role | Inspect report type options | Only permitted report types shown | UI | No | Screenshot |
| REPORT-04 | High | ACCOUNTANT/ADMIN | Generated or filtered report | Pagination Previous/Next | Pages change correctly | UI | No | Screenshot |
| REPORT-05 | Critical | ACCOUNTANT/ADMIN | Export permission | Export Excel | `.xlsx` downloads and opens | UI / API | No | File |
| REPORT-06 | Critical | ACCOUNTANT/ADMIN | Export permission | Export PDF | `.pdf` downloads and opens | UI / API | No | File |
| REPORT-07 | High | ACCOUNTANT/ADMIN | Filters set, no generated table required | Export before Generate | Export works using current filters | UI | No | File / screenshot |
| REPORT-08 | High | Any report role | Invalid date range | Generate report | Shows validation error | UI / API | No | Screenshot / API output |
| REPORT-09 | Medium | ACCOUNTANT/ADMIN | Export too-large or forced error condition available | Trigger export Blob JSON error | Toast/error message parsed safely | UI / API | No | Screenshot |
| REPORT-10 | Critical | HR/MANAGER without report.export | Login role | Inspect/call export | Export hidden or `403` | UI / API | No | Screenshot / API output |

## G. Driver Portal

| Test ID | Priority | Role | Preconditions | Steps | Expected result | Execution type | Destructive or data-changing | Evidence required |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PORTAL-01 | Critical | DRIVER | driver01 linked to driver | Login driver01 | Redirects to `/driver-portal` | UI | No | Screenshot |
| PORTAL-02 | Critical | DRIVER | Linked driver has profile/license | Open profile | Personal profile/license shown, sensitive auth fields absent | UI / API | No | Screenshot / API output |
| PORTAL-03 | High | DRIVER | Personal attendance exists | Open Attendance tab | Only own attendance rows shown | UI / API | No | Screenshot |
| PORTAL-04 | High | DRIVER | Approved/paid payroll exists | Open Payroll tab | Only approved/paid payroll rows shown | UI / API | No | Screenshot / API output |
| PORTAL-05 | High | DRIVER | Personal leave data exists | Open Leave tab | Own leave requests shown | UI / API | No | Screenshot |
| PORTAL-06 | High | DRIVER | Safe date range confirmed | Create self-service leave | Pending leave created for current driver; no `driver_id` required | UI / API | Yes | Screenshot / API output |
| PORTAL-07 | High | DRIVER | Overlapping leave exists | Create overlapping leave | Friendly overlap error shown | UI / API | Yes | Screenshot |
| PORTAL-08 | High | DRIVER | Personal training results exist | Open Training Results tab | Own training rows shown | UI / API | No | Screenshot |
| PORTAL-09 | High | DRIVER | Personal violations exist | Open Violations tab | Own violation rows shown read-only | UI / API | No | Screenshot |
| PORTAL-10 | Critical | DRIVER | Login driver01 | Direct global routes/APIs | UI Forbidden and API `403` | UI / API | No | Screenshot / API output |

## H. i18n

| Test ID | Priority | Role | Preconditions | Steps | Expected result | Execution type | Destructive or data-changing | Evidence required |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| I18N-01 | High | Any | Login page | Switch EN/VI | Login labels change | UI | No | Screenshot |
| I18N-02 | High | Any | Language selected | Refresh page | Language persists | UI | No | Screenshot |
| I18N-03 | High | Any | Language selected | Logout/login | Language persists | UI | No | Screenshot |
| I18N-04 | High | Any | App open | Navigate major pages | Menu/page labels translated | UI | No | Screenshots |
| I18N-05 | Medium | Any | Data with statuses exists | Inspect badges/statuses | Status labels translated | UI | No | Screenshot |
| I18N-06 | Medium | Any | Numeric/date/currency data exists | Inspect dates/numbers/VND | Formatting follows language | UI | No | Screenshot |
| I18N-07 | High | Any | App open | Scan major pages | No raw keys or mojibake visible | UI | No | Screenshots |

## I. Responsive

| Test ID | Priority | Role | Preconditions | Steps | Expected result | Execution type | Destructive or data-changing | Evidence required |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UI-01 | High | ADMIN | Browser DevTools | Test desktop | Layout stable | UI | No | Screenshot |
| UI-02 | High | ADMIN | Browser DevTools | Test 768px | Sidebar/topbar/header actions wrap correctly | UI | No | Screenshot |
| UI-03 | High | ADMIN/DRIVER | Browser DevTools | Test 375px | Pages usable on mobile | UI | No | Screenshot |
| UI-04 | High | Any | Wide table page | Inspect table | Horizontal scroll appears intentionally | UI | No | Screenshot |
| UI-05 | High | Any | Open modal | Inspect modal on 375px/768px | Modal max height and internal scroll work | UI | No | Screenshot |
| UI-06 | Medium | DRIVER | Driver Portal open | Inspect tabs on mobile | Tabs scroll horizontally | UI | No | Screenshot |
| UI-07 | Medium | ACCOUNTANT | Reports open | Inspect action/export panel | Buttons wrap without overflow | UI | No | Screenshot |

## J. Security

| Test ID | Priority | Role | Preconditions | Steps | Expected result | Execution type | Destructive or data-changing | Evidence required |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SEC-01 | Critical | DRIVER | Login driver01 | Inspect `/auth/me` permissions | No global permissions returned | API | No | API output |
| SEC-02 | Critical | DRIVER | Login driver01 | Call `/api/me/*` | Data scoped to linked driver | API | No | API output |
| SEC-03 | Critical | DRIVER | Safe date range confirmed | POST self-service leave with `driver_id=999` | Backend ignores client `driver_id` and uses current driver | API | Yes | API output |
| SEC-04 | Critical | DRIVER | Login driver01 | Call global module APIs | `403` | API | No | API output |
| SEC-05 | Critical | Anonymous | No token | Call protected APIs | `401` | API | No | API output |
| SEC-06 | Critical | DRIVER | Login driver01 | GET `/api/me/profile` | No `password_hash`/`password_salt`; citizen ID masked | API | No | API output |
| SEC-07 | Critical | DRIVER | Payroll data includes mixed statuses | GET `/api/me/payrolls` | Only `approved`/`paid` records returned | API | No | API output |
