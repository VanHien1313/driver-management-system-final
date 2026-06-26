# Low-Risk CRUD Execution Plan - Phase 6.8.2c.1

Purpose: prepare controlled execution steps for low-risk CRUD mutation workflows only.

Scope:

1. Driver CRUD
2. Attendance CRUD
3. Training Course CRUD
4. Training Result CRUD
5. Driver Evaluation CRUD

This file is preparation only. Do not run POST/PUT/PATCH/DELETE until the user explicitly confirms execution data and timing.

## Global Execution Rules

- Do not run Leave approval, Violation resolve/appeal, Payroll Generate/Close/Approve/Reject/Mark Paid in this phase.
- Do not run migrations or seed scripts.
- Do not edit existing business records.
- Use QA-only names and values.
- Use one run suffix for all related records, for example `REG01` or a timestamp suffix.
- Keep all results as `NOT RUN` until the user executes the workflow and provides evidence.

## Shared Naming Convention

Selected suffix for the next controlled low-risk CRUD run:

```text
<RUN_SUFFIX> = REG617A
```

Selected QA values:

```text
Driver code:          QA_DRV_REG617A
Driver full name:     QA Driver REG617A
Citizen ID:           QA_CIT_REG617A
Phone:                0906170001
Emergency phone:      0806170001
Email:                qa.driver.reg617a@example.test
Course code:          QA_COURSE_REG617A
Course name:          QA Course REG617A
Certificate number:   QA_CERT_REG617A
Attendance note:      QA_ATT_REG617A
Evaluation note:      QA_EVAL_REG617A
Attendance date:      2026-12-17
Evaluation period:    12/2026
```

Important:

- The selected values were checked with read-only SQL SELECT statements on 2026-06-17.
- `phone` is 10 digits and matches backend validation.
- Driver `email` is not unique in the Prisma driver model, but the selected value was still checked.
- Do not link the QA driver to an existing user unless that is explicitly part of a separate account-link test.

## Read-Only Uniqueness Checks

All checks below were read-only SELECT checks.

| Check | Value | Result |
| --- | --- | --- |
| Driver code exists | `QA_DRV_REG617A` | 0 rows |
| Driver citizen ID exists | `QA_CIT_REG617A` | 0 rows |
| Driver phone exists | `0906170001` | 0 rows |
| Driver email exists | `qa.driver.reg617a@example.test` | 0 rows |
| Course code exists | `QA_COURSE_REG617A` | 0 rows |
| Attendance date active rows, any driver | `2026-12-17` | 0 rows |
| Evaluation period active rows, any driver | `12/2026` | 0 rows |

Execution readiness conclusion: **EXECUTED - PASS**.

## Execution Summary - 2026-06-17

Tester: Controlled low-risk CRUD regression via authenticated API calls.

| Workflow | Role | Record ID | Create | Update | Delete/Cleanup | Verification | Result | Evidence |
| --- | --- | ---: | --- | --- | --- | --- | --- | --- |
| Driver CRUD | `admin` | 10 | PASS | PASS | PASS, `is_deleted=1` | `GET /api/drivers/:id`, SELECT cleanup check | PASS | `qa/final-regression/evidence/mutations/drivers/` |
| Attendance CRUD | `admin` | 6 | PASS | PASS | PASS, `is_deleted=1` | `GET /api/attendance/:id`, SELECT cleanup check | PASS | `qa/final-regression/evidence/mutations/attendance/` |
| Training Course CRUD | `admin` | 5 | PASS | PASS | PASS, post-delete GET returned 404 | `GET /api/training/courses/:id`; supplemental `QA_COURSE_FIX_REG617C` run | PASS | `qa/final-regression/evidence/mutations/training/training-course-reg617c-results.md` |
| Training Result CRUD | `admin` | 9 | PASS | PASS | PASS, `is_deleted=1` | `GET /api/training/results/:id`, SELECT cleanup check | PASS | `qa/final-regression/evidence/mutations/training/` |
| Driver Evaluation CRUD | `admin` | 2 | PASS | PASS | PASS, `is_deleted=1` | `GET /api/training/evaluations/:id`, SELECT cleanup check | PASS | `qa/final-regression/evidence/mutations/training/` |

