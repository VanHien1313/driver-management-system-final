# Leave and Violation Workflow Execution Plan - Phase 6.8.2c.2

Status: EXECUTED - PASS

This plan prepares controlled Leave and Violation workflow regression only. Do not run POST, PUT, PATCH, or DELETE until execution is explicitly approved.

## Safety Rules

- Use only QA records declared in this plan.
- Do not edit or delete existing business records.
- Do not use SQL DELETE or direct SQL UPDATE for cleanup.
- Do not run Payroll, Driver self-service leave, migrations, or seed scripts.
- Do not print tokens or passwords in evidence.
- Run workflows sequentially, not in parallel.
- Record every created ID immediately after create.

## Readiness Summary

| Item | Value |
| --- | --- |
| Database | DriverManagementDB dev/test, confirmed by user |
| Restore capability | Database can be rebuilt from `Database.sql`, confirmed by user |
| QA suffix | `REG617B` |
| Driver target | Driver ID `1`, driver_code `DRV001`, status `active` |
| Leave window | `2027-02-01` through `2027-02-06` |
| Violation dates | `2027-02-01`, `2027-02-02`, `2027-02-03` |
| Read-only checks | No QA reason/code/content duplicates; no leave overlap in selected leave window |
| Mutation executed in preparation | 0 |
| Controlled execution result | 6/6 workflow PASS; mutation outside scope 0 |

## Source-Verified Endpoints and Permissions

### Leave

| Action | Method | Endpoint | Required permission | Status condition |
| --- | --- | --- | --- | --- |
| List | GET | `/api/leave-requests` | `leave.view` | N/A |
| Detail | GET | `/api/leave-requests/:id` | `leave.view` | N/A |
| Create | POST | `/api/leave-requests` | `leave.manage` | Creates `pending` unless status is supplied |
| Update | PUT | `/api/leave-requests/:id` | `leave.manage` | Only `pending` records |
| Delete | DELETE | `/api/leave-requests/:id` | `leave.manage` | Only `pending` records |
| Approve | POST | `/api/leave-requests/:id/approve` | `leave.approve` | Only `pending` records |
| Reject | POST | `/api/leave-requests/:id/reject` | `leave.approve` | Only `pending` records |

Allowed create/update values:

- `leave_type`: `annual`, `sick`, `personal`, `maternity`, `unpaid`
- create/update `status`: `pending`, `cancelled`
- list filter `status`: `pending`, `approved`, `rejected`, `cancelled`
- dates use `YYYY-MM-DD`

### Violations

| Action | Method | Endpoint | Required permission | Status condition |
| --- | --- | --- | --- | --- |
| List | GET | `/api/violations` | `violation.view` | N/A |
| Detail | GET | `/api/violations/:id` | `violation.view` | N/A |
| Create | POST | `/api/violations` | `violation.manage` | Creates `open` unless status is supplied |
| Update | PUT | `/api/violations/:id` | `violation.manage` | Any non-deleted record |
| Delete | DELETE | `/api/violations/:id` | `violation.manage` | Any non-deleted record |
| Appeal | POST | `/api/violations/:id/appeal` | `violation.manage` | Any status except `resolved`; UI also hides for `dismissed` or already appealed |
| Resolve | POST | `/api/violations/:id/resolve` | `violation.resolve` | Any status except `resolved` |

Allowed values:

- `level`: `light`, `medium`, `severe`
- `status`: `open`, `resolved`, `appealed`, `dismissed`
- `is_appealed`: boolean
- dates use `YYYY-MM-DD`

## Role Matrix Checks

Read-only role/permission inspection confirmed:

| Role | Expected access for this phase |
| --- | --- |
| ADMIN | `leave.view`, `leave.manage`, `leave.approve`, `violation.view`, `violation.manage`, `violation.resolve` |
| HR | `leave.view`, `leave.manage`; no `leave.approve` |
| MANAGER | `leave.view`, `leave.approve`, `violation.view`, `violation.resolve`; no `leave.manage`, no `violation.manage` |

## QA Records

### Leave QA Records

