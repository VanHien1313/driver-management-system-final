# GD7.4 - Driver Self-Service Schedule API Read-Only Regression Results

Date: 2026-06-18T17:36:14.407Z
Scope: GET /api/me/schedule and GET /api/me/schedule/:id only
Base URL: http://localhost:8001/api
Sensitive credential evidence: not recorded
Business mutations executed: 0
Database mutations executed: 0

## Summary

- Total: 35
- PASS: 28
- FAIL: 0
- BLOCKED: 7
- Business mutation: 0

## Readiness

- Current driver: 1 / DRV001
- Own visible assignment IDs: 11:completed, 43:completed, 55:completed
- Other-driver assignment ID: none
- Soft-deleted assignment ID: 54
- Completed assignment ID: 11
- Cancelled assignment ID: none
- Overnight assignment ID: none

## Results

| Test ID | Assignment ID | Ownership | Query | Expected | Actual HTTP | Error Code | Status | Read-only Evidence Summary |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| READY-HEALTH | - | N/A | GET /health | HTTP 200 and database connected | 200 |  | PASS | database.connected=true |
| READY-DRIVER-LINK | - | driver01 | SELECT driver by username | driver01 linked to driver 1 / DRV001 | 200 |  | PASS | user=4 driver=1 code=DRV001 |
| READY-OWN-ASSIGNMENT | 11 | own | SELECT own visible assignment | At least one own visible assignment if available | 200 |  | PASS | status=completed start=2031-04-27T07:00:00.000Z end=2031-04-27T09:00:00.000Z |
| READY-OTHER-ASSIGNMENT | - | other-driver | SELECT other visible assignment | Other-driver visible assignment if available | 200 |  | BLOCKED | No other-driver visible assignment found. |
| READY-DELETED-ASSIGNMENT | 54 | soft-deleted | SELECT soft-deleted assignment | Soft-deleted assignment available | 200 |  | PASS | driver=1 |
| AUTH-DRIVER01 | - | driver01 | POST /auth/login | Runtime login succeeds | 201 |  | PASS | Credential material kept in memory only. |
| ME-SCH-LIST | - | own | GET /me/schedule | { meta, rows }, own driver only, sanitized | 200 |  | PASS | rows=3 total=3 allOwn=true sanitized=true |
| ME-SCH-DRIVER-ID-TAMPER | - | own | GET /me/schedule?driver_id=... | driver_id ignored/stripped and rows remain own-driver only | 200 |  | PASS | rows=3 allOwn=true |
| ME-SCH-DETAIL-OWN | 11 | own | GET /me/schedule/11 | HTTP 200, correct assignment, sanitized | 200 |  | PASS | matches=true sanitized=true |
| ME-SCH-DETAIL-OTHER | - | other-driver | GET /me/schedule/:id | Other-driver assignment hidden | 0 |  | BLOCKED | No other-driver visible assignment found. |
| ME-SCH-DETAIL-UNKNOWN | 1000055 | unknown | GET /me/schedule/1000055 | MY_ASSIGNMENT_NOT_FOUND | 404 | MY_ASSIGNMENT_NOT_FOUND | PASS |  |
| ME-SCH-DETAIL-DELETED | 54 | soft-deleted | GET /me/schedule/54 | MY_ASSIGNMENT_NOT_FOUND | 404 | MY_ASSIGNMENT_NOT_FOUND | PASS |  |
| ME-SCH-NO-TOKEN-LIST | - | no-token | GET /me/schedule | HTTP 401 | 401 | NOT_AUTHENTICATED | PASS |  |
| ME-SCH-NO-TOKEN-DETAIL | 11 | no-token | GET /me/schedule/11 | HTTP 401 | 401 | NOT_AUTHENTICATED | PASS |  |
| ME-SCH-GLOBAL-LIST-FORBIDDEN | - | driver-global | GET /driver-assignments | HTTP 403 | 403 | PERMISSION_DENIED | PASS |  |
| ME-SCH-GLOBAL-DETAIL-FORBIDDEN | 11 | driver-global | GET /driver-assignments/11 | HTTP 403 | 403 | PERMISSION_DENIED | PASS |  |
| ME-SCH-DATE-EXACT | 11 | own | date_from=2031-04-27&date_to=2031-04-27 | Own assignment overlapping day returned | 200 |  | PASS | rows=1 |
| ME-SCH-DATE-OVERNIGHT | - | own | overnight date overlap | Overnight visible assignment range | 0 |  | BLOCKED | No overnight visible assignment for driver01. |
| ME-SCH-DATE-FROM-ONLY | 11 | own | date_from=2031-04-27 | Assignments ending after date_from returned | 200 |  | PASS | rows=3 |
| ME-SCH-DATE-TO-ONLY | 11 | own | date_to=2031-04-27 | Assignments starting before date_to+1 returned | 200 |  | PASS | rows=1 |
| ME-SCH-DATE-RANGE-INVALID | - | own | date_from > date_to | HTTP 400 MY_SCHEDULE_DATE_RANGE_INVALID | 400 | MY_SCHEDULE_DATE_RANGE_INVALID | PASS |  |
| ME-SCH-DATE-FROM-INVALID | - | own | date_from=not-a-date | HTTP 400 validation | 400 | VALIDATION_ERROR | PASS |  |
| ME-SCH-DATE-TO-INVALID | - | own | date_to=not-a-date | HTTP 400 validation | 400 | VALIDATION_ERROR | PASS |  |
| ME-SCH-STATUS-SCHEDULED | - | own | status=scheduled | Visible scheduled assignments | 0 |  | BLOCKED | No visible scheduled assignment for driver01. |
| ME-SCH-STATUS-IN_PROGRESS | - | own | status=in_progress | Visible in_progress assignments | 0 |  | BLOCKED | No visible in_progress assignment for driver01. |
| ME-SCH-STATUS-COMPLETED | - | own | status=completed | Only completed rows returned | 200 |  | PASS | rows=3 |
| ME-SCH-STATUS-CANCELLED | - | own | status=cancelled | Visible cancelled assignments | 0 |  | BLOCKED | No visible cancelled assignment for driver01. |
| ME-SCH-STATUS-INVALID | - | own | status=invalid | HTTP 400 validation | 400 | VALIDATION_ERROR | PASS |  |
| ME-SCH-PAGE-LIMIT | - | own | skip=0&limit=1 | HTTP 200 with meta/rows | 200 |  | PASS | rows=1 total=3 |
| ME-SCH-PAGE-SKIP-BEYOND | - | own | skip=99999&limit=1 | HTTP 200 with meta/rows | 200 |  | PASS | rows=0 total=3 |
| ME-SCH-PAGE-LIMIT-MAX | - | own | limit=100 | HTTP 200 with meta/rows | 200 |  | PASS | rows=3 total=3 |
| ME-SCH-PAGE-SKIP-INVALID | - | own | skip=-1 | HTTP 400 validation | 400 | VALIDATION_ERROR | PASS |  |
| ME-SCH-PAGE-LIMIT-INVALID | - | own | limit=101 | HTTP 400 validation | 400 | VALIDATION_ERROR | PASS |  |
| ME-SCH-COMPLETED-VISIBLE | 11 | own | readiness/list | Completed assignment visible | 200 |  | PASS | id=11 |
| ME-SCH-CANCELLED-VISIBLE | - | own | readiness/list | Cancelled assignment visible | 0 |  | BLOCKED | No cancelled visible assignment for driver01. |

## Defects

- None.

## Blocked Items

- READY-OTHER-ASSIGNMENT: No other-driver visible assignment found.
- ME-SCH-DETAIL-OTHER: No other-driver visible assignment found.
- ME-SCH-DATE-OVERNIGHT: No overnight visible assignment for driver01.
- ME-SCH-STATUS-SCHEDULED: No visible scheduled assignment for driver01.
- ME-SCH-STATUS-IN_PROGRESS: No visible in_progress assignment for driver01.
- ME-SCH-STATUS-CANCELLED: No visible cancelled assignment for driver01.
- ME-SCH-CANCELLED-VISIBLE: No cancelled visible assignment for driver01.