Mutation outside scope: 0.

No Leave, Violation, Payroll, or Driver self-service leave workflow was executed.

## Source Verification

Endpoints and payloads were verified from:

- `frontend/src/api/driverApi.js`
- `frontend/src/api/attendanceApi.js`
- `frontend/src/api/trainingApi.js`
- `frontend/src/pages/DriversPage.jsx`
- `frontend/src/pages/AttendancePage.jsx`
- `frontend/src/pages/TrainingCoursesPage.jsx`
- `frontend/src/pages/TrainingResultsPage.jsx`
- `frontend/src/pages/DriverEvaluationsPage.jsx`
- `backend-node/src/drivers/dto/create-driver.dto.ts`
- `backend-node/src/drivers/dto/update-driver.dto.ts`
- `backend-node/src/attendance/dto/create-attendance.dto.ts`
- `backend-node/src/attendance/dto/update-attendance.dto.ts`
- `backend-node/src/training/courses/dto/create-training-course.dto.ts`
- `backend-node/src/training/courses/dto/update-training-course.dto.ts`
- `backend-node/src/training/results/dto/create-training-result.dto.ts`
- `backend-node/src/training/results/dto/update-training-result.dto.ts`
- `backend-node/src/training/evaluations/dto/create-evaluation.dto.ts`
- `backend-node/src/training/evaluations/dto/update-evaluation.dto.ts`
- Related controllers and services for permissions, duplicate checks, IDs, and soft-delete behavior.

## A. Driver CRUD

| Field | Value |
| --- | --- |
| Test ID | MUT-DRV-01 |
| Result | PASS |
| Account | `admin` preferred; `hr01` allowed only if role has all required driver permissions |
| Required permissions | `driver.create`, `driver.update`, `driver.delete`, plus `driver.view` for verification |
| Frontend page | `/drivers` |
| Endpoints | `POST /api/drivers`, `PUT /api/drivers/:driver_id`, `DELETE /api/drivers/:driver_id`, `GET /api/drivers?search=...` |
| Created record ID field | `id` from create response |
| Unique conditions | `driver_code`, `citizen_id`, and `phone` must be unique. Service duplicate checks do not restrict to `is_deleted=false`, so do not reuse values from deleted records. |
| Delete behavior | Soft-delete: service sets `is_deleted=true`, `deleted_at`, `deleted_by`; delete endpoint returns 204. |
| Evidence folder | `qa/final-regression/evidence/mutations/drivers/` |

### Required Fields

- `driver_code`
- `full_name`
- `date_of_birth`
- `citizen_id`
- `phone`
- `hire_date`

### Raw Enum Values

- `gender`: `male`, `female`, `other`
- `status`: `active`, `probation`, `suspended`, `terminated`

### Create Payload

```json
{
  "driver_code": "QA_DRV_REG617A",
  "full_name": "QA Driver REG617A",
  "date_of_birth": "1990-01-15",
  "gender": "male",
  "citizen_id": "QA_CIT_REG617A",
  "phone": "0906170001",
  "email": "qa.driver.reg617a@example.test",
  "address": "QA Address REG617A",
  "emergency_contact": "QA Contact REG617A",
  "emergency_phone": "0806170001",
  "hire_date": "2026-06-17",
  "status": "probation"
}
```

Do not include `user_id` unless a separate account-link scenario is approved.

### Update Payload

```json
{
  "full_name": "QA Driver REG617A Updated",
  "phone": "0706170001",
  "email": "qa.driver.updated.reg617a@example.test",
  "address": "QA Updated Address REG617A",
  "emergency_contact": "QA Updated Contact REG617A",
  "emergency_phone": "0606170001",
  "status": "active"
}
```

