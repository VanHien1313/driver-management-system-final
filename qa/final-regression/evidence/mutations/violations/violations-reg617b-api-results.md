# Violation Workflow Evidence - REG617B

Date: 2026-06-17
Tester: Controlled PowerShell API regression
Scope: Violation workflow only
Mutation outside scope: 0

No token or password is recorded in this evidence.

## Results

| Workflow | Account(s) | Record ID | Expected | Actual | Result |
| --- | --- | ---: | --- | --- | --- |
| Violation CRUD | `admin` | 5 | Create open, update QA fields, delete QA record | Created, verified, updated, deleted; post-delete GET returned 404; final SELECT `is_deleted=1` | PASS |
| Violation Appeal | `admin` | 6 | Open violation transitions to appealed | Created open/non-appealed, appealed, verified status `appealed` and `is_appealed=true`; retained as evidence | PASS |
| Violation Resolve | `admin` create, `manager01` resolve | 7 | Open violation transitions to resolved | Created open, resolved by manager, verified status `resolved` and `resolved_at=2027-02-04`; retained as evidence | PASS |

## Final State

| Entity | Record ID | QA marker | Final status | Cleanup status | Reason retained |
| --- | ---: | --- | --- | --- | --- |
| Violation | 5 | `QA_VIO_CRUD_REG617B` | `open` | Soft-deleted by API, `is_deleted=1` | CRUD cleanup required |
| Violation | 6 | `QA_VIO_APPEAL_REG617B` | `appealed` | Retained | Appealed workflow is not rolled back directly |
| Violation | 7 | `QA_VIO_RESOLVE_REG617B` | `resolved` | Retained | Resolved workflow is not rolled back directly |

