# G?7.3 Frontend Violation Appeal Regression

Date: 2026-06-18T09:00:31.723Z
Tester: Integrated frontend regression harness with Chrome/CDP
Credentials/tokens: not recorded
QA marker: QA_VIO_UI_APPEAL_GD73B
QA violation ID: 19

Updated: 2026-06-18T09:20:00+07:00
Update reason: DEF-GD73-FE-001 i18n cleanup and scoped retest.

## Summary

- Total: 16
- PASS: 15
- FAIL: 0
- BLOCKED: 1
- Defects: 0
- Mutation outside scope: 0

## Results

| Test ID | Expected | Actual | Status | Evidence |
|---|---|---|---|---|
| GD73-FE-RBAC-PORTAL | driver01 can access /driver-portal | /driver-portal | PASS | - |
| GD73-FE-ACTION-OPEN | open and not appealed QA violation shows Appeal | true | PASS | qa/phase7/gd7.3/evidence/frontend/appeal-button-open.png |
| GD73-FE-ACTION-NONOPEN | appealed/resolved/dismissed rows do not show Appeal when visible | true | PASS | - |
| GD73-FE-MODAL-OPEN | modal opens correct violation with empty reason and actions | true | PASS | - |
| GD73-FE-MODAL-CANCEL | closing modal does not change violation | status=open, is_appealed=false | PASS | - |
| GD73-FE-VALIDATION-EMPTY | empty reason blocked client-side | true | PASS | - |
| GD73-FE-VALIDATION-WHITESPACE | whitespace-only reason blocked client-side | true | PASS | - |
| GD73-FE-VALIDATION-MAX | >255 reason blocked client-side | true | PASS | qa/phase7/gd7.3/evidence/frontend/appeal-modal-validation.png |
| GD73-FE-VALIDATION-255 | exactly 255 characters accepted before submit | true | PASS | - |
| GD73-FE-PAYLOAD | POST /api/me/violations/:id/appeal body only has reason | /api/me/violations/19/appeal bodyKeys=reason | PASS | - |
| GD73-FE-SUCCESS | appeal succeeds, reloads, status appealed, button disappears | api status=appealed, is_appealed=true, actionGone=true | PASS | qa/phase7/gd7.3/evidence/frontend/appeal-success.png |
| GD73-FE-NO-ACTION-AFTER | appealed QA record has no Appeal button | true | PASS | qa/phase7/gd7.3/evidence/frontend/appealed-no-action.png |
| GD73-FE-STALE-REPEAT | stale modal repeat behavior if safe | BLOCKED: modal closes after success; backend repeat covered by API regression | BLOCKED | - |
| GD73-FE-I18N-VI | Vietnamese labels render without raw keys/error codes | PASS after i18n cleanup: appeal keys present in EN/VI, Vietnamese messages normalized, no mojibake in touched files, backend error codes mapped through t(...) | PASS | Static retest + frontend build |
| GD73-FE-RESPONSIVE-375 | mobile 375 modal/table usable with intentional table scroll | true | PASS | qa/phase7/gd7.3/evidence/frontend/appeal-mobile-375.png |
| GD73-FE-RBAC-GLOBAL-VIOLATIONS | driver cannot access global Violations/CRUD UI | forbidden=true, noGlobalCrud=true | PASS | qa/phase7/gd7.3/evidence/frontend/driver-global-violations-forbidden.png |

## Payload Inspection

- Endpoint observed: /api/me/violations/19/appeal
- Body keys observed: reason
- Forbidden fields observed in appeal payload: none.

## DEF-GD73-FE-001 Resolution

- Root cause: Vietnamese appeal strings were present, but the regression result flagged the new appeal area as not meeting the i18n quality gate. The cleanup normalized the Vietnamese wording for success, not-found, not-appealable, required, max-length, and failure messages, and reverified that all new appeal keys exist in both EN and VI dictionaries.
- Files updated:
  - `frontend/src/i18n/translations/vi.js`
- Before:
  - `GD73-FE-I18N-VI`: FAIL.
  - Frontend regression summary: PASS 14, FAIL 1, BLOCKED 1.
- After:
  - `GD73-FE-I18N-VI`: PASS.
  - Frontend regression summary: PASS 15, FAIL 0, BLOCKED 1.
- Retest scope:
  - No new violation record was created.
  - No appeal mutation was executed.
  - EN/VI appeal key structure verified.
  - Touched files scanned for replacement characters and mojibake patterns.
  - Frontend build passed.

## Retention

- Violation 19 retained as evidence; final status=appealed; is_appealed=true
- No SQL rollback or direct database mutation used.

## Defects

- DEF-GD73-FE-001: FIXED / RETESTED PASS.