### Execution Checklist

| Step | Action | Expected Result | Evidence Filename |
| ---: | --- | --- | --- |
| 1 | Confirm no existing driver uses QA code/citizen/phone. | No matching active or deleted values are found. | `drivers-01-precheck.png` or note |
| 2 | Create driver from `/drivers` or `POST /api/drivers`. | Response includes `id`, `driver_code`, and `status`. | `drivers-02-created.png` |
| 3 | Record created `id`. | Target ID is captured for update/delete. | `drivers-03-id-note.txt` |
| 4 | Search `/drivers` by QA code. | Created driver is visible. | `drivers-04-search-created.png` |
| 5 | Update same driver only. | Response keeps same `id` and updated fields. | `drivers-05-updated.png` |
| 6 | Search by QA code/name. | Updated values are visible. | `drivers-06-search-updated.png` |
| 7 | Delete same QA driver. | Endpoint/UI reports success; row disappears from active list. | `drivers-07-deleted.png` |
| 8 | Verify by search/API. | QA driver no longer appears in active `/drivers` list. | `drivers-08-verify-delete.png` |

Cleanup rule: delete only the QA driver created in this test.

## B. Attendance CRUD

| Field | Value |
| --- | --- |
| Test ID | MUT-ATT-01 |
| Result | PASS |
| Account | `accountant01` preferred; `admin` allowed |
| Required permissions | `attendance.manage`, plus `attendance.view` for verification |
| Frontend page | `/attendance` |
| Endpoints | `POST /api/attendance`, `PUT /api/attendance/:id`, `DELETE /api/attendance/:id`, `GET /api/attendance?driver_id=...&from_date=...&to_date=...` |
| Created record ID field | `id` from create response; response serializes it as string |
| Unique conditions | Active attendance is unique by `driver_id + work_date`; service checks `is_deleted=false`. |
| Delete behavior | Soft-delete: service sets `is_deleted=true`, `deleted_at`; delete endpoint returns 204. |
| Evidence folder | `qa/final-regression/evidence/mutations/attendance/` |

### Required Fields

- `driver_id`
- `work_date`

Frontend validation also sends numeric defaults for:

- `total_hours`
- `overtime_hours`
- `trip_count`
- `check_in_source`

### Raw Enum Values

- `status`: `present`, `absent`, `leave`, `holiday`, `half_day`
- `check_in_source`: `manual`, `gps`, `app`, `card`

### Create Payload

```json
{
  "driver_id": "<CREATED_QA_DRIVER_ID>",
  "work_date": "2026-12-17",
  "status": "present",
  "check_in": "08:00",
  "check_out": "17:00",
  "total_hours": 8,
  "overtime_hours": 0,
  "trip_count": 1,
  "check_in_source": "manual",
  "note": "QA_ATT_REG617A"
}
```

Do not include `approved_by` unless a valid approver user ID has been confirmed.

### Update Payload

```json
{
  "driver_id": "<CREATED_QA_DRIVER_ID>",
  "work_date": "2026-12-17",
  "status": "half_day",
  "check_in": "08:30",
  "check_out": "12:30",
  "total_hours": 4,
  "overtime_hours": 0,
  "trip_count": 0,
  "check_in_source": "manual",
  "note": "QA_ATT_REG617A updated"
}
```

### Execution Checklist

