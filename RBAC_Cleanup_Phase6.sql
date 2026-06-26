/*
    Phase 6 RBAC safety cleanup

    Purpose:
      Remove the dangerous global payroll.view permission from the DRIVER role.

    Why:
      payroll.view currently grants access to global attendance, payroll, and
      report/export endpoints. DRIVER users must not receive that global access.

    Execution notes:
      - Select the intended Driver Management database before running this script.
      - This script is idempotent: rerunning it deletes zero rows after cleanup.
      - It does not delete the payroll.view permission itself.
      - It does not add permissions or alter ADMIN, HR, or MANAGER mappings.
      - To review changes without persisting them, replace COMMIT with ROLLBACK
        before executing.
*/

SET NOCOUNT ON;
SET XACT_ABORT ON;

-- Before: review all permissions currently mapped to DRIVER.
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

BEGIN TRAN;

DELETE rp
FROM security.role_permissions AS rp
INNER JOIN security.roles AS r
    ON r.id = rp.role_id
INNER JOIN security.permissions AS p
    ON p.id = rp.permission_id
WHERE r.role_name = N'DRIVER'
  AND p.permission_name = N'payroll.view';

-- After: DRIVER must no longer contain payroll.view.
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

COMMIT;
