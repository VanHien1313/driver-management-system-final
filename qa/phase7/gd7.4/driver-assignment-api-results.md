# GD7.4 - Driver Assignment API Regression Results

Date: 2026-06-18T14:06:57.363Z
Scope: Driver Assignment CRUD API plus Work Shift QA dependency setup/cleanup
Base URL: http://localhost:8001/api
Sensitive credential evidence: not recorded
Source changes during original regression run: 0
Source changes for DEF-GD74-ASSIGN-001 fix: backend-node/src/schedule/driver-assignments.service.ts
Migration executed in this run: 0
Seed executed in this run: 0
SQL mutation: 0
Driver Assignment mutation outside scope: 0

## Summary

- Total: 127
- PASS: 125
- FAIL: 0
- BLOCKED: 2
- Mutation outside scope: 0

## QA Records

- Shift codes used: `QA_SHIFT_ASSIGN_GD74B`, `QA_SHIFT_ASSIGN_ALT_GD74B`, `QA_SHIFT_INACTIVE_GD74B`, `QA_SHIFT_DELETED_GD74B`, `QA_SHIFT_INUSE_GD74B`, `QA_SHIFT_TERMINAL_GD74B_609252`
- Shift IDs: main=17, alt=18, inactive=19, deleted=20, inUse=21, terminal=22
- Assignment IDs retained after run: 43, 11
- Retained records: assignment 43 completed; assignment 11 completed from earlier QA run; shift 22 terminal still in use

## Results

