/*
    Phase 7 schedule permission catalog and role mapping

    Purpose:
      Add schedule.view and schedule.manage permissions.

    Policy:
      - ADMIN receives schedule.view and schedule.manage.
      - HR receives schedule.view.
      - MANAGER receives schedule.view and schedule.manage.
      - ACCOUNTANT receives no schedule permissions.
      - DRIVER receives no global schedule permissions.

    Safety:
      - Select the intended Driver Management database before running this script.
      - This script is idempotent and may be run more than once.
      - It does not modify permissions outside the schedule module.
      - For a manual dry run, replace COMMIT with ROLLBACK before execution.
*/

SET NOCOUNT ON;
SET XACT_ABORT ON;

BEGIN TRAN;

INSERT INTO security.permissions (permission_name, module, description)
SELECT
    catalog.permission_name,
    catalog.module,
    catalog.description
FROM (VALUES
    (N'schedule.view',   N'schedule', N'View schedule and driver assignments'),
    (N'schedule.manage', N'schedule', N'Manage shifts and driver assignments')
) AS catalog(permission_name, module, description)
WHERE NOT EXISTS (
    SELECT 1
    FROM security.permissions AS existing
    WHERE existing.permission_name = catalog.permission_name
);

WITH DesiredMappings AS (
    SELECT role_name, permission_name
    FROM (VALUES
        (N'ADMIN',   N'schedule.view'),
        (N'ADMIN',   N'schedule.manage'),
        (N'HR',      N'schedule.view'),
        (N'MANAGER', N'schedule.view'),
        (N'MANAGER', N'schedule.manage')
    ) AS mapping(role_name, permission_name)
)
INSERT INTO security.role_permissions (role_id, permission_id)
SELECT
    r.id,
    p.id
FROM DesiredMappings AS desired
INNER JOIN security.roles AS r
    ON r.role_name = desired.role_name
INNER JOIN security.permissions AS p
    ON p.permission_name = desired.permission_name
WHERE NOT EXISTS (
    SELECT 1
    FROM security.role_permissions AS existing
    WHERE existing.role_id = r.id
      AND existing.permission_id = p.id
);

-- Verification: ACCOUNTANT and DRIVER should return zero schedule mappings.
SELECT
    r.role_name,
    p.permission_name,
    p.module
FROM security.role_permissions AS rp
INNER JOIN security.roles AS r
    ON r.id = rp.role_id
INNER JOIN security.permissions AS p
    ON p.id = rp.permission_id
WHERE p.permission_name IN (N'schedule.view', N'schedule.manage')
ORDER BY r.role_name, p.permission_name;

SELECT
    r.role_name,
    p.permission_name,
    p.module
FROM security.role_permissions AS rp
INNER JOIN security.roles AS r
    ON r.id = rp.role_id
INNER JOIN security.permissions AS p
    ON p.id = rp.permission_id
WHERE r.role_name IN (N'ACCOUNTANT', N'DRIVER')
  AND p.permission_name IN (N'schedule.view', N'schedule.manage')
ORDER BY r.role_name, p.permission_name;

COMMIT;
