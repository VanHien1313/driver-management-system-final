# Final Test Results - Phase 6.8.2

Allowed statuses:

- NOT RUN
- PASS
- FAIL
- BLOCKED
- NOT APPLICABLE

## Summary

| Category | Total | Pass | Fail | Blocked | Not Run |
| -------- | ----: | ---: | ---: | ------: | ------: |
| Environment | 8 | 5 | 0 | 0 | 3 |
| Authentication | 7 | 3 | 0 | 0 | 4 |
| RBAC | 15 | 15 | 0 | 0 | 0 |
| Core Modules | 23 | 21 | 0 | 0 | 2 |
| Dashboard | 4 | 2 | 0 | 0 | 2 |
| Reports | 10 | 6 | 0 | 0 | 4 |
| Driver Portal | 10 | 8 | 0 | 0 | 2 |
| i18n | 7 | 7 | 0 | 0 | 0 |
| Responsive | 7 | 7 | 0 | 0 | 0 |
| Security | 7 | 4 | 0 | 0 | 3 |
| **Total** | **98** | **78** | **0** | **0** | **20** |

## Execution Summary

- Date: 2026-06-17
- Tester: Manual PowerShell regression
- Backend health: HTTP 200
- Database connected: true
- Safe API smoke tests: 29/29 PASS
- Low-risk CRUD mutation tests: 5/5 PASS after supplemental TRN-02 unblock
- Leave/Violation workflow mutation tests: 6/6 PASS
- Payroll regression coverage: PAY-02/PAY-03/PAY-04/PAY-05 PASS; QA period ID 5 retained as evidence
- Payroll harness note: initial PowerShell harness read the payroll list response incorrectly after Generate, stopped safely, did not call Generate a second time, then continued using read-only SELECT/API summary to identify QA payroll IDs 11-17. This is not recorded as a system defect.
- Supplemental unblock regression: RBAC-MGR-02 PASS; TRN-02 PASS
- Mutation outside approved scope: 0
- Defects found in safe API smoke round: 0
- Frontend UI manual regression: Manager action visibility re-tested with real screenshots; 0 FAIL, 0 BLOCKED
- Evidence: `qa/final-regression/results/api-smoke-results.csv`

## Results

