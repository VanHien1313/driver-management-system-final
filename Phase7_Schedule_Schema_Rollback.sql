/*
    Phase 7 schedule schema rollback

    WARNING:
      This rollback drops schedule data. Use only before production schedule
      data is created or after exporting/archiving schedule records.

    Scope:
      - Removes schedule role-permission mappings.
      - Removes schedule permissions if no longer referenced.
      - Drops core.driver_assignments.
      - Drops core.work_shifts.

    Safety:
      - Does not drop schema core.
      - Does not drop existing non-schedule tables.
      - For a manual dry run, replace COMMIT with ROLLBACK before execution.
*/

SET NOCOUNT ON;
SET XACT_ABORT ON;

BEGIN TRAN;

DELETE rp
FROM security.role_permissions AS rp
INNER JOIN security.permissions AS p
    ON p.id = rp.permission_id
WHERE p.permission_name IN (N'schedule.view', N'schedule.manage');

DELETE p
FROM security.permissions AS p
WHERE p.permission_name IN (N'schedule.view', N'schedule.manage')
  AND NOT EXISTS (
      SELECT 1
      FROM security.role_permissions AS rp
      WHERE rp.permission_id = p.id
  );

IF OBJECT_ID(N'core.driver_assignments', N'U') IS NOT NULL
BEGIN
    DROP TABLE core.driver_assignments;
END;

IF OBJECT_ID(N'core.work_shifts', N'U') IS NOT NULL
BEGIN
    DROP TABLE core.work_shifts;
END;

COMMIT;
