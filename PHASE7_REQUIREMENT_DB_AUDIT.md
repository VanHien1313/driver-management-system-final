# Phase 7 Requirement And Database Audit

Status: GĐ7.1 analysis only  
Baseline: Phase 6 closed at recommended tag `v0.6.0-phase6`  
Scope: Driver Portal expansion / employee self-service  
Source audited: `Database.sql`, `backend-node/prisma/schema.prisma`, backend modules, frontend Driver Portal, i18n dictionaries, and Phase 6 documentation.

This document is an audit and design recommendation. It does not introduce migration SQL, Prisma schema changes, backend code, frontend code, seed data, or mutation execution.

## Current State

The system currently uses a NestJS backend, React/Vite frontend, SQL Server database, JWT authentication, and permission-based RBAC. Roles include `ADMIN`, `HR`, `MANAGER`, `ACCOUNTANT`, and `DRIVER`.

The `DRIVER` role intentionally has no global module permissions. Driver self-service is implemented through ownership-scoped `/api/me/*` endpoints and the frontend route `/driver-portal`.

Ownership resolution currently happens in `backend-node/src/me/me.service.ts` through:

1. Read authenticated `req.user.id` from JWT.
2. Resolve `core.drivers.user_id = req.user.id`.
3. Require `is_deleted = false`.
4. Reject missing profile with `DRIVER_PROFILE_NOT_FOUND`.
5. Reject multiple active linked driver records with `DRIVER_PROFILE_LINK_CONFLICT`.

Global APIs remain protected by `JwtAuthGuard` + `PermissionsGuard` and should not be opened to `DRIVER`.

## Current Driver Portal Capability Matrix

| Function | Backend endpoint | DB source | Frontend UI | Ownership protection | Status |
| --- | --- | --- | --- | --- | --- |
| Profile | `GET /api/me/profile` | `security.users`, `core.drivers`, `core.driver_licenses` | Profile/license cards in `DriverPortalPage.jsx` | `req.user.id -> core.drivers.user_id`; no global permission | Implemented, read-only |
| Active/latest license | Included in profile | `core.driver_licenses` | License card | Filtered by resolved driver ID | Implemented, read-only |
| Attendance list | `GET /api/me/attendance` | `payroll.attendance_records` | Attendance tab | `driver_id = resolvedDriver.id` | Implemented, read-only |
| Payroll list | `GET /api/me/payrolls` | `payroll.payrolls`, `payroll.periods` | Payroll tab | `driver_id = resolvedDriver.id`; status in `approved`, `paid` | Implemented, read-only |
| Leave list | `GET /api/me/leave-requests` | `training.leave_requests` | Leave Requests tab | `driver_id = resolvedDriver.id` | Implemented, read-only |
| Create leave | `POST /api/me/leave-requests` | `training.leave_requests` | Create Leave modal | Ignores client `driver_id`; inserts resolved driver ID; status forced to `pending` | Implemented mutation |
| Training results | `GET /api/me/training-results` | `training.results`, `training.courses` | Training Results tab | `driver_id = resolvedDriver.id` | Implemented, read-only |
| Violations | `GET /api/me/violations` | `payroll.violations` | Violations tab | `driver_id = resolvedDriver.id` | Implemented, read-only |

Current sensitive field policy:

- `/api/me/profile` masks `citizen_id` as `citizen_id_masked`.
- Password hash/salt are not returned.
- Payroll self-service excludes draft, pending, and rejected payrolls.
- Self-service list endpoints exclude broad audit fields such as `created_by`, `updated_by`, and `approved_by` unless explicitly needed for display.

Current business gaps:

- No driver leave edit/cancel endpoint.
- No leave balance/entitlement model.
- No personal payroll detail endpoint or payslip PDF endpoint.
- No driver-owned violation appeal endpoint.
- No profile update request workflow.
- No Driver Portal notifications UI/API.
- No My Schedule/My Shifts data model or API.