| Test ID | Date | Tester | Actual result | Status | Evidence | Defect ID | Notes |
| ------- | ---- | ------ | ------------- | ------ | -------- | --------- | ----- |
| ENV-01 |  |  |  | NOT RUN |  |  |  |
| ENV-02 | 2026-06-17 | Codex | `npm run build` in `backend-node` passed. | PASS | Terminal output |  |  |
| ENV-03 | 2026-06-17 | Manual PowerShell regression | Backend health endpoint returned HTTP 200. | PASS | `qa/final-regression/results/api-smoke-results.csv` |  | Backend health manually confirmed before smoke run. |
| ENV-04 |  |  |  | NOT RUN |  |  |  |
| ENV-05 | 2026-06-17 | Codex | `npm run build` in `frontend` passed; Vite chunk size warning only. | PASS | Terminal output |  |  |
| ENV-06 |  |  |  | NOT RUN |  |  |  |
| ENV-07 | 2026-06-17 | Manual PowerShell regression | Database connection reported `db.connected = true`. | PASS | `qa/final-regression/results/api-smoke-results.csv` |  | Database connectivity manually confirmed before smoke run. |
| ENV-08 | 2026-06-17 | Manual PowerShell regression | All demo accounts logged in with HTTP 200. | PASS | `qa/final-regression/results/api-smoke-results.csv` |  | Evidence: AUTH-LOGIN-admin, AUTH-LOGIN-hr01, AUTH-LOGIN-manager01, AUTH-LOGIN-accountant01, AUTH-LOGIN-driver01. |
| AUTH-01 | 2026-06-17 | Manual PowerShell regression | Valid login returned HTTP 200 for all five roles. | PASS | `qa/final-regression/results/api-smoke-results.csv` |  | Evidence: AUTH-LOGIN-admin, AUTH-LOGIN-hr01, AUTH-LOGIN-manager01, AUTH-LOGIN-accountant01, AUTH-LOGIN-driver01. |
| AUTH-02 |  |  |  | NOT RUN |  |  |  |
| AUTH-03 | 2026-06-17 | Manual PowerShell regression | `GET /api/auth/me` returned HTTP 200 for all five authenticated roles. | PASS | `qa/final-regression/results/api-smoke-results.csv` |  | Evidence: AUTH-ME-admin, AUTH-ME-hr01, AUTH-ME-manager01, AUTH-ME-accountant01, AUTH-ME-driver01. |
| AUTH-04 | 2026-06-17 | Manual PowerShell regression | `GET /api/auth/me` without token returned HTTP 401. | PASS | `qa/final-regression/results/api-smoke-results.csv` |  | Evidence: AUTH-NO-TOKEN. |
| AUTH-05 |  |  |  | NOT RUN |  |  |  |
| AUTH-06 |  |  |  | NOT RUN |  |  |  |
| AUTH-07 |  |  |  | NOT RUN |  |  |  |
| RBAC-ADMIN-01 | 2026-06-17 | Manual UI regression | ADMIN sidebar showed all implemented main modules and representative pages opened. | PASS | User-reported manual UI result |  | Admin steps 1-14 PASS. |
| RBAC-ADMIN-02 | 2026-06-17 | Manual UI regression | ADMIN valid action buttons were visible by page/status; mutation actions were not executed. | PASS | User-reported manual UI result |  | Admin steps 4, 6, 7, 9, 10, 13 PASS. |
| RBAC-HR-01 | 2026-06-17 | Manual UI regression | HR sidebar showed permitted modules and hid Attendance, Payroll, and Violations. | PASS | `qa/final-regression/evidence/hr/hr-sidebar.png` |  | HR steps 1-3 and 15 PASS. |
| RBAC-HR-02 | 2026-06-17 | Manual UI regression | HR Leave page showed CRUD visibility as permitted and hid Approve/Reject. | PASS | `qa/final-regression/evidence/hr/hr-leave-actions.png` |  | HR steps 10-11 PASS; no mutation executed. |
| RBAC-HR-03 | 2026-06-17 | Manual PowerShell regression / Manual UI regression | HR payroll periods API returned HTTP 403 and UI direct route was Forbidden. | PASS | `qa/final-regression/results/api-smoke-results.csv`; `qa/final-regression/evidence/hr/hr-payroll-forbidden.png` |  | Evidence: RBAC-HR-PAYROLL-FORBIDDEN; HR step 13 PASS. |
| RBAC-HR-04 | 2026-06-17 | Manual PowerShell regression / Manual UI regression | HR attendance API returned HTTP 403 and UI direct route was Forbidden. | PASS | `qa/final-regression/results/api-smoke-results.csv`; user-reported manual UI result |  | Evidence: RBAC-HR-ATT-FORBIDDEN; HR step 14 PASS. |
| RBAC-MGR-01 | 2026-06-17 | Manual UI regression | MANAGER sidebar/page access matched permitted modules. | PASS | User-reported manual UI result |  | Manager steps 1-8 PASS. |
| RBAC-MGR-02 | 2026-06-17 | Chrome headless UI regression | Manager Leave page showed Approve/Reject and hid Create/Edit/Delete for QA pending leave ID 22; Manager Violations page showed Resolve and hid Create/Edit/Delete/Appeal for QA violation ID 8. Both QA records were cleaned up by API and post-delete GET returned 404. | PASS | `qa/final-regression/evidence/manager/manager-leave-action-visibility.png`; `qa/final-regression/evidence/manager/manager-violation-action-visibility.png`; `qa/final-regression/evidence/manager/manager-reg617c-ui-results.md` |  | QA markers: `QA_LEAVE_UI_REG617C`, `QA_VIO_UI_REG617C`; mutation outside scope: 0. |
| RBAC-MGR-03 | 2026-06-17 | Manual PowerShell regression / Manual UI regression | MANAGER payroll periods API returned HTTP 403 and UI direct route was Forbidden. | PASS | `qa/final-regression/results/api-smoke-results.csv`; user-reported manual UI result |  | Evidence: RBAC-MGR-PAYROLL-FORBIDDEN; Manager step 12 PASS. |
| RBAC-MGR-04 | 2026-06-17 | Manual PowerShell regression / Manual UI regression | MANAGER attendance API returned HTTP 403 and UI direct route was Forbidden. | PASS | `qa/final-regression/results/api-smoke-results.csv`; user-reported manual UI result |  | Evidence: RBAC-MGR-ATT-FORBIDDEN; Manager step 13 PASS. |
| RBAC-ACC-01 | 2026-06-17 | Manual UI regression | ACCOUNTANT sidebar showed Dashboard, Reports, Attendance, Payroll and hid unrelated HR modules. | PASS | User-reported manual UI result |  | Accountant steps 1-3 and 13 PASS. |
| RBAC-ACC-02 | 2026-06-17 | Manual UI regression | ACCOUNTANT Reports showed Attendance/Payroll report access and export buttons. | PASS | User-reported manual UI result |  | Accountant steps 11-12 PASS. |
| RBAC-DRV-01 | 2026-06-17 | Manual UI regression | DRIVER redirected to Driver Portal and sidebar showed only My Portal. | PASS | `qa/final-regression/evidence/driver/driver-sidebar.png` |  | Driver steps 1-2 PASS. |
| RBAC-DRV-02 | 2026-06-17 | Manual UI regression | DRIVER direct global routes were Forbidden or safely blocked. | PASS | `qa/final-regression/evidence/driver/driver-forbidden-dashboard.png` |  | Driver steps 11-17 PASS. |
| RBAC-API-01 | 2026-06-17 | Manual PowerShell regression / Manual UI regression | DRIVER global module APIs returned HTTP 403; UI direct routes were Forbidden or safely blocked. | PASS | `qa/final-regression/results/api-smoke-results.csv`; `qa/final-regression/evidence/driver/driver-forbidden-dashboard.png` |  | Evidence: SEC-DRV-GLOBAL-ATT, SEC-DRV-GLOBAL-PAY, SEC-DRV-GLOBAL-REPORT, SEC-DRV-GLOBAL-DASH; Driver steps 11-17 PASS. |
| DRV-01 | 2026-06-17 | Manual UI regression | Drivers page loaded and read-only search/filter/pagination checks passed for permitted roles. | PASS | User-reported manual UI result |  | HR step 5, Manager step 5, Admin step 4 PASS. |
| DRV-02 | 2026-06-17 | Controlled low-risk CRUD regression | ADMIN created QA driver ID 10, verified it, updated it, then deleted it; SELECT cleanup confirmed `is_deleted=1`. | PASS | `qa/final-regression/evidence/mutations/drivers/` |  | QA record: `QA_DRV_REG617A`; mutation outside scope: 0. |
| DRV-03 |  |  |  | NOT RUN |  |  |  |
| DRV-04 |  |  |  | NOT RUN |  |  |  |
| ATT-01 | 2026-06-17 | Manual UI regression | Attendance page loaded and safe filter/pagination checks passed. | PASS | User-reported manual UI result |  | Accountant step 4 and Admin step 6 PASS. |
| ATT-02 | 2026-06-17 | Controlled low-risk CRUD regression | ADMIN created attendance ID 6 for QA driver ID 10, verified it, updated it, then deleted it; SELECT cleanup confirmed `is_deleted=1`. | PASS | `qa/final-regression/evidence/mutations/attendance/` |  | QA date: `2026-12-17`; mutation outside scope: 0. |
| PAY-01 | 2026-06-17 | Manual UI regression | Payroll Periods page loaded and safe filter/pagination/action-visibility checks passed. | PASS | User-reported manual UI result |  | Accountant steps 6-8 and Admin step 7 PASS; no workflow mutation executed. |
| PAY-02 | 2026-06-17 | Controlled Payroll workflow regression | Created QA period ID 5 for 05/2027, generated payroll exactly once, verified 7 generated draft payroll rows, transitioned remaining draft rows for close prerequisite, then closed the period. Final period status `closed`. | PASS | `qa/final-regression/evidence/mutations/payroll/payroll-reg617d-period-created.md`; `qa/final-regression/evidence/mutations/payroll/payroll-reg617d-generated.md`; `qa/final-regression/evidence/mutations/payroll/payroll-reg617d-period-closed.md`; `qa/final-regression/evidence/mutations/payroll/payroll-reg617d-retention-summary.md` |  | QA suffix `REG617D`; period ID 5; generated payroll IDs 11-17; status counts before close `approved=5`, `paid=1`, `rejected=1`; mutation outside scope: 0. |
| PAY-03 | 2026-06-17 | Manual UI regression / Controlled Payroll workflow regression | Payroll Summary page loaded; API summary for QA period ID 5 returned 7 rows after generate and before close. | PASS | User-reported manual UI result; `qa/final-regression/evidence/mutations/payroll/payroll-reg617d-generated.md`; `qa/final-regression/evidence/mutations/payroll/payroll-reg617d-period-closed.md` |  | Accountant step 9 and Admin step 8 PASS; QA summary verified during payroll workflow. |
| PAY-04 | 2026-06-17 | Controlled Payroll workflow regression | Payroll ID 11 changed `draft` -> `approved`; payroll ID 12 changed `draft` -> `rejected`; audit rows were returned for both records. | PASS | `qa/final-regression/evidence/mutations/payroll/payroll-reg617d-approved.md`; `qa/final-regression/evidence/mutations/payroll/payroll-reg617d-rejected.md` |  | Separate payroll records used; no payroll ID reused for opposing workflows. |
| PAY-05 | 2026-06-17 | Controlled Payroll workflow regression | Payroll ID 13 changed `draft` -> `approved` -> `paid`; requested paid date `2027-06-05`; `paid_at` and audit were verified. | PASS | `qa/final-regression/evidence/mutations/payroll/payroll-reg617d-paid.md` |  | Dedicated payroll record used for mark-paid workflow. |
| VIO-01 | 2026-06-17 | Manual UI regression | Violations page loaded for permitted role. | PASS | User-reported manual UI result |  | Admin step 10 PASS. |
| VIO-02 | 2026-06-17 | Controlled Leave/Violation workflow regression | ADMIN created violation ID 5, verified it, updated it, then deleted it; post-delete GET returned 404 and final SELECT confirmed `is_deleted=1`. | PASS | `qa/final-regression/evidence/mutations/violations/violations-reg617b-api-results.md` |  | QA marker `QA_VIO_CRUD_REG617B`; mutation outside scope: 0. |
| VIO-03 | 2026-06-17 | Controlled Leave/Violation workflow regression | ADMIN created violation ID 7 and MANAGER resolved it; GET verified status `resolved` and `resolved_at=2027-02-04`. | PASS | `qa/final-regression/evidence/mutations/violations/violations-reg617b-api-results.md` |  | QA marker `QA_VIO_RESOLVE_REG617B`; previous data blocker resolved by dedicated QA record. |
| TRN-01 | 2026-06-17 | Manual UI regression | Training Courses page loaded and safe filter/pagination checks passed. | PASS | User-reported manual UI result |  | HR step 7 and Admin step 11 PASS. |
| TRN-02 | 2026-06-17 | Controlled supplemental CRUD regression | ADMIN created training course ID 5 with code `QA_COURSE_FIX_REG617C`, verified it, updated non-unique fields, verified updated values, then deleted it; post-delete GET returned 404. | PASS | `qa/final-regression/evidence/mutations/training/training-course-reg617c-results.md` |  | Previous blocked update step was completed with a new QA identifier; mutation outside scope: 0. |
| TRN-03 | 2026-06-17 | Manual UI regression | Training Results page loaded and safe filter/pagination checks passed. | PASS | User-reported manual UI result |  | HR step 8 and Admin step 11 PASS. |
| TRN-04 | 2026-06-17 | Controlled low-risk CRUD regression | ADMIN created training result ID 9 for QA driver ID 10 and QA course ID 4, verified it, updated it, then deleted it; SELECT cleanup confirmed `is_deleted=1`. | PASS | `qa/final-regression/evidence/mutations/training/` |  | Attempt `1`, certificate `QA_CERT_REG617A`; mutation outside scope: 0. |
| EVAL-01 | 2026-06-17 | Manual UI regression | Driver Evaluations page loaded and safe filter/pagination checks passed. | PASS | User-reported manual UI result |  | HR step 9, Manager step 6, and Admin step 12 PASS. |
| EVAL-02 | 2026-06-17 | Controlled low-risk CRUD regression | ADMIN created driver evaluation ID 2 for QA driver ID 10 period 12/2026, verified it, updated it, then deleted it; SELECT cleanup confirmed `is_deleted=1`. | PASS | `qa/final-regression/evidence/mutations/training/` |  | QA note `QA_EVAL_REG617A`; mutation outside scope: 0. |
| LEAVE-01 | 2026-06-17 | Manual UI regression | Leave Requests page loaded and safe filter/pagination/action-visibility checks passed. | PASS | `qa/final-regression/evidence/hr/hr-leave-actions.png`; user-reported manual UI result |  | HR steps 10-11, Manager step 7, and Admin step 13 PASS; no mutation executed. |
| LEAVE-02 | 2026-06-17 | Controlled Leave/Violation workflow regression | HR created leave ID 19, verified it, updated it, then deleted it; post-delete GET returned 404 and final SELECT confirmed `is_deleted=1`. | PASS | `qa/final-regression/evidence/mutations/leave/leave-reg617b-api-results.md` |  | QA marker `QA_LEAVE_CRUD_REG617B`; mutation outside scope: 0. |
| LEAVE-03 | 2026-06-17 | Controlled Leave/Violation workflow regression | HR created pending leave IDs 20 and 21; MANAGER approved ID 20 and rejected ID 21; GET verified final statuses `approved` and `rejected`. | PASS | `qa/final-regression/evidence/mutations/leave/leave-reg617b-api-results.md` |  | Previous data blocker resolved by dedicated QA records. |
| DASH-01 | 2026-06-17 | Manual UI regression | Dashboard loaded for permitted roles. | PASS | User-reported manual UI result |  | HR step 4, Manager step 4, and Admin step 3 PASS. |
| DASH-02 |  |  |  | NOT RUN |  |  |  |
| DASH-03 | 2026-06-17 | Manual PowerShell regression / Manual UI regression | DRIVER dashboard summary API returned HTTP 403 and UI direct `/dashboard` was Forbidden or safely blocked. | PASS | `qa/final-regression/results/api-smoke-results.csv`; `qa/final-regression/evidence/driver/driver-forbidden-dashboard.png` |  | Evidence: SEC-DRV-GLOBAL-DASH; Driver step 11 PASS. |
| DASH-04 |  |  |  | NOT RUN |  |  |  |
| REPORT-01 | 2026-06-17 | Manual PowerShell regression / Manual UI regression | ACCOUNTANT attendance report API returned HTTP 200 and UI report rendering passed. | PASS | `qa/final-regression/results/api-smoke-results.csv`; user-reported manual UI result |  | Evidence: REPORT-ACC-ATT; Accountant step 11 and Admin step 14 PASS. |
| REPORT-02 | 2026-06-17 | Manual PowerShell regression / Manual UI regression | ACCOUNTANT payroll report API returned HTTP 200 and UI report rendering passed. | PASS | `qa/final-regression/results/api-smoke-results.csv`; user-reported manual UI result |  | Evidence: REPORT-ACC-PAY; Accountant step 11 and Admin step 14 PASS. |
| REPORT-03 | 2026-06-17 | Manual UI regression | Report type visibility matched permissions for HR and MANAGER. | PASS | User-reported manual UI result |  | HR step 12 and Manager step 11 PASS. |
| REPORT-04 |  |  |  | NOT RUN |  |  |  |
| REPORT-05 | 2026-06-17 | Manual PowerShell regression / Manual UI regression | ACCOUNTANT attendance Excel export API returned HTTP 200 and export button visibility passed. | PASS | `qa/final-regression/results/api-smoke-results.csv`; user-reported manual UI result |  | Evidence: REPORT-ACC-ATT-XLSX; Accountant step 12 PASS. Opening downloaded file remains NOT RUN. |
| REPORT-06 | 2026-06-17 | Manual PowerShell regression / Manual UI regression | ACCOUNTANT payroll PDF export API returned HTTP 200 and export button visibility passed. | PASS | `qa/final-regression/results/api-smoke-results.csv`; user-reported manual UI result |  | Evidence: REPORT-ACC-PAY-PDF; Accountant step 12 PASS. Opening downloaded file remains NOT RUN. |
| REPORT-07 |  |  |  | NOT RUN |  |  |  |
| REPORT-08 |  |  |  | NOT RUN |  |  |  |
| REPORT-09 |  |  |  | NOT RUN |  |  |  |
| REPORT-10 | 2026-06-17 | Manual UI regression | Export was hidden or blocked for roles without `report.export`. | PASS | User-reported manual UI result |  | HR step 12 and Manager step 11 PASS. |
| PORTAL-01 | 2026-06-17 | Manual UI regression | DRIVER login redirected to `/driver-portal` and sidebar showed only My Portal. | PASS | `qa/final-regression/evidence/driver/driver-sidebar.png` |  | Driver steps 1-2 PASS. |
| PORTAL-02 | 2026-06-17 | Manual PowerShell regression / Manual UI regression | DRIVER `/api/me/profile` returned HTTP 200 and UI profile/license inspection passed. | PASS | `qa/final-regression/results/api-smoke-results.csv`; `qa/final-regression/evidence/driver/driver-profile.png` |  | Evidence: PORTAL-PROFILE; Driver steps 3-4 PASS. |
| PORTAL-03 | 2026-06-17 | Manual PowerShell regression / Manual UI regression | DRIVER `/api/me/attendance` returned HTTP 200 and Attendance tab loaded/refreshed without error. | PASS | `qa/final-regression/results/api-smoke-results.csv`; `qa/final-regression/evidence/driver/driver-profile.png` |  | Evidence: PORTAL-ATT; Driver steps 5 and 10 PASS. |
| PORTAL-04 | 2026-06-17 | Manual PowerShell regression / Manual UI regression | DRIVER `/api/me/payrolls` returned HTTP 200 and Payroll tab showed no draft/pending/rejected rows. | PASS | `qa/final-regression/results/api-smoke-results.csv`; `qa/final-regression/evidence/driver/driver-profile.png` |  | Evidence: PORTAL-PAY; Driver steps 6 and 10 PASS. |
| PORTAL-05 | 2026-06-17 | Manual PowerShell regression / Manual UI regression | DRIVER `/api/me/leave-requests` returned HTTP 200 and Leave tab loaded/refreshed without error. | PASS | `qa/final-regression/results/api-smoke-results.csv`; `qa/final-regression/evidence/driver/driver-profile.png` |  | Evidence: PORTAL-LEAVE; Driver steps 7 and 10 PASS. |
| PORTAL-06 |  |  |  | NOT RUN |  |  |  |
| PORTAL-07 |  |  |  | NOT RUN |  |  |  |
| PORTAL-08 | 2026-06-17 | Manual PowerShell regression / Manual UI regression | DRIVER `/api/me/training-results` returned HTTP 200 and Training tab loaded/refreshed without error. | PASS | `qa/final-regression/results/api-smoke-results.csv`; `qa/final-regression/evidence/driver/driver-profile.png` |  | Evidence: PORTAL-TRN; Driver steps 8 and 10 PASS. |
| PORTAL-09 | 2026-06-17 | Manual PowerShell regression / Manual UI regression | DRIVER `/api/me/violations` returned HTTP 200 and Violations tab loaded/refreshed read-only without error. | PASS | `qa/final-regression/results/api-smoke-results.csv`; `qa/final-regression/evidence/driver/driver-profile.png` |  | Evidence: PORTAL-VIO; Driver steps 9 and 10 PASS. |
| PORTAL-10 | 2026-06-17 | Manual PowerShell regression / Manual UI regression | DRIVER global APIs returned HTTP 403 and direct global UI routes were Forbidden or safely blocked. | PASS | `qa/final-regression/results/api-smoke-results.csv`; `qa/final-regression/evidence/driver/driver-forbidden-dashboard.png` |  | Evidence: SEC-DRV-GLOBAL-ATT, SEC-DRV-GLOBAL-PAY, SEC-DRV-GLOBAL-REPORT, SEC-DRV-GLOBAL-DASH; Driver steps 11-17 PASS. |
| I18N-01 | 2026-06-17 | Manual UI regression | EN/VI switch on Login changed labels. | PASS | User-reported manual UI result |  | I18N steps 1-7 PASS. |
| I18N-02 | 2026-06-17 | Manual UI regression | Selected language persisted after refresh. | PASS | User-reported manual UI result |  | I18N steps 1-7 PASS. |
| I18N-03 | 2026-06-17 | Manual UI regression | Selected language persisted after logout/login. | PASS | User-reported manual UI result |  | I18N steps 1-7 PASS. |
| I18N-04 | 2026-06-17 | Manual UI regression | Major page/menu labels translated across representative pages. | PASS | User-reported manual UI result |  | I18N steps 1-7 PASS. |
| I18N-05 | 2026-06-17 | Manual UI regression | Status labels translated. | PASS | User-reported manual UI result |  | I18N steps 1-7 PASS. |
| I18N-06 | 2026-06-17 | Manual UI regression | Dates, numbers, and VND formatting followed selected language. | PASS | User-reported manual UI result |  | I18N steps 1-7 PASS. |
| I18N-07 | 2026-06-17 | Manual UI regression | No raw i18n keys or mojibake were visible on checked pages. | PASS | User-reported manual UI result |  | I18N steps 1-7 PASS. |
| UI-01 | 2026-06-17 | Manual UI regression | Desktop layout was stable. | PASS | User-reported manual UI result |  | Responsive steps 1-7 PASS. |
| UI-02 | 2026-06-17 | Manual UI regression | 768px sidebar/topbar/header actions wrapped correctly. | PASS | User-reported manual UI result |  | Responsive steps 1-7 PASS. |
| UI-03 | 2026-06-17 | Manual UI regression | 375px representative pages remained usable. | PASS | User-reported manual UI result |  | Responsive steps 1-7 PASS. |
| UI-04 | 2026-06-17 | Manual UI regression | Wide tables used intentional horizontal scroll. | PASS | User-reported manual UI result |  | Responsive steps 1-7 PASS. |
| UI-05 | 2026-06-17 | Manual UI regression | Modals fit viewport and supported internal scroll. | PASS | User-reported manual UI result |  | Responsive steps 1-7 PASS. |
| UI-06 | 2026-06-17 | Manual UI regression | Driver Portal tabs scrolled horizontally on mobile. | PASS | User-reported manual UI result |  | Responsive steps 1-7 PASS. |
| UI-07 | 2026-06-17 | Manual UI regression | Reports action/export buttons wrapped without overflow. | PASS | User-reported manual UI result |  | Responsive steps 1-7 PASS. |
| SEC-01 |  |  |  | NOT RUN |  |  |  |
| SEC-02 |  |  |  | NOT RUN |  |  |  |
| SEC-03 |  |  |  | NOT RUN |  |  |  |
| SEC-04 | 2026-06-17 | Manual PowerShell regression | DRIVER global module APIs returned expected HTTP 403. | PASS | `qa/final-regression/results/api-smoke-results.csv` |  | Evidence: SEC-DRV-GLOBAL-ATT, SEC-DRV-GLOBAL-PAY, SEC-DRV-GLOBAL-REPORT, SEC-DRV-GLOBAL-DASH. |
| SEC-05 | 2026-06-17 | Manual PowerShell regression | Protected `/api/auth/me` without token returned expected HTTP 401. | PASS | `qa/final-regression/results/api-smoke-results.csv` |  | Evidence: AUTH-NO-TOKEN. |
| SEC-06 | 2026-06-17 | Manual UI regression | Driver Portal profile displayed masked citizen ID and no password fields. | PASS | `qa/final-regression/evidence/driver/driver-profile.png` |  | Driver step 3 PASS. |
| SEC-07 | 2026-06-17 | Manual UI regression | Driver Portal Payroll tab showed no draft/pending/rejected rows. | PASS | `qa/final-regression/evidence/driver/driver-profile.png` |  | Driver step 6 PASS. |

## Defect Template

### DEF-XXX - Defect title

- Related test:
- Severity:
- Role:
- Environment:
- Steps:
- Expected:
- Actual:
- Evidence:
- Suspected area:
- Status:
