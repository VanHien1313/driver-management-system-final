# Controlled Mutation Test Guide - Phase 6.8.2c

Purpose: prepare controlled workflow and mutation regression without executing any data-changing action in this pass.

Do not run these tests until the tester confirms disposable data, dates, record IDs, and rollback expectations.

## Safety Rules

- Do not run migrations or seed scripts.
- Do not run `api-smoke-tests.ps1 -RunMutations` in this preparation pass.
- Do not POST/PUT/PATCH/DELETE from this guide until explicitly approved.
- Do not create, edit, approve, reject, generate, close, mark paid, resolve, appeal, or delete data in this preparation pass.
- Do not use production-like or important business records.
- Do not mark PASS for any mutation workflow until it is executed and verified by the user.
- Use QA-only naming prefixes such as `QA_`, `REG_`, or `TEST_`.
- Record target IDs and before/after states before running any mutation.
- Capture evidence under `qa/final-regression/evidence/mutations/`.

## Mutation Test Template

Copy this template for each executed mutation test result.

| Field | Value |
| --- | --- |
| Test ID |  |
| Role/account |  |
| Preconditions |  |
| Required permission |  |
| Target record ID |  |
| Current state |  |
| Action |  |
| Expected new state |  |
| Verification query/API/page |  |
| Rollback/cleanup guidance |  |
| Data-changing risk | Low / Medium / High |
| Evidence path |  |
| Result | NOT RUN / PASS / FAIL / BLOCKED |

## Proposed Execution Order

Run lower-risk disposable CRUD flows first. Keep payroll workflows last because they can create irreversible or hard-to-rollback state transitions.

1. Driver QA record.
2. Attendance QA record.
3. Training Course and Training Result QA records.
4. Driver Evaluation QA record.
5. Leave HR CRUD.
6. Leave Manager approve/reject.
7. Driver self-service leave.
8. Violation CRUD/appeal/resolve.
9. Payroll Period generate/close.
10. Payroll Detail approve/reject/mark paid.

## A. Driver CRUD

| Field | Value |
| --- | --- |
| Test ID | MUT-DRV-01 |
| Role/account | `admin` or `hr01` |
| Preconditions | User has driver create/update/delete permissions; no existing driver uses the QA code. |
| Required permission | `driver.create`, `driver.update`, `driver.delete` |
| Target record ID | Fill after create. |
| Current state | No QA driver exists with selected code. |
| Action | Create one QA driver, edit that same driver, then soft-delete that same driver. |
| Expected new state | Driver is created, updated, then soft-deleted according to current behavior. |
| Verification query/API/page | Drivers page search by QA code; Driver Detail if needed; optional read-only SQL inspection. |
| Rollback/cleanup guidance | Use the page/API delete behavior for the QA driver only. Verify soft-delete flag if supported. |
| Data-changing risk | Medium |
| Evidence path | `qa/final-regression/evidence/mutations/drivers/` |
| Result | NOT RUN |

Rules:

- Use a unique code such as `QA_DRV_<timestamp>`.
- Do not edit or delete `driver01` or any existing business driver.
- Record the created driver ID immediately.

## B. Attendance CRUD

| Field | Value |
| --- | --- |
| Test ID | MUT-ATT-01 |
| Role/account | `admin` or `accountant01` |
| Preconditions | A disposable driver exists or a safe existing driver is selected; test date does not conflict with existing attendance. |
| Required permission | `attendance.manage` |
| Target record ID | Fill after create. |
| Current state | No attendance exists for selected driver/date. |
| Action | Create one QA attendance record, edit that same record, then delete that same record. |
| Expected new state | Attendance is created, updated, then removed/soft-deleted according to current behavior. |
| Verification query/API/page | Attendance page filters by driver/date; optional read-only SQL inspection. |
| Rollback/cleanup guidance | Delete only the QA attendance record created in this test. |
| Data-changing risk | Medium |
| Evidence path | `qa/final-regression/evidence/mutations/attendance/` |
| Result | NOT RUN |

Rules:

- Choose a date that does not overlap existing attendance.
- Do not edit or delete original attendance records.
- Record the attendance ID immediately.

## C. Training Course CRUD

| Field | Value |
| --- | --- |
| Test ID | MUT-TRN-COURSE-01 |
| Role/account | `admin` or `hr01` |
| Preconditions | User has training manage permission; no existing course uses the QA code. |
| Required permission | `training.manage` |
| Target record ID | Fill after create. |
| Current state | No QA course exists with selected code. |
| Action | Create one QA course, edit it, then delete it. |
| Expected new state | Course is created, updated, then deleted/soft-deleted according to current behavior. |
| Verification query/API/page | Training Courses page search/filter by QA code. |
| Rollback/cleanup guidance | Delete only the QA course created by this test. |
| Data-changing risk | Low |
| Evidence path | `qa/final-regression/evidence/mutations/training/` |
| Result | NOT RUN |