## Database Audit

### Reusable Tables

| Area | Existing tables | Reuse assessment |
| --- | --- | --- |
| Driver identity | `core.drivers`, `security.users` | Good fit for ownership resolution and profile display. |
| License | `core.driver_licenses` | Good fit for read-only Driver Portal license display. |
| Attendance | `payroll.attendance_records` | Good fit for personal attendance list. Not a shift/schedule table. |
| Payroll | `payroll.periods`, `payroll.payrolls`, `payroll.payroll_items`, `audit.payroll_audit` | Good fit for personal payslip detail/PDF once ownership-scoped detail APIs are added. |
| Leave | `training.leave_requests` | Good fit for leave list/create/edit/cancel, subject to pending-only rules. |
| Training | `training.courses`, `training.results` | Good fit for personal training result display. |
| Violations | `payroll.violations` | Usable for simple appeal using `is_appealed`, `status`, and `action`; limited for appeal history. |
| Notifications | `training.notifications`, `workflow.notification_queue` | Existing infrastructure can support Driver Portal notification polling. |
| Generic approvals | `workflow.approval_requests` | Can be reused only for very generic approvals. It lacks structured changed-field storage for profile update requests. |

### Missing Or Insufficient Tables

| Requirement | Current DB support | Recommendation |
| --- | --- | --- |
| My Schedule / My Shifts | No driver work shift, assignment, route, vehicle, or task table found. `workflow.scheduler_jobs` is only technical job scheduling. | New operational schedule schema required. |
| Leave balance | No leave balance, leave entitlement, carry-over, or accrual table found. | New leave balance/entitlement table required before reliable `GET /api/me/leave-balance`. |
| Profile update request | `workflow.approval_requests` exists but stores only `request_type`, `reference_id`, notes, and status. | Prefer a dedicated profile update request table or structured JSON request table. |
| Violation appeal history | `payroll.violations` has `is_appealed`, `status`, and `action`, but no separate appeal history. | For Phase 7 minimal scope, reuse existing fields. For audit-grade history, add `violation_appeals`. |

## My Schedule / My Shifts Audit

Search terms covering `shift`, `schedule`, `assignment`, `route`, `vehicle`, `calendar`, and `task` found no operational driver schedule model. Existing matches are:

- `workflow.scheduler_jobs`: background job registry.
- `training.courses.status = scheduled`: course lifecycle status.
- Frontend routing code.

These are not suitable for driver shifts.

### Proposed New Schema

Proposal only, no migration in GĐ7.1:

| Table | Purpose | Key fields |
| --- | --- | --- |
| `operations.work_shifts` | Defines reusable shift windows | `id`, `shift_code`, `shift_name`, `shift_type`, `start_time`, `end_time`, `status`, `notes`, audit, soft delete |
| `operations.driver_assignments` | Assigns a driver to a date/shift/task | `id`, `driver_id`, `work_date`, `shift_id`, `start_at`, `end_at`, `assignment_type`, `route_name`, `vehicle_code`, `task_note`, `status`, audit, soft delete |

Suggested constraints/indexes:

- FK `driver_assignments.driver_id -> core.drivers.id`.
- FK `driver_assignments.shift_id -> operations.work_shifts.id`.
- Index `(driver_id, work_date, is_deleted)`.
- Index `(status, work_date)`.
- Optional unique constraint `(driver_id, work_date, shift_id)` for non-overlapping shift assignments.
- Status values should be explicit, for example `assigned`, `confirmed`, `completed`, `cancelled`.

Go/No-Go: No-Go for implementation until DB schema is approved.

## Leave Self-Service Expansion

Existing global leave APIs:

- `GET /api/leave-requests`
- `GET /api/leave-requests/:id`
- `POST /api/leave-requests`
- `PUT /api/leave-requests/:id`
- `DELETE /api/leave-requests/:id`
- `POST /api/leave-requests/:id/approve`
- `POST /api/leave-requests/:id/reject`

