# GĐ7.4 - Schedule Schema Implementation Results

Date: 2026-06-18  
Scope: schedule schema SQL files, permission SQL, Prisma model update  
Migration executed: 1 on SQL Server dev/test database  
Permission script executed: 1 on SQL Server dev/test database  
Business data mutation: 0  
Seed executed: 0  
Business records created: 0  
Rollback executed: 0  
Production deployment: 0  
Commit: not performed

## Files Created

- `Phase7_Schedule_Schema_Migration.sql`
- `Phase7_Schedule_Permissions.sql`
- `Phase7_Schedule_Schema_Rollback.sql`
- `PHASE7_GD7_4_SCHEMA_IMPLEMENTATION_RESULTS.md`

## Files Modified

- `backend-node/prisma/schema.prisma`

No backend controller/service, frontend, `Database.sql`, or `docs/` files were modified in this phase.

## SQL Tables And Columns

### `core.work_shifts`

| Column | SQL type | Nullable | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `INT IDENTITY(1,1)` | No | identity | `PK_work_shifts` |
| `shift_code` | `NVARCHAR(30)` | No | none | filtered unique when `is_deleted = 0` |
| `shift_name` | `NVARCHAR(100)` | No | none | required |
| `default_start_time` | `TIME(0)` | No | none | shift template start |
| `default_end_time` | `TIME(0)` | No | none | shift template end |
| `description` | `NVARCHAR(500)` | Yes | `NULL` | optional |
| `is_active` | `BIT` | No | `1` | `DF_work_shifts_is_active` |
| `is_deleted` | `BIT` | No | `0` | `DF_work_shifts_is_deleted` |
| `created_at` | `DATETIME2` | No | `SYSDATETIME()` | `DF_work_shifts_created_at` |
| `updated_at` | `DATETIME2` | Yes | `NULL` | service-managed later |
| `deleted_at` | `DATETIME2` | Yes | `NULL` | soft-delete timestamp |

### `core.driver_assignments`

| Column | SQL type | Nullable | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `INT IDENTITY(1,1)` | No | identity | `PK_driver_assignments` |
| `driver_id` | `INT` | No | none | FK to `core.drivers(id)` |
| `shift_id` | `INT` | No | none | FK to `core.work_shifts(id)` |
| `start_datetime` | `DATETIME2` | No | none | concrete assignment start |
| `end_datetime` | `DATETIME2` | No | none | concrete assignment end |
| `assignment_type` | `NVARCHAR(30)` | No | `N'shift'` | allowed values: `shift`, `standby`, `training`, `admin`, `other` |
| `status` | `NVARCHAR(20)` | No | `N'scheduled'` | allowed values: `scheduled`, `in_progress`, `completed`, `cancelled` |
| `location` | `NVARCHAR(255)` | Yes | `NULL` | optional |
| `task_description` | `NVARCHAR(500)` | Yes | `NULL` | optional |
| `notes` | `NVARCHAR(500)` | Yes | `NULL` | internal optional note |
| `assigned_by` | `INT` | Yes | `NULL` | nullable FK to `security.users(id)` |
| `is_deleted` | `BIT` | No | `0` | soft delete |
| `created_at` | `DATETIME2` | No | `SYSDATETIME()` | created timestamp |
| `updated_at` | `DATETIME2` | Yes | `NULL` | service-managed later |
| `deleted_at` | `DATETIME2` | Yes | `NULL` | soft-delete timestamp |

## Constraints And Indexes

### Work Shifts

- `PK_work_shifts`
- `CK_work_shifts_code_not_blank`
- `CK_work_shifts_name_not_blank`
- `UX_work_shifts_shift_code_active`
  - filtered unique index on `shift_code`
  - `WHERE is_deleted = 0`
- `IDX_work_shifts_active`
  - `(is_active, is_deleted)`

### Driver Assignments

- `PK_driver_assignments`
- `FK_assignments_drivers`
- `FK_assignments_work_shifts`
- `FK_assignments_assigned_by`
- `CK_driver_assignments_time`
  - `end_datetime > start_datetime`
- `CK_driver_assignments_status`
  - `scheduled`, `in_progress`, `completed`, `cancelled`
- `CK_driver_assignments_type`
  - `shift`, `standby`, `training`, `admin`, `other`
- `IDX_assignments_driver_time`
  - `(driver_id, start_datetime, end_datetime, is_deleted)`
- `IDX_assignments_status_time`
  - `(status, is_deleted, start_datetime)`
- `IDX_assignments_shift_time`
  - `(shift_id, start_datetime, is_deleted)`
- `IDX_assignments_assigned_by`
  - `(assigned_by, created_at)`

No database overlap constraint was added. Overlap validation is reserved for the future backend service transaction/application layer.

## Filtered Unique Strategy

`work_shifts.shift_code` is unique only for non-deleted rows:

