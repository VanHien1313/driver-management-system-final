# G?7.3 Driver Violation Appeal API Regression Results

Date: 2026-06-18T08:37:20.128Z
Tester: Controlled API regression harness
Endpoint under test: POST /api/me/violations/:id/appeal
QA marker: QA_VIO_APPEAL_GD73A
Credentials/tokens: not recorded

## Environment

- Backend health: HTTP 200
- Database connected: true
- Driver account: driver01
- Current driver: 1 / DRV001
- Other driver used: 2 / DRV002

## Summary

- Total: 15
- PASS: 15
- FAIL: 0
- BLOCKED: 0
- Defects: 0
- Mutation outside scope: 0

## Results

| Test ID | Violation ID | Expected | Actual HTTP / Code | Final status | is_appealed / Reason trim | Status | Cleanup / Retention |
|---|---:|---|---|---|---|---|---|
| GD73-READY-DRIVER | - | driver01 resolves to driver ID 1 / DRV001 | driver=1/DRV001 | - | - | PASS | N/A |
| GD73-READY-MARKER | - | QA_VIO_APPEAL_GD73A absent before run | marker not found in active list | - | - | PASS | N/A |
| GD73-APPEAL-OWN-OPEN | 9 | success appealed, trimmed reason, sanitized response | HTTP 201 | status=appealed, is_appealed=true, action=QA appeal reason trimmed GD73A | trimmed OK | PASS | retained as appealed evidence |
| GD73-REPEAT-APPEAL | 9 | 409 MY_VIOLATION_NOT_APPEALABLE, original reason unchanged | HTTP 409 / MY_VIOLATION_NOT_APPEALABLE | status=appealed, is_appealed=true, action=QA appeal reason trimmed GD73A | unchanged OK | PASS | retained as appealed evidence |
| GD73-EMPTY-BODY | 10 | 400 MY_VIOLATION_APPEAL_REASON_REQUIRED or validation equivalent, no update | HTTP 400 / VALIDATION_ERROR | status=open, is_appealed=false, action=setup QA_VIO_APPEAL_GD73A_EMPTY | unchanged OK | PASS | soft-deleted QA setup record |
| GD73-WHITESPACE-REASON | 11 | 400 MY_VIOLATION_APPEAL_REASON_REQUIRED, no update | HTTP 400 / MY_VIOLATION_APPEAL_REASON_REQUIRED | status=open, is_appealed=false, action=setup QA_VIO_APPEAL_GD73A_SPACE | unchanged OK | PASS | soft-deleted QA setup record |
| GD73-TOO-LONG-REASON | 12 | 400 VALIDATION_ERROR equivalent, no update | HTTP 400 / VALIDATION_ERROR | status=open, is_appealed=false, action=setup QA_VIO_APPEAL_GD73A_LONG | unchanged OK | PASS | soft-deleted QA setup record |
| GD73-FORBIDDEN-ONLY | 13 | 400 MY_VIOLATION_APPEAL_REASON_REQUIRED or validation equivalent, no update | HTTP 400 / VALIDATION_ERROR | status=open, is_appealed=false, action=setup QA_VIO_APPEAL_GD73A_FORBID_ONLY | unchanged OK | PASS | soft-deleted QA setup record |
| GD73-VALID-WITH-FORBIDDEN | 14 | success using only valid reason; forbidden ignored | HTTP 201 | status=appealed, is_appealed=true, action=Valid reason with forbidden fields GD73A | trimmed OK | PASS | retained as appealed evidence |
| GD73-NONAPPEALABLE-OWN-RESOLVED | 15 | 409 MY_VIOLATION_NOT_APPEALABLE, unchanged | HTTP 409 / MY_VIOLATION_NOT_APPEALABLE | status=resolved, is_appealed=false, action=resolved setup | unchanged OK | PASS | soft-deleted QA setup record |
| GD73-OTHER-DRIVER | 16 | 404 MY_VIOLATION_NOT_FOUND, unchanged | HTTP 404 / MY_VIOLATION_NOT_FOUND | status=open, is_appealed=false, action=setup QA_VIO_APPEAL_GD73A_OTHER_DRIVER | unchanged OK | PASS | soft-deleted QA setup record |
| GD73-UNKNOWN-ID | 100073 | 404 MY_VIOLATION_NOT_FOUND | HTTP 404 / MY_VIOLATION_NOT_FOUND | - | - | PASS | N/A |
| GD73-DELETED-ID | 17 | 404 MY_VIOLATION_NOT_FOUND after soft delete | HTTP 404 / MY_VIOLATION_NOT_FOUND | - | - | PASS | soft-deleted before appeal test |
| GD73-NO-TOKEN | 9 | 401 no token | HTTP 401 / NOT_AUTHENTICATED | - | - | PASS | N/A |
| GD73-CONCURRENT-REPEAT | 18 | one success, one 409 MY_VIOLATION_NOT_APPEALABLE | HTTP 201; HTTP 409 / MY_VIOLATION_NOT_APPEALABLE | status=appealed, is_appealed=true, action=Concurrent reason A GD73A | final action=Concurrent reason A GD73A | PASS | retained as appealed evidence |

## Retention / Cleanup

- Retained appealed QA records: 9 (OWN_OPEN), 14 (VALID_FORBID), 18 (CONCURRENT)
- Soft-deleted QA setup records: 10 (EMPTY), 11 (SPACE), 12 (LONG), 13 (FORBID_ONLY), 15 (RESOLVED), 16 (OTHER_DRIVER), 17 (DELETED)
- No direct SQL INSERT/UPDATE/DELETE used.
- No Leave, Payroll, Training, or other workflow mutation executed.

## Defects

- None.

## Notes

- Login POST was used only to obtain runtime JWTs; tokens were not printed or persisted.
- Global violations POST/DELETE were used only for isolated QA setup and cleanup records.