Those APIs require global permissions and accept `driver_id`, so they should not be exposed to `DRIVER`.

Existing DB support:

- `training.leave_requests.leave_type` supports `annual`, `sick`, `personal`, `maternity`, `unpaid`.
- `leave_days` is computed as `DATEDIFF(DAY, start_date, end_date) + 1`.
- Status supports `pending`, `approved`, `rejected`, `cancelled`.
- `training.trg_leave_no_overlap` blocks insert overlap with existing pending/approved records.
- `training.usp_ApproveLeaveRequest` validates pending state and blocks approved-overlap during approve.

### Recommended Self-Service Endpoints

| Endpoint | Rule |
| --- | --- |
| `PUT /api/me/leave-requests/:id` | Driver may edit only own pending request. Do not accept `driver_id`, `status`, `approved_by`, `approved_at`, or `leave_days`. Re-check overlap. |
| `DELETE /api/me/leave-requests/:id` | Driver may cancel/soft-delete only own pending request. Prefer setting `status = cancelled` plus `updated_at`; if keeping current global semantics, soft delete is acceptable but less transparent. |
| `GET /api/me/leave-balance` | No-Go until leave balance/entitlement model exists. |

Implementation notes:

- Use `resolveCurrentDriver(userId)`.
- Query record by `{ id, driver_id: currentDriver.id, is_deleted: false }`.
- Enforce `status === 'pending'`.
- Keep raw enum values unchanged.
- Run mutation in transaction.
- Map overlap errors to `LEAVE_DATE_OVERLAP`.
- Do not reuse global update endpoint directly because it accepts `driver_id` and status mutation.

Go/No-Go:

- Leave edit/cancel: Go, no DB schema change required.
- Leave balance: No-Go until balance/entitlement schema is added.

## Personal Payslip Audit

Existing global payroll APIs:

- `GET /api/payrolls`
- `GET /api/payrolls/:id`
- `GET /api/payrolls/:id/items`
- `GET /api/payrolls/:id/audit`
- Workflow endpoints for generate/approve/reject/mark-paid.

Existing self-service payroll:

- `GET /api/me/payrolls` returns only own records with status `approved` or `paid`.

Reusable DB:

- `payroll.payrolls`
- `payroll.payroll_items`
- `payroll.periods`

Fields suitable for driver payslip:

- Period month/year.
- Base salary.
- Trip count.
- Overtime pay.
- Allowance total.
- Bonus total.
- Penalty total.
- Insurance amount.
- Tax amount.
- Gross salary.
- Net salary.
- Status.
- Paid date.
- Itemized additions/deductions from `payroll_items`.

Fields to exclude:

- `approved_by`, `created_by`, `updated_by`.
- Payroll audit trail.
- Other drivers' information.

### Recommended Endpoints

| Endpoint | Rule |
| --- | --- |
| `GET /api/me/payrolls/:id` | Own payroll only, `status IN ('approved', 'paid')`. Include period and safe item lines. |
| `GET /api/me/payrolls/:id/payslip.pdf` | Own payroll only, `status IN ('approved', 'paid')`. Return PDF attachment. |

PDF notes:

- Current report PDF service uses PDFKit and report-oriented tables.
- Reuse the PDFKit pattern, but implement a dedicated payslip layout instead of reusing global report export directly.
- Phase 6 release notes already identify Unicode font dependency. Bundle a Unicode font before production deployment.
- Consider logging payslip downloads later, but do not expose audit records to the driver.

Go/No-Go: Go for detail endpoint. PDF is Go with font/deployment caveat.

## Driver Violation Appeal Audit

Existing global violation APIs:

- `GET /api/violations`
- `GET /api/violations/:id`
- `POST /api/violations`
- `PUT /api/violations/:id`
- `DELETE /api/violations/:id`
- `POST /api/violations/:id/appeal`
- `POST /api/violations/:id/resolve`

