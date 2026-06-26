# Test Data Readiness - Final Regression

Do not insert, update, or delete data as part of this readiness checklist. Confirm availability first, then run manual mutation tests only on disposable/test data.

## Accounts

| Data | Suggested check | Required | Dependent tests | If missing |
| --- | --- | --- | --- | --- |
| `admin` | Login via `/api/auth/login` | Yes | AUTH, RBAC-ADMIN, all admin UI smoke | Create/restore account through approved seed process |
| `hr01` | Login via `/api/auth/login` | Yes | RBAC-HR, Training, Evaluations, Leave CRUD | Create/restore account through approved seed process |
| `manager01` | Login via `/api/auth/login` | Yes | RBAC-MGR, Leave approve/reject, Violation resolve | Create/restore account through approved seed process |
| `accountant01` | Login via `/api/auth/login` | Yes | RBAC-ACC, Attendance, Payroll, Reports export | Create/restore account through approved seed process |
| `driver01` | Login via `/api/auth/login` | Yes | Driver Portal, Security | Create/restore account and link driver through approved setup |

Suggested API login:

```powershell
$base = "http://localhost:8001/api"
Invoke-RestMethod -Method Post -Uri "$base/auth/login" -ContentType "application/json" -Body (@{ username="driver01"; password="Admin123" } | ConvertTo-Json)
```

## Required Domain Data

| Data | Suggested check | Required | Dependent tests | If missing |
| --- | --- | --- | --- | --- |
| Driver linked with `driver01` | `GET /api/me/profile` as driver01 | Yes | PORTAL-01, PORTAL-02, SEC-02 | Link an existing driver to driver01 in a controlled setup |
| Active/valid license for driver01 | `GET /api/me/profile` includes `license` | Recommended | PORTAL-02 | Mark as not applicable or create test license via approved manual flow |
| Personal attendance for driver01 | `GET /api/me/attendance` | Recommended | PORTAL-03 | Mark empty state acceptable or prepare test attendance manually |
| Approved/paid payroll for driver01 | `GET /api/me/payrolls`; statuses are `approved`/`paid` | Recommended | PORTAL-04, SEC-07 | Prepare payroll through approved workflow, not direct DB mutation |
| Personal leave requests | `GET /api/me/leave-requests` | Recommended | PORTAL-05 | Empty state acceptable; create via portal only after confirming safe dates |
| Safe self-service leave date range | Manual calendar/data check for no overlap | Required for mutation | PORTAL-06, SEC-03 | Do not run mutation until safe range is selected |
| Overlapping leave request | Existing pending/approved range for driver01 | Optional | PORTAL-07 | Mark not applicable if not prepared |
| Training course/result | `GET /api/me/training-results` and global training pages | Recommended | TRN, PORTAL-08 | Use existing data or mark empty state acceptable |
| Resolvable violation | Global `/api/violations` with status suitable for resolve | Required for mutation | VIO-03 | Do not run resolve until a disposable/resolvable record exists |
| Personal violation for driver01 | `GET /api/me/violations` | Recommended | PORTAL-09 | Empty state acceptable |
| Open payroll period | Global Payroll Periods page/API status `open` | Required for mutation | PAY-02 | Create test period through UI only after confirmation |
| Payroll draft/pending | Payroll Detail status `draft`/`pending` | Required for mutation | PAY-04 | Generate/prepare disposable payroll through approved workflow |
| Payroll approved | Payroll Detail status `approved` | Required for mutation | PAY-05 | Approve disposable payroll first, then test Mark Paid |
| Pending leave for manager | Leave Requests row status `pending` | Required for mutation | LEAVE-03 | Create disposable pending leave before manager test |

## Suggested SQL Inspection Queries

Adjust schema/table names only if the current database differs. Run as read-only queries.