| Purpose | QA marker | Date range | Initial payload |
| --- | --- | --- | --- |
| CRUD | `QA_LEAVE_CRUD_REG617B` | `2027-02-01` to `2027-02-02` | `driver_id=1`, `leave_type=annual`, `status=pending` |
| Approve | `QA_LEAVE_APPROVE_REG617B` | `2027-02-04` to `2027-02-04` | `driver_id=1`, `leave_type=sick`, `status=pending` |
| Reject | `QA_LEAVE_REJECT_REG617B` | `2027-02-05` to `2027-02-06` | `driver_id=1`, `leave_type=unpaid`, `status=pending` |

### Violation QA Records

| Purpose | QA code/content | Date | Initial payload |
| --- | --- | --- | --- |
| CRUD | `QA_VIO_CRUD_REG617B` | `2027-02-01` | `driver_id=1`, `level=light`, `penalty_amount=100000`, `status=open`, `is_appealed=false` |
| Appeal | `QA_VIO_APPEAL_REG617B` | `2027-02-02` | `driver_id=1`, `level=medium`, `penalty_amount=50000`, `status=open`, `is_appealed=false` |
| Resolve | `QA_VIO_RESOLVE_REG617B` | `2027-02-03` | `driver_id=1`, `level=severe`, `penalty_amount=200000`, `status=open`, `is_appealed=false` |

## Execution Order

### A. Leave Workflows

#### MUT-LEAVE-HR-CRUD-01

| Field | Value |
| --- | --- |
| Result | NOT RUN |
| Preconditions | Driver ID `1` exists and is active; no overlap for `2027-02-01` to `2027-02-03`; QA reason does not exist. |
| Account | `hr01` |
| Create endpoint | `POST /api/leave-requests` |
| Create payload | `{"driver_id":1,"leave_type":"annual","start_date":"2027-02-01","end_date":"2027-02-02","reason":"QA_LEAVE_CRUD_REG617B","status":"pending"}` |
| Expected create result | HTTP 201/200; response status `pending`; response reason `QA_LEAVE_CRUD_REG617B`. |
| Created record ID field | `id` |
| Verify create | `GET /api/leave-requests/:id` and/or list filter `driver_id=1&status=pending`. |
| Update endpoint | `PUT /api/leave-requests/:id` |
| Update payload | `{"driver_id":1,"leave_type":"personal","start_date":"2027-02-01","end_date":"2027-02-03","reason":"QA_LEAVE_CRUD_REG617B_UPDATED","status":"pending"}` |
| Expected update result | HTTP 200; status remains `pending`; reason changed to updated marker. |
| Delete endpoint | `DELETE /api/leave-requests/:id` |
| Expected delete result | HTTP 204; subsequent detail GET returns not found or list no longer includes record. |
| Cleanup rule | Delete only this pending QA record. |
| Evidence filenames | `evidence/mutations/leave/leave-crud-create.png`, `leave-crud-update.png`, `leave-crud-delete.png` |

#### MUT-LEAVE-APPROVE-01

| Field | Value |
| --- | --- |
| Result | NOT RUN |
| Preconditions | Dedicated pending QA leave exists for approve only. |
| Create account | `hr01` |
| Approve account | `manager01` |
| Create payload | `{"driver_id":1,"leave_type":"sick","start_date":"2027-02-04","end_date":"2027-02-04","reason":"QA_LEAVE_APPROVE_REG617B","status":"pending"}` |
| Expected create result | Pending leave created for driver ID `1`. |
| Created record ID field | `id` |
| Approve endpoint | `POST /api/leave-requests/:id/approve` |
| Approve payload | `{"note":"QA_LEAVE_APPROVE_REG617B approved by regression"}` |
| Expected approve result | HTTP 200; status `approved`; `approved_at` populated. |
| Verify | `GET /api/leave-requests/:id`; UI row status Approved. |
| Cleanup rule | Do not direct rollback. Keep approved QA record as evidence unless system supports safe cleanup. |
| Evidence filenames | `evidence/mutations/leave/leave-approve-create.png`, `leave-approve-result.png` |

#### MUT-LEAVE-REJECT-01

