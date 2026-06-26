# Leave Workflow Evidence - REG617B

Date: 2026-06-17
Tester: Controlled PowerShell API regression
Scope: Leave workflow only
Mutation outside scope: 0

No token or password is recorded in this evidence.

## Results

| Workflow | Account(s) | Record ID | Expected | Actual | Result |
| --- | --- | ---: | --- | --- | --- |
| Leave CRUD | `hr01` | 19 | Create pending, update pending, delete QA record | Created, verified, updated, deleted; post-delete GET returned 404; final SELECT `is_deleted=1` | PASS |
| Leave Approve | `hr01` create, `manager01` approve | 20 | Pending leave transitions to approved | Created pending, approved by manager, verified status `approved`; retained as evidence | PASS |
| Leave Reject | `hr01` create, `manager01` reject | 21 | Pending leave transitions to rejected | Created pending, rejected by manager, verified status `rejected` and rejected reason; retained as evidence | PASS |

## Final State

| Entity | Record ID | QA marker | Final status | Cleanup status | Reason retained |
| --- | ---: | --- | --- | --- | --- |
| Leave request | 19 | `QA_LEAVE_CRUD_REG617B_UPDATED` | `pending` | Soft-deleted by API, `is_deleted=1` | CRUD cleanup required |
| Leave request | 20 | `QA_LEAVE_APPROVE_REG617B` | `approved` | Retained | Approved workflow is not rolled back directly |
| Leave request | 21 | `QA_LEAVE_REJECT_REG617B` | `rejected` | Retained | Rejected workflow is not rolled back directly |