```sql
-- Accounts and roles
SELECT u.username, r.role_name, u.status
FROM security.users u
JOIN security.roles r ON r.id = u.role_id
WHERE u.username IN ('admin', 'hr01', 'manager01', 'accountant01', 'driver01');

-- Driver linked to driver01
SELECT d.id, d.driver_code, d.full_name, d.user_id
FROM core.drivers d
JOIN security.users u ON u.id = d.user_id
WHERE u.username = 'driver01' AND d.is_deleted = 0;

-- Payroll statuses for driver01
SELECT p.id, p.status, p.period_id
FROM payroll.payrolls p
JOIN core.drivers d ON d.id = p.driver_id
JOIN security.users u ON u.id = d.user_id
WHERE u.username = 'driver01' AND p.is_deleted = 0;

-- Pending leave for workflow tests
SELECT id, driver_id, leave_type, start_date, end_date, status
FROM training.leave_requests
WHERE status = 'pending' AND is_deleted = 0;

-- Open payroll period
SELECT id, month, year, status
FROM payroll.periods
WHERE status = 'open' AND is_deleted = 0;

-- Resolvable violations
SELECT id, driver_id, violation_code, status, level
FROM payroll.violations
WHERE status IN ('open', 'appealed') AND is_deleted = 0;
```

## Mutation Safety

- Do not run Create/Edit/Delete/Approve/Reject/Mark Paid/Resolve/Generate without confirming disposable data.
- Prefer UI/manual execution with screenshots for mutation workflows.
- Back up or use a dev/test database before running mutation tests.
- The provided API smoke script does not run mutations unless `-RunMutations` is passed.

## Controlled Mutation Workflow Readiness

Do not mark `Available` as `Yes` until the data has been checked by API, UI, or read-only database inspection.

| Workflow | Required data | Available | Record ID | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| Driver CRUD | Unique QA driver code and role with `driver.create/update/delete` | Completed | Driver ID 10 | PASS | Created, verified, updated, deleted; cleanup SELECT confirmed `is_deleted=1`. |
| Attendance CRUD | Disposable driver and non-conflicting work date | Completed | Attendance ID 6; driver ID 10; date `2026-12-17` | PASS | Created, verified, updated, deleted; cleanup SELECT confirmed `is_deleted=1`. |
| Training Course CRUD | Unique QA course code | Completed | Course ID 5; `QA_COURSE_FIX_REG617C` | PASS | Supplemental run created, verified, updated, verified, and deleted a new QA course; post-delete GET returned 404. Earlier course ID 4 remained soft-deleted. |
| Training Result CRUD | Valid QA driver/course combination | Completed | Result ID 9; driver ID 10; course ID 4; attempt `1` | PASS | Created, verified, updated, deleted; cleanup SELECT confirmed `is_deleted=1`. |
| Driver Evaluation CRUD | Valid driver and non-conflicting month/year | Completed | Evaluation ID 2; driver ID 10; period `12/2026` | PASS | Created, verified, updated, deleted; cleanup SELECT confirmed `is_deleted=1`. |
| Leave HR CRUD | Safe date range and selected driver | Completed | Leave ID 19; Driver ID 1; `QA_LEAVE_CRUD_REG617B` | PASS | Created, verified, updated, deleted by API; final SELECT confirmed `is_deleted=1`. |
| Leave Manager Approve | Dedicated pending leave for approve | Completed | Leave ID 20; Driver ID 1; `QA_LEAVE_APPROVE_REG617B` | PASS | HR created pending QA record, then Manager approved it; final status `approved`; retained as evidence. |
| Leave Manager Reject | Dedicated pending leave for reject | Completed | Leave ID 21; Driver ID 1; `QA_LEAVE_REJECT_REG617B` | PASS | HR created pending QA record, then Manager rejected it; final status `rejected`; retained as evidence. |
| Driver self-service leave | Safe driver01 date range with no overlap | TBD | TBD | NOT RUN | Frontend must not send `driver_id`. |
| Driver self-service overlap | Existing QA leave for overlapping range | TBD | TBD | NOT RUN | Expected rejection; no new record should be created. |
| Payroll Period Generate/Close | Dedicated open QA payroll period | Completed | Period ID 5; `05/2027`; suffix `REG617D` | PASS | Created, generated once, verified 7 payroll rows, then closed after all generated rows left `draft/pending`; retained as evidence. |
| Payroll Approve | Dedicated draft/pending QA payroll | Completed | Payroll ID 11; period ID 5 | PASS | `draft` -> `approved`; audit verified. |
| Payroll Reject | Dedicated draft/pending QA payroll | Completed | Payroll ID 12; period ID 5 | PASS | `draft` -> `rejected`; audit verified. |
| Payroll Mark Paid | Dedicated approved QA payroll | Completed | Payroll ID 13; period ID 5 | PASS | `draft` -> `approved` -> `paid`; `paid_at` and audit verified. |
| Violation CRUD | Disposable violation target | Completed | Violation ID 5; Driver ID 1; `QA_VIO_CRUD_REG617B` | PASS | Created, verified, updated, deleted by API; final SELECT confirmed `is_deleted=1`. |
| Violation Appeal | Dedicated appeal-eligible QA violation | Completed | Violation ID 6; Driver ID 1; `QA_VIO_APPEAL_REG617B` | PASS | Created open non-appealed QA violation, then appealed it; final status `appealed`; retained as evidence. |
| Violation Resolve | Dedicated resolve-eligible QA violation | Completed | Violation ID 7; Driver ID 1; `QA_VIO_RESOLVE_REG617B` | PASS | Created open QA violation, then Manager resolved it; final status `resolved`; retained as evidence. |

