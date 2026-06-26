/*
    Phase 6 legacy RBAC mapping cleanup

    Purpose:
      Revoke legacy role-permission mappings that no longer match the
      normalized Phase 6 RBAC policy.

    Policy:
      - HR manages leave requests but does not approve or reject leave.
      - HR does not process violations.
      - MANAGER approves leave and may view/resolve violations.
      - Payroll access and payroll approval are limited to ADMIN and ACCOUNTANT.

    Execution notes:
      - Select the intended Driver Management database before running this script.
      - This script is idempotent: rerunning it deletes zero rows after cleanup.
      - It deletes role mappings only; it does not delete permissions.
      - It does not modify ADMIN, ACCOUNTANT, or DRIVER mappings.
      - For a manual dry run, replace COMMIT with ROLLBACK before execution.
*/

SET NOCOUNT ON;
SET XACT_ABORT ON;

-- Before: review only the legacy mappings targeted for removal.
SELECT
    r.role_name,
    p.permission_name,
    p.module
FROM security.role_permissions AS rp
INNER JOIN security.roles AS r
    ON r.id = rp.role_id
INNER JOIN security.permissions AS p
    ON p.id = rp.permission_id
WHERE
    (r.role_name = N'HR' AND p.permission_name IN (
        N'leave.approve',
        N'violation.create'
    ))
    OR
    (r.role_name = N'MANAGER' AND p.permission_name IN (
        N'payroll.view',
        N'payroll.approve'
    ))
ORDER BY r.role_name, p.permission_name;

BEGIN TRAN;

DELETE rp
FROM security.role_permissions AS rp
INNER JOIN security.roles AS r
    ON r.id = rp.role_id
INNER JOIN security.permissions AS p
    ON p.id = rp.permission_id
WHERE
    (r.role_name = N'HR' AND p.permission_name IN (
        N'leave.approve',
        N'violation.create'
    ))
    OR
    (r.role_name = N'MANAGER' AND p.permission_name IN (
        N'payroll.view',
        N'payroll.approve'
    ));

-- After: targeted legacy mappings should return zero rows.
SELECT
    r.role_name,
    p.permission_name,
    p.module
FROM security.role_permissions AS rp
INNER JOIN security.roles AS r
    ON r.id = rp.role_id
INNER JOIN security.permissions AS p
    ON p.id = rp.permission_id
WHERE
    (r.role_name = N'HR' AND p.permission_name IN (
        N'leave.approve',
        N'violation.create'
    ))
    OR
    (r.role_name = N'MANAGER' AND p.permission_name IN (
        N'payroll.view',
        N'payroll.approve'
    ))
ORDER BY r.role_name, p.permission_name;

-- Verify HR retains personnel, training, evaluation, leave management,
-- dashboard, and authorized report permissions.
SELECT
    r.role_name,
    p.permission_name,
    p.module
FROM security.role_permissions AS rp
INNER JOIN security.roles AS r
    ON r.id = rp.role_id
INNER JOIN security.permissions AS p
    ON p.id = rp.permission_id
WHERE r.role_name = N'HR'
ORDER BY p.permission_name;

-- Verify MANAGER retains leave approval, violation oversight, dashboard,
-- and authorized report permissions while payroll mappings are removed.
SELECT
    r.role_name,
    p.permission_name,
    p.module
FROM security.role_permissions AS rp
INNER JOIN security.roles AS r
    ON r.id = rp.role_id
INNER JOIN security.permissions AS p
    ON p.id = rp.permission_id
WHERE r.role_name = N'MANAGER'
ORDER BY p.permission_name;

-- For a manual dry run, replace this COMMIT with ROLLBACK before executing.
COMMIT;
