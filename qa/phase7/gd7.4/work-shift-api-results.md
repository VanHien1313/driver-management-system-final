# GĐ7.4 - Work Shift API Regression Results

Date: 2026-06-18T13:26:22.521Z
Scope: Work Shift CRUD API only
Base URL: http://localhost:8001/api
Sensitive credential evidence: not recorded
Migration executed in this run: 0
Seed executed in this run: 0
Driver Assignment API calls: 0
SQL mutation: 0

## Summary

- Total: 51
- PASS: 50
- FAIL: 0
- BLOCKED: 1
- Mutation outside scope: 0

## QA Records

- Codes used: `QA_SHIFT_MORNING_GD74A`, `QA_SHIFT_UPDATE_GD74A`, `QA_SHIFT_DELETE_GD74A`
- IDs created: 1, 2, 3, 4
- IDs retained: none
- Active QA records remaining: none

## Results

| Test ID | Role | Shift | Expected | Actual HTTP | Error Code | Status | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| READY-HEALTH | N/A | - | HTTP 200 and database connected | 200 |  | PASS | Database connected=true |
| AUTH-SETUP | all | - | Runtime login succeeds for all demo users | 200 |  | PASS | Tokens kept in memory only; not written to evidence. |
| READY-CODE-QA_SHIFT_MORNING_GD74A | ADMIN | QA_SHIFT_MORNING_GD74A | No active/non-deleted record exists before mutation | 200 |  | PASS | Pre-check active code exists=false |
| READY-CODE-QA_SHIFT_UPDATE_GD74A | ADMIN | QA_SHIFT_UPDATE_GD74A | No active/non-deleted record exists before mutation | 200 |  | PASS | Pre-check active code exists=false |
| READY-CODE-QA_SHIFT_DELETE_GD74A | ADMIN | QA_SHIFT_DELETE_GD74A | No active/non-deleted record exists before mutation | 200 |  | PASS | Pre-check active code exists=false |
| RBAC-ADMIN-LIST | ADMIN | - | GET list HTTP 200 | 200 |  | PASS | List access. |
| RBAC-HR-LIST | HR | - | GET list HTTP 200 | 200 |  | PASS | View-only access. |
| RBAC-ACC-LIST | ACCOUNTANT | - | GET list HTTP 403 | 403 | PERMISSION_DENIED | PASS | No schedule permissions. |
| RBAC-DRV-LIST | DRIVER | - | GET list HTTP 403 | 403 | PERMISSION_DENIED | PASS | No global schedule permissions. |
| SHIFT-CREATE-VALID | ADMIN | QA_SHIFT_MORNING_GD74A#1 | Create succeeds, sanitized response, HH:mm:ss times | 201 |  | PASS | id=1 start=07:00:00 end=15:00:00 |
| RBAC-ADMIN-DETAIL | ADMIN | #1 | GET detail HTTP 200 | 200 |  | PASS | Admin detail access. |
| RBAC-HR-DETAIL | HR | #1 | GET detail HTTP 200 | 200 |  | PASS | HR detail access. |
| RBAC-ACC-DETAIL | ACCOUNTANT | #1 | GET detail HTTP 403 | 403 | PERMISSION_DENIED | PASS | Accountant no access. |
| RBAC-DRV-DETAIL | DRIVER | #1 | GET detail HTTP 403 | 403 | PERMISSION_DENIED | PASS | Driver no global access. |
| RBAC-HR-POST | HR | - | POST HTTP 403 | 403 | PERMISSION_DENIED | PASS | HR lacks schedule.manage. |
| RBAC-HR-PUT | HR | #1 | PUT HTTP 403 | 403 | PERMISSION_DENIED | PASS | HR lacks schedule.manage. |
| RBAC-HR-DELETE | HR | #1 | DELETE HTTP 403 | 403 | PERMISSION_DENIED | PASS | HR lacks schedule.manage. |
| RBAC-ACC-POST | ACCOUNTANT | - | POST HTTP 403 | 403 | PERMISSION_DENIED | PASS | No schedule permissions. |
| RBAC-DRV-POST | DRIVER | - | POST HTTP 403 | 403 | PERMISSION_DENIED | PASS | No global schedule permissions. |
| SHIFT-DUPLICATE-CREATE | ADMIN | qa_shift_morning_gd74a | WORK_SHIFT_CODE_EXISTS | 409 | WORK_SHIFT_CODE_EXISTS | PASS | Case-insensitive duplicate check via DB collation/service. |
| VAL-CODE-EMPTY | ADMIN | - | Invalid create HTTP 400/422; no record created | 400 | VALIDATION_ERROR | PASS | Validation failure expected. |
| VAL-CODE-SPACE | ADMIN | - | Invalid create HTTP 400/422; no record created | 422 | VALIDATION_ERROR | PASS | Validation failure expected. |
| VAL-NAME-EMPTY | ADMIN | - | Invalid create HTTP 400/422; no record created | 400 | VALIDATION_ERROR | PASS | Validation failure expected. |
| VAL-NAME-SPACE | ADMIN | - | Invalid create HTTP 400/422; no record created | 422 | VALIDATION_ERROR | PASS | Validation failure expected. |
| VAL-CODE-LONG | ADMIN | - | Invalid create HTTP 400/422; no record created | 400 | VALIDATION_ERROR | PASS | Validation failure expected. |
| VAL-NAME-LONG | ADMIN | - | Invalid create HTTP 400/422; no record created | 400 | VALIDATION_ERROR | PASS | Validation failure expected. |
| VAL-DESC-LONG | ADMIN | - | Invalid create HTTP 400/422; no record created | 400 | VALIDATION_ERROR | PASS | Validation failure expected. |
| VAL-TIME-BAD | ADMIN | - | Invalid create HTTP 400/422; no record created | 400 | VALIDATION_ERROR | PASS | Validation failure expected. |
| VAL-FORBIDDEN-FIELDS-CREATE | ADMIN | QA_SHIFT_UPDATE_GD74A#2 | Forbidden fields stripped; valid fields create record | 201 |  | PASS | id=2 start=08:30:00 |
| RBAC-MGR-PUT | MANAGER | #2 | PUT allowed | 200 |  | PASS | Manager has schedule.manage. |
| SHIFT-UPDATE-VALID | ADMIN | #1 | Update succeeds, stable time format, updated_at set | 200 |  | PASS | beforeUpdatedAt=- afterUpdatedAt=2026-06-18T13:26:22.207Z |
| SHIFT-UPDATE-EMPTY | ADMIN | #1 | HTTP 400 WORK_SHIFT_UPDATE_EMPTY and no data change | 400 | WORK_SHIFT_UPDATE_EMPTY | PASS | Compared updated_at and shift_name before/after. |
| SHIFT-UPDATE-FORBIDDEN-ONLY | ADMIN | #1 | HTTP 400 WORK_SHIFT_UPDATE_EMPTY after whitelist | 400 | WORK_SHIFT_UPDATE_EMPTY | PASS | Forbidden-only body treated as empty. |
| SHIFT-DUPLICATE-UPDATE | ADMIN | #2 | WORK_SHIFT_CODE_EXISTS; original code unchanged | 409 | WORK_SHIFT_CODE_EXISTS | PASS | codeAfter=QA_SHIFT_UPDATE_GD74A |
| SHIFT-SEARCH-CODE | ADMIN | QA_SHIFT_MORNING_GD74A | meta/rows include matching code | 200 |  | PASS | rows=1 total=1 |
| SHIFT-SEARCH-NAME | ADMIN | Morning Shift GD74A | meta/rows include matching name | 200 |  | PASS | rows=1 total=1 |
| SHIFT-FILTER-INACTIVE | ADMIN | is_active=false | rows are inactive only | 200 |  | PASS | rows=1 |
| SHIFT-PAGINATION | ADMIN | limit=1 | meta exists and rows <= 1 | 200 |  | PASS | rows=1 limit=1 |
| SHIFT-DETAIL-UNKNOWN | ADMIN | 99999999 | WORK_SHIFT_NOT_FOUND | 404 | WORK_SHIFT_NOT_FOUND | PASS | Unknown ID. |
| SHIFT-DELETE-CREATE | ADMIN | QA_SHIFT_DELETE_GD74A#3 | Create delete target succeeds | 201 |  | PASS | Delete target created. |
| SHIFT-SOFT-DELETE | ADMIN | #3 | DELETE HTTP 204 | 204 |  | PASS | Soft-delete via API. |
| SHIFT-DETAIL-AFTER-DELETE | ADMIN | #3 | WORK_SHIFT_NOT_FOUND | 404 | WORK_SHIFT_NOT_FOUND | PASS | Deleted record hidden. |
| SHIFT-LIST-AFTER-DELETE | ADMIN | QA_SHIFT_DELETE_GD74A | Deleted record excluded from list | 200 |  | PASS | rows=0 |
| SHIFT-DELETE-AGAIN | ADMIN | #3 | WORK_SHIFT_NOT_FOUND | 404 | WORK_SHIFT_NOT_FOUND | PASS | Second delete blocked. |
| SHIFT-CODE-REUSE-AFTER-SOFT-DELETE | ADMIN | QA_SHIFT_DELETE_GD74A#4 | Reuse soft-deleted code succeeds | 201 |  | PASS | oldId=3 newId=4 |
| SHIFT-DELETE-IN-USE | ADMIN | #15 | WORK_SHIFT_IN_USE runtime test after Driver Assignment CRUD | 409 | WORK_SHIFT_IN_USE | PASS | Verified by `WORK-SHIFT-IN-USE` in `driver-assignment-api-results.md`; shift delete was blocked while active assignment existed. |
| SHIFT-CONCURRENCY-DUPLICATE | N/A | - | One create succeeds and one returns WORK_SHIFT_CODE_EXISTS | 0 |  | BLOCKED | No safe concurrent harness used in this run. |
| CLEANUP-SOFT-DELETE | ADMIN | #1 | Cleanup active QA shift via DELETE | 204 |  | PASS | Soft-delete cleanup; 404 accepted if already deleted. |
| CLEANUP-SOFT-DELETE | ADMIN | #2 | Cleanup active QA shift via DELETE | 204 |  | PASS | Soft-delete cleanup; 404 accepted if already deleted. |
| CLEANUP-SOFT-DELETE | ADMIN | #4 | Cleanup active QA shift via DELETE | 204 |  | PASS | Soft-delete cleanup; 404 accepted if already deleted. |
| CLEANUP-ACTIVE-QA-CHECK | ADMIN | QA_SHIFT_*_GD74A | No active QA Work Shift remains | 200 |  | PASS | Active QA records remaining: none |

## Defects

- None.

## Blocked Items

- SHIFT-CONCURRENCY-DUPLICATE: No safe concurrent harness used in this run.