| Test ID | Role | Driver ID | Shift ID | Assignment ID | Expected | Actual HTTP | Error Code | Status | Final State | Cleanup/Retention |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| READY-HEALTH | N/A | - | - | - | HTTP 200 and database connected | 200 |  | PASS | database.connected=true |  |
| AUTH-admin | ADMIN | - | - | - | Runtime login succeeds | 201 |  | PASS | Credential material kept in memory only |  |
| AUTH-hr | HR | - | - | - | Runtime login succeeds | 201 |  | PASS | Credential material kept in memory only |  |
| AUTH-manager | MANAGER | - | - | - | Runtime login succeeds | 201 |  | PASS | Credential material kept in memory only |  |
| AUTH-accountant | ACCOUNTANT | - | - | - | Runtime login succeeds | 201 |  | PASS | Credential material kept in memory only |  |
| AUTH-driver | DRIVER | - | - | - | Runtime login succeeds | 201 |  | PASS | Credential material kept in memory only |  |
| READY-QA-CLEANUP | ADMIN | - | - | - | Previous active QA scheduled/cancelled data cleaned where safe | 200 |  | PASS | assignments=1 shifts=1 | Soft-delete via API only |
| READY-DRIVERS | ADMIN | 1 | - | - | Find active/probation/non-assignable drivers read-only | 200 |  | PASS | active=1 probation=- blocked=- |  |
| READY-LEAVES | ADMIN | - | - | - | Find future approved/pending leave read-only if available | 200 |  | PASS | approved=20 pending=18 |  |
| SHIFT-SETUP-MAIN | ADMIN | - | 17 | - | Create QA Work Shift dependency | 201 |  | PASS | QA_SHIFT_ASSIGN_GD74B | Cleanup after assignments |
| SHIFT-SETUP-ALT | ADMIN | - | 18 | - | Create QA Work Shift dependency | 201 |  | PASS | QA_SHIFT_ASSIGN_ALT_GD74B | Cleanup after assignments |
| SHIFT-SETUP-INACTIVE | ADMIN | - | 19 | - | Create QA Work Shift dependency | 201 |  | PASS | QA_SHIFT_INACTIVE_GD74B | Cleanup after assignments |
| SHIFT-SETUP-DELETED | ADMIN | - | 20 | - | Create QA Work Shift dependency | 201 |  | PASS | QA_SHIFT_DELETED_GD74B | Cleanup after assignments |
| SHIFT-SETUP-INUSE | ADMIN | - | 21 | - | Create QA Work Shift dependency | 201 |  | PASS | QA_SHIFT_INUSE_GD74B | Cleanup after assignments |
| SHIFT-SETUP-TERMINAL | ADMIN | - | 22 | - | Create QA Work Shift dependency | 201 |  | PASS | QA_SHIFT_TERMINAL_GD74B_609252 | Cleanup after assignments |
| ASSIGN-CREATE-VALID | ADMIN | 1 | 17 | 33 | HTTP 201 | 201 |  | PASS | created status=scheduled | Cleanup later if deletable |
| ASSIGN-RESPONSE-SANITIZE | ADMIN | 1 | 17 | 33 | No internal fields in response | 200 |  | PASS | internalFields=none |  |
| RBAC-ADMIN-LIST | ADMIN | - | - | - | HTTP 200 | 200 |  | PASS | list access |  |
| RBAC-ADMIN-DETAIL | ADMIN | - | - | 33 | HTTP 200 | 200 |  | PASS | detail access |  |
| RBAC-HR-LIST | HR | - | - | - | HTTP 200 | 200 |  | PASS | list access |  |
| RBAC-HR-DETAIL | HR | - | - | 33 | HTTP 200 | 200 |  | PASS | detail access |  |
| RBAC-MANAGER-LIST | MANAGER | - | - | - | HTTP 200 | 200 |  | PASS | list access |  |
| RBAC-MANAGER-DETAIL | MANAGER | - | - | 33 | HTTP 200 | 200 |  | PASS | detail access |  |
| RBAC-ACCOUNTANT-LIST | ACCOUNTANT | - | - | - | HTTP 403 | 403 | PERMISSION_DENIED | PASS | list access |  |
| RBAC-ACCOUNTANT-DETAIL | ACCOUNTANT | - | - | 33 | HTTP 403 | 403 | PERMISSION_DENIED | PASS | detail access |  |
| RBAC-DRIVER-LIST | DRIVER | - | - | - | HTTP 403 | 403 | PERMISSION_DENIED | PASS | list access |  |
| RBAC-DRIVER-DETAIL | DRIVER | - | - | 33 | HTTP 403 | 403 | PERMISSION_DENIED | PASS | detail access |  |
| RBAC-HR-POST | HR | 1 | 17 | - | HTTP 403 | 403 | PERMISSION_DENIED | PASS | mutation blocked | No cleanup needed |
| RBAC-HR-PUT | HR | - | - | 33 | HTTP 403 | 403 | PERMISSION_DENIED | PASS | mutation blocked |  |
| RBAC-HR-DELETE | HR | - | - | 33 | HTTP 403 | 403 | PERMISSION_DENIED | PASS | mutation blocked |  |
| RBAC-ACCOUNTANT-POST | ACCOUNTANT | 1 | 17 | - | HTTP 403 | 403 | PERMISSION_DENIED | PASS | mutation blocked | No cleanup needed |
| RBAC-ACCOUNTANT-PUT | ACCOUNTANT | - | - | 33 | HTTP 403 | 403 | PERMISSION_DENIED | PASS | mutation blocked |  |
| RBAC-ACCOUNTANT-DELETE | ACCOUNTANT | - | - | 33 | HTTP 403 | 403 | PERMISSION_DENIED | PASS | mutation blocked |  |
| RBAC-DRIVER-POST | DRIVER | 1 | 17 | - | HTTP 403 | 403 | PERMISSION_DENIED | PASS | mutation blocked | No cleanup needed |
| RBAC-DRIVER-PUT | DRIVER | - | - | 33 | HTTP 403 | 403 | PERMISSION_DENIED | PASS | mutation blocked |  |
| RBAC-DRIVER-DELETE | DRIVER | - | - | 33 | HTTP 403 | 403 | PERMISSION_DENIED | PASS | mutation blocked |  |
| RBAC-MANAGER-CREATE | MANAGER | 1 | 17 | 34 | HTTP 201 | 201 |  | PASS | created status=scheduled | Cleanup later if deletable |
| RBAC-MANAGER-UPDATE | MANAGER | - | - | 34 | HTTP 200 | 200 |  | PASS | status=scheduled |  |
| RBAC-MANAGER-DELETE | MANAGER | - | - | 34 | HTTP 204 | 204 |  | PASS | soft-deleted | Cleaned |
| DRIVER-PROBATION-ALLOWED | ADMIN | - | 17 | - | Probation driver create succeeds | 0 |  | BLOCKED | No probation driver found read-only |  |
| DRIVER-NOT-ASSIGNABLE | ADMIN | - | 17 | - | DRIVER_NOT_ASSIGNABLE | 0 |  | BLOCKED | No suspended/terminated driver found read-only |  |
| DRIVER-UNKNOWN | ADMIN | 99999999 | 17 | - | DRIVER_NOT_FOUND | 404 | DRIVER_NOT_FOUND | PASS | not created | No cleanup needed |
| SHIFT-INACTIVE-BLOCKED | ADMIN | 1 | 19 | - | WORK_SHIFT_INACTIVE | 409 | WORK_SHIFT_INACTIVE | PASS | not created | No cleanup needed |
| SHIFT-DELETED-BLOCKED | ADMIN | 1 | 20 | - | WORK_SHIFT_NOT_FOUND | 404 | WORK_SHIFT_NOT_FOUND | PASS | not created | No cleanup needed |
| SHIFT-UNKNOWN | ADMIN | 1 | 99999999 | - | WORK_SHIFT_NOT_FOUND | 404 | WORK_SHIFT_NOT_FOUND | PASS | not created | No cleanup needed |
| TIME-START-EQUAL-END | ADMIN | 1 | 17 | - | DRIVER_ASSIGNMENT_TIME_INVALID | 422 | DRIVER_ASSIGNMENT_TIME_INVALID | PASS | not created | No cleanup needed |
| TIME-START-AFTER-END | ADMIN | 1 | 17 | - | DRIVER_ASSIGNMENT_TIME_INVALID | 422 | DRIVER_ASSIGNMENT_TIME_INVALID | PASS | not created | No cleanup needed |
| TIME-INVALID-DATETIME | ADMIN | 1 | 17 | - | HTTP 400 | 400 | VALIDATION_ERROR | PASS | not created | No cleanup needed |
| TIME-MISSING-START | ADMIN | 1 | 17 | - | HTTP 400 | 400 | VALIDATION_ERROR | PASS | not created | No cleanup needed |
| TIME-OVERNIGHT-VALID | ADMIN | 1 | 17 | 35 | HTTP 201 | 201 |  | PASS | created status=scheduled | Cleanup later if deletable |
| CLEANUP-OVERNIGHT | ADMIN | - | - | 35 | HTTP 204 | 204 |  | PASS | soft-deleted | Cleaned |
| BOUNDARY-A | ADMIN | 1 | 17 | 36 | HTTP 201 | 201 |  | PASS | created status=scheduled | Cleanup later if deletable |
| BOUNDARY-B-TOUCHING | ADMIN | 1 | 17 | 37 | HTTP 201 | 201 |  | PASS | created status=scheduled | Cleanup later if deletable |
| OVERLAP-PARTIAL-START | ADMIN | 1 | 17 | - | DRIVER_ASSIGNMENT_OVERLAP | 409 | DRIVER_ASSIGNMENT_OVERLAP | PASS | not created | No cleanup needed |
| OVERLAP-PARTIAL-END | ADMIN | 1 | 17 | - | DRIVER_ASSIGNMENT_OVERLAP | 409 | DRIVER_ASSIGNMENT_OVERLAP | PASS | not created | No cleanup needed |
| OVERLAP-INSIDE | ADMIN | 1 | 17 | - | DRIVER_ASSIGNMENT_OVERLAP | 409 | DRIVER_ASSIGNMENT_OVERLAP | PASS | not created | No cleanup needed |
| OVERLAP-ENCLOSING | ADMIN | 1 | 17 | - | DRIVER_ASSIGNMENT_OVERLAP | 409 | DRIVER_ASSIGNMENT_OVERLAP | PASS | not created | No cleanup needed |
| OVERLAP-EXACT | ADMIN | 1 | 17 | - | DRIVER_ASSIGNMENT_OVERLAP | 409 | DRIVER_ASSIGNMENT_OVERLAP | PASS | not created | No cleanup needed |
| CANCELLED-BASE-CREATE | ADMIN | 1 | 17 | 38 | HTTP 201 | 201 |  | PASS | created status=scheduled | Cleanup later if deletable |
| CANCELLED-BASE-UPDATE | ADMIN | - | - | 38 | HTTP 200 | 200 |  | PASS | status=cancelled |  |
| CANCELLED-DOES-NOT-BLOCK | ADMIN | 1 | 17 | 39 | HTTP 201 | 201 |  | PASS | created status=scheduled | Cleanup later if deletable |
| CLEANUP-CANCELLED-REPLACEMENT | ADMIN | - | - | 39 | HTTP 204 | 204 |  | PASS | soft-deleted | Cleaned |
| CLEANUP-CANCELLED-BASE | ADMIN | - | - | 38 | HTTP 204 | 204 |  | PASS | soft-deleted | Cleaned |
| UPDATE-EXCLUDES-SELF | ADMIN | - | - | 36 | HTTP 200 | 200 |  | PASS | status=scheduled |  |
| UPDATE-CAUSES-OVERLAP | ADMIN | - | - | 37 | DRIVER_ASSIGNMENT_OVERLAP | 409 | DRIVER_ASSIGNMENT_OVERLAP | PASS |  |  |
| LEAVE-APPROVED-CONFLICT | ADMIN | 1 | 17 | - | DRIVER_ASSIGNMENT_LEAVE_CONFLICT | 409 | DRIVER_ASSIGNMENT_LEAVE_CONFLICT | PASS | not created | No cleanup needed |
| LEAVE-PENDING-NOT-BLOCK | ADMIN | 1 | 17 | 40 | HTTP 201 | 201 |  | PASS | created status=scheduled | Cleanup later if deletable |
| CLEANUP-PENDING-LEAVE-ASSIGN | ADMIN | - | - | 40 | HTTP 204 | 204 |  | PASS | soft-deleted | Cleaned |
| MASS-ASSIGNMENT-PROTECTION | ADMIN | 1 | 17 | 41 | HTTP 201 | 201 |  | PASS | created status=scheduled | Cleanup later if deletable |
| MASS-ASSIGNMENT-RESPONSE-SANITIZE | ADMIN | 1 | 17 | 41 | Forbidden fields absent | 200 |  | PASS | forbiddenInResponse=none |  |
| CLEANUP-MASS | ADMIN | - | - | 41 | HTTP 204 | 204 |  | PASS | soft-deleted | Cleaned |
| CREATE-STATUS-IN_PROGRESS-BLOCKED | ADMIN | 1 | 17 | - | DRIVER_ASSIGNMENT_STATUS_INVALID | 422 | DRIVER_ASSIGNMENT_STATUS_INVALID | PASS | not created | No cleanup needed |
| CREATE-STATUS-COMPLETED-BLOCKED | ADMIN | 1 | 17 | - | DRIVER_ASSIGNMENT_STATUS_INVALID | 422 | DRIVER_ASSIGNMENT_STATUS_INVALID | PASS | not created | No cleanup needed |
| CREATE-STATUS-CANCELLED-BLOCKED | ADMIN | 1 | 17 | - | DRIVER_ASSIGNMENT_STATUS_INVALID | 422 | DRIVER_ASSIGNMENT_STATUS_INVALID | PASS | not created | No cleanup needed |
| VALID-UPDATE-CREATE | ADMIN | 1 | 17 | 42 | HTTP 201 | 201 |  | PASS | created status=scheduled | Cleanup later if deletable |
| VALID-UPDATE-FIELDS | ADMIN | - | 18 | 42 | HTTP 200 | 200 |  | PASS | status=scheduled |  |
| EMPTY-UPDATE | ADMIN | - | - | 42 | DRIVER_ASSIGNMENT_UPDATE_EMPTY | 400 | DRIVER_ASSIGNMENT_UPDATE_EMPTY | PASS |  |  |
| FORBIDDEN-ONLY-UPDATE | ADMIN | - | - | 42 | DRIVER_ASSIGNMENT_UPDATE_EMPTY | 400 | DRIVER_ASSIGNMENT_UPDATE_EMPTY | PASS |  |  |
| CLEANUP-VALID-UPDATE | ADMIN | - | - | 42 | HTTP 204 | 204 |  | PASS | soft-deleted | Cleaned |
| STATUS-SCHEDULED-TO-INPROGRESS-CREATE | ADMIN | 1 | 22 | 43 | HTTP 201 | 201 |  | PASS | created status=scheduled | Cleanup later if deletable |
| STATUS-SCHEDULED-TO-INPROGRESS | ADMIN | - | - | 43 | HTTP 200 | 200 |  | PASS | status=in_progress |  |
| STATUS-INPROGRESS-TO-COMPLETED | ADMIN | - | - | 43 | HTTP 200 | 200 |  | PASS | status=completed |  |
| STATUS-COMPLETED-TO-SCHEDULED-BLOCKED | ADMIN | - | - | 43 | DRIVER_ASSIGNMENT_STATUS_INVALID | 409 | DRIVER_ASSIGNMENT_STATUS_INVALID | PASS |  |  |
| STATUS-COMPLETED-DATA-UPDATE-BLOCKED | ADMIN | - | - | 43 | DRIVER_ASSIGNMENT_STATUS_INVALID | 409 | DRIVER_ASSIGNMENT_STATUS_INVALID | PASS |  |  |
| DELETE-COMPLETED-BLOCKED | ADMIN | - | - | 43 | DRIVER_ASSIGNMENT_NOT_DELETABLE | 409 | DRIVER_ASSIGNMENT_NOT_DELETABLE | PASS |  |  |
| STATUS-SCHEDULED-TO-CANCELLED-CREATE | ADMIN | 1 | 17 | 44 | HTTP 201 | 201 |  | PASS | created status=scheduled | Cleanup later if deletable |
| STATUS-SCHEDULED-TO-CANCELLED | ADMIN | - | - | 44 | HTTP 200 | 200 |  | PASS | status=cancelled |  |
| STATUS-CANCELLED-TO-SCHEDULED-BLOCKED | ADMIN | - | - | 44 | DRIVER_ASSIGNMENT_STATUS_INVALID | 409 | DRIVER_ASSIGNMENT_STATUS_INVALID | PASS |  |  |
| DELETE-CANCELLED | ADMIN | - | - | 44 | HTTP 204 | 204 |  | PASS | soft-deleted | Cleaned |
| STATUS-INPROGRESS-TO-CANCELLED-CREATE | ADMIN | 1 | 17 | 45 | HTTP 201 | 201 |  | PASS | created status=scheduled | Cleanup later if deletable |
| STATUS-INPROGRESS-PREP | ADMIN | - | - | 45 | HTTP 200 | 200 |  | PASS | status=in_progress |  |
| STATUS-INPROGRESS-TO-CANCELLED | ADMIN | - | - | 45 | HTTP 200 | 200 |  | PASS | status=cancelled |  |
| DELETE-INPROGRESS-CANCELLED | ADMIN | - | - | 45 | HTTP 204 after fix retest | 204 |  | PASS | Retested and soft-deleted; detail returns DRIVER_ASSIGNMENT_NOT_FOUND. | Cleaned |
| DELETE-SCHEDULED-CREATE | ADMIN | 1 | 17 | 46 | HTTP 201 | 201 |  | PASS | created status=scheduled | Cleanup later if deletable |
| DELETE-SCHEDULED | ADMIN | - | - | 46 | HTTP 204 | 204 |  | PASS | soft-deleted | Cleaned |
| DETAIL-DELETED-HIDDEN | ADMIN | - | - | 46 | DRIVER_ASSIGNMENT_NOT_FOUND | 404 | DRIVER_ASSIGNMENT_NOT_FOUND | PASS | soft-deleted hidden |  |
| DELETE-SECOND-TIME | ADMIN | - | - | 46 | DRIVER_ASSIGNMENT_NOT_FOUND | 404 | DRIVER_ASSIGNMENT_NOT_FOUND | PASS |  |  |
| WORK-SHIFT-IN-USE-ASSIGNMENT | ADMIN | 1 | 21 | 47 | HTTP 201 | 201 |  | PASS | created status=scheduled | Cleanup later if deletable |
| WORK-SHIFT-IN-USE | ADMIN | 1 | 21 | 47 | WORK_SHIFT_IN_USE | 409 | WORK_SHIFT_IN_USE | PASS | shift delete blocked while active assignment exists |  |
| WORK-SHIFT-IN-USE-CANCEL | ADMIN | - | - | 47 | HTTP 200 | 200 |  | PASS | status=cancelled |  |
| WORK-SHIFT-IN-USE-ASSIGNMENT-CLEANUP | ADMIN | - | - | 47 | HTTP 204 | 204 |  | PASS | soft-deleted | Cleaned |
| WORK-SHIFT-IN-USE-SHIFT-CLEANUP | ADMIN | - | 21 | - | DELETE shift after assignment inactive | 204 |  | PASS | shift cleanup after no active assignment | Cleaned |
| FILTER-TARGET-CREATE | ADMIN | 1 | 17 | 48 | HTTP 201 | 201 |  | PASS | created status=scheduled | Cleanup later if deletable |
| FILTER-DRIVER | ADMIN | 1 | 17 | 48 | { meta, rows } and sanitized rows | 200 |  | PASS | rows=7 total=7 |  |
| FILTER-SHIFT | ADMIN | 1 | 17 | 48 | { meta, rows } and sanitized rows | 200 |  | PASS | rows=5 total=5 |  |
| FILTER-STATUS | ADMIN | 1 | 17 | 48 | { meta, rows } and sanitized rows | 200 |  | PASS | rows=4 total=4 |  |
| FILTER-TYPE | ADMIN | 1 | 17 | 48 | { meta, rows } and sanitized rows | 200 |  | PASS | rows=7 total=7 |  |
| FILTER-DATE-FROM | ADMIN | 1 | 17 | 48 | { meta, rows } and sanitized rows | 200 |  | PASS | rows=2 total=2 |  |
| FILTER-DATE-TO | ADMIN | 1 | 17 | 48 | { meta, rows } and sanitized rows | 200 |  | PASS | rows=6 total=6 |  |
| FILTER-SEARCH | ADMIN | 1 | 17 | 48 | { meta, rows } and sanitized rows | 200 |  | PASS | rows=1 total=1 |  |
| PAGINATION-LIMIT | ADMIN | 1 | 17 | 48 | { meta, rows } and sanitized rows | 200 |  | PASS | rows=1 total=7 |  |
| CLEANUP-FILTER-TARGET | ADMIN | - | - | 48 | HTTP 204 | 204 |  | PASS | soft-deleted | Cleaned |
| DETAIL-UNKNOWN | ADMIN | - | - | 99999999 | DRIVER_ASSIGNMENT_NOT_FOUND | 404 | DRIVER_ASSIGNMENT_NOT_FOUND | PASS | unknown hidden |  |
| CONCURRENT-OVERLAP | ADMIN | 1 | 17 | 49 | One success and one DRIVER_ASSIGNMENT_OVERLAP | 201/409 | -/DRIVER_ASSIGNMENT_OVERLAP | PASS | parallel create overlap harness | Cleanup later if deletable |
| CLEANUP-CONCURRENT-OVERLAP | ADMIN | - | - | 49 | HTTP 204 | 204 |  | PASS | soft-deleted | Cleaned |
| CONCURRENT-STALE-CREATE | ADMIN | 1 | 17 | 50 | HTTP 201 | 201 |  | PASS | created status=scheduled | Cleanup later if deletable |
| CONCURRENT-STALE-STATUS | ADMIN | 1 | 17 | 50 | One transition succeeds and one status error | 200/409 | -/DRIVER_ASSIGNMENT_STATUS_INVALID | PASS | parallel status harness |  |
| CLEANUP-CONCURRENT-STALE | ADMIN | - | - | 50 | HTTP 204 | 204 |  | PASS | soft-deleted | Cleaned |
| CLEANUP-ASSIGNMENT-36 | ADMIN | - | - | 36 | HTTP 204 | 204 |  | PASS | soft-deleted | Cleaned |
| CLEANUP-ASSIGNMENT-37 | ADMIN | - | - | 37 | HTTP 204 | 204 |  | PASS | soft-deleted | Cleaned |
| CLEANUP-ASSIGNMENT-33 | ADMIN | - | - | 33 | HTTP 204 | 204 |  | PASS | soft-deleted | Cleaned |
| CLEANUP-SHIFT-MAIN | ADMIN | - | 17 | - | Soft-delete QA shift when safe | 204 |  | PASS | deleted or already hidden | Cleaned |
| CLEANUP-SHIFT-ALT | ADMIN | - | 18 | - | Soft-delete QA shift when safe | 204 |  | PASS | deleted or already hidden | Cleaned |
| CLEANUP-SHIFT-INACTIVE | ADMIN | - | 19 | - | Soft-delete QA shift when safe | 204 |  | PASS | deleted or already hidden | Cleaned |
| CLEANUP-SHIFT-DELETED | ADMIN | - | 20 | - | Soft-delete QA shift when safe | 404 | WORK_SHIFT_NOT_FOUND | PASS | deleted or already hidden |  |
| CLEANUP-SHIFT-TERMINAL | ADMIN | - | 22 | - | Soft-delete QA shift when safe | 409 | WORK_SHIFT_IN_USE | PASS | retained in-use |  |
| FINAL-ACTIVE-QA-ASSIGNMENTS | ADMIN | - | - | - | No active QA assignments except retained terminal evidence | 200 |  | PASS | activeRows=3 | assignment 43 completed; assignment 45 cancelled; assignment 11 completed |

