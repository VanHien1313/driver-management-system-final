/*
    Phase 7 schedule schema migration

    Purpose:
      Add work shift templates and driver schedule assignments.

    Scope:
      - Creates core.work_shifts.
      - Creates core.driver_assignments.
      - Adds schedule-specific constraints and indexes.

    Safety:
      - Select the intended Driver Management database before running this script.
      - This script is idempotency-aware for tables and indexes.
      - It does not modify existing business tables.
      - It does not seed work shifts or assignments.
      - For a manual dry run, replace COMMIT with ROLLBACK before execution.
*/

SET NOCOUNT ON;
SET XACT_ABORT ON;

BEGIN TRAN;

IF OBJECT_ID(N'core.work_shifts', N'U') IS NULL
BEGIN
    CREATE TABLE core.work_shifts (
        id                 INT IDENTITY(1,1) NOT NULL,
        shift_code         NVARCHAR(30)  NOT NULL,
        shift_name         NVARCHAR(100) NOT NULL,
        default_start_time TIME(0)       NOT NULL,
        default_end_time   TIME(0)       NOT NULL,
        description        NVARCHAR(500) NULL,
        is_active          BIT           NOT NULL CONSTRAINT DF_work_shifts_is_active DEFAULT 1,
        is_deleted         BIT           NOT NULL CONSTRAINT DF_work_shifts_is_deleted DEFAULT 0,
        created_at         DATETIME2     NOT NULL CONSTRAINT DF_work_shifts_created_at DEFAULT SYSDATETIME(),
        updated_at         DATETIME2     NULL,
        deleted_at         DATETIME2     NULL,

        CONSTRAINT PK_work_shifts PRIMARY KEY (id),
        CONSTRAINT CK_work_shifts_code_not_blank CHECK (LEN(LTRIM(RTRIM(shift_code))) > 0),
        CONSTRAINT CK_work_shifts_name_not_blank CHECK (LEN(LTRIM(RTRIM(shift_name))) > 0)
    );
END;

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'UX_work_shifts_shift_code_active'
      AND object_id = OBJECT_ID(N'core.work_shifts')
)
BEGIN
    CREATE UNIQUE INDEX UX_work_shifts_shift_code_active
        ON core.work_shifts(shift_code)
        WHERE is_deleted = 0;
END;

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'IDX_work_shifts_active'
      AND object_id = OBJECT_ID(N'core.work_shifts')
)
BEGIN
    CREATE INDEX IDX_work_shifts_active
        ON core.work_shifts(is_active, is_deleted);
END;

IF OBJECT_ID(N'core.driver_assignments', N'U') IS NULL
BEGIN
    CREATE TABLE core.driver_assignments (
        id               INT IDENTITY(1,1) NOT NULL,
        driver_id        INT           NOT NULL,
        shift_id         INT           NOT NULL,
        start_datetime   DATETIME2     NOT NULL,
        end_datetime     DATETIME2     NOT NULL,
        assignment_type  NVARCHAR(30)  NOT NULL CONSTRAINT DF_driver_assignments_type DEFAULT N'shift',
        status           NVARCHAR(20)  NOT NULL CONSTRAINT DF_driver_assignments_status DEFAULT N'scheduled',
        location         NVARCHAR(255) NULL,
        task_description NVARCHAR(500) NULL,
        notes            NVARCHAR(500) NULL,
        assigned_by      INT           NULL,
        is_deleted       BIT           NOT NULL CONSTRAINT DF_driver_assignments_is_deleted DEFAULT 0,
        created_at       DATETIME2     NOT NULL CONSTRAINT DF_driver_assignments_created_at DEFAULT SYSDATETIME(),
        updated_at       DATETIME2     NULL,
        deleted_at       DATETIME2     NULL,

        CONSTRAINT PK_driver_assignments PRIMARY KEY (id),
        CONSTRAINT FK_assignments_drivers
            FOREIGN KEY (driver_id) REFERENCES core.drivers(id),
        CONSTRAINT FK_assignments_work_shifts
            FOREIGN KEY (shift_id) REFERENCES core.work_shifts(id),
        CONSTRAINT FK_assignments_assigned_by
            FOREIGN KEY (assigned_by) REFERENCES security.users(id),
        CONSTRAINT CK_driver_assignments_time
            CHECK (end_datetime > start_datetime),
        CONSTRAINT CK_driver_assignments_status
            CHECK (status IN (N'scheduled', N'in_progress', N'completed', N'cancelled')),
        CONSTRAINT CK_driver_assignments_type
            CHECK (assignment_type IN (N'shift', N'standby', N'training', N'admin', N'other'))
    );
END;

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'IDX_assignments_driver_time'
      AND object_id = OBJECT_ID(N'core.driver_assignments')
)
BEGIN
    CREATE INDEX IDX_assignments_driver_time
        ON core.driver_assignments(driver_id, start_datetime, end_datetime, is_deleted);
END;

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'IDX_assignments_status_time'
      AND object_id = OBJECT_ID(N'core.driver_assignments')
)
BEGIN
    CREATE INDEX IDX_assignments_status_time
        ON core.driver_assignments(status, is_deleted, start_datetime);
END;

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'IDX_assignments_shift_time'
      AND object_id = OBJECT_ID(N'core.driver_assignments')
)
BEGIN
    CREATE INDEX IDX_assignments_shift_time
        ON core.driver_assignments(shift_id, start_datetime, is_deleted);
END;

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'IDX_assignments_assigned_by'
      AND object_id = OBJECT_ID(N'core.driver_assignments')
)
BEGIN
    CREATE INDEX IDX_assignments_assigned_by
        ON core.driver_assignments(assigned_by, created_at);
END;

COMMIT;
