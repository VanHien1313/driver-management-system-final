# GĐ7.4 - My Schedule / Driver Shifts Schema And API Design Audit

Status: analysis/design only  
Date: 2026-06-18  
Scope: My Schedule / Driver Shifts schema and API design  
Baseline: Phase 6 closed, Phase 7 self-service payroll/leave/violation work in progress

This artifact does not introduce backend code, frontend code, `Database.sql` changes, Prisma schema changes, migrations, seed data, mutation execution, or commits.

## 1. Current State Audit

### 1.1 Database

The current SQL Server model has strong support for driver identity, attendance, leave, payroll, training, violations, notifications, and workflow infrastructure.

Relevant existing schemas:

| Schema | Relevant tables | Notes |
| --- | --- | --- |
| `security` | `users`, `roles`, `permissions`, `role_permissions` | JWT/RBAC source of truth. |
| `core` | `drivers`, `driver_licenses`, `driver_health_records`, `employment_contracts` | Driver master data and employment state. |
| `payroll` | `attendance_records`, `payrolls`, `payroll_items`, `periods`, `violations` | Attendance/payroll/violation facts, not schedule planning. |
| `training` | `leave_requests`, `courses`, `results`, `driver_evaluations`, `notifications` | Leave and driver-facing notification storage exists. |
| `workflow` | `scheduler_jobs`, `approval_requests`, `notification_queue` | Technical scheduling and generic approval/queue infrastructure. |
| `audit` | `audit_logs`, `system_logs`, `payroll_audit` | Audit/log tables. |

No operational driver schedule tables were found. In particular, no suitable `vehicles`, `routes`, `trips`, `tasks`, `work_shifts`, or `driver_assignments` table exists. `workflow.scheduler_jobs` is for background jobs and must not be reused for driver work schedules.

### 1.2 Prisma

`backend-node/prisma/schema.prisma` maps the existing schemas:

- `datasource db.schemas = ["audit", "core", "payroll", "security", "training", "workflow"]`
- Existing model naming uses lower snake case such as `drivers`, `attendance_records`, `leave_requests`, `violations`.
- Most business tables use:
  - integer identity `id`
  - `is_deleted`
  - `deleted_at`
  - `created_at`
  - `updated_at`
  - FK relations to `drivers` or `users`
  - explicit SQL Server schemas through `@@schema(...)`

No Prisma model exists for schedule/shifts.

### 1.3 Backend Patterns

Global business APIs use:

- `JwtAuthGuard`
- `PermissionsGuard`
- `@Permissions(...)`
- Controller/Service/DTO split
- Soft delete where the table supports it
- `buildErrorResponse(code, message, details?)`

Driver self-service APIs use:

- `JwtAuthGuard`
- no global `@Permissions()`
- ownership resolver in `MeService`: `req.user.id -> core.drivers.user_id`
- `is_deleted = false`
- minimal `select`
- no trusted `driver_id` from the client

The schedule feature should follow the same split:

- global schedule management API with permissions
- self-service `/api/me/schedule` API with ownership scoping

### 1.4 Frontend Patterns

The frontend has:

- `MainLayout` with permission-based menu visibility
- `PrivateRoute`
- `canAccessDriverPortal(user)` for DRIVER-only portal
- shared UI primitives: `Button`, `Card`, `PageHeader`, `LoadingState`, `EmptyState`, `ErrorState`, `TableShell`, `ModalShell`, `FormField`
- i18n EN/VI dictionaries
- Driver Portal tab layout with ownership-scoped `/api/me/*` clients

Schedule frontend should add:

- a global schedule page for permitted staff
- a Driver Portal “My Schedule” tab for DRIVER
- i18n keys, table/card UI, and mobile horizontal scrolling

## 2. Existing-Data Reuse Table

| Requirement | Existing data available | Reuse decision |
| --- | --- | --- |
| Driver identity | `core.drivers` | Reuse as mandatory FK. |
| Driver account ownership | `core.drivers.user_id`, `security.users` | Reuse for `/api/me/schedule`. |
| Driver employment status | `core.drivers.status`, `core.employment_contracts` | Reuse for assignability checks. |
| Leave conflicts | `training.leave_requests` | Reuse approved leave as blocking conflict. |
| Attendance | `payroll.attendance_records` | Reuse for comparison/reporting only; do not treat attendance as schedule source. |
| Notifications | `training.notifications`, `workflow.notification_queue` | Can be reused later for assignment notifications. |
| Vehicles/routes/trips/tasks | Not found | Do not invent FK fields in Phase 7; keep optional text only or defer. |
| Background scheduler | `workflow.scheduler_jobs` | Do not reuse; technical job scheduling only. |

