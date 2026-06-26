# GD7.2 Payroll Self-Service API Regression Results

Execution time: 2026-06-18T01:00:08.610Z
Executor: Controlled Node/PowerShell read-only API regression
Scope: GET /api/me/payrolls/:id, GET /api/me/payrolls/:id/payslip.pdf
Account under test: driver01
Authentication note: POST /api/auth/login used only to obtain driver01 JWT; token/password were not stored.
Business mutation executed: 0
Secrets recorded: No token/password/Authorization header stored in this evidence.

## Readiness

| Item | Value |
| --- | --- |
| Current driver | id=1, code=DRV001 |
| Own approved payroll | id=11, period 05/2027 |
| Own paid payroll | id=4, period 11/2026 |
| Own unpublished payroll | id=1, status draft, period 05/2026 |
| Other-driver published payroll | id=17, driver_id=9, status approved, period 05/2027 |
| Unknown payroll ID | 100017 |

## Results

| Test ID | Payroll ID | Ownership category | Expected | Actual | Status | Notes |
| --- | ---: | --- | --- | --- | --- | --- |
| PAY-ME-DETAIL-APPROVED | 11 | own-approved | HTTP 200, status approved, sanitized detail | HTTP 200, status=approved, period=05/2027, forbiddenFields= | PASS | Detail response inspected; token omitted. |
| PAY-ME-DETAIL-PAID | 4 | own-paid | HTTP 200, status paid, paid_at present, sanitized detail | HTTP 200, status=paid, paid_at=2026-05-22T00:00:00.000Z, period=11/2026, forbiddenFields= | PASS | Detail response inspected; token omitted. |
| PAY-ME-DETAIL-UNPUBLISHED | 1 | own-unpublished | HTTP 404, MY_PAYROLL_NOT_FOUND | HTTP 404, code=MY_PAYROLL_NOT_FOUND | PASS | Own draft payroll did not reveal unpublished status. |
| PAY-ME-DETAIL-OTHER | 17 | other-driver | HTTP 404, MY_PAYROLL_NOT_FOUND | HTTP 404, code=MY_PAYROLL_NOT_FOUND | PASS | No owner/status/amount returned. |
| PAY-ME-DETAIL-UNKNOWN | 100017 | unknown | HTTP 404, MY_PAYROLL_NOT_FOUND | HTTP 404, code=MY_PAYROLL_NOT_FOUND | PASS | Shape matches other-driver not-found at code/status level. |
| PAY-ME-AUTH-NO-TOKEN | 11 | auth | Detail and PDF without token return HTTP 401 | detail=401, pdf=401 | PASS | No Authorization header sent. |
| PAY-ME-PDF-APPROVED | 11 | own-approved-pdf | HTTP 200, PDF headers, %PDF magic bytes, non-empty file | HTTP 200, type=application/pdf, disposition=attachment; filename="payslip-2027-05.pdf", magic=true, size=40672 | PASS | Evidence: qa/phase7/gd7.2/evidence/payslip-approved.pdf |
| PAY-ME-PDF-PAID | 4 | own-paid-pdf | HTTP 200, PDF headers, %PDF magic bytes, non-empty file | HTTP 200, type=application/pdf, disposition=attachment; filename="payslip-2026-11.pdf", magic=true, size=40603 | PASS | Evidence: qa/phase7/gd7.2/evidence/payslip-paid.pdf |
| PAY-ME-PDF-OTHER | 17 | other-driver-pdf | HTTP 404, MY_PAYROLL_NOT_FOUND, no PDF | HTTP 404, code=MY_PAYROLL_NOT_FOUND, startsPdf=false | PASS | No PDF file saved. |
| PAY-ME-PDF-UNKNOWN | 100017 | unknown-pdf | HTTP 404, MY_PAYROLL_NOT_FOUND, no PDF | HTTP 404, code=MY_PAYROLL_NOT_FOUND, startsPdf=false | PASS | No PDF file saved. |
| PAY-ME-CONSISTENCY | - | detail-vs-pdf | Detail period/status/net salary consistent with PDF filename/header metadata | approvedDetail=05/2027/approved/7565000, approvedPdf=attachment; filename="payslip-2027-05.pdf"; paidDetail=11/2026/paid/7565000, paidPdf=attachment; filename="payslip-2026-11.pdf" | PASS | PDF text extraction tool was not available; no OCR performed. |

## Sanitized Field Checks

Approved detail forbidden fields found: 
Paid detail forbidden fields found: 
Checked fields: driver_id, approved_by, created_by, updated_by, calculated_by, payroll_id, allowance_type_id, password/hash/salt, internal_note.

## PDF Evidence

| File | HTTP | Content-Type | Content-Disposition | Magic PDF | Size bytes |
| --- | ---: | --- | --- | --- | ---: |
| qa/phase7/gd7.2/evidence/payslip-approved.pdf | 200 | application/pdf | attachment; filename="payslip-2027-05.pdf" | true | 40672 |
| qa/phase7/gd7.2/evidence/payslip-paid.pdf | 200 | application/pdf | attachment; filename="payslip-2026-11.pdf" | true | 40603 |

PDF content inspection note: PDF magic bytes, non-empty file size, filename period, and detail/PDF period consistency were verified. A PDF text extraction tool was not available in this environment, so no OCR/text extraction was performed. Font fallback did not crash the backend.

## Summary

| Total | PASS | FAIL | BLOCKED |
| ---: | ---: | ---: | ---: |
| 11 | 11 | 0 | 0 |

## Defects

None.

## Cleanup

No cleanup required. This regression used only read-only API calls after authentication.