| Step | Action | Expected Result | Evidence Filename |
| ---: | --- | --- | --- |
| 1 | Confirm selected driver exists and date has no active attendance. | No duplicate active `driver_id + work_date`. | `attendance-01-precheck.png` or note |
| 2 | Create attendance. | Response includes `id`, `driver_id`, `work_date`, `status`. | `attendance-02-created.png` |
| 3 | Record created `id`. | Target ID captured as string or number. | `attendance-03-id-note.txt` |
| 4 | Filter by driver/date. | Created row is visible. | `attendance-04-filter-created.png` |
| 5 | Update same attendance. | Response keeps same `id` and updated values. | `attendance-05-updated.png` |
| 6 | Filter by driver/date again. | Updated values are visible. | `attendance-06-filter-updated.png` |
| 7 | Delete same QA attendance. | Endpoint/UI reports success; row disappears from active list. | `attendance-07-deleted.png` |
| 8 | Verify by filter/API. | QA attendance no longer appears in active list. | `attendance-08-verify-delete.png` |

Cleanup rule: delete only the attendance record created in this test.

## C. Training Course CRUD

| Field | Value |
| --- | --- |
| Test ID | MUT-TRN-COURSE-01 |
| Result | PASS |
| Account | `hr01` or `admin` |
| Required permissions | `training.manage`, plus `training.view` for verification |
| Frontend page | `/training/courses` |
| Endpoints | `POST /api/training/courses`, `PUT /api/training/courses/:id`, `DELETE /api/training/courses/:id`, `GET /api/training/courses?search=...` |
| Created record ID field | `id` from create response |
| Unique conditions | Active `course_code` must be unique; duplicate check excludes `is_deleted=true`. |
| Delete behavior | Soft-delete: service sets `is_deleted=true`, `deleted_at`; delete endpoint returns 204. |
| Evidence folder | `qa/final-regression/evidence/mutations/training/` |

Supplemental execution note: the original course ID 4 was created and deleted before the update step, so it remained blocked until a separate QA course `QA_COURSE_FIX_REG617C` was executed. Supplemental course ID 5 completed create, verify, update, verify, delete, and cleanup verification on 2026-06-17.

### Required Fields

- `course_code`
- `course_name`

### Raw Enum Values

- `status`: `scheduled`, `ongoing`, `completed`, `cancelled`

### Create Payload

```json
{
  "course_code": "QA_COURSE_REG617A",
  "course_name": "QA Course REG617A",
  "description": "QA training course for regression REG617A",
  "instructor": "QA Instructor",
  "max_score": 100,
  "pass_score": 60,
  "is_mandatory": false,
  "start_date": "2026-06-17",
  "end_date": "2026-06-18",
  "status": "scheduled"
}
```

### Update Payload

```json
{
  "course_code": "QA_COURSE_REG617A",
  "course_name": "QA Course REG617A Updated",
  "description": "QA training course updated REG617A",
  "instructor": "QA Instructor Updated",
  "max_score": 100,
  "pass_score": 70,
  "is_mandatory": true,
  "start_date": "2026-06-17",
  "end_date": "2026-06-19",
  "status": "ongoing"
}
```

### Execution Checklist

| Step | Action | Expected Result | Evidence Filename |
| ---: | --- | --- | --- |
| 1 | Confirm QA course code is not active. | No active course with QA code. | `training-course-01-precheck.png` or note |
| 2 | Create course. | Response includes `id`, `course_code`, `status`. | `training-course-02-created.png` |
| 3 | Record created `id`. | Target ID captured. | `training-course-03-id-note.txt` |
| 4 | Search/filter by QA course code. | Created course is visible. | `training-course-04-search-created.png` |
| 5 | Update same course. | Same `id`; updated fields visible. | `training-course-05-updated.png` |
| 6 | Search/filter again. | Updated values are visible. | `training-course-06-search-updated.png` |
| 7 | Delete same QA course. | Endpoint/UI reports success; row disappears from active list. | `training-course-07-deleted.png` |
| 8 | Verify by search/API. | QA course no longer appears in active list. | `training-course-08-verify-delete.png` |

Cleanup rule: delete only the QA course created in this test. If Training Result depends on this course, run result cleanup before deleting the course.

## D. Training Result CRUD