Global appeal requires `violation.manage`, so it is not suitable for `DRIVER`.

Existing DB support:

- `payroll.violations.status`: `open`, `resolved`, `appealed`, `dismissed`.
- `payroll.violations.is_appealed`.
- `payroll.violations.action` can store action/notes.
- No dedicated `appeal_reason` column exists in Prisma/DB; the current DTO uses `action`.
- No appeal history table exists.

### Option 1: Ownership-Scoped Reuse Of Existing Violation Row

Endpoint: `POST /api/me/violations/:id/appeal`

Rules:

- Resolve current driver from JWT.
- Find violation by `{ id, driver_id: currentDriver.id, is_deleted: false }`.
- Reject if `status = resolved`.
- Prefer allowing only `status = open` to avoid repeated appeals.
- Store appeal reason in `action`.
- Set `is_appealed = true`, `status = appealed`, `updated_at = now`.

Pros:

- No DB change.
- Matches existing global service behavior.
- Fast to implement.

Cons:

- No appeal history.
- `action` is semantically overloaded.
- Multiple appeal attempts cannot be represented cleanly.

### Option 2: New `violation_appeals` Table

Proposed fields:

- `id`
- `violation_id`
- `driver_id`
- `appeal_reason`
- `status` such as `submitted`, `reviewed`, `accepted`, `rejected`
- `reviewed_by`
- `reviewed_at`
- `response_note`
- audit timestamps
- soft delete if needed

Pros:

- Proper history and review workflow.
- Supports multiple attempts if policy allows.

Cons:

- Requires schema/migration and new UI/management workflow.

Recommendation:

- Phase 7 minimal: implement Option 1 in MeModule.
- Future hardening: move to Option 2 if appeal review history becomes a requirement.

Go/No-Go: Go for Option 1, with clear limitation.

## Profile Update Request Audit

Fields a driver may request to update:

- `phone`
- `email`
- `address`
- `emergency_contact`
- `emergency_phone`

Fields that should not be self-service editable:

- `driver_code`
- `citizen_id`
- `date_of_birth`
- `status`
- `hire_date`
- `termination_date`
- `user_id`
- role/account fields
- license records
- health records
- contracts
- payroll fields

Existing DB:

- `workflow.approval_requests` exists but only stores `request_type`, `reference_id`, requester/approver IDs, notes, and status.
- It does not store structured before/after field changes.

Recommendation:

- Do not directly update `core.drivers` from Driver Portal.
- Add an HR-approved request workflow.
- Prefer a dedicated table, for example `workflow.driver_profile_update_requests`.

Proposed fields:

- `id`
- `driver_id`
- `requester_user_id`
- `requested_changes_json`
- `reason`
- `status`
- `reviewed_by`
- `reviewed_at`
- `review_note`
- `created_at`
- `updated_at`
- optional `cancelled_at`

Go/No-Go: No-Go for implementation until schema is approved.

## Notifications Audit

Existing DB:

- `training.notifications`
- `workflow.notification_queue`
- `workflow.usp_SendBatchNotification`

Existing backend/frontend:

- No Driver Portal notification API or UI was found.

Recommended Phase 7 minimal endpoints:

| Endpoint | Purpose |
| --- | --- |
| `GET /api/me/notifications` | List own notifications by `user_id = req.user.id`. |
| `PATCH /api/me/notifications/:id/read` | Mark own notification as read. |
| `PATCH /api/me/notifications/read-all` | Mark all own unread notifications as read. |

Recommended delivery:

- Use polling first for the student project.
- SSE/WebSocket can be future work.

Events to generate:

- Leave approved/rejected.
- Payroll marked paid.
- Violation created/resolved/appealed.
- Training result updated.
- Schedule assigned/changed.
- Profile update approved/rejected.

Go/No-Go: Go for in-app polling using existing tables. Queue integration can remain future work.