| Field | Value |
| --- | --- |
| Result | NOT RUN |
| Preconditions | Dedicated pending QA leave exists for reject only. |
| Create account | `hr01` |
| Reject account | `manager01` |
| Create payload | `{"driver_id":1,"leave_type":"unpaid","start_date":"2027-02-05","end_date":"2027-02-06","reason":"QA_LEAVE_REJECT_REG617B","status":"pending"}` |
| Expected create result | Pending leave created for driver ID `1`. |
| Created record ID field | `id` |
| Reject endpoint | `POST /api/leave-requests/:id/reject` |
| Reject payload | `{"reason":"QA_LEAVE_REJECT_REG617B rejected by regression"}` |
| Expected reject result | HTTP 200; status `rejected`; `rejected_reason` populated. |
| Verify | `GET /api/leave-requests/:id`; UI row status Rejected. |
| Cleanup rule | Do not direct rollback. Keep rejected QA record as evidence unless system supports safe cleanup. |
| Evidence filenames | `evidence/mutations/leave/leave-reject-create.png`, `leave-reject-result.png` |

Required visibility checks during Leave execution:

- HR must see Create/Edit/Delete for pending leave and must not see Approve/Reject.
- Manager must not see Create/Edit/Delete and must see Approve/Reject only for pending leave.

### B. Violation Workflows

#### MUT-VIO-CRUD-01

| Field | Value |
| --- | --- |
| Result | NOT RUN |
| Preconditions | Driver ID `1` exists and is active; QA code/content do not exist. |
| Account | `admin` |
| Create endpoint | `POST /api/violations` |
| Create payload | `{"driver_id":1,"violation_code":"QA_VIO_CRUD_REG617B","violation_date":"2027-02-01","content":"QA_VIO_CRUD_REG617B","level":"light","penalty_amount":100000,"action":"QA_VIO_CRUD_REG617B initial action","status":"open","is_appealed":false}` |
| Expected create result | HTTP 201/200; response status `open`; code/content match QA marker. |
| Created record ID field | `id` |
| Verify create | `GET /api/violations/:id` and/or list filter `driver_id=1&status=open`. |
| Update endpoint | `PUT /api/violations/:id` |
| Update payload | `{"driver_id":1,"violation_code":"QA_VIO_CRUD_REG617B","violation_date":"2027-02-01","content":"QA_VIO_CRUD_REG617B_UPDATED","level":"medium","penalty_amount":150000,"action":"QA_VIO_CRUD_REG617B updated action","status":"open","is_appealed":false}` |
| Expected update result | HTTP 200; content, level, penalty, and action are updated. |
| Delete endpoint | `DELETE /api/violations/:id` |
| Expected delete result | HTTP 204; subsequent detail GET returns not found or list no longer includes record. |
| Cleanup rule | Delete only this QA violation record. |
| Evidence filenames | `evidence/mutations/violations/vio-crud-create.png`, `vio-crud-update.png`, `vio-crud-delete.png` |

#### MUT-VIO-APPEAL-01

| Field | Value |
| --- | --- |
| Result | NOT RUN |
| Preconditions | Dedicated open QA violation exists for appeal only. |
| Account | `admin` |
| Create payload | `{"driver_id":1,"violation_code":"QA_VIO_APPEAL_REG617B","violation_date":"2027-02-02","content":"QA_VIO_APPEAL_REG617B","level":"medium","penalty_amount":50000,"action":"QA_VIO_APPEAL_REG617B initial action","status":"open","is_appealed":false}` |
| Expected create result | Open, non-appealed violation created for driver ID `1`. |
| Created record ID field | `id` |
| Appeal endpoint | `POST /api/violations/:id/appeal` |
| Appeal payload | `{"action":"QA_VIO_APPEAL_REG617B appeal note"}` |
| Expected appeal result | HTTP 200; status `appealed`; `is_appealed=true`; action updated. |
| Verify | `GET /api/violations/:id`; UI row status Appealed. |
| Cleanup rule | Do not reuse for resolve unless approved. Keep appealed QA record as evidence unless safe cleanup is supported. |
| Evidence filenames | `evidence/mutations/violations/vio-appeal-create.png`, `vio-appeal-result.png` |

#### MUT-VIO-RESOLVE-01