| Field | Value |
| --- | --- |
| Test ID | MUT-TRN-RESULT-01 |
| Result | PASS |
| Account | `hr01` or `admin` |
| Required permissions | `training.manage`, plus `training.view` for verification |
| Frontend page | `/training/results` |
| Endpoints | `POST /api/training/results`, `PUT /api/training/results/:id`, `DELETE /api/training/results/:id`, `GET /api/training/results?driver_id=...&course_id=...` |
| Created record ID field | `id` from create response |
| Unique conditions | Active result is unique by `driver_id + course_id + attempt_number`. |
| Delete behavior | Soft-delete: service sets `is_deleted=true`, `deleted_at`; delete endpoint returns 204. |
| Evidence folder | `qa/final-regression/evidence/mutations/training/` |

### Required Fields

- `driver_id`
- `course_id`

Frontend sends:

- `attempt_number` as a positive integer, default `1`.

### Raw Enum Values

- Response/filter `result`: `pending`, `pass`, `fail`
- Create/update payload does not send `result`; backend derives it from `score` and course pass/max score logic.

### Create Payload

```json
{
  "driver_id": "<CREATED_QA_DRIVER_ID>",
  "course_id": "<CREATED_QA_COURSE_ID>",
  "attempt_number": 1,
  "score": 85,
  "completed_at": "2026-06-17",
  "certificate_number": "QA_CERT_REG617A"
}
```

### Update Payload

```json
{
  "driver_id": "<CREATED_QA_DRIVER_ID>",
  "course_id": "<CREATED_QA_COURSE_ID>",
  "attempt_number": 1,
  "score": 90,
  "completed_at": "2026-06-18",
  "certificate_number": "QA_CERT_REG617A_UPD"
}
```

### Execution Checklist

| Step | Action | Expected Result | Evidence Filename |
| ---: | --- | --- | --- |
| 1 | Confirm selected driver and course exist. | Both dependencies exist and are not deleted. | `training-result-01-dependencies.png` or note |
| 2 | Confirm no active result exists for driver/course/attempt. | No duplicate active result. | `training-result-02-precheck.png` or note |
| 3 | Create result. | Response includes `id`, `driver_id`, `course_id`, `attempt_number`, derived `result`. | `training-result-03-created.png` |
| 4 | Record created `id`. | Target ID captured. | `training-result-04-id-note.txt` |
| 5 | Filter by driver/course. | Created result is visible. | `training-result-05-filter-created.png` |
| 6 | Update same result. | Same `id`; updated score/certificate visible. | `training-result-06-updated.png` |
| 7 | Filter again. | Updated values are visible. | `training-result-07-filter-updated.png` |
| 8 | Delete same QA result. | Endpoint/UI reports success; row disappears from active list. | `training-result-08-deleted.png` |
| 9 | Verify by filter/API. | QA result no longer appears in active list. | `training-result-09-verify-delete.png` |

Cleanup rule: delete the QA training result before deleting the QA course dependency.

## E. Driver Evaluation CRUD

| Field | Value |
| --- | --- |
| Test ID | MUT-EVAL-01 |
| Result | PASS |
| Account | `hr01` or `admin`, if role has `evaluation.manage` |
| Required permissions | `evaluation.manage`, plus `evaluation.view` for verification |
| Frontend page | `/training/evaluations` |
| Endpoints | `POST /api/training/evaluations`, `PUT /api/training/evaluations/:id`, `DELETE /api/training/evaluations/:id`, `GET /api/training/evaluations?driver_id=...&evaluation_month=...&evaluation_year=...` |
| Created record ID field | `id` from create response |
| Unique conditions | Active evaluation is unique by `driver_id + evaluation_month + evaluation_year`. |
| Delete behavior | Soft-delete: service sets `is_deleted=true`, `deleted_at`, `updated_at`; delete endpoint returns 204. |
| Evidence folder | `qa/final-regression/evidence/mutations/training/` |

### Required Fields