```sql
CREATE UNIQUE INDEX UX_work_shifts_shift_code_active
    ON core.work_shifts(shift_code)
    WHERE is_deleted = 0;
```

This matches soft-delete behavior and allows a deleted code to be reused later.

## Prisma Model Mapping

Added models:

- `work_shifts`
- `driver_assignments`

Updated required back-relations:

- `drivers.driver_assignments`
- `users.driver_assignments`
- `work_shifts.driver_assignments`

Mapping decisions:

- `@@schema("core")` for both models.
- String status fields, not Prisma enum, to match existing project convention.
- SQL Server `BIT` maps to Prisma `Boolean`.
- SQL Server `TIME(0)` maps to Prisma `DateTime @db.Time`.
- SQL Server `DATETIME2` maps to Prisma `DateTime`.
- Filtered unique index and check constraints remain in SQL because Prisma schema does not represent them fully.

## Permission Mapping

Created permission SQL file:

- `Phase7_Schedule_Permissions.sql`

Permissions:

| Permission | Module |
| --- | --- |
| `schedule.view` | `schedule` |
| `schedule.manage` | `schedule` |

Role mapping:

| Role | schedule.view | schedule.manage |
| --- | --- | --- |
| ADMIN | Yes | Yes |
| HR | Yes | No |
| MANAGER | Yes | Yes |
| ACCOUNTANT | No | No |
| DRIVER | No | No |

The permission script resolves roles by `security.roles.role_name`; it does not hard-code role IDs.

## Static Validation Results

Commands run from `backend-node` after controlled migration execution:

| Command | Result | Notes |
| --- | --- | --- |
| `npx prisma format` | PASS | Schema formatted successfully. |
| `npx prisma validate` | PASS | Prisma schema is valid. |
| `npx prisma generate` | PASS | Prisma Client generated successfully with Prisma 6.19.3. |
| `npm run build` | PASS | Nest build completed successfully. |

Earlier `prisma generate` was blocked by a local Windows `EPERM` file-lock issue, but the final controlled verification rerun completed successfully:

```text
npx prisma generate: PASS with Prisma 6.19.3
```

Interpretation:

- Prisma schema validation passed.
- Backend TypeScript build passed.
- Generated client refresh now passes.
- The schema/prisma layer is ready for backend Schedule API implementation.

## Controlled Migration Execution

Target database:

- SQL Server dev/test database.
- No production deployment was performed.

Executed successfully:

- `Phase7_Schedule_Schema_Migration.sql`
- `Phase7_Schedule_Permissions.sql`

Created tables:

- `core.work_shifts`
- `core.driver_assignments`

Permission mappings verified:

| Role | schedule.view | schedule.manage |
| --- | --- | --- |
| ADMIN | Yes | Yes |
| HR | Yes | No |
| MANAGER | Yes | Yes |
| ACCOUNTANT | No | No |
| DRIVER | No | No |

Not executed:

- `Phase7_Schedule_Schema_Rollback.sql`
- business seed
- Work Shift record creation
- Driver Assignment record creation
- backend/frontend API implementation

## Safety Review

- Migration executed: 1 on dev/test.
- Rollback executed: 0.
- Permission SQL executed: 1 on dev/test.
- `prisma migrate`: not run.
- `prisma db push`: not run.
- Work shift seed: not run.
- Assignment seed: not run.
- Business records created: 0.
- Backend API/controller/service: not modified.
- Frontend: not modified.
- `Database.sql`: not modified.
- `docs/`: not modified.

## Runtime Verification Summary

Completed:

1. SQL migration executed successfully on dev/test.
2. `core.work_shifts` exists.
3. `core.driver_assignments` exists.
4. Permission SQL executed successfully.
5. Schedule role mappings verified.
6. DRIVER and ACCOUNTANT have no global schedule mappings.
7. `npx prisma format` passed.
8. `npx prisma validate` passed.
9. `npx prisma generate` passed.
10. `npm run build` passed.

Still pending for a future backend implementation phase:

1. Implement ScheduleModule.
2. Implement global Work Shift and Driver Assignment APIs.
3. Implement `/api/me/schedule`.
4. Test overlap, approved leave conflict, assignability, soft-delete, and cancelled exclusion.
5. Add frontend schedule views if/when authorized.

## Readiness

Status: READY FOR BACKEND SCHEDULE API IMPLEMENTATION.

Reason:

- Schema migration executed successfully on dev/test.
- Permission SQL executed successfully on dev/test.
- Tables and permission mappings were verified.
- Prisma format/validate/generate passed.
- Backend build passed.
- Seed executed: 0.
- Business records created: 0.
- Rollback executed: 0.
- No production deployment was performed.

Recommended next action:

- Start backend Schedule API implementation in a later authorized phase.
- Preserve DRIVER without global schedule permissions; expose driver schedule only through future `/api/me/schedule`.