## Mandatory Security Requirements

All Phase 7 Driver Portal endpoints must follow these rules:

1. Use `JwtAuthGuard`.
2. Do not use global `@Permissions()` for DRIVER self-service endpoints.
3. Resolve `driver_id` from `req.user.id -> core.drivers.user_id`.
4. Never trust `driver_id` from client request body/query.
5. Reject missing driver profile with `DRIVER_PROFILE_NOT_FOUND`.
6. Reject multiple active linked drivers with `DRIVER_PROFILE_LINK_CONFLICT`.
7. Always filter `is_deleted = false` where the table supports it.
8. Always constrain record reads/mutations by resolved `driver_id`.
9. Use transactions for mutations that update multiple records or depend on status checks.
10. Preserve DB trigger/procedure protections for leave overlap and payroll workflow.
11. Do not expose password hashes, salts, internal audit fields, or other users' data.
12. Keep DRIVER without global module permissions.

Threat checklist:

| Threat | Required mitigation |
| --- | --- |
| IDOR | Scope every record by resolved driver ID. |
| Mass assignment | DTOs must omit forbidden fields; service must ignore/strip client-controlled ownership/status fields. |
| Status tampering | Server sets allowed status transitions. |
| Approval bypass | Drivers cannot approve/reject leave, resolve violations, or alter payroll state. |
| Race condition | Use transactions and keep DB triggers/procedures for overlap/workflow. |
| Data leakage | Minimal `select`; no audit/internal metadata unless explicitly safe. |
| Duplicate request | Check pending duplicate profile/appeal requests if new request tables are added. |
| PDF/file auth | Payslip PDF endpoint must be JWT-protected and ownership-scoped. |
| Enumeration | Return not found/forbidden consistently without exposing other drivers' record existence. |

## Feature Priority Matrix

| Feature | Business value | Reuse | DB change | Backend effort | Frontend effort | Security risk | Priority |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Leave edit/cancel pending request | High | High | None | Low/Medium | Low | Medium | P0 |
| Personal payroll detail | High | High | None | Low/Medium | Low/Medium | Medium | P0 |
| Personal payslip PDF | High | Medium | None | Medium | Low | Medium | P0 |
| Violation appeal | Medium/High | Medium | None for minimal, schema for history | Medium | Medium | Medium/High | P1 |
| Notifications | Medium | High | Existing tables | Medium | Medium | Medium | P1 |
| Leave balance | High | Low | Required | Medium/High | Medium | Medium | P1/P2 |
| Profile update request | Medium | Low/Medium | Recommended | Medium/High | Medium | Medium/High | P2 |
| My Schedule / My Shifts | High | Low | Required | High | Medium/High | Medium | P2 |

Recommended implementation order:

1. GĐ7.2: Leave edit/cancel + personal payroll detail/PDF.
2. GĐ7.3: Driver violation appeal.
3. GĐ7.4: My Schedule/Shifts after schema approval.
4. GĐ7.5: Profile update request + notifications.
5. GĐ7.6: Regression, docs, release checkpoint.

## Proposed Phase 7 Breakdown

### GĐ7.1 - Requirement And DB Audit

Current document. No code or migration.

### GĐ7.2 - Leave Edit/Cancel + Personal Payslip

Proposed endpoints:

- `PUT /api/me/leave-requests/:id`
- `DELETE /api/me/leave-requests/:id`
- `GET /api/me/payrolls/:id`
- `GET /api/me/payrolls/:id/payslip.pdf`

No DB change required.

### GĐ7.3 - Violation Appeal

Proposed endpoint:

- `POST /api/me/violations/:id/appeal`

Use existing violation row for minimal implementation. Document limitation that full appeal history is not available.

### GĐ7.4 - My Schedule/Shifts

Requires approved DB schema. No-Go until `work_shifts` / `driver_assignments` or equivalent schema is accepted.

