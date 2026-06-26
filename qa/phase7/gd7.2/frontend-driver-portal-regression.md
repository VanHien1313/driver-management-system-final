# GD7.2 Frontend Driver Portal Regression

Date: 2026-06-18T07:27:22.259Z
Tester: Chrome headless UI regression via Driver Portal
Account: driver01
Mutation scope: self-service Driver Portal leave create/update/cancel only
Global Leave/Payroll mutation: 0
Token/password evidence: not recorded

## Summary

Total: 20
PASS: 18
FAIL: 0
BLOCKED: 2

## Results

| Test ID | Expected | Actual | Status | Evidence | Notes |
|---|---|---|---|---|---|
| FE-GD72-READY-HEALTH | Backend health 200 and database connected | status=ok, db.connected=true | PASS |  |  |
| FE-GD72-READY-PORTAL | Driver Portal loads and profile is linked | HTTP 200, driver=DRV001 | PASS | qa/phase7/gd7.2/evidence/frontend/driver-portal-loaded.png |  |
| FE-GD72-LEAVE-ACTIONS-PENDING | Pending QA leave rows show Edit and Cancel request | Edit and Cancel request visible | PASS | qa/phase7/gd7.2/evidence/frontend/leave-pending-actions.png | QA IDs: 30, 31, 32 |
| FE-GD72-LEAVE-ACTIONS-NONPENDING | Non-pending leave rows do not show Edit/Cancel | No Edit/Cancel on non-pending rows | PASS | qa/phase7/gd7.2/evidence/frontend/leave-nonpending-no-actions.png |  |
| FE-GD72-LEAVE-EDIT-PREFILL | Edit modal pre-fills leave fields | reason=QA_LEAVE_UI_GD72C, dates=2031-07-01,2031-07-02 | PASS | qa/phase7/gd7.2/evidence/frontend/leave-edit-modal-prefill.png |  |
| FE-GD72-LEAVE-EDIT-SUCCESS | Leave update succeeds and remains pending | id=30, status=pending | PASS |  | PUT payload keys: end_date,leave_type,reason,start_date |
| FE-GD72-LEAVE-PAYLOAD | PUT payload includes only editable fields and no driver/status/audit fields | keys=end_date,leave_type,reason,start_date; forbidden=none | PASS |  |  |
| FE-GD72-LEAVE-OVERLAP | Overlap update is blocked and existing record is unchanged | Overlap message shown; record unchanged | PASS | qa/phase7/gd7.2/evidence/frontend/leave-overlap-error.png |  |
| FE-GD72-LEAVE-CANCEL | Cancel request soft-deletes pending QA leave and row disappears | Record not visible in active list after UI cancel | PASS | qa/phase7/gd7.2/evidence/frontend/leave-cancel-after.png | QA ID: 32 |
| FE-GD72-LEAVE-STALE-NONPENDING | Stale/non-pending update/cancel shows MY_LEAVE_REQUEST_NOT_PENDING | No safe second-session status transition available without global Leave mutation | BLOCKED |  | Kept blocked per prompt. |
| FE-GD72-PAYROLL-LIST | Payroll tab lists own approved/paid payrolls | Payroll rows loaded with published periods | PASS |  |  |
| FE-GD72-PAYROLL-DETAIL-APPROVED | Approved payroll detail opens with sanitized data/items | expectedStatus=approved; modal text length=1297 | PASS | qa/phase7/gd7.2/evidence/frontend/payroll-approved-detail.png |  |
| FE-GD72-PAYROLL-DETAIL-PAID | Paid payroll detail opens with paid date/status | expectedStatus=paid; modal text length=1308 | PASS | qa/phase7/gd7.2/evidence/frontend/payroll-paid-detail.png |  |
| FE-GD72-PAYSLIP-DOWNLOAD-APPROVED | Approved payslip downloads as PDF | payslip-2027-05.pdf magic=%PDF | PASS | qa/phase7/gd7.2/evidence/frontend/downloads-gd72c-2/payslip-2027-05.pdf |  |
| FE-GD72-PAYSLIP-DOWNLOAD-PAID | Paid payslip downloads as PDF | payslip-2026-11.pdf magic=%PDF | PASS | qa/phase7/gd7.2/evidence/frontend/downloads-gd72c-2/payslip-2026-11.pdf |  |
| FE-GD72-PAYSLIP-BLOB-ERROR-UI | Invalid payslip Blob JSON error is handled in UI | No safe UI path to request arbitrary invalid payroll ID; covered by API regression only | BLOCKED |  | Prompt says do not mark UI PASS if not safely triggerable. |
| FE-GD72-I18N-VI | Driver Portal GD7.2 labels render in Vietnamese without raw keys | Vietnamese labels visible; no raw keys detected | PASS | qa/phase7/gd7.2/evidence/frontend/i18n-vi-driver-portal.png |  |
| FE-GD72-RESPONSIVE-375 | 375px portal remains usable with scrollable tables/modals | Mobile viewport rendered with intentional horizontal table scroll only | PASS | qa/phase7/gd7.2/evidence/frontend/responsive-mobile-driver-portal.png |  |
| FE-GD72-RBAC-DRIVER-GLOBAL | DRIVER direct global dashboard remains forbidden | Forbidden page shown | PASS | qa/phase7/gd7.2/evidence/frontend/driver-global-dashboard-forbidden.png |  |
| FE-GD72-CLEANUP | Pending QA leave records are cleaned up via self-service cancel/delete | QA_LEAVE_UI_GD72C: DELETE /api/me/leave-requests/27 -> HTTP 204; QA_LEAVE_CANCEL_GD72C: DELETE /api/me/leave-requests/29 -> HTTP 204; QA_LEAVE_OVERLAP_UI_GD72C: DELETE /api/me/leave-requests/28 -> HTTP 204; QA_LEAVE_UI_GD72C_UPDATED: already absent from active self-service list; QA_LEAVE_CANCEL_GD72C: cancelled through Driver Portal UI, id=32; QA_LEAVE_UI_GD72C_UPDATED: DELETE /api/me/leave-requests/30 -> HTTP 204; QA_LEAVE_OVERLAP_UI_GD72C: DELETE /api/me/leave-requests/31 -> HTTP 204; QA_LEAVE_UI_GD72C: already absent from active self-service list; QA_LEAVE_CANCEL_GD72C: already absent from active self-service list | PASS |  |  |

## QA Records

- QA_LEAVE_UI_GD72C: 30
- QA_LEAVE_OVERLAP_UI_GD72C: 31
- QA_LEAVE_CANCEL_GD72C: 32

## Cleanup

- QA_LEAVE_UI_GD72C: DELETE /api/me/leave-requests/27 -> HTTP 204
- QA_LEAVE_CANCEL_GD72C: DELETE /api/me/leave-requests/29 -> HTTP 204
- QA_LEAVE_OVERLAP_UI_GD72C: DELETE /api/me/leave-requests/28 -> HTTP 204
- QA_LEAVE_UI_GD72C_UPDATED: already absent from active self-service list
- QA_LEAVE_CANCEL_GD72C: cancelled through Driver Portal UI, id=32
- QA_LEAVE_UI_GD72C_UPDATED: DELETE /api/me/leave-requests/30 -> HTTP 204
- QA_LEAVE_OVERLAP_UI_GD72C: DELETE /api/me/leave-requests/31 -> HTTP 204
- QA_LEAVE_UI_GD72C: already absent from active self-service list
- QA_LEAVE_CANCEL_GD72C: already absent from active self-service list

## Defects

- None.

