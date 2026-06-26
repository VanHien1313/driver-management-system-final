/*
    Phase 6 normalized RBAC permission catalog and role mapping

    Purpose:
      Add the normalized permission catalog and baseline role mappings required
      before deploying the Phase 6 backend permission decorator cleanup.

    Safety:
      - Select the intended Driver Management database before running this script.
      - This script is idempotent and may be run more than once.
      - DRIVER receives no global permissions in this phase.
      - Self-service permissions and data scope for DRIVER are deferred.
      - Legacy non-DRIVER mappings are intentionally preserved in this script;
        they will be reviewed in Phase 6 role matrix verification.
      - This script adds the new baseline mappings and revokes all DRIVER
        mappings for this phase.
      - For a manual dry run, replace COMMIT with ROLLBACK before execution.
*/

SET NOCOUNT ON;
SET XACT_ABORT ON;

-- Before: inspect the current security catalog and role matrix.
SELECT
    id,
    role_name,
    description,
    is_system,
    is_deleted
FROM security.roles
ORDER BY role_name;

SELECT
    id,
    permission_name,
    module,
    description
FROM security.permissions
ORDER BY module, permission_name;

SELECT
    r.role_name,
    p.permission_name,
    p.module
FROM security.role_permissions AS rp
INNER JOIN security.roles AS r
    ON r.id = rp.role_id
INNER JOIN security.permissions AS p
    ON p.id = rp.permission_id
ORDER BY r.role_name, p.permission_name;

BEGIN TRAN;

-- Insert the normalized catalog without duplicating permissions already present.
INSERT INTO security.permissions (permission_name, module, description)
SELECT
    catalog.permission_name,
    catalog.module,
    catalog.description
FROM (VALUES
    (N'user.view',          N'user',       N'View user accounts'),
    (N'user.manage',        N'user',       N'Manage user accounts'),
    (N'driver.view',        N'driver',     N'View driver records'),
    (N'driver.create',      N'driver',     N'Create driver records'),
    (N'driver.update',      N'driver',     N'Update driver records'),
    (N'driver.delete',      N'driver',     N'Delete driver records'),
    (N'attendance.view',    N'attendance', N'View attendance records'),
    (N'attendance.manage',  N'attendance', N'Manage attendance records'),
    (N'payroll.view',       N'payroll',    N'View payroll data'),
    (N'payroll.create',     N'payroll',    N'Manage payroll periods'),
    (N'payroll.calculate',  N'payroll',    N'Generate and calculate payroll'),
    (N'payroll.approve',    N'payroll',    N'Approve or reject payroll'),
    (N'payroll.pay',        N'payroll',    N'Mark payroll as paid'),
    (N'violation.view',     N'violation',  N'View violation records'),
    (N'violation.manage',   N'violation',  N'Manage violation records'),
    (N'violation.resolve',  N'violation',  N'Resolve violation records'),
    (N'training.view',      N'training',   N'View training records'),
    (N'training.manage',    N'training',   N'Manage training records'),
    (N'evaluation.view',    N'evaluation', N'View driver evaluations'),
    (N'evaluation.manage',  N'evaluation', N'Manage driver evaluations'),
    (N'leave.view',         N'leave',      N'View leave requests'),
    (N'leave.manage',       N'leave',      N'Manage leave requests'),
    (N'leave.approve',      N'leave',      N'Approve or reject leave requests'),
    (N'dashboard.view',     N'dashboard',  N'View operational dashboard'),
    (N'report.view',        N'report',     N'View reports'),
    (N'report.export',      N'report',     N'Export reports'),
    (N'system.config',      N'system',     N'Manage system configuration')
) AS catalog(permission_name, module, description)
WHERE NOT EXISTS (
    SELECT 1
    FROM security.permissions AS existing
    WHERE existing.permission_name = catalog.permission_name
);

-- Normalize metadata for permissions that existed before this script.
-- In particular, leave.approve is owned by the leave module, not training.
UPDATE existing
SET
    existing.module = catalog.module,
    existing.description = catalog.description
FROM security.permissions AS existing
INNER JOIN (VALUES
    (N'user.view',          N'user',       N'View user accounts'),
    (N'user.manage',        N'user',       N'Manage user accounts'),
    (N'driver.view',        N'driver',     N'View driver records'),
    (N'driver.create',      N'driver',     N'Create driver records'),
    (N'driver.update',      N'driver',     N'Update driver records'),
    (N'driver.delete',      N'driver',     N'Delete driver records'),
    (N'attendance.view',    N'attendance', N'View attendance records'),
    (N'attendance.manage',  N'attendance', N'Manage attendance records'),
    (N'payroll.view',       N'payroll',    N'View payroll data'),
    (N'payroll.create',     N'payroll',    N'Manage payroll periods'),
    (N'payroll.calculate',  N'payroll',    N'Generate and calculate payroll'),
    (N'payroll.approve',    N'payroll',    N'Approve or reject payroll'),
    (N'payroll.pay',        N'payroll',    N'Mark payroll as paid'),
    (N'violation.view',     N'violation',  N'View violation records'),
    (N'violation.manage',   N'violation',  N'Manage violation records'),
    (N'violation.resolve',  N'violation',  N'Resolve violation records'),
    (N'training.view',      N'training',   N'View training records'),
    (N'training.manage',    N'training',   N'Manage training records'),
    (N'evaluation.view',    N'evaluation', N'View driver evaluations'),
    (N'evaluation.manage',  N'evaluation', N'Manage driver evaluations'),
    (N'leave.view',         N'leave',      N'View leave requests'),
    (N'leave.manage',       N'leave',      N'Manage leave requests'),
    (N'leave.approve',      N'leave',      N'Approve or reject leave requests'),
    (N'dashboard.view',     N'dashboard',  N'View operational dashboard'),
    (N'report.view',        N'report',     N'View reports'),
    (N'report.export',      N'report',     N'Export reports'),
    (N'system.config',      N'system',     N'Manage system configuration')
) AS catalog(permission_name, module, description)
    ON catalog.permission_name = existing.permission_name