## Payroll Workflow Readiness

These items prepare Payroll workflow regression only. Mutation execution remains `NOT RUN`.

| Item | Required for | Available | Value / Record ID | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| Database confirmed as test/dev | Payroll workflow mutation tests | Yes | DriverManagementDB dev/test | NOT RUN | Previously confirmed by user. |
| Restore capability | Payroll workflow mutation tests | Yes | Rebuild from `Database.sql` | NOT RUN | Previously confirmed by user; important because generated payrolls have no normal delete endpoint. |
| QA naming suffix | Payroll workflow mutation tests | Yes | `REG617D` | NOT RUN | Selected to avoid earlier `REG617A/B/C` runs. |
| QA payroll period uniqueness | Period create/generate/close | Completed | Period ID `5`, `05/2027` | PASS | SELECT returned 0 rows before creation; period was created through API. |
| Active/probation drivers | Payroll generate | Completed | `7` drivers | PASS | Generate created 7 draft payroll rows for QA period. |
| Attendance source rows for QA period | Payroll generate totals | Checked | `0` present attendance rows in May 2027 | PASS | Not blocking; `usp_GeneratePayroll` defaulted attendance totals to zero. |
| Violation source rows for QA period | Payroll generate totals | Checked | `0` non-dismissed violations in May 2027 | PASS | Not blocking; `usp_GeneratePayroll` defaulted penalty totals to zero. |
| Existing QA payroll rows | Payroll generate safety | Completed | `0` rows before generate; `7` rows after generate | PASS | Generate was called exactly once. |
| Dedicated approve payroll | Payroll approve | Completed | Payroll ID `11` | PASS | `draft` -> `approved`; evidence recorded. |
| Dedicated reject payroll | Payroll reject | Completed | Payroll ID `12` | PASS | `draft` -> `rejected`; evidence recorded. |
| Dedicated mark-paid payroll | Payroll mark paid | Completed | Payroll ID `13` | PASS | `draft` -> `approved` -> `paid`; evidence recorded. |
| Close-period prerequisites | Period close | Completed | Payroll IDs `14`, `15`, `16`, `17` approved for close prerequisite | PASS | Draft/pending count before close was `0`; period closed successfully. |
| Payroll execution plan | Payroll workflows | Yes | `qa/final-regression/PAYROLL_WORKFLOW_EXECUTION_PLAN.md` | PASS | Controlled payroll workflow executed; mutation outside approved scope: 0. |

## Leave and Violation Workflow Readiness

These items prepare Phase 6.8.2c.2 only. Mutation execution remains `NOT RUN`.