- `driver_id`
- `evaluation_month`
- `evaluation_year`

### Raw Enum Values

- `overall_grade`: `A`, `B`, `C`, `D`, `F`

### Create Payload

```json
{
  "driver_id": "<CREATED_QA_DRIVER_ID>",
  "evaluation_month": 12,
  "evaluation_year": 2026,
  "kpi_score": 80,
  "customer_rating": 4.5,
  "safety_score": 90,
  "overall_grade": "B",
  "manager_note": "QA_EVAL_REG617A",
  "evaluator_id": null,
  "is_acknowledged": false,
  "acknowledged_at": null
}
```

If a valid evaluator user ID is confirmed, `evaluator_id` may be set to that ID. Otherwise use `null` or omit it in UI flow.

### Update Payload

```json
{
  "driver_id": "<CREATED_QA_DRIVER_ID>",
  "evaluation_month": 12,
  "evaluation_year": 2026,
  "kpi_score": 88,
  "customer_rating": 4.8,
  "safety_score": 95,
  "overall_grade": "A",
  "manager_note": "QA_EVAL_REG617A updated",
  "evaluator_id": null,
  "is_acknowledged": true,
  "acknowledged_at": "2026-06-17"
}
```

### Execution Checklist

| Step | Action | Expected Result | Evidence Filename |
| ---: | --- | --- | --- |
| 1 | Confirm selected driver exists. | Driver exists and is not deleted. | `evaluation-01-driver.png` or note |
| 2 | Confirm no active evaluation exists for driver/month/year. | No duplicate active evaluation. | `evaluation-02-precheck.png` or note |
| 3 | Create evaluation. | Response includes `id`, driver/month/year, scores, grade. | `evaluation-03-created.png` |
| 4 | Record created `id`. | Target ID captured. | `evaluation-04-id-note.txt` |
| 5 | Filter by driver/month/year. | Created evaluation is visible. | `evaluation-05-filter-created.png` |
| 6 | Update same evaluation. | Same `id`; updated scores/grade visible. | `evaluation-06-updated.png` |
| 7 | Filter again. | Updated values are visible. | `evaluation-07-filter-updated.png` |
| 8 | Delete same QA evaluation. | Endpoint/UI reports success; row disappears from active list. | `evaluation-08-deleted.png` |
| 9 | Verify by filter/API. | QA evaluation no longer appears in active list. | `evaluation-09-verify-delete.png` |

Cleanup rule: delete only the QA evaluation created in this test.

## Dependencies Still Required Before Execution

Do not start until these are confirmed:

| Dependency | Status |
| --- | --- |
| Database confirmed as test/dev | Confirmed by user |
| Backup confirmed | Rebuild from `Database.sql` confirmed by user; separate backup file TBD |
| QA naming suffix for this run | `REG617A` |
| Unique driver code/citizen/phone/email values | SELECT checks returned 0 rows |
| Existing or QA driver ID for attendance/result/evaluation | Use created QA driver from MUT-DRV-01; ID TBD until execution |
| Safe attendance work date | `2026-12-17`; active rows on that date returned 0 in broad precheck |
| Unique QA course code | `QA_COURSE_REG617A`; SELECT check returned 0 rows |
| Training course ID for result | Use created QA course from MUT-TRN-COURSE-01; ID TBD until execution |
| Evaluation month/year without conflict | `12/2026`; broad active rows precheck returned 0 |

## Risk Notes

- Driver delete is soft-delete but duplicate checks include existing records regardless of `is_deleted`; do not reuse driver code/citizen/phone even after delete.
- Attendance duplicate check ignores soft-deleted records, but use a fresh date anyway to reduce confusion.
- Training Result depends on both driver and course; delete result before deleting its course.
- Evaluation duplicate check uses active `driver_id + evaluation_month + evaluation_year`; choose a deliberately unused period.
- All workflows are data-changing and must be executed only on disposable QA records.