## 3. Schema Alternatives

### Option A - Single `driver_assignments` Table

Create one table that stores every schedule row directly.

Example shape:

- `driver_id`
- `assignment_date`
- `start_datetime`
- `end_datetime`
- `assignment_type`
- `status`
- `location`
- `task_description`

Pros:

- Lowest implementation effort.
- Good for a simple “My Schedule” list.
- No template management needed.

Cons:

- Repeated shift names/times.
- Harder to standardize morning/night/standby shifts.
- Less useful for future recurring schedules.

Use if the project only needs ad hoc assignments.

### Option B - `work_shifts` + `driver_assignments`

Create reusable shift templates and concrete driver assignments.

Tables:

- `core.work_shifts`
- `core.driver_assignments`

Pros:

- Good balance for this project.
- Supports consistent shift definitions.
- Still simple enough for NestJS CRUD and Driver Portal.
- Can support ad hoc assignments with optional override fields if needed.

Cons:

- Requires two tables and more validation.
- Future recurrence still needs another table or generation process.

Recommended for Phase 7.

### Option C - Full Scheduling Domain

Create a larger operational model:

- `work_shifts`
- `driver_assignments`
- `vehicles`
- `routes`
- `trips`
- `assignment_tasks`
- optional recurrence rules

Pros:

- Best long-term operational model.
- Supports dispatch, vehicle allocation, trips, and route conflict checks.

Cons:

- Too broad for current Phase 7.
- Requires many business decisions and UI screens.
- Higher migration and regression risk.

Use only if vehicle/route/trip management becomes an immediate requirement.

## 4. Recommended Schema

Recommendation: Option B, using `core.work_shifts` and `core.driver_assignments`.

Reasoning:

- The project already places driver master data in `core`.
- No `operations` schema exists yet; using `core` avoids adding a new schema namespace for two tightly driver-related tables.
- It preserves a future path to a dedicated `operations` schema if the system later adds vehicles/routes/trips.

### 4.1 `core.work_shifts`

Purpose: reusable shift template.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | `INT IDENTITY` | Yes | Primary key. |
| `shift_code` | `NVARCHAR(30)` | Yes | Unique among non-deleted rows. Example: `MORNING`, `NIGHT`, `STANDBY`. |
| `shift_name` | `NVARCHAR(100)` | Yes | Display name. |
| `default_start_time` | `TIME(0)` | Yes | Template start time. |
| `default_end_time` | `TIME(0)` | Yes | Template end time. Can be earlier than start for overnight template. |
| `description` | `NVARCHAR(500)` | No | Staff note. |
| `is_active` | `BIT` | Yes | Default `1`. Inactive templates cannot be used for new assignments. |
| `is_deleted` | `BIT` | Yes | Default `0`. |
| `deleted_at` | `DATETIME2` | No | Soft delete timestamp. |
| `created_at` | `DATETIME2` | Yes | Default `SYSDATETIME()` to match existing conventions. |
| `updated_at` | `DATETIME2` | No | Updated by service. |
| `created_by` | `INT` | No | FK to `security.users.id`, if desired. |
| `updated_by` | `INT` | No | FK to `security.users.id`, if desired. |

Recommended indexes/constraints:

- PK on `id`
- filtered unique index on `shift_code` where `is_deleted = 0`
- index on `(is_active, is_deleted)`

### 4.2 `core.driver_assignments`