Suggested code: `QA_COURSE_<timestamp>`.

## D. Training Result CRUD

| Field | Value |
| --- | --- |
| Test ID | MUT-TRN-RESULT-01 |
| Role/account | `admin` or `hr01` |
| Preconditions | A valid driver and course are available; preferably use QA driver/course. |
| Required permission | `training.manage` |
| Target record ID | Fill after create. |
| Current state | No QA training result exists for the selected driver/course/attempt. |
| Action | Create one QA result, edit it, then delete it. |
| Expected new state | Result is created, updated, then deleted/soft-deleted according to current behavior. |
| Verification query/API/page | Training Results page filters by driver/course/result. |
| Rollback/cleanup guidance | Delete only the QA result created in this test. |
| Data-changing risk | Medium |
| Evidence path | `qa/final-regression/evidence/mutations/training/` |
| Result | NOT RUN |

## E. Driver Evaluation CRUD

| Field | Value |
| --- | --- |
| Test ID | MUT-EVAL-01 |
| Role/account | `admin`, `hr01`, or another role with `evaluation.manage` |
| Preconditions | A valid driver is available; choose month/year that will not conflict. |
| Required permission | `evaluation.manage` |
| Target record ID | Fill after create. |
| Current state | No QA evaluation exists for selected driver/month/year. |
| Action | Create one QA evaluation, edit it, then delete it. |
| Expected new state | Evaluation is created, updated, then deleted/soft-deleted according to current behavior. |
| Verification query/API/page | Driver Evaluations page filters by driver/month/year. |
| Rollback/cleanup guidance | Delete only the QA evaluation created in this test. |
| Data-changing risk | Medium |
| Evidence path | `qa/final-regression/evidence/mutations/training/` |
| Result | NOT RUN |

## F. Leave Management Workflow

### F1. HR Leave CRUD

| Field | Value |
| --- | --- |
| Test ID | MUT-LEAVE-HR-CRUD-01 |
| Role/account | `hr01` or `admin` |
| Preconditions | Safe leave date range confirmed; selected driver is disposable or approved for QA. |
| Required permission | `leave.manage` |
| Target record ID | Fill after create. |
| Current state | No overlapping leave exists for selected driver/date range. |
| Action | Create one pending QA leave, edit it, then delete it if cleanup is required. |
| Expected new state | Leave is created as pending, updated, then deleted/soft-deleted if cleanup is run. |
| Verification query/API/page | Leave Requests page filter by driver/status/date. |
| Rollback/cleanup guidance | Delete the QA leave only if still pending and cleanup is safe. |
| Data-changing risk | Medium |
| Evidence path | `qa/final-regression/evidence/mutations/leave/` |
| Result | NOT RUN |

### F2. Manager Approve

| Field | Value |
| --- | --- |
| Test ID | MUT-LEAVE-APPROVE-01 |
| Role/account | `manager01` or `admin` |
| Preconditions | A dedicated pending QA leave exists for approve only. |
| Required permission | `leave.approve` |
| Target record ID | Fill before execution. |
| Current state | `pending` |
| Action | Approve the dedicated pending leave. |
| Expected new state | `approved` |
| Verification query/API/page | Leave Requests page row status; optional read-only SQL inspection. |
| Rollback/cleanup guidance | Do not directly rollback unless system supports it. Prefer a test database. |
| Data-changing risk | High |
| Evidence path | `qa/final-regression/evidence/mutations/leave/` |
| Result | NOT RUN |

### F3. Manager Reject

| Field | Value |
| --- | --- |
| Test ID | MUT-LEAVE-REJECT-01 |
| Role/account | `manager01` or `admin` |
| Preconditions | A second dedicated pending QA leave exists for reject only. |
| Required permission | `leave.approve` |
| Target record ID | Fill before execution. |
| Current state | `pending` |
| Action | Reject the dedicated pending leave with a QA reason. |
| Expected new state | `rejected` |
| Verification query/API/page | Leave Requests page row status and rejected reason. |
| Rollback/cleanup guidance | Do not directly rollback unless system supports it. Prefer a test database. |
| Data-changing risk | High |
| Evidence path | `qa/final-regression/evidence/mutations/leave/` |
| Result | NOT RUN |

Permission visibility checks:

- HR should not see Approve/Reject.
- Manager should not see Create/Edit/Delete when missing `leave.manage`.

## G. Driver Self-Service Leave