| Item | Required for | Available | Value / Record ID | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| Database confirmed as test/dev | Leave and Violation workflow mutation tests | Yes | DriverManagementDB dev/test | NOT RUN | Confirmed by user. |
| Restore capability | Leave and Violation workflow mutation tests | Yes | Rebuild from `Database.sql` | NOT RUN | Confirmed by user. |
| QA naming suffix | Leave and Violation workflow mutation tests | Yes | `REG617B` | NOT RUN | Selected for this run to separate it from low-risk `REG617A`. |
| Driver target | Leave and Violation workflow mutation tests | Yes | Driver ID `1`, `DRV001`, status `active` | NOT RUN | Read-only SELECT confirmed `is_deleted=0`. This driver is not edited or deleted by the plan. |
| Leave CRUD date range | Leave HR CRUD | Completed | Leave ID 19; `2027-02-01` to `2027-02-03` | PASS | Created, updated, deleted by API; final SELECT confirmed soft-delete. |
| Leave Approve date range | Leave Manager Approve | Completed | Leave ID 20; `2027-02-04` | PASS | Final status `approved`; retained as evidence. |
| Leave Reject date range | Leave Manager Reject | Completed | Leave ID 21; `2027-02-05` to `2027-02-06` | PASS | Final status `rejected`; retained as evidence. |
| Leave QA markers | Leave workflows | Completed | `QA_LEAVE_CRUD_REG617B`, `QA_LEAVE_APPROVE_REG617B`, `QA_LEAVE_REJECT_REG617B` | PASS | All planned Leave workflow records were created and verified. |
| Violation CRUD marker | Violation CRUD | Completed | Violation ID 5; `QA_VIO_CRUD_REG617B` | PASS | Created, updated, deleted by API; final SELECT confirmed soft-delete. |
| Violation Appeal marker | Violation Appeal | Completed | Violation ID 6; `QA_VIO_APPEAL_REG617B` | PASS | Final status `appealed`; retained as evidence. |
| Violation Resolve marker | Violation Resolve | Completed | Violation ID 7; `QA_VIO_RESOLVE_REG617B` | PASS | Final status `resolved`; retained as evidence. |
| Violation selected dates | Violation workflows | Completed | `2027-02-01`, `2027-02-02`, `2027-02-03` | PASS | All planned Violation workflow records were created and verified. |

## Low-Risk CRUD Execution Readiness

These readiness items are required before running Phase 6.8.2c.1 low-risk CRUD mutation tests. Keep `Available` as `TBD` until the user verifies the item.

| Item | Required for | Available | Value / Record ID | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| Database confirmed as test/dev | All low-risk CRUD mutation tests | Yes | DriverManagementDB dev/test | NOT RUN | Confirmed by user. |
| Backup confirmed | All low-risk CRUD mutation tests | Partial | `Database.sql` rebuild path | NOT RUN | User confirmed DB can be rebuilt from `Database.sql`; separate backup artifact still TBD. |
| QA naming suffix | All low-risk CRUD mutation tests | Yes | `REG617A` | NOT RUN | Selected for this run. |
| Unique driver code | Driver CRUD | Yes | `QA_DRV_REG617A` | NOT RUN | SELECT returned 0 rows. |
| Unique driver citizen ID | Driver CRUD | Yes | `QA_CIT_REG617A` | NOT RUN | SELECT returned 0 rows. |
| Unique driver phone | Driver CRUD | Yes | `0906170001` | NOT RUN | SELECT returned 0 rows; value is 10 digits. |
| Unique driver email | Driver CRUD | Checked | `qa.driver.reg617a@example.test` | NOT RUN | Driver email is not unique in Prisma schema, but SELECT returned 0 rows. |
| Existing or QA driver for attendance | Attendance CRUD | Completed | Driver ID 10 | PASS | QA driver was created and used, then cleaned up. |
| Safe attendance work date | Attendance CRUD | Checked | `2026-12-17` | NOT RUN | Broad active attendance date check returned 0 rows; driver-specific check after QA driver exists. |
| Unique training course code | Training Course CRUD | Yes | `QA_COURSE_REG617A` | NOT RUN | SELECT returned 0 rows. |
| Training course dependency | Training Result CRUD | Completed | Course ID 4 | PASS | QA course was created and used for result test, then cleaned up. |
| Existing or QA driver for result | Training Result CRUD | Completed | Driver ID 10 | PASS | QA driver was created and used, then cleaned up. |
| Training result attempt number | Training Result CRUD | Completed | Attempt `1`; Result ID 9 | PASS | Create/update/delete completed; cleanup SELECT confirmed `is_deleted=1`. |
| Existing or QA driver for evaluation | Driver Evaluation CRUD | Completed | Driver ID 10 | PASS | QA driver was created and used, then cleaned up. |
| Evaluation month/year | Driver Evaluation CRUD | Completed | `12/2026`; Evaluation ID 2 | PASS | Create/update/delete completed; cleanup SELECT confirmed `is_deleted=1`. |