Purpose: concrete assignment for one driver over a time interval.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | `INT IDENTITY` | Yes | Primary key. |
| `driver_id` | `INT` | Yes | FK to `core.drivers.id`. |
| `shift_id` | `INT` | Yes | FK to `core.work_shifts.id`. Keep required in Phase 7 for consistency. |
| `assignment_type` | `NVARCHAR(30)` | Yes | Default `shift`; allowed values below. |
| `status` | `NVARCHAR(20)` | Yes | Default `scheduled`; allowed values below. |
| `start_datetime` | `DATETIME2` | Yes | Concrete start. |
| `end_datetime` | `DATETIME2` | Yes | Concrete end, must be greater than start. |
| `location` | `NVARCHAR(255)` | No | Free text location/depot. |
| `task_description` | `NVARCHAR(500)` | No | Free text task summary. |
| `notes` | `NVARCHAR(500)` | No | Internal note; do not expose broadly to driver if sensitive. |
| `assigned_by` | `INT` | No | FK to `security.users.id`. |
| `is_deleted` | `BIT` | Yes | Default `0`. |
| `deleted_at` | `DATETIME2` | No | Soft delete timestamp. |
| `created_at` | `DATETIME2` | Yes | Default `SYSDATETIME()`. |
| `updated_at` | `DATETIME2` | No | Updated by service. |
| `created_by` | `INT` | No | User who created row. |
| `updated_by` | `INT` | No | User who last updated row. |

Recommended indexes/constraints:

- FK `driver_id -> core.drivers.id`
- FK `shift_id -> core.work_shifts.id`
- FK `assigned_by -> security.users.id`
- index `(driver_id, start_datetime, end_datetime, is_deleted)`
- index `(status, start_datetime, is_deleted)`
- index `(shift_id, start_datetime, is_deleted)`
- check `end_datetime > start_datetime`
- check `status IN ('scheduled', 'in_progress', 'completed', 'cancelled')`
- check `assignment_type IN ('shift', 'standby', 'training', 'admin', 'other')`

No `vehicle_id`, `route_id`, or `trip_id` should be added in this phase because supporting tables do not exist.

## 5. Status Model

Recommended minimal statuses:

| Status | Meaning | Driver visible | Terminal |
| --- | --- | --- | --- |
| `scheduled` | Assignment planned but not started. | Yes | No |
| `in_progress` | Assignment is currently active. | Yes | No |
| `completed` | Assignment was completed. | Yes | Yes |
| `cancelled` | Assignment was cancelled or removed from active plan. | Yes | Yes |

Status values considered but not recommended for Phase 7:

- `confirmed`: useful only if driver acknowledgement is implemented. Do not add until there is a confirm endpoint.
- `assigned`: overlaps semantically with `scheduled`; prefer one term.

Suggested transitions:

- `scheduled -> in_progress`
- `scheduled -> completed`
- `scheduled -> cancelled`
- `in_progress -> completed`
- `in_progress -> cancelled` only if business accepts cancelling active shifts
- terminal statuses should not be mutated except by admin correction workflow

## 6. Time Model

Use concrete `start_datetime` and `end_datetime` on assignments.

Rationale:

- Supports overnight shifts naturally.
- Supports weekly/monthly views without combining date + time at runtime.
- Supports conflict checks with one interval expression.

Template `work_shifts.default_start_time/default_end_time` only helps pre-fill assignment times. It is not the authoritative schedule once an assignment is created.

Timezone convention:

- Current project stores SQL Server `DateTime`/`Date` values without explicit timezone handling.
- For Phase 7, store schedule timestamps as local business time for Vietnam operations (`Asia/Saigon`), using SQL Server `DATETIME2`.
- Because Vietnam has no daylight saving time, this is acceptable for the current student project.
- Production hardening should later consider UTC or `DATETIMEOFFSET` if multi-timezone deployment becomes a requirement.

Validation:

- `end_datetime > start_datetime`
- range query should use overlap logic, not only start date:
  - assignment overlaps query when `start_datetime < query_to` and `end_datetime > query_from`
- frontend should send ISO-like local datetime strings and backend should parse consistently.

## 7. Conflict Rules

### 7.1 Assignment Overlap

Use half-open interval logic `[start_datetime, end_datetime)`.

Conflict if an existing non-deleted, non-cancelled assignment for the same driver satisfies:

```text
existing.start_datetime < new.end_datetime
AND existing.end_datetime > new.start_datetime
```

On update, exclude the current assignment ID.

Recommended blocking statuses:

- `scheduled`
- `in_progress`
- `completed` for historical overlap integrity

Recommended non-blocking status:

- `cancelled`

### 7.2 Leave Conflict

Approved leave should block assignments.

Conflict if:

- `training.leave_requests.driver_id = driver_id`
- `status = 'approved'`
- `is_deleted = false`
- leave date range overlaps assignment date range

