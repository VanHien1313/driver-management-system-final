# Manager UI Action Visibility Evidence - REG617C

Date: 2026-06-17
Tester: Chrome headless UI regression
Related test: RBAC-MGR-02
Mutation outside scope: 0

No token or password is recorded in this evidence.

## QA Records

| Entity | Record ID | QA marker | Initial state | Cleanup |
| --- | ---: | --- | --- | --- |
| Leave request | 22 | `QA_LEAVE_UI_REG617C` | `pending` | Deleted by API; post-delete GET returned 404 |
| Violation | 8 | `QA_VIO_UI_REG617C` | `open` | Deleted by API; post-delete GET returned 404 |

## UI Evidence

| Page | Expected manager visibility | Evidence | Result |
| --- | --- | --- | --- |
| Leave Requests | Approve/Reject visible; Create/Edit/Delete hidden | `qa/final-regression/evidence/manager/manager-leave-action-visibility.png` | PASS |
| Violations | Resolve visible; Create/Edit/Delete/Appeal hidden | `qa/final-regression/evidence/manager/manager-violation-action-visibility.png` | PASS |

## Screenshot Assertions

- Leave page contained QA marker `QA_LEAVE_UI_REG617C`.
- Leave page showed `Approve` and `Reject`.
- Leave page did not show `Create Leave Request`, `Edit`, or `Delete` actions for the manager workflow record.
- Violations page contained QA marker `QA_VIO_UI_REG617C`.
- Violations page showed `Resolve`.
- Violations page did not show `Create Violation`, `Edit`, `Delete`, or `Appeal` action buttons.