| Field | Value |
| --- | --- |
| Test ID | MUT-SELF-LEAVE-01 |
| Role/account | `driver01` |
| Preconditions | Safe leave date range confirmed for linked driver. |
| Required permission | Authenticated self-service endpoint; no global leave permission. |
| Target record ID | Fill after create. |
| Current state | No overlapping leave exists for selected date range. |
| Action | Create leave from Driver Portal. |
| Expected new state | New leave belongs to current driver and status is `pending`. |
| Verification query/API/page | Driver Portal Leave tab; optional `GET /api/me/leave-requests`. |
| Rollback/cleanup guidance | Admin/HR may delete the QA leave only if safe and pending. |
| Data-changing risk | Medium |
| Evidence path | `qa/final-regression/evidence/mutations/leave/` |
| Result | NOT RUN |

Optional overlap check:

| Field | Value |
| --- | --- |
| Test ID | MUT-SELF-LEAVE-OVERLAP-01 |
| Role/account | `driver01` |
| Preconditions | A QA leave exists for selected date range. |
| Required permission | Authenticated self-service endpoint. |
| Target record ID | Existing QA leave ID. |
| Current state | Existing leave overlaps requested range. |
| Action | Attempt to create second leave with overlapping dates. |
| Expected new state | Request is rejected with overlap error; no new leave is created. |
| Verification query/API/page | Driver Portal error message and leave list count. |
| Rollback/cleanup guidance | No cleanup if create is correctly rejected. |
| Data-changing risk | Low |
| Evidence path | `qa/final-regression/evidence/mutations/leave/` |
| Result | NOT RUN |

Rules:

- Frontend payload must not include `driver_id`.
- Backend must scope ownership from the current token.
- Confirm dates with the user before execution.

## H. Payroll Period Workflow

| Field | Value |
| --- | --- |
| Test ID | MUT-PAY-PERIOD-01 |
| Role/account | `accountant01` or `admin` |
| Preconditions | A dedicated QA payroll period exists with status `open`; payroll generation is safe for this period. |
| Required permission | `payroll.calculate`; `payroll.approve` if closing period. |
| Target record ID | Fill before execution. |
| Current state | `open`; record payroll count before execution. |
| Action | Generate Payroll for the QA period. Optionally close the same period only if planned. |
| Expected new state | Payroll records are generated; period status changes only according to current workflow. |
| Verification query/API/page | Payroll Summary page; Payroll Periods page; optional read-only SQL count before/after. |
| Rollback/cleanup guidance | Treat as high-risk. Prefer test database/backup. Avoid direct rollback unless system supports it. |
| Data-changing risk | High |
| Evidence path | `qa/final-regression/evidence/mutations/payroll/` |
| Result | NOT RUN |

Required notes before execution:

- Status before.
- Status after.
- Payroll record count before.
- Payroll record count after.
- Stored procedure dependencies, if any.
- Whether generation is idempotent.

## I. Payroll Detail Workflow

### I1. Approve Payroll

| Field | Value |
| --- | --- |
| Test ID | MUT-PAY-APPROVE-01 |
| Role/account | `accountant01` or `admin` |
| Preconditions | A dedicated QA payroll exists with status `draft` or `pending`. |
| Required permission | `payroll.approve` |
| Target record ID | Fill before execution. |
| Current state | `draft` or `pending` |
| Action | Approve payroll. |
| Expected new state | `approved`; audit trail updated. |
| Verification query/API/page | Payroll Detail page status and audit/history area. |
| Rollback/cleanup guidance | Do not direct-update status unless an approved rollback process exists. |
| Data-changing risk | High |
| Evidence path | `qa/final-regression/evidence/mutations/payroll/` |
| Result | NOT RUN |

### I2. Reject Payroll

| Field | Value |
| --- | --- |
| Test ID | MUT-PAY-REJECT-01 |
| Role/account | `accountant01` or `admin` |
| Preconditions | A different dedicated QA payroll exists with status `draft` or `pending`. |
| Required permission | `payroll.approve` |
| Target record ID | Fill before execution. |
| Current state | `draft` or `pending` |
| Action | Reject payroll with QA reason. |
| Expected new state | `rejected`; audit trail updated. |
| Verification query/API/page | Payroll Detail page status and audit/history area. |
| Rollback/cleanup guidance | Do not direct-update status unless an approved rollback process exists. |
| Data-changing risk | High |
| Evidence path | `qa/final-regression/evidence/mutations/payroll/` |
| Result | NOT RUN |

### I3. Mark Paid