Pending leave should not hard-block in Phase 7, but the global schedule API may return a warning field such as `warnings: ['PENDING_LEAVE_OVERLAP']` if implementation wants that later.

### 7.3 Driver Assignability

Before creating/updating an active assignment:

- driver must exist and `is_deleted = false`
- driver status should be assignable:
  - allow: `active`, `probation`
  - block: `suspended`, `terminated`, `inactive`
- if active contract validation is added, assignment interval should fall within an active employment contract period

### 7.4 Vehicle/Route Conflict

No vehicle/route tables exist. Do not enforce vehicle or route conflicts in Phase 7.

If future tables are added:

- add nullable `vehicle_id` and `route_id`
- enforce vehicle overlap by same interval logic
- enforce driver/route/vehicle constraints at service level and DB indexes

## 8. Leave And Attendance Integration

### Leave

- Approved leave blocks schedule assignment creation/update.
- Rejected/cancelled/deleted leave should not block.
- Pending leave can be shown as warning, not blocker, unless business changes policy.

### Attendance

Attendance currently records actual work facts in `payroll.attendance_records`.

Do not add `assignment_id` to attendance in Phase 7 because that would widen schema and payroll regression scope.

Recommended Phase 7 behavior:

- schedule shows planned work
- attendance remains actual work
- later reports can compare planned vs actual through driver/date/time

Future enhancement:

- add nullable `assignment_id` to `payroll.attendance_records`
- support planned-vs-actual dashboards

## 9. Global API Design

New module proposal: `ScheduleModule`.

### 9.1 Work Shift APIs

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `/api/work-shifts` | `schedule.view` | List shift templates. |
| GET | `/api/work-shifts/:id` | `schedule.view` | Get shift template detail. |
| POST | `/api/work-shifts` | `schedule.manage` | Create shift template. |
| PUT | `/api/work-shifts/:id` | `schedule.manage` | Update shift template. |
| DELETE | `/api/work-shifts/:id` | `schedule.manage` | Soft-delete shift template. |

List query:

- `status` or `is_active`
- `search`
- `skip`
- `limit`

Create/update DTO fields:

- `shift_code`
- `shift_name`
- `default_start_time`
- `default_end_time`
- `description`
- `is_active`

### 9.2 Driver Assignment APIs

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `/api/driver-assignments` | `schedule.view` | List assignments. |
| GET | `/api/driver-assignments/:id` | `schedule.view` | Get assignment detail. |
| POST | `/api/driver-assignments` | `schedule.manage` | Create assignment. |
| PUT | `/api/driver-assignments/:id` | `schedule.manage` | Update assignment. |
| POST or PATCH | `/api/driver-assignments/:id/cancel` | `schedule.manage` | Cancel assignment. |
| DELETE | `/api/driver-assignments/:id` | `schedule.manage` | Soft-delete administrative cleanup. |

List query:

- `driver_id`
- `shift_id`
- `status`
- `assignment_type`
- `from_datetime`
- `to_datetime`
- `skip`
- `limit`

Create/update DTO fields:

- `driver_id`
- `shift_id`
- `assignment_type`
- `status` only if staff workflow allows direct status set
- `start_datetime`
- `end_datetime`
- `location`
- `task_description`
- `notes`

Response should include:

- assignment fields
- driver summary: `id`, `driver_code`, `full_name`
- shift summary: `id`, `shift_code`, `shift_name`
- no password/account data

## 10. Self-Service API Design

Add to `MeModule`.

| Method | Path | Guard | Permission | Purpose |
| --- | --- | --- | --- | --- |
| GET | `/api/me/schedule` | `JwtAuthGuard` | none | List current driver assignments. |
| GET | `/api/me/schedule/:id` | `JwtAuthGuard` | none | Get one own assignment. |

Self-service list query:

- `from_datetime`
- `to_datetime`
- `status`
- `skip`
- `limit`

Rules:

- resolve driver through `req.user.id -> core.drivers.user_id`
- ignore/reject any `driver_id` query/body from client
- `WHERE driver_id = resolvedDriver.id`
- `is_deleted = false`
- default date range should be explicit; recommended UI default is current month or next 30 days
- return minimal display fields:
  - `id`
  - `shift_code`
  - `shift_name`
  - `assignment_type`
  - `status`
  - `start_datetime`
  - `end_datetime`
  - `location`
  - `task_description`