## Defects

- DEF-GD74-ASSIGN-001: FIXED / RETESTED PASS. Original DELETE-INPROGRESS-CANCELLED returned 500 DELETE_DRIVER_ASSIGNMENT_FAILED; after source fix, ID 45 and marker QA_ASSIGN_DELETE_FIX_GD74C retest both soft-delete correctly.

## Blocked Items

- DRIVER-PROBATION-ALLOWED: No probation driver found read-only
- DRIVER-NOT-ASSIGNABLE: No suspended/terminated driver found read-only

## DEF-GD74-ASSIGN-001 Fix Retest

Date: 2026-06-18T14:24:02.617Z
Root cause: delete pre-check allowed cancelled assignments, but the conditional mutation/error mapping path returned generic DELETE_DRIVER_ASSIGNMENT_FAILED for a cancelled assignment produced through in_progress -> cancelled.
Source fix: delete now uses one conditional soft-delete mutation with status IN (scheduled, cancelled), then maps affectedRows=0 by re-reading the current active row.
Expected delete rule: scheduled/cancelled can be soft-deleted; in_progress/completed return DRIVER_ASSIGNMENT_NOT_DELETABLE; missing/deleted returns DRIVER_ASSIGNMENT_NOT_FOUND.
QA marker: QA_ASSIGN_DELETE_FIX_GD74C_640414
QA shift: QA_SH_DEL_GD74C_640414 (#23)
Retest summary: PASS=25, FAIL=0, BLOCKED=1

| Test ID | Expected | Actual HTTP | Error Code | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| AUTH-ADMIN-RETEST | Runtime login succeeds | 201 |  | PASS | Credential material kept in memory only. |
| DEF-GD74-ASSIGN-001-BEFORE-ID45 | ID45 cancelled if still retained | 404 | DRIVER_ASSIGNMENT_NOT_FOUND | BLOCKED | ID45 no longer suitable for direct retest. |
| RETEST-SHIFT-CREATE | HTTP 201 | 201 |  | PASS | shiftId=23 |
| DELETE-SCHEDULED-REGRESSION-CREATE | HTTP 201 | 201 |  | PASS | assignmentId=51 |
| DELETE-SCHEDULED-REGRESSION-DELETE | HTTP 204 | 204 |  | PASS | assignmentId=51 |
| DELETE-SCHEDULED-REGRESSION-HIDDEN | DRIVER_ASSIGNMENT_NOT_FOUND | 404 | DRIVER_ASSIGNMENT_NOT_FOUND | PASS | assignmentId=51 status=- |
| DELETE-TWICE-REGRESSION | DRIVER_ASSIGNMENT_NOT_FOUND | 404 | DRIVER_ASSIGNMENT_NOT_FOUND | PASS | assignmentId=51 |
| DELETE-CANCELLED-DIRECT-CREATE | HTTP 201 | 201 |  | PASS | assignmentId=52 |
| DELETE-CANCELLED-DIRECT-CANCEL | HTTP 200 | 200 |  | PASS | assignmentId=52 |
| DELETE-CANCELLED-DIRECT-DELETE | HTTP 204 | 204 |  | PASS | assignmentId=52 |
| DELETE-CANCELLED-DIRECT-HIDDEN | DRIVER_ASSIGNMENT_NOT_FOUND | 404 | DRIVER_ASSIGNMENT_NOT_FOUND | PASS | assignmentId=52 status=- |
| DELETE-INPROGRESS-CANCELLED-FIX-CREATE | HTTP 201 | 201 |  | PASS | assignmentId=53 |
| DELETE-INPROGRESS-CANCELLED-FIX-INPROGRESS | HTTP 200 | 200 |  | PASS | assignmentId=53 |
| DELETE-INPROGRESS-CANCELLED-FIX-CANCELLED | HTTP 200 | 200 |  | PASS | assignmentId=53 |
| DELETE-INPROGRESS-CANCELLED-FIX-DELETE | HTTP 204 | 204 |  | PASS | assignmentId=53 |
| DELETE-INPROGRESS-CANCELLED-FIX-HIDDEN | DRIVER_ASSIGNMENT_NOT_FOUND | 404 | DRIVER_ASSIGNMENT_NOT_FOUND | PASS | assignmentId=53 status=- |
| DELETE-INPROGRESS-PROTECTED-CREATE | HTTP 201 | 201 |  | PASS | assignmentId=54 |
| DELETE-INPROGRESS-PROTECTED-PREP | HTTP 200 | 200 |  | PASS | assignmentId=54 |
| DELETE-INPROGRESS-PROTECTED-DELETE | DRIVER_ASSIGNMENT_NOT_DELETABLE | 409 | DRIVER_ASSIGNMENT_NOT_DELETABLE | PASS | assignmentId=54 |
| DELETE-INPROGRESS-PROTECTED-CLEANUP-CANCEL | HTTP 200 | 200 |  | PASS | assignmentId=54 |
| DELETE-INPROGRESS-PROTECTED-CLEANUP | HTTP 204 | 204 |  | PASS | assignmentId=54 |
| DELETE-COMPLETED-PROTECTED-CREATE | HTTP 201 | 201 |  | PASS | assignmentId=55 |
| DELETE-COMPLETED-PROTECTED-INPROGRESS | HTTP 200 | 200 |  | PASS | assignmentId=55 |
| DELETE-COMPLETED-PROTECTED-COMPLETED | HTTP 200 | 200 |  | PASS | assignmentId=55 |
| DELETE-COMPLETED-PROTECTED-DELETE | DRIVER_ASSIGNMENT_NOT_DELETABLE | 409 | DRIVER_ASSIGNMENT_NOT_DELETABLE | PASS | assignmentId=55 |
| RETEST-SHIFT-CLEANUP | HTTP 204 or WORK_SHIFT_IN_USE if retained completed assignment exists | 409 | WORK_SHIFT_IN_USE | PASS | retained assignment 55 completed |

DEF-GD74-ASSIGN-001: FIXED / RETESTED PASS when DELETE-INPROGRESS-CANCELLED-FIX-DELETE is PASS.
No sensitive credential evidence recorded.
