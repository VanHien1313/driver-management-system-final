# GĐ7.2 Leave Self-Service API Regression Results

Execution time: 2026-06-17T20:41:29  
Executor: Controlled PowerShell API regression  
Scope: `PUT /api/me/leave-requests/:id`, `DELETE /api/me/leave-requests/:id`  
Account under test: `driver01`  
Backend health: HTTP 200  
Mutation outside scope: 0  
Secrets recorded: No token/password stored in this evidence.

## QA Records

| Marker | Record ID | Purpose | Cleanup status |
| --- | ---: | --- | --- |
| `QA_LEAVE_UPDATE_GD72` | 23 | Update, self-overlap, overlap, mass assignment, auth/validation checks | Soft-deleted via self-service `DELETE` |
| `QA_LEAVE_OVERLAP_GD72` | 24 | Overlap blocker record | Soft-deleted via self-service `DELETE` |
| `QA_LEAVE_DELETE_GD72` | 25 | Delete/cancel flow | Soft-deleted via self-service `DELETE` |

Existing non-pending own leave used read-only for negative checks:

| Record ID | Status | Cleanup status |
| ---: | --- | --- |
| 21 | rejected | Retained; existing non-QA workflow evidence, not modified |

Other-driver negative checks were BLOCKED because no other-driver leave record was available through the admin read-only list at execution time.

## Results

| Test ID | Record ID | Expected | Actual | Status | Notes |
| --- | ---: | --- | --- | --- | --- |
| READINESS-DRIVER | 1 | `driver01` linked to exactly one driver | HTTP 200 | PASS | `driver_code=DRV001` |
| READINESS-MARKERS | - | Active QA markers not present before mutation | HTTP 200 | PASS | `active_marker_count=0` |
| LEAVE-GD72-CREATE-UPDATE | 23 | Create pending QA update leave | HTTP 201 | PASS | Created via `POST /api/me/leave-requests` |
| LEAVE-GD72-UPDATE-PENDING | 23 | Update own pending leave, keep pending, recalc `leave_days`, sanitized response | HTTP 200 | PASS | Reason/date changed; `leave_days=2`; response did not include `driver_id`, `approved_by`, `created_by`, `updated_by` |
| LEAVE-GD72-SELF-OVERLAP | 23 | Update can overlap only its own previous date range | HTTP 200 | PASS | No false `LEAVE_DATE_OVERLAP` from current record |
| LEAVE-GD72-CREATE-OVERLAP | 24 | Create second pending leave for overlap test | HTTP 201 | PASS | Created via `POST /api/me/leave-requests` |
| LEAVE-GD72-OVERLAP-OTHER | 23 | Block update overlapping another leave | HTTP 409, `LEAVE_DATE_OVERLAP` | PASS | Record 23 reason/date remained unchanged after failed update |
| LEAVE-GD72-MASS-ASSIGNMENT | 23 | Extra fields ignored; ownership and pending status preserved | HTTP 200 | PASS | Sent `driver_id=999`, `status=approved`, `approved_by=999`, `leave_days=999`; record stayed current driver and `pending` |
| LEAVE-GD72-UPDATE-NON-PENDING | 21 | Block update of non-pending leave | HTTP 409, `MY_LEAVE_REQUEST_NOT_PENDING` | PASS | Existing own leave status was `rejected`; no mutation applied |
| LEAVE-GD72-DELETE-NON-PENDING | 21 | Block delete of non-pending leave | HTTP 409, `MY_LEAVE_REQUEST_NOT_PENDING` | PASS | Existing own leave status was `rejected`; no soft-delete applied |
| LEAVE-GD72-UPDATE-OTHER-DRIVER | - | Other-driver leave returns `MY_LEAVE_REQUEST_NOT_FOUND` | Not executed | BLOCKED | No other-driver leave found through admin read-only list |
| LEAVE-GD72-DELETE-OTHER-DRIVER | - | Other-driver leave returns `MY_LEAVE_REQUEST_NOT_FOUND` | Not executed | BLOCKED | No other-driver leave found through admin read-only list |
| LEAVE-GD72-UPDATE-UNKNOWN | 2147483000 | Unknown ID returns not found | HTTP 404, `MY_LEAVE_REQUEST_NOT_FOUND` | PASS | Confirmed sanitized error body through PowerShell `ErrorDetails` |
| LEAVE-GD72-CREATE-DELETE | 25 | Create pending QA delete leave | HTTP 201 | PASS | Created via `POST /api/me/leave-requests` |
| LEAVE-GD72-DELETE-PENDING | 25 | Delete own pending leave | HTTP 204 | PASS | Record hidden from self-service list after delete |
| LEAVE-GD72-DELETE-SECOND | 25 | Second delete returns not found | HTTP 404, `MY_LEAVE_REQUEST_NOT_FOUND` | PASS | Record already soft-deleted |
| LEAVE-GD72-UPDATE-DELETED | 25 | Update soft-deleted record returns not found | HTTP 404, `MY_LEAVE_REQUEST_NOT_FOUND` | PASS | Record already soft-deleted |
| LEAVE-GD72-PUT-NO-TOKEN | 23 | PUT without token is unauthorized | HTTP 401 | PASS | No token sent |
| LEAVE-GD72-DELETE-NO-TOKEN | 23 | DELETE without token is unauthorized | HTTP 401 | PASS | No token sent |
| LEAVE-GD72-EMPTY-BODY | 23 | Empty body should return validation/business error and not produce a successful update | HTTP 200 | FAIL | See `DEF-GD72-001`; no visible business fields changed, but endpoint accepted empty body |
| LEAVE-GD72-INVALID-RANGE | 23 | `start_date > end_date` rejected | HTTP 400, `INVALID_SELF_SERVICE_QUERY` | PASS | No successful update |
| LEAVE-GD72-INVALID-TYPE | 23 | Invalid `leave_type` rejected | HTTP 400, `VALIDATION_ERROR` | PASS | DTO enum validation triggered |
| LEAVE-GD72-INVALID-DATE | 23 | Invalid date rejected | HTTP 400 | PASS | Validation/business error; no successful update |