Do not expose:

- `assigned_by`
- `created_by`
- `updated_by`
- internal notes if they may contain staff-only comments

## 11. RBAC

Add permission catalog entries:

| Permission | Module | Purpose |
| --- | --- | --- |
| `schedule.view` | `schedule` | View global schedule/assignments. |
| `schedule.manage` | `schedule` | Create/update/cancel/delete shifts and assignments. |

Recommended role grants:

| Role | `schedule.view` | `schedule.manage` | Notes |
| --- | --- | --- | --- |
| ADMIN | Yes | Yes | Full access. |
| HR | Yes | Conditional | HR may need view for leave/staff planning; manage depends on business ownership. |
| MANAGER | Yes | Yes | Recommended owner for day-to-day assignment. |
| ACCOUNTANT | No | No | Payroll should use attendance/payroll, not schedule planning. |
| DRIVER | No | No | Uses `/api/me/schedule` only. |

Condition to confirm before migration: whether HR also receives `schedule.manage`.

Frontend menu:

- Add global menu item `Schedule` only for `schedule.view`.
- Do not show global schedule menu to DRIVER.
- Add Driver Portal tab `My Schedule` for DRIVER without global permission.

## 12. Error Codes

Recommended backend error codes:

| Code | HTTP | Meaning |
| --- | --- | --- |
| `WORK_SHIFT_NOT_FOUND` | 404 | Shift template missing/deleted. |
| `WORK_SHIFT_CODE_EXISTS` | 409 | Duplicate active `shift_code`. |
| `WORK_SHIFT_IN_USE` | 409 | Cannot delete shift with active assignments. |
| `DRIVER_ASSIGNMENT_NOT_FOUND` | 404 | Assignment missing/deleted. |
| `DRIVER_ASSIGNMENT_TIME_INVALID` | 400 | End time is not after start time. |
| `DRIVER_ASSIGNMENT_OVERLAP` | 409 | Driver has overlapping assignment. |
| `DRIVER_ASSIGNMENT_LEAVE_CONFLICT` | 409 | Assignment overlaps approved leave. |
| `DRIVER_NOT_ASSIGNABLE` | 409 | Driver status/contract disallows assignment. |
| `MY_ASSIGNMENT_NOT_FOUND` | 404 | Self-service assignment not found or not owned by current driver. |
| `CREATE_DRIVER_ASSIGNMENT_FAILED` | 500 | Unexpected create failure. |
| `UPDATE_DRIVER_ASSIGNMENT_FAILED` | 500 | Unexpected update failure. |
| `CANCEL_DRIVER_ASSIGNMENT_FAILED` | 500 | Unexpected cancel failure. |
| `SELF_SERVICE_SCHEDULE_QUERY_FAILED` | 500 | Unexpected `/api/me/schedule` list/detail failure. |

Enumeration safety:

- self-service detail should return `MY_ASSIGNMENT_NOT_FOUND` for missing, deleted, or other-driver records.

## 13. Frontend UX

### Global Schedule Page

Proposed route:

- `/schedule`

Menu:

- `menu.schedule`
- visible only with `schedule.view`

Views for Phase 7:

- list/table view first
- optional week-style grouping later

Recommended layout:

- `PageHeader`
- filter `Card`
- `TableShell`
- create/edit `ModalShell`
- `FormField`
- `Button`
- status badges through `displayLabels.js`

Filters:

- driver
- shift
- status
- from/to datetime
- assignment type

Columns:

- driver code/name
- shift
- start/end
- assignment type
- location
- status
- actions

### Driver Portal

Add tab:

- `driverPortal.tabs.schedule`

Content:

- upcoming assignments list
- filter by date range/status
- read-only detail modal

Driver should not create/update/cancel assignments unless a future acknowledgement workflow is approved.

### i18n

Add key groups:

- `menu.schedule`
- `schedule.*`
- `driverPortal.tabs.schedule`
- `driverPortal.schedule.*`
- status labels for `scheduled`, `inProgress`, `completed`, `cancelled`
- assignment type labels for `shift`, `standby`, `training`, `admin`, `other`

## 14. Security Checklist