| Field | Value |
| --- | --- |
| Test ID | MUT-PAY-PAID-01 |
| Role/account | `accountant01` or `admin` |
| Preconditions | A third dedicated QA payroll exists with status `approved`. |
| Required permission | `payroll.pay` |
| Target record ID | Fill before execution. |
| Current state | `approved` |
| Action | Mark payroll as paid. |
| Expected new state | `paid`; `paid_at` is set; audit trail updated. |
| Verification query/API/page | Payroll Detail page status, paid date, and audit/history area. |
| Rollback/cleanup guidance | Do not direct-update paid state unless an approved rollback process exists. |
| Data-changing risk | High |
| Evidence path | `qa/final-regression/evidence/mutations/payroll/` |
| Result | NOT RUN |

Rules:

- Do not use the same payroll record for approve, reject, and mark paid.
- Prepare separate records for each transition.

## J. Violation Workflow

### J1. Admin Violation CRUD

| Field | Value |
| --- | --- |
| Test ID | MUT-VIO-CRUD-01 |
| Role/account | `admin` |
| Preconditions | A disposable driver exists or is selected. |
| Required permission | `violation.manage` |
| Target record ID | Fill after create. |
| Current state | No QA violation exists with selected QA code/content. |
| Action | Create, edit, then delete one QA violation. |
| Expected new state | Violation is created, updated, then deleted/soft-deleted according to current behavior. |
| Verification query/API/page | Violations page filters by driver/status/level. |
| Rollback/cleanup guidance | Delete only the QA violation created by this test. |
| Data-changing risk | Medium |
| Evidence path | `qa/final-regression/evidence/mutations/violations/` |
| Result | NOT RUN |

### J2. Appeal Violation

| Field | Value |
| --- | --- |
| Test ID | MUT-VIO-APPEAL-01 |
| Role/account | `admin` if current policy allows appeal through `violation.manage` |
| Preconditions | A dedicated QA violation exists in an appeal-eligible state. |
| Required permission | `violation.manage` |
| Target record ID | Fill before execution. |
| Current state | Appeal-eligible status, such as `open` if supported. |
| Action | Submit appeal reason. |
| Expected new state | `appealed` or current system-defined appealed state. |
| Verification query/API/page | Violations page status and appeal reason. |
| Rollback/cleanup guidance | Do not reuse for resolve unless the appealed state remains resolvable by design. |
| Data-changing risk | Medium |
| Evidence path | `qa/final-regression/evidence/mutations/violations/` |
| Result | NOT RUN |

### J3. Resolve Violation

| Field | Value |
| --- | --- |
| Test ID | MUT-VIO-RESOLVE-01 |
| Role/account | `manager01` |
| Preconditions | A dedicated QA violation exists in a resolve-eligible state. |
| Required permission | `violation.resolve` |
| Target record ID | Fill before execution. |
| Current state | `open` or `appealed`, depending on current workflow. |
| Action | Resolve violation with QA resolution note. |
| Expected new state | `resolved`; Manager still cannot see CRUD/Appeal. |
| Verification query/API/page | Violations page status and action visibility. |
| Rollback/cleanup guidance | Do not direct-rollback unless an approved process exists. |
| Data-changing risk | High |
| Evidence path | `qa/final-regression/evidence/mutations/violations/` |
| Result | NOT RUN |

Rules:

- Do not use the same violation for CRUD, appeal, and resolve if state transitions would invalidate later tests.
- Manager should see Resolve only, not Create/Edit/Delete/Appeal.

## Test Data Naming Convention

Recommended prefixes:

- `QA_`
- `REG_`
- `TEST_`

Examples:

- `QA_DRV_001`
- `QA_COURSE_001`
- `QA_ATT_20260617`
- `QA_LEAVE_APPROVE_001`
- `QA_VIO_RESOLVE_001`

Do not use names that look like real business data.

## Cleanup Strategy

- Clean up QA records through UI/API when the system supports it.
- Prefer soft-delete behavior where the module already uses soft delete.
- Do not direct-delete records from the database unless the user asks for a separate controlled cleanup plan.
- Treat approval, payroll, paid, resolved, and closed states as hard to rollback.
- Use a test database or backup before payroll mutations.
- Record every created QA record ID in the result notes.

## Evidence Checklist

Use the following evidence paths:

- `qa/final-regression/evidence/mutations/drivers/`
- `qa/final-regression/evidence/mutations/attendance/`
- `qa/final-regression/evidence/mutations/training/`
- `qa/final-regression/evidence/mutations/leave/`
- `qa/final-regression/evidence/mutations/payroll/`
- `qa/final-regression/evidence/mutations/violations/`

Evidence should include:

- Screenshot before action.
- Screenshot or API response after action.
- Record ID.
- Current state and expected state.
- Verification result.
- Cleanup/rollback note.

Do not include passwords, tokens, or sensitive personal data in evidence.