WHERE existing.module <> catalog.module
   OR ISNULL(existing.description, N'') <> catalog.description;

-- Ensure ACCOUNTANT exists as an active system role.
IF NOT EXISTS (
    SELECT 1
    FROM security.roles
    WHERE role_name = N'ACCOUNTANT'
)
BEGIN
    INSERT INTO security.roles (role_name, description, is_system, is_deleted)
    VALUES (N'ACCOUNTANT', N'Payroll and accounting operations', 1, 0);
END
ELSE
BEGIN
    UPDATE security.roles
    SET
        description = COALESCE(description, N'Payroll and accounting operations'),
        is_system = 1,
        is_deleted = 0,
        deleted_at = NULL
    WHERE role_name = N'ACCOUNTANT';
END;

-- ADMIN: grant every permission in the catalog, including future existing ones.
INSERT INTO security.role_permissions (role_id, permission_id)
SELECT
    r.id,
    p.id
FROM security.roles AS r
CROSS JOIN security.permissions AS p
WHERE r.role_name = N'ADMIN'
  AND NOT EXISTS (
      SELECT 1
      FROM security.role_permissions AS existing
      WHERE existing.role_id = r.id
        AND existing.permission_id = p.id
  );

-- Baseline non-DRIVER mappings for Phase 6 decorator migration.
-- Legacy non-DRIVER grants are intentionally not removed here. Review and
-- reconcile them during the explicit role matrix verification phase.
WITH DesiredMappings AS (
    SELECT role_name, permission_name
    FROM (VALUES
        -- HR: personnel, training, evaluation and leave administration.
        (N'HR', N'driver.view'),
        (N'HR', N'driver.create'),
        (N'HR', N'driver.update'),
        (N'HR', N'training.view'),
        (N'HR', N'training.manage'),
        (N'HR', N'evaluation.view'),
        (N'HR', N'evaluation.manage'),
        (N'HR', N'leave.view'),
        (N'HR', N'leave.manage'),
        (N'HR', N'dashboard.view'),
        (N'HR', N'report.view'),

        -- MANAGER: oversight, evaluation and leave approval.
        (N'MANAGER', N'driver.view'),
        (N'MANAGER', N'evaluation.view'),
        (N'MANAGER', N'evaluation.manage'),
        (N'MANAGER', N'leave.view'),
        (N'MANAGER', N'leave.approve'),
        (N'MANAGER', N'violation.view'),
        (N'MANAGER', N'violation.resolve'),
        (N'MANAGER', N'dashboard.view'),
        (N'MANAGER', N'report.view'),

        -- ACCOUNTANT: attendance, payroll, reporting and export operations.
        (N'ACCOUNTANT', N'attendance.view'),
        (N'ACCOUNTANT', N'attendance.manage'),
        (N'ACCOUNTANT', N'payroll.view'),
        (N'ACCOUNTANT', N'payroll.create'),
        (N'ACCOUNTANT', N'payroll.calculate'),
        (N'ACCOUNTANT', N'payroll.approve'),
        (N'ACCOUNTANT', N'payroll.pay'),
        (N'ACCOUNTANT', N'report.view'),
        (N'ACCOUNTANT', N'report.export'),
        (N'ACCOUNTANT', N'dashboard.view')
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

-- DRIVER: revoke all global-access mappings. Self-service is a later phase.
-- Do not rerun this cleanup after DRIVER self-service permissions are introduced.
DELETE rp
FROM security.role_permissions AS rp
INNER JOIN security.roles AS r
    ON r.id = rp.role_id
WHERE r.role_name = N'DRIVER';

-- After: review catalog and baseline mappings produced by this script.
SELECT
    id,
    role_name,
    description,
    is_system,
    is_deleted
FROM security.roles
ORDER BY role_name;

SELECT
    id,
    permission_name,
    module,
    description
FROM security.permissions
ORDER BY module, permission_name;

SELECT
    r.role_name,
    p.permission_name,
    p.module
FROM security.role_permissions AS rp
INNER JOIN security.roles AS r
    ON r.id = rp.role_id
INNER JOIN security.permissions AS p
    ON p.id = rp.permission_id
ORDER BY r.role_name, p.permission_name;

-- Expected result for Phase 6.3.1: no global permissions for DRIVER.
SELECT
    r.role_name,
    p.permission_name,
    p.module
FROM security.role_permissions AS rp
INNER JOIN security.roles AS r
    ON r.id = rp.role_id
INNER JOIN security.permissions AS p
    ON p.id = rp.permission_id
WHERE r.role_name = N'DRIVER'
ORDER BY p.permission_name;

-- Review permissions prepared for the newly introduced ACCOUNTANT role.
SELECT
    r.role_name,
    p.permission_name,
    p.module
FROM security.role_permissions AS rp
INNER JOIN security.roles AS r
    ON r.id = rp.role_id
INNER JOIN security.permissions AS p
    ON p.id = rp.permission_id
WHERE r.role_name = N'ACCOUNTANT'
ORDER BY p.permission_name;

-- For a manual dry run, replace this COMMIT with ROLLBACK before executing.
COMMIT;