- Global APIs must use `JwtAuthGuard` + `PermissionsGuard`.
- Self-service APIs must use `JwtAuthGuard` only and ownership scoping.
- DRIVER must not receive global `schedule.view` or `schedule.manage`.
- Never trust `driver_id` from `/api/me/schedule`.
- Use minimal `select` and sanitize responses.
- Do not expose password hashes/salts or unrelated account data.
- Do not expose staff-only `notes` to driver unless explicitly approved.
- Return non-enumerating not-found errors for self-service detail.
- Validate date ranges before querying.
- Validate overlap before create/update.
- Use transactions when create/update requires conflict checks.
- Maintain soft-delete semantics.
- Keep raw enum values stable; translate labels only in frontend.

## 15. Migration Strategy

No migration is created in this phase.

Recommended implementation migration order:

1. Add SQL schema changes for `core.work_shifts`.
2. Add SQL schema changes for `core.driver_assignments`.
3. Add indexes/check constraints/FKs.
4. Add permission catalog entries:
   - `schedule.view`
   - `schedule.manage`
5. Grant permissions according to approved role matrix.
6. Update Prisma schema models.
7. Generate Prisma client.
8. Add backend `ScheduleModule`.
9. Add `MeModule` self-service schedule endpoints.
10. Add frontend schedule menu/page and Driver Portal tab.
11. Add EN/VI translation keys.
12. Run controlled regression.

Rollback plan:

- Before production data, drop new tables and permissions.
- After assignments exist, rollback requires export/archive of schedule data before dropping tables.

Data backfill:

- None required because no existing schedule source exists.

## 16. Implementation Breakdown

### GĐ7.4a - Schema Approval

- Confirm namespace: `core` vs future `operations`.
- Confirm HR vs Manager schedule ownership.
- Confirm no vehicle/route FK in Phase 7.
- Confirm status model.

### GĐ7.4b - DB/Prisma

- Add tables and constraints.
- Add Prisma models.
- Add permissions.
- No seed beyond permission catalog/role grants unless explicitly approved.

### GĐ7.4c - Backend Global Schedule API

- Work shift CRUD.
- Driver assignment CRUD/cancel.
- Conflict validation.
- RBAC guards.

### GĐ7.4d - Backend Self-Service Schedule API

- `GET /api/me/schedule`
- `GET /api/me/schedule/:id`
- ownership scope.

### GĐ7.4e - Frontend

- Global Schedule page.
- Driver Portal My Schedule tab.
- i18n.
- UI polish.

### GĐ7.4f - Regression

- Safe API smoke.
- Controlled mutation on QA-only schedule rows.
- DRIVER global 403 checks.
- UI role checks.

## 17. Risks And Open Questions

### Risks

- Schedule feature requires schema changes and therefore has higher regression risk than previous Phase 7 self-service endpoints.
- If HR and Manager schedule ownership is unclear, permission grants may be wrong.
- Without vehicle/route tables, schedule cannot validate vehicle/route conflicts.
- If future attendance needs assignment linkage, a later migration may be required.
- Overlap validation must be transaction-safe to avoid race conditions under concurrent assignment creation.
- Long Vietnamese labels in a future calendar view may need additional UI QA.

### Open Questions

1. Should schedule tables live in `core` now, or should the project introduce an `operations` schema?
2. Should HR have `schedule.manage`, or only MANAGER/ADMIN?
3. Should drivers be able to acknowledge/confirm shifts? If yes, add `confirmed` status and a self-service confirm endpoint.
4. Should cancelled assignments be soft-deleted, status-cancelled, or both? Recommendation: status `cancelled`, not physical removal.
5. Are route/vehicle modules planned for Phase 7 or later?
6. Should schedule notes be visible to drivers, or should there be separate `driver_note` and `internal_note` fields?

## 18. GO / GO WITH CONDITIONS / NO-GO

Recommendation: GO WITH CONDITIONS.

Conditions before coding/migration:

1. Approve the table namespace. This design recommends `core.work_shifts` and `core.driver_assignments`.
2. Approve the role matrix, especially whether HR receives `schedule.manage`.
3. Accept that Phase 7 schedule does not include vehicle/route/trip FK validation because those tables do not exist.
4. Accept that attendance remains independent from schedule in this phase.
5. Confirm whether driver acknowledgement is out of scope. If acknowledgement is required, add `confirmed` status and a self-service confirm endpoint before implementation.

Once these conditions are accepted, the schema and API design is ready for GĐ7.4 implementation planning.