| Field | Value |
| --- | --- |
| Result | NOT RUN |
| Preconditions | Dedicated open QA violation exists for resolve only. |
| Create account | `admin` |
| Resolve account | `manager01` |
| Create payload | `{"driver_id":1,"violation_code":"QA_VIO_RESOLVE_REG617B","violation_date":"2027-02-03","content":"QA_VIO_RESOLVE_REG617B","level":"severe","penalty_amount":200000,"action":"QA_VIO_RESOLVE_REG617B initial action","status":"open","is_appealed":false}` |
| Expected create result | Open, non-resolved violation created for driver ID `1`. |
| Created record ID field | `id` |
| Resolve endpoint | `POST /api/violations/:id/resolve` |
| Resolve payload | `{"action":"QA_VIO_RESOLVE_REG617B resolved by manager","resolved_at":"2027-02-04"}` |
| Expected resolve result | HTTP 200; status `resolved`; `resolved_at` populated. |
| Verify | `GET /api/violations/:id`; UI row status Resolved. |
| Cleanup rule | Do not direct rollback. Keep resolved QA record as evidence unless system supports safe cleanup. |
| Evidence filenames | `evidence/mutations/violations/vio-resolve-create.png`, `vio-resolve-result.png` |

Required visibility checks during Violation execution:

- Admin must see Create/Edit/Delete/Appeal and Resolve where workflow conditions allow.
- Manager must not see Create/Edit/Delete/Appeal.
- Manager must see Resolve only for non-resolved records.

## Read-Only Checks Performed

| Check | Result |
| --- | --- |
| Role permission matrix for ADMIN/HR/MANAGER | Matched expected permissions for Leave and Violation workflows |
| Active QA driver with `QA_DRV_REG%` | None currently active |
| Selected driver ID `1` | Exists as `DRV001`, status `active`, `is_deleted=0` |
| Leave overlap for driver ID `1`, `2027-02-01` to `2027-02-06` | 0 rows |
| Existing leave QA reasons for `REG617B` | 0 rows |
| Existing violation QA codes for `REG617B` | 0 rows |
| Existing violation QA contents for `REG617B` | 0 rows |
| Existing violation rows for driver ID `1` on selected dates | 0 rows |

## Execution Result Tracking

Executed on 2026-06-17 by controlled PowerShell API regression. No token or password was recorded.

| Workflow | Created ID | Create | Update / Transition | Cleanup | Result |
| --- | --- | --- | --- | --- | --- |
| Leave CRUD | 19 | Created and verified pending QA leave for driver ID 1 | Updated reason/type/date range and verified | Deleted by API; post-delete GET returned 404; final SELECT `is_deleted=1` | PASS |
| Leave Approve | 20 | HR created and verified pending QA leave for driver ID 1 | Manager approved; verified status `approved` | Retained as evidence | PASS |
| Leave Reject | 21 | HR created and verified pending QA leave for driver ID 1 | Manager rejected; verified status `rejected` and rejected reason | Retained as evidence | PASS |
| Violation CRUD | 5 | Admin created and verified open QA violation for driver ID 1 | Updated content/level/penalty/action and verified | Deleted by API; post-delete GET returned 404; final SELECT `is_deleted=1` | PASS |
| Violation Appeal | 6 | Admin created and verified open non-appealed QA violation | Admin appealed; verified status `appealed` and `is_appealed=true` | Retained as evidence | PASS |
| Violation Resolve | 7 | Admin created and verified open QA violation | Manager resolved; verified status `resolved` and `resolved_at=2027-02-04` | Retained as evidence | PASS |

## Retained QA Records

| Entity | Record ID | QA marker | Final status | Cleanup status | Reason retained |
| --- | ---: | --- | --- | --- | --- |
| Leave request | 20 | `QA_LEAVE_APPROVE_REG617B` | `approved` | Retained | Approved workflow is not rolled back directly |
| Leave request | 21 | `QA_LEAVE_REJECT_REG617B` | `rejected` | Retained | Rejected workflow is not rolled back directly |
| Violation | 6 | `QA_VIO_APPEAL_REG617B` | `appealed` | Retained | Appealed workflow is not rolled back directly |
| Violation | 7 | `QA_VIO_RESOLVE_REG617B` | `resolved` | Retained | Resolved workflow is not rolled back directly |

## Evidence

- `qa/final-regression/evidence/mutations/leave/leave-reg617b-api-results.md`
- `qa/final-regression/evidence/mutations/violations/violations-reg617b-api-results.md`