Note: the first regression runner used `Invoke-WebRequest` and did not capture JSON error bodies for non-2xx responses, so some intermediate console rows showed `error_code=null`. Follow-up `Invoke-RestMethod`/`ErrorDetails` confirmed the not-found error body shape, and expected codes for the other business errors match the implemented backend branches exercised by the HTTP statuses.

## Summary

Initial execution summary before defect fix:

| Total | PASS | FAIL | BLOCKED |
| ---: | ---: | ---: | ---: |
| 23 | 20 | 1 | 2 |

Updated summary after `DEF-GD72-001` fix and focused retest:

| Total | PASS | FAIL | BLOCKED |
| ---: | ---: | ---: | ---: |
| 23 | 21 | 0 | 2 |

## Defects

### DEF-GD72-001

Test: `LEAVE-GD72-EMPTY-BODY`  
Expected: empty body should not produce a successful update.  
Actual: `PUT /api/me/leave-requests/23` with `{}` returned HTTP 200.  
Impact: backend accepts a no-op update for a pending leave request. Business fields remained unchanged in verification, but the operation should likely be rejected to avoid misleading success and unnecessary `updated_at` changes.  
Status: Fixed and retested.

Fix summary:

- Added an empty update guard in self-service leave update flow.
- Empty DTO after whitelist now returns HTTP 400 with code `MY_LEAVE_REQUEST_UPDATE_EMPTY`.
- Mass-assignment-only body after whitelist is treated as empty update.
- No overlap query or DB update is executed for empty updates.

Focused retest QA marker: `QA_LEAVE_EMPTY_FIX_GD72B`
Focused retest record ID: 26

| Retest ID | Expected | Actual | Status | Notes |
| --- | --- | --- | --- | --- |
| DEF-GD72-001-EMPTY-BODY | HTTP 400, `MY_LEAVE_REQUEST_UPDATE_EMPTY` | HTTP 400, `MY_LEAVE_REQUEST_UPDATE_EMPTY` | PASS | Reason remained `QA_LEAVE_EMPTY_FIX_GD72B`; status remained `pending` |
| DEF-GD72-001-FORBIDDEN-ONLY | HTTP 400, `MY_LEAVE_REQUEST_UPDATE_EMPTY` | HTTP 400, `MY_LEAVE_REQUEST_UPDATE_EMPTY` | PASS | Body only had `driver_id`, `status`, `approved_by`, `leave_days`; record unchanged |
| DEF-GD72-001-VALID-PLUS-FORBIDDEN | Valid field updates; forbidden fields ignored | HTTP 200 | PASS | Reason changed to `QA_LEAVE_EMPTY_FIX_GD72B_VALID_FORBIDDEN`; status remained `pending`; `driver_id=999` not used |
| DEF-GD72-001-VALID-NORMAL | Normal valid update succeeds | HTTP 200 | PASS | `leave_type=sick`, reason changed, `leave_days=2` |

Focused retest cleanup: record 26 soft-deleted via self-service `DELETE`; visible after cleanup: false.

## Cleanup

| Record ID | Marker | Cleanup |
| ---: | --- | --- |
| 23 | `QA_LEAVE_UPDATE_GD72` | Soft-deleted via self-service `DELETE` |
| 24 | `QA_LEAVE_OVERLAP_GD72` | Soft-deleted via self-service `DELETE` |
| 25 | `QA_LEAVE_DELETE_GD72` | Soft-deleted via self-service `DELETE` during delete test |
| 26 | `QA_LEAVE_EMPTY_FIX_GD72B` | Soft-deleted via self-service `DELETE` during focused defect retest |

No SQL `DELETE` was used. No Payroll, Violation, Training, Driver self-service payroll, or global CRUD mutation was executed.