### GĐ7.5 - Profile Update Request + Notifications

Profile request needs schema approval. Notifications can start from existing `training.notifications` with ownership-scoped polling.

### GĐ7.6 - Regression / Docs / Release

Regression must cover:

- Driver ownership endpoints.
- Global API 403 for DRIVER.
- Leave edit/cancel pending-only.
- Payslip detail/PDF ownership.
- Violation appeal ownership and status rules.
- Notification ownership.
- Any new schema workflows if approved.

## API Recommendations

| Feature | Endpoint | Request body | Response | DB change |
| --- | --- | --- | --- | --- |
| Edit my leave | `PUT /api/me/leave-requests/:id` | `leave_type`, `start_date`, `end_date`, `reason` | Safe leave row | No |
| Cancel my leave | `DELETE /api/me/leave-requests/:id` | none | 204 or safe cancelled row | No |
| My leave balance | `GET /api/me/leave-balance` | none | entitlement/used/remaining | Yes |
| My payroll detail | `GET /api/me/payrolls/:id` | none | Safe payroll detail and items | No |
| My payslip PDF | `GET /api/me/payrolls/:id/payslip.pdf` | none | PDF attachment | No |
| Appeal my violation | `POST /api/me/violations/:id/appeal` | `reason` or `action` | Safe violation row | No for minimal |
| My profile update request | `POST /api/me/profile-update-requests` | allowed profile fields + reason | Request record | Recommended |
| My notifications | `GET /api/me/notifications` | query pagination/read filter | Own notifications | No |

## Risks

- Existing backend messages contain mojibake in some service literals; frontend i18n hides most UI impact, but backend error text should be cleaned in a separate non-functional cleanup if desired.
- Global leave update accepts `driver_id` and `status`; do not call it directly for DRIVER self-service.
- Existing `workflow.approval_requests` is not sufficient for structured profile updates.
- Existing violation appeal stores appeal data in `action`, which limits auditability.
- Payslip PDF needs a dedicated layout and Unicode font handling before production.
- Schedule/Shifts requires real business decisions around routes, vehicles, assignment status, and conflict rules.
- Leave balance requires entitlement/accrual policy before implementation.

## Open Questions

1. Should cancel leave mean `status = cancelled` or soft-delete? Recommendation: status `cancelled` for transparency.
2. What annual leave entitlement policy should be used per driver: fixed yearly value, contract-based, prorated by hire date, or manually assigned?
3. Should violation appeal be single-attempt only in Phase 7 minimal scope?
4. Is a route/vehicle module planned, or should `driver_assignments` store route/vehicle as free text initially?
5. Should notifications be persisted only in-app, or also queued for email/SMS later?
6. Should profile update requests be reviewed by HR only, ADMIN only, or both?

## Go / No-Go Summary

| Feature | Recommendation | Reason |
| --- | --- | --- |
| Leave edit/cancel | Go | Existing table/status/overlap protections are enough. |
| Personal payroll detail | Go | Existing payroll tables support ownership-scoped safe detail. |
| Personal payslip PDF | Go with caveat | Existing PDFKit pattern is reusable; Unicode font should be handled. |
| Violation appeal | Go for minimal existing-row approach | No DB change required, but history is limited. |
| Notifications | Go for polling | Existing notification table supports own in-app notifications. |
| Leave balance | No-Go until schema/policy | No entitlement/balance table exists. |
| Profile update request | No-Go until schema approved | Existing generic approvals do not store changed fields safely. |
| My Schedule/Shifts | No-Go until schema approved | No operational shift/assignment model exists. |

## Recommended Next Action

Proceed with GĐ7.2 as the first coding subphase:

1. Add self-service leave edit/cancel in MeModule.
2. Add personal payroll detail endpoint.
3. Add payslip PDF endpoint if Unicode/font caveat is acceptable.

This gives visible Driver Portal value with no database schema change and preserves the Phase 6 security model.
