-- ==============================================================================
-- DATABASE: DriverManagementDB - ENTERPRISE UPGRADE
-- Version  : 2.0 (Production-Grade)
-- Nâng cấp từ phiên bản sinh viên lên kiến trúc enterprise thực tế
-- ==============================================================================
-- TỔNG HỢP CẢI TIẾN:
--   [CRITICAL] 1. Soft Delete toàn hệ thống (is_deleted + deleted_at)
--   [CRITICAL] 2. Full Audit Log với before/after values (audit_logs)
--   [CRITICAL] 3. Password storage chuẩn (salt + hash fields rõ ràng)
--   [CRITICAL] 4. RBAC chuẩn: permissions, role_permissions
--   [CRITICAL] 5. Stored Procedures: lương, chấm công, nghỉ phép, vi phạm
--   [CRITICAL] 6. Triggers: auto-log, auto-status, validate
--   [HIGH]     7. Bổ sung index phủ (covering index) và composite index
--   [HIGH]     8. Approval Workflow table
--   [HIGH]     9. Notification Queue (async)
--   [HIGH]    10. Thêm CHECK constraint còn thiếu
--   [MEDIUM]  11. Schema tách biệt: core / payroll / training / security
--   [MEDIUM]  12. Bảng archive cho payroll cũ
--   [MEDIUM]  13. Scheduler jobs table
--   [MEDIUM]  14. Bổ sung trường còn thiếu (overtime_rate, tax_amount, v.v.)
-- ==============================================================================

-- ============================================================
-- BƯỚC 0: KHỞI TẠO DATABASE
-- ============================================================

IF DB_ID(N'DriverManagementDB') IS NULL
BEGIN
    CREATE DATABASE DriverManagementDB
    COLLATE Vietnamese_CI_AS;   -- Hỗ trợ tiếng Việt chuẩn
END;
GO

USE DriverManagementDB;
GO

-- Bật snapshot isolation để tránh deadlock khi đọc
ALTER DATABASE DriverManagementDB SET READ_COMMITTED_SNAPSHOT ON;
GO

-- ============================================================
-- BƯỚC 1: TẠO SCHEMA TÁCH BIỆT THEO MODULE
-- (thay vì dùng chung dbo, tách module rõ ràng hơn)
-- ============================================================

IF NOT EXISTS (SELECT 1 FROM sys.schemas WHERE name = 'security')
    EXEC('CREATE SCHEMA security');
GO
IF NOT EXISTS (SELECT 1 FROM sys.schemas WHERE name = 'core')
    EXEC('CREATE SCHEMA core');
GO
IF NOT EXISTS (SELECT 1 FROM sys.schemas WHERE name = 'payroll')
    EXEC('CREATE SCHEMA payroll');
GO
IF NOT EXISTS (SELECT 1 FROM sys.schemas WHERE name = 'training')
    EXEC('CREATE SCHEMA training');
GO
IF NOT EXISTS (SELECT 1 FROM sys.schemas WHERE name = 'audit')
    EXEC('CREATE SCHEMA audit');
GO
IF NOT EXISTS (SELECT 1 FROM sys.schemas WHERE name = 'workflow')
    EXEC('CREATE SCHEMA workflow');
GO


-- ==============================================================================
-- MODULE SECURITY: Quản lý tài khoản, phân quyền
-- ==============================================================================

-- ── [UPGRADE] permissions: Quyền hạn chi tiết theo chức năng ─────────────────
-- Vấn đề cũ: chỉ có role, không có permission chi tiết → không đủ linh hoạt
-- Nâng cấp: RBAC chuẩn với bảng permissions riêng
CREATE TABLE security.permissions (
    id              INT IDENTITY(1,1) PRIMARY KEY,
    permission_name NVARCHAR(100) NOT NULL UNIQUE,  -- VD: 'payroll.create', 'driver.view'
    module          NVARCHAR(50)  NOT NULL,          -- VD: 'payroll', 'driver', 'training'
    description     NVARCHAR(255) NULL,
    created_at      DATETIME2     NOT NULL DEFAULT SYSDATETIME()
);

-- ── roles ────────────────────────────────────────────────────────────────────
-- [UPGRADE] Thêm is_deleted, is_system để bảo vệ role mặc định
CREATE TABLE security.roles (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    role_name   NVARCHAR(50)  NOT NULL UNIQUE,
    description NVARCHAR(255) NULL,
    is_system   BIT           NOT NULL DEFAULT 0,   -- Role hệ thống, không cho xóa
    is_deleted  BIT           NOT NULL DEFAULT 0,
    deleted_at  DATETIME2     NULL,
    created_at  DATETIME2     NOT NULL DEFAULT SYSDATETIME()
);

-- ── role_permissions: Gán permission cho role (N-N) ──────────────────────────
CREATE TABLE security.role_permissions (
    role_id       INT NOT NULL,
    permission_id INT NOT NULL,
    granted_at    DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    granted_by    INT NULL,  -- FK → users.id (thêm sau)

    CONSTRAINT PK_role_permissions PRIMARY KEY (role_id, permission_id),

    CONSTRAINT FK_rp_roles
        FOREIGN KEY (role_id) REFERENCES security.roles(id),

    CONSTRAINT FK_rp_permissions
        FOREIGN KEY (permission_id) REFERENCES security.permissions(id)
);

-- ── users ─────────────────────────────────────────────────────────────────────
-- [UPGRADE] Tách password_hash + salt riêng, thêm failed_login_count,
--           locked_until, last_login, refresh_token_hash, soft delete
CREATE TABLE security.users (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    username            NVARCHAR(50)  NOT NULL UNIQUE,
    password_hash       NVARCHAR(512) NOT NULL,   -- bcrypt/Argon2 output
    password_salt       NVARCHAR(128) NOT NULL,   -- random salt (không lưu plain)
    full_name           NVARCHAR(100) NOT NULL,
    email               NVARCHAR(100) NULL UNIQUE,
    phone               NVARCHAR(20)  NULL,
    role_id             INT           NOT NULL,
    status              NVARCHAR(20)  NOT NULL DEFAULT N'active',
    failed_login_count  TINYINT       NOT NULL DEFAULT 0,
    locked_until        DATETIME2     NULL,        -- Khóa tạm thời sau nhiều lần sai
    last_login          DATETIME2     NULL,
    refresh_token_hash  NVARCHAR(512) NULL,        -- JWT refresh token hash
    must_change_password BIT          NOT NULL DEFAULT 0,
    -- Soft Delete
    is_deleted          BIT           NOT NULL DEFAULT 0,
    deleted_at          DATETIME2     NULL,
    deleted_by          INT           NULL,
    -- Audit timestamps
    created_at          DATETIME2     NOT NULL DEFAULT SYSDATETIME(),
    updated_at          DATETIME2     NULL,
    created_by          INT           NULL,
    updated_by          INT           NULL,

    CONSTRAINT FK_users_roles
        FOREIGN KEY (role_id) REFERENCES security.roles(id),

    CONSTRAINT CK_users_status
        CHECK (status IN (N'active', N'inactive', N'locked')),

    CONSTRAINT CK_users_failed_login
        CHECK (failed_login_count BETWEEN 0 AND 10)
);

-- Self-reference FK sau khi bảng tồn tại
ALTER TABLE security.role_permissions
    ADD CONSTRAINT FK_rp_granted_by FOREIGN KEY (granted_by) REFERENCES security.users(id);
ALTER TABLE security.users
    ADD CONSTRAINT FK_users_deleted_by FOREIGN KEY (deleted_by) REFERENCES security.users(id),
        CONSTRAINT FK_users_created_by FOREIGN KEY (created_by) REFERENCES security.users(id),
        CONSTRAINT FK_users_updated_by FOREIGN KEY (updated_by) REFERENCES security.users(id);

-- ── user_sessions: Quản lý phiên đăng nhập ───────────────────────────────────
-- [NEW] Bảng mới hoàn toàn - tracking session/device
CREATE TABLE security.user_sessions (
    id              BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id         INT           NOT NULL,
    session_token   NVARCHAR(512) NOT NULL UNIQUE,
    device_info     NVARCHAR(255) NULL,
    ip_address      NVARCHAR(45)  NULL,  -- IPv6 max 45 chars
    login_at        DATETIME2     NOT NULL DEFAULT SYSDATETIME(),
    expires_at      DATETIME2     NOT NULL,
    logout_at       DATETIME2     NULL,
    is_active       BIT           NOT NULL DEFAULT 1,

    CONSTRAINT FK_sessions_users
        FOREIGN KEY (user_id) REFERENCES security.users(id)
);


-- ==============================================================================
-- MODULE CORE: Hồ sơ tài xế, bằng lái, sức khỏe, hợp đồng
-- ==============================================================================

-- ── drivers ───────────────────────────────────────────────────────────────────
-- [UPGRADE] Thêm gender, email, emergency_contact, soft delete, audit fields
CREATE TABLE core.drivers (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    user_id             INT           NULL,
    driver_code         NVARCHAR(30)  NOT NULL UNIQUE,
    full_name           NVARCHAR(100) NOT NULL,
    date_of_birth       DATE          NOT NULL,
    gender              NVARCHAR(10)  NOT NULL DEFAULT N'male'
                        CHECK (gender IN (N'male', N'female', N'other')),
    citizen_id          NVARCHAR(20)  NOT NULL UNIQUE,
    phone               NVARCHAR(20)  NOT NULL,
    email               NVARCHAR(100) NULL,        -- [NEW] email cá nhân tài xế
    address             NVARCHAR(255) NULL,
    emergency_contact   NVARCHAR(100) NULL,        -- [NEW] liên hệ khẩn cấp
    emergency_phone     NVARCHAR(20)  NULL,        -- [NEW] SĐT liên hệ khẩn cấp
    hire_date           DATE          NOT NULL,
    termination_date    DATE          NULL,         -- [NEW] ngày nghỉ việc chính thức
    status              NVARCHAR(30)  NOT NULL DEFAULT N'active',
    -- Soft Delete
    is_deleted          BIT           NOT NULL DEFAULT 0,
    deleted_at          DATETIME2     NULL,
    deleted_by          INT           NULL,
    -- Audit
    created_at          DATETIME2     NOT NULL DEFAULT SYSDATETIME(),
    updated_at          DATETIME2     NULL,
    created_by          INT           NULL,
    updated_by          INT           NULL,

    CONSTRAINT FK_drivers_users
        FOREIGN KEY (user_id) REFERENCES security.users(id)
        ON DELETE SET NULL,

    CONSTRAINT FK_drivers_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES security.users(id),

    CONSTRAINT CK_drivers_status
        CHECK (status IN (N'active', N'probation', N'suspended', N'terminated')),

    -- [CRITICAL] Tài xế phải đủ 18 tuổi
    CONSTRAINT CK_drivers_min_age
        CHECK (DATEDIFF(YEAR, date_of_birth, hire_date) >= 18),

    -- [CRITICAL] Ngày nghỉ phải sau ngày vào
    CONSTRAINT CK_drivers_termination
        CHECK (termination_date IS NULL OR termination_date >= hire_date)
);

-- ── driver_licenses ───────────────────────────────────────────────────────────
-- [UPGRADE] Thêm issuing_authority, soft delete, audit, chuẩn hóa status
CREATE TABLE core.driver_licenses (
    id                INT IDENTITY(1,1) PRIMARY KEY,
    driver_id         INT          NOT NULL,
    license_number    NVARCHAR(50) NOT NULL UNIQUE,
    license_class     NVARCHAR(10) NOT NULL,
    issue_date        DATE         NOT NULL,
    expiry_date       DATE         NOT NULL,
    issuing_authority NVARCHAR(150) NULL,           -- [NEW] cơ quan cấp
    status            NVARCHAR(20) NOT NULL DEFAULT N'valid',
    -- Soft Delete
    is_deleted        BIT          NOT NULL DEFAULT 0,
    deleted_at        DATETIME2    NULL,
    -- Audit
    created_at        DATETIME2    NOT NULL DEFAULT SYSDATETIME(),
    updated_at        DATETIME2    NULL,
    created_by        INT          NULL,
    updated_by        INT          NULL,

    CONSTRAINT FK_licenses_drivers
        FOREIGN KEY (driver_id) REFERENCES core.drivers(id),

    CONSTRAINT CK_license_class
        CHECK (license_class IN (N'B1', N'B2', N'C', N'D', N'E', N'FC')),

    CONSTRAINT CK_license_status
        CHECK (status IN (N'valid', N'expired', N'revoked')),

    CONSTRAINT CK_license_dates
        CHECK (expiry_date > issue_date)
);

-- ── driver_health_records ─────────────────────────────────────────────────────
-- [UPGRADE] Thêm doctor_name, soft delete
CREATE TABLE core.driver_health_records (
    id               INT IDENTITY(1,1) PRIMARY KEY,
    driver_id        INT           NOT NULL,
    health_cert_code NVARCHAR(50)  NOT NULL UNIQUE,
    hospital_name    NVARCHAR(150) NOT NULL,
    doctor_name      NVARCHAR(100) NULL,            -- [NEW]
    issue_date       DATE          NOT NULL,
    expiry_date      DATE          NOT NULL,
    result           NVARCHAR(20)  NOT NULL DEFAULT N'pass',
    note             NVARCHAR(500) NULL,
    -- Soft Delete
    is_deleted       BIT           NOT NULL DEFAULT 0,
    deleted_at       DATETIME2     NULL,
    -- Audit
    created_at       DATETIME2     NOT NULL DEFAULT SYSDATETIME(),
    updated_at       DATETIME2     NULL,
    created_by       INT           NULL,

    CONSTRAINT FK_health_drivers
        FOREIGN KEY (driver_id) REFERENCES core.drivers(id),

    CONSTRAINT CK_health_result
        CHECK (result IN (N'pass', N'fail', N'recheck')),

    CONSTRAINT CK_health_dates
        CHECK (expiry_date > issue_date)
);

-- ── employment_contracts ──────────────────────────────────────────────────────
-- [UPGRADE] Thêm contract_type, probation_end_date, signed_at, soft delete
CREATE TABLE core.employment_contracts (
    id                INT IDENTITY(1,1) PRIMARY KEY,
    driver_id         INT           NOT NULL,
    contract_code     NVARCHAR(50)  NOT NULL UNIQUE,
    contract_type     NVARCHAR(30)  NOT NULL DEFAULT N'definite'
                      CHECK (contract_type IN (N'probation', N'definite', N'indefinite')),
    start_date        DATE          NOT NULL,
    end_date          DATE          NULL,
    probation_end_date DATE         NULL,           -- [NEW] ngày kết thúc thử việc
    base_salary       DECIMAL(18,2) NOT NULL,
    position          NVARCHAR(100) NULL,           -- [NEW] chức danh
    signed_at         DATE          NULL,           -- [NEW] ngày ký chính thức
    status            NVARCHAR(20)  NOT NULL DEFAULT N'active',
    -- Soft Delete
    is_deleted        BIT           NOT NULL DEFAULT 0,
    deleted_at        DATETIME2     NULL,
    -- Audit
    created_at        DATETIME2     NOT NULL DEFAULT SYSDATETIME(),
    updated_at        DATETIME2     NULL,
    created_by        INT           NULL,
    updated_by        INT           NULL,

    CONSTRAINT FK_contracts_drivers
        FOREIGN KEY (driver_id) REFERENCES core.drivers(id),

    CONSTRAINT CK_contracts_salary
        CHECK (base_salary > 0),   -- [FIX] >= 0 sai, lương phải > 0

    CONSTRAINT CK_contracts_status
        CHECK (status IN (N'probation', N'active', N'expired', N'terminated')),

    CONSTRAINT CK_contracts_date
        CHECK (end_date IS NULL OR end_date > start_date)
);


-- ==============================================================================
-- MODULE TRAINING: Đào tạo, đánh giá, nghỉ phép, thông báo
-- ==============================================================================

-- ── training_courses ──────────────────────────────────────────────────────────
-- [UPGRADE] Thêm description, max_score, is_mandatory, soft delete
CREATE TABLE training.courses (
    id           INT IDENTITY(1,1) PRIMARY KEY,
    course_code  NVARCHAR(30)  NOT NULL UNIQUE,     -- [NEW] mã khóa học
    course_name  NVARCHAR(150) NOT NULL,
    description  NVARCHAR(MAX) NULL,                -- [NEW]
    instructor   NVARCHAR(100) NULL,
    max_score    DECIMAL(5,2)  NOT NULL DEFAULT 100,
    pass_score   DECIMAL(5,2)  NOT NULL DEFAULT 60, -- [NEW] điểm tối thiểu để đạt
    is_mandatory BIT           NOT NULL DEFAULT 0,   -- [NEW] bắt buộc hay không
    start_date   DATE          NULL,
    end_date     DATE          NULL,
    status       NVARCHAR(20)  NOT NULL DEFAULT N'scheduled'
                 CHECK (status IN (N'scheduled', N'ongoing', N'completed', N'cancelled')),
    -- Soft Delete
    is_deleted   BIT           NOT NULL DEFAULT 0,
    deleted_at   DATETIME2     NULL,
    -- Audit
    created_at   DATETIME2     NOT NULL DEFAULT SYSDATETIME(),
    created_by   INT           NULL,

    CONSTRAINT CK_course_dates
        CHECK (end_date IS NULL OR end_date >= start_date),

    CONSTRAINT CK_course_scores
        CHECK (pass_score <= max_score AND pass_score >= 0)
);

-- ── training_results ──────────────────────────────────────────────────────────
-- [UPGRADE] Thêm attempt_number (thi lại), completed_at, certificate_number
CREATE TABLE training.results (
    id                 INT IDENTITY(1,1) PRIMARY KEY,
    driver_id          INT           NOT NULL,
    course_id          INT           NOT NULL,
    attempt_number     TINYINT       NOT NULL DEFAULT 1,  -- [NEW] lần thi thứ mấy
    score              DECIMAL(5,2)  NULL
                       CHECK (score IS NULL OR score BETWEEN 0 AND 100),
    result             NVARCHAR(20)  NOT NULL DEFAULT N'pending'
                       CHECK (result IN (N'pass', N'fail', N'pending')),
    completed_at       DATE          NULL,
    certificate_number NVARCHAR(50)  NULL,    -- [NEW] số chứng chỉ (nếu đạt)
    -- Soft Delete
    is_deleted         BIT           NOT NULL DEFAULT 0,
    deleted_at         DATETIME2     NULL,
    -- Audit
    created_at         DATETIME2     NOT NULL DEFAULT SYSDATETIME(),
    created_by         INT           NULL,

    CONSTRAINT FK_results_drivers
        FOREIGN KEY (driver_id) REFERENCES core.drivers(id),

    CONSTRAINT FK_results_courses
        FOREIGN KEY (course_id) REFERENCES training.courses(id),

    -- [NEW] Unique per driver+course+attempt
    CONSTRAINT UQ_training_attempt UNIQUE (driver_id, course_id, attempt_number)
);

-- ── driver_evaluations ────────────────────────────────────────────────────────
-- [UPGRADE] Thêm evaluation_date, status, is_acknowledged (tài xế xác nhận)
-- [FIX] Thêm UNIQUE constraint tháng/năm/tài xế
-- [FIX] Thêm CHECK cho evaluation_month/year
CREATE TABLE training.driver_evaluations (
    id                 INT IDENTITY(1,1) PRIMARY KEY,
    driver_id          INT            NOT NULL,
    evaluation_month   TINYINT        NOT NULL CHECK (evaluation_month BETWEEN 1 AND 12),
    evaluation_year    SMALLINT       NOT NULL CHECK (evaluation_year >= 2020),
    kpi_score          DECIMAL(5,2)   NULL CHECK (kpi_score BETWEEN 0 AND 100),
    customer_rating    DECIMAL(3,2)   NULL CHECK (customer_rating BETWEEN 0 AND 5),
    safety_score       DECIMAL(5,2)   NULL CHECK (safety_score BETWEEN 0 AND 100), -- [NEW]
    overall_grade      NVARCHAR(5)    NULL,  -- [NEW] A/B/C/D/F
    manager_note       NVARCHAR(MAX)  NULL,
    evaluator_id       INT            NULL,
    is_acknowledged    BIT            NOT NULL DEFAULT 0,  -- [NEW] tài xế đã xem chưa
    acknowledged_at    DATETIME2      NULL,
    -- Soft Delete
    is_deleted         BIT            NOT NULL DEFAULT 0,
    deleted_at         DATETIME2      NULL,
    -- Audit
    created_at         DATETIME2      NOT NULL DEFAULT SYSDATETIME(),
    updated_at         DATETIME2      NULL,

    CONSTRAINT FK_eval_drivers
        FOREIGN KEY (driver_id) REFERENCES core.drivers(id),

    CONSTRAINT FK_eval_evaluator
        FOREIGN KEY (evaluator_id) REFERENCES security.users(id),

    -- [FIX CRITICAL] Mỗi tài xế chỉ có 1 đánh giá/tháng
    CONSTRAINT UQ_evaluation_period UNIQUE (driver_id, evaluation_month, evaluation_year),

    CONSTRAINT CK_overall_grade
        CHECK (overall_grade IN (N'A', N'B', N'C', N'D', N'F') OR overall_grade IS NULL)
);

-- ── leave_requests ────────────────────────────────────────────────────────────
-- [UPGRADE] Thêm approved_at, rejected_reason, leave_days (auto-computed)
-- [FIX] start_date/end_date không được NULL
CREATE TABLE training.leave_requests (
    id              INT IDENTITY(1,1) PRIMARY KEY,
    driver_id       INT           NOT NULL,
    leave_type      NVARCHAR(30)  NOT NULL
                    CHECK (leave_type IN (N'annual', N'sick', N'personal', N'maternity', N'unpaid')),
    start_date      DATE          NOT NULL,   -- [FIX] bỏ NULL
    end_date        DATE          NOT NULL,   -- [FIX] bỏ NULL
    leave_days      AS (DATEDIFF(DAY, start_date, end_date) + 1) PERSISTED, -- [NEW] tính tự động
    reason          NVARCHAR(MAX) NULL,
    status          NVARCHAR(20)  NOT NULL DEFAULT N'pending'
                    CHECK (status IN (N'pending', N'approved', N'rejected', N'cancelled')),
    approved_by     INT           NULL,
    approved_at     DATETIME2     NULL,
    rejected_reason NVARCHAR(500) NULL,       -- [NEW]
    -- Soft Delete
    is_deleted      BIT           NOT NULL DEFAULT 0,
    deleted_at      DATETIME2     NULL,
    -- Audit
    created_at      DATETIME2     NOT NULL DEFAULT SYSDATETIME(),
    updated_at      DATETIME2     NULL,

    CONSTRAINT FK_leave_drivers
        FOREIGN KEY (driver_id) REFERENCES core.drivers(id),

    CONSTRAINT FK_leave_approver
        FOREIGN KEY (approved_by) REFERENCES security.users(id),

    CONSTRAINT CK_leave_dates
        CHECK (end_date >= start_date)
);

-- ── notifications ─────────────────────────────────────────────────────────────
-- [UPGRADE] Thêm type, priority, channel, expires_at
CREATE TABLE training.notifications (
    id           BIGINT IDENTITY(1,1) PRIMARY KEY,  -- BIGINT vì notification nhiều
    user_id      INT           NOT NULL,
    title        NVARCHAR(200) NOT NULL,
    content      NVARCHAR(MAX) NULL,
    noti_type    NVARCHAR(30)  NOT NULL DEFAULT N'info'
                 CHECK (noti_type IN (N'info', N'warning', N'alert', N'reminder')),
    priority     TINYINT       NOT NULL DEFAULT 2
                 CHECK (priority BETWEEN 1 AND 5),  -- 1=low, 5=critical
    channel      NVARCHAR(20)  NOT NULL DEFAULT N'in_app'
                 CHECK (channel IN (N'in_app', N'email', N'sms', N'push')),
    is_read      BIT           NOT NULL DEFAULT 0,
    read_at      DATETIME2     NULL,
    expires_at   DATETIME2     NULL,                -- [NEW] thông báo tự hết hạn
    created_at   DATETIME2     NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_noti_users
        FOREIGN KEY (user_id) REFERENCES security.users(id)
);

-- ── notification_queue: Async notification queue ───────────────────────────────
-- [NEW] Tách queue ra khỏi notifications để xử lý async
CREATE TABLE workflow.notification_queue (
    id           BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id      INT           NOT NULL,
    channel      NVARCHAR(20)  NOT NULL,
    payload      NVARCHAR(MAX) NOT NULL,  -- JSON payload
    status       NVARCHAR(20)  NOT NULL DEFAULT N'pending'
                 CHECK (status IN (N'pending', N'processing', N'sent', N'failed')),
    retry_count  TINYINT       NOT NULL DEFAULT 0,
    scheduled_at DATETIME2     NOT NULL DEFAULT SYSDATETIME(),
    processed_at DATETIME2     NULL,
    error_msg    NVARCHAR(MAX) NULL,
    created_at   DATETIME2     NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_nqueue_users
        FOREIGN KEY (user_id) REFERENCES security.users(id)
);


-- ==============================================================================
-- MODULE PAYROLL: Lương, chấm công, vi phạm
-- ==============================================================================

-- ── allowance_types ───────────────────────────────────────────────────────────
-- [UPGRADE] Thêm is_taxable, applies_to, soft delete
CREATE TABLE payroll.allowance_types (
    id             INT IDENTITY(1,1) PRIMARY KEY,
    allowance_code NVARCHAR(20)   NOT NULL UNIQUE,  -- [NEW] mã phụ cấp
    allowance_name NVARCHAR(100)  NOT NULL,
    default_amount DECIMAL(15,2)  NOT NULL DEFAULT 0 CHECK (default_amount >= 0),
    is_taxable     BIT            NOT NULL DEFAULT 0,   -- [NEW] chịu thuế không
    description    NVARCHAR(255)  NULL,
    is_deleted     BIT            NOT NULL DEFAULT 0,
    deleted_at     DATETIME2      NULL,
    created_at     DATETIME2      NOT NULL DEFAULT SYSDATETIME()
);

-- ── payroll_periods ───────────────────────────────────────────────────────────
-- [UPGRADE] Thêm closed_at, closed_by, total_drivers_paid (summary)
CREATE TABLE payroll.periods (
    id                 INT IDENTITY(1,1) PRIMARY KEY,
    month              TINYINT       NOT NULL CHECK (month BETWEEN 1 AND 12),
    year               SMALLINT      NOT NULL CHECK (year >= 2020),
    start_date         DATE          NOT NULL,
    end_date           DATE          NOT NULL,
    status             NVARCHAR(20)  NOT NULL DEFAULT N'open'
                       CHECK (status IN (N'open', N'processing', N'closed', N'paid')),
    total_drivers_paid INT           NULL,   -- [NEW] summary field
    closed_at          DATETIME2     NULL,
    closed_by          INT           NULL,
    created_at         DATETIME2     NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT UQ_payroll_period UNIQUE (month, year),

    CONSTRAINT CK_period_dates
        CHECK (end_date > start_date),

    CONSTRAINT FK_period_closed_by
        FOREIGN KEY (closed_by) REFERENCES security.users(id)
);

-- ── attendance_records ────────────────────────────────────────────────────────
-- [UPGRADE] Thêm status (nghỉ/đi làm/vắng mặt), check_in_source, approved_by
CREATE TABLE payroll.attendance_records (
    id             BIGINT IDENTITY(1,1) PRIMARY KEY,  -- [FIX] BIGINT cho 10M+ records
    driver_id      INT           NOT NULL,
    work_date      DATE          NOT NULL,
    status         NVARCHAR(20)  NOT NULL DEFAULT N'present'
                   CHECK (status IN (N'present', N'absent', N'leave', N'holiday', N'half_day')),
    check_in       TIME          NULL,
    check_out      TIME          NULL,
    total_hours    DECIMAL(5,2)  NOT NULL DEFAULT 0
                   CHECK (total_hours BETWEEN 0 AND 24),
    overtime_hours DECIMAL(5,2)  NOT NULL DEFAULT 0
                   CHECK (overtime_hours BETWEEN 0 AND 12),
    trip_count     TINYINT       NOT NULL DEFAULT 0
                   CHECK (trip_count >= 0),
    check_in_source NVARCHAR(20) NOT NULL DEFAULT N'manual'
                    CHECK (check_in_source IN (N'manual', N'gps', N'app', N'card')), -- [NEW]
    note           NVARCHAR(500) NULL,
    approved_by    INT           NULL,  -- [NEW] HR duyệt chấm công
    -- Soft Delete
    is_deleted     BIT           NOT NULL DEFAULT 0,
    deleted_at     DATETIME2     NULL,
    -- Audit
    created_at     DATETIME2     NOT NULL DEFAULT SYSDATETIME(),
    updated_at     DATETIME2     NULL,
    created_by     INT           NULL,

    CONSTRAINT FK_attendance_drivers
        FOREIGN KEY (driver_id) REFERENCES core.drivers(id),

    CONSTRAINT FK_attendance_approved_by
        FOREIGN KEY (approved_by) REFERENCES security.users(id),

    CONSTRAINT UQ_attendance UNIQUE (driver_id, work_date),

    -- [FIX] Check-out phải sau check-in
    CONSTRAINT CK_attendance_time
        CHECK (check_out IS NULL OR check_in IS NULL OR check_out > check_in),

    -- [FIX] overtime không được vượt total
    CONSTRAINT CK_overtime_lte_total
        CHECK (overtime_hours <= total_hours)
);

-- ── payrolls ──────────────────────────────────────────────────────────────────
-- [UPGRADE] Thêm tax_amount, gross_salary, overtime_pay, approved_by, status
CREATE TABLE payroll.payrolls (
    id                INT IDENTITY(1,1) PRIMARY KEY,
    driver_id         INT           NOT NULL,
    period_id         INT           NOT NULL,
    base_salary       DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (base_salary >= 0),
    trip_count        INT           NOT NULL DEFAULT 0  CHECK (trip_count >= 0),
    overtime_pay      DECIMAL(15,2) NOT NULL DEFAULT 0  CHECK (overtime_pay >= 0), -- [NEW]
    allowance_total   DECIMAL(15,2) NOT NULL DEFAULT 0  CHECK (allowance_total >= 0),
    bonus_total       DECIMAL(15,2) NOT NULL DEFAULT 0  CHECK (bonus_total >= 0),
    penalty_total     DECIMAL(15,2) NOT NULL DEFAULT 0  CHECK (penalty_total >= 0),
    insurance_amount  DECIMAL(15,2) NOT NULL DEFAULT 0  CHECK (insurance_amount >= 0),
    tax_amount        DECIMAL(15,2) NOT NULL DEFAULT 0  CHECK (tax_amount >= 0),   -- [NEW] thuế TNCN
    gross_salary      AS (base_salary + overtime_pay + allowance_total + bonus_total) PERSISTED, -- [NEW]
    net_salary        DECIMAL(15,2) NOT NULL DEFAULT 0  CHECK (net_salary >= 0),
    status            NVARCHAR(20)  NOT NULL DEFAULT N'draft'
                      CHECK (status IN (N'draft', N'pending', N'approved', N'paid', N'rejected')),
    approved_by       INT           NULL,
    approved_at       DATETIME2     NULL,
    paid_at           DATETIME2     NULL,
    -- Soft Delete
    is_deleted        BIT           NOT NULL DEFAULT 0,
    deleted_at        DATETIME2     NULL,
    -- Audit
    created_at        DATETIME2     NOT NULL DEFAULT SYSDATETIME(),
    updated_at        DATETIME2     NULL,
    created_by        INT           NULL,
    updated_by        INT           NULL,

    CONSTRAINT FK_payrolls_drivers
        FOREIGN KEY (driver_id) REFERENCES core.drivers(id),

    CONSTRAINT FK_payrolls_periods
        FOREIGN KEY (period_id) REFERENCES payroll.periods(id),

    CONSTRAINT FK_payrolls_approved_by
        FOREIGN KEY (approved_by) REFERENCES security.users(id),

    CONSTRAINT UQ_payroll UNIQUE (driver_id, period_id),

    -- [CRITICAL] net = gross - deductions. Validate logic cơ bản
    CONSTRAINT CK_net_salary_reasonable
        CHECK (net_salary <= base_salary + overtime_pay + allowance_total + bonus_total)
);

-- ── payroll_items ─────────────────────────────────────────────────────────────
-- (giữ nguyên cấu trúc, chỉ điều chỉnh FK sang schema mới)
CREATE TABLE payroll.payroll_items (
    id                INT IDENTITY(1,1) PRIMARY KEY,
    payroll_id        INT           NOT NULL,
    allowance_type_id INT           NULL,
    item_type         NVARCHAR(20)  NOT NULL
                      CHECK (item_type IN (N'allowance', N'bonus', N'penalty', N'insurance', N'tax', N'overtime')),
    description       NVARCHAR(255) NULL,
    amount            DECIMAL(15,2) NOT NULL DEFAULT 0,
    is_deduction      BIT           NOT NULL DEFAULT 0,  -- [NEW] khoản trừ hay cộng
    created_at        DATETIME2     NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_pitems_payrolls
        FOREIGN KEY (payroll_id) REFERENCES payroll.payrolls(id)
        ON DELETE CASCADE,

    CONSTRAINT FK_pitems_allowance
        FOREIGN KEY (allowance_type_id) REFERENCES payroll.allowance_types(id)
);

-- ── violations ────────────────────────────────────────────────────────────────
-- [UPGRADE] Thêm violation_code, resolved_at, is_appealed, soft delete
CREATE TABLE payroll.violations (
    id             INT IDENTITY(1,1) PRIMARY KEY,
    driver_id      INT           NOT NULL,
    violation_code NVARCHAR(30)  NULL,       -- [NEW] mã loại vi phạm
    violation_date DATE          NOT NULL,
    content        NVARCHAR(500) NOT NULL,
    level          NVARCHAR(20)  NOT NULL
                   CHECK (level IN (N'light', N'medium', N'severe')),
    penalty_amount DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (penalty_amount >= 0),
    action         NVARCHAR(255) NULL,
    status         NVARCHAR(20)  NOT NULL DEFAULT N'open'
                   CHECK (status IN (N'open', N'resolved', N'appealed', N'dismissed')),
    resolved_at    DATE          NULL,       -- [NEW]
    is_appealed    BIT           NOT NULL DEFAULT 0,  -- [NEW]
    -- Soft Delete
    is_deleted     BIT           NOT NULL DEFAULT 0,
    deleted_at     DATETIME2     NULL,
    -- Audit
    created_at     DATETIME2     NOT NULL DEFAULT SYSDATETIME(),
    updated_at     DATETIME2     NULL,
    created_by     INT           NULL,

    CONSTRAINT FK_violations_drivers
        FOREIGN KEY (driver_id) REFERENCES core.drivers(id),

    CONSTRAINT FK_violations_users
        FOREIGN KEY (created_by) REFERENCES security.users(id)
);


-- ==============================================================================
-- MODULE AUDIT: Toàn bộ audit log
-- ==============================================================================

-- ── audit_logs ────────────────────────────────────────────────────────────────
-- [NEW - CRITICAL] Theo dõi mọi thay đổi dữ liệu (ai sửa gì, before/after)
CREATE TABLE audit.audit_logs (
    id           BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id      INT            NULL,
    action       NVARCHAR(20)   NOT NULL
                 CHECK (action IN (N'INSERT', N'UPDATE', N'DELETE', N'LOGIN', N'LOGOUT', N'EXPORT')),
    schema_name  NVARCHAR(50)   NOT NULL,
    table_name   NVARCHAR(100)  NOT NULL,
    record_id    NVARCHAR(50)   NULL,       -- varchar để hỗ trợ composite key
    old_values   NVARCHAR(MAX)  NULL,       -- JSON: giá trị trước khi sửa
    new_values   NVARCHAR(MAX)  NULL,       -- JSON: giá trị sau khi sửa
    changed_cols NVARCHAR(MAX)  NULL,       -- JSON array: ['col1', 'col2']
    ip_address   NVARCHAR(45)   NULL,
    user_agent   NVARCHAR(500)  NULL,
    created_at   DATETIME2      NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_audit_users
        FOREIGN KEY (user_id) REFERENCES security.users(id)
);

-- ── payroll_audit: Audit đặc biệt cho payroll (nhạy cảm nhất) ────────────────
-- [NEW] Tách riêng vì payroll cần lưu lâu và query thường xuyên
CREATE TABLE audit.payroll_audit (
    id           BIGINT IDENTITY(1,1) PRIMARY KEY,
    payroll_id   INT            NOT NULL,
    driver_id    INT            NOT NULL,
    period_id    INT            NOT NULL,
    action       NVARCHAR(20)   NOT NULL,
    old_net      DECIMAL(15,2)  NULL,
    new_net      DECIMAL(15,2)  NULL,
    changed_by   INT            NULL,
    change_note  NVARCHAR(500)  NULL,
    created_at   DATETIME2      NOT NULL DEFAULT SYSDATETIME()
);

-- ── system_logs ───────────────────────────────────────────────────────────────
-- [UPGRADE] Giữ lại để log tác vụ hệ thống (khác với audit data)
CREATE TABLE audit.system_logs (
    id          BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id     INT            NULL,
    action      NVARCHAR(100)  NOT NULL,
    table_name  NVARCHAR(100)  NULL,
    record_id   NVARCHAR(50)   NULL,
    description NVARCHAR(1000) NULL,
    ip_address  NVARCHAR(45)   NULL,
    created_at  DATETIME2      NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_syslog_users
        FOREIGN KEY (user_id) REFERENCES security.users(id)
);

-- ── system_configs ────────────────────────────────────────────────────────────
-- [UPGRADE] Thêm data_type, is_encrypted để bảo mật config nhạy cảm
CREATE TABLE audit.system_configs (
    id           INT IDENTITY(1,1) PRIMARY KEY,
    config_key   NVARCHAR(100) NOT NULL UNIQUE,
    config_value NVARCHAR(500) NOT NULL,
    data_type    NVARCHAR(20)  NOT NULL DEFAULT N'string'
                 CHECK (data_type IN (N'string', N'number', N'boolean', N'json')),
    is_encrypted BIT           NOT NULL DEFAULT 0,  -- [NEW] mã hóa giá trị nhạy cảm
    description  NVARCHAR(255) NULL,
    updated_by   INT           NULL,
    updated_at   DATETIME2     NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_configs_users
        FOREIGN KEY (updated_by) REFERENCES security.users(id)
);


-- ==============================================================================
-- MODULE WORKFLOW: Approval, Scheduler
-- ==============================================================================

-- ── approval_requests: Workflow duyệt tổng quát ───────────────────────────────
-- [NEW] Thống nhất quy trình duyệt: nghỉ phép, lương, vi phạm, ...
CREATE TABLE workflow.approval_requests (
    id              INT IDENTITY(1,1) PRIMARY KEY,
    request_type    NVARCHAR(50)  NOT NULL
                    CHECK (request_type IN (N'leave', N'payroll', N'violation', N'contract', N'other')),
    reference_id    INT           NOT NULL,   -- ID bản ghi cần duyệt
    requester_id    INT           NOT NULL,
    approver_id     INT           NULL,
    status          NVARCHAR(20)  NOT NULL DEFAULT N'pending'
                    CHECK (status IN (N'pending', N'approved', N'rejected', N'cancelled')),
    request_note    NVARCHAR(MAX) NULL,
    response_note   NVARCHAR(MAX) NULL,
    requested_at    DATETIME2     NOT NULL DEFAULT SYSDATETIME(),
    responded_at    DATETIME2     NULL,

    CONSTRAINT FK_approval_requester
        FOREIGN KEY (requester_id) REFERENCES security.users(id),

    CONSTRAINT FK_approval_approver
        FOREIGN KEY (approver_id) REFERENCES security.users(id)
);

-- ── scheduler_jobs: Cron-style job registry ───────────────────────────────────
-- [NEW] Định nghĩa các job tự động: tính lương, gửi nhắc nhở hết hạn bằng lái...
CREATE TABLE workflow.scheduler_jobs (
    id            INT IDENTITY(1,1) PRIMARY KEY,
    job_name      NVARCHAR(100) NOT NULL UNIQUE,
    job_type      NVARCHAR(50)  NOT NULL,   -- VD: 'payroll_calc', 'license_expiry_alert'
    cron_expr     NVARCHAR(100) NULL,       -- VD: '0 8 1 * *' = 8h ngày 1 hàng tháng
    last_run      DATETIME2     NULL,
    next_run      DATETIME2     NULL,
    status        NVARCHAR(20)  NOT NULL DEFAULT N'active'
                  CHECK (status IN (N'active', N'paused', N'failed')),
    last_error    NVARCHAR(MAX) NULL,
    run_count     INT           NOT NULL DEFAULT 0,
    created_at    DATETIME2     NOT NULL DEFAULT SYSDATETIME()
);


-- ==============================================================================
-- INDEX TỐI ƯU HIỆU NĂNG
-- ==============================================================================

-- ── core.drivers ──────────────────────────────────────────────────────────────
CREATE NONCLUSTERED INDEX IDX_drivers_status
    ON core.drivers(status, is_deleted)
    INCLUDE (driver_code, full_name, phone);   -- Covering index cho query thường gặp

CREATE NONCLUSTERED INDEX IDX_drivers_hire_date
    ON core.drivers(hire_date)
    INCLUDE (driver_code, full_name);

-- ── core.driver_licenses ──────────────────────────────────────────────────────
CREATE NONCLUSTERED INDEX IDX_licenses_expiry
    ON core.driver_licenses(expiry_date, status, is_deleted)
    INCLUDE (driver_id, license_number);       -- Query tìm bằng sắp hết hạn

-- ── payroll.attendance_records ────────────────────────────────────────────────
-- Composite index vì hầu hết query đều filter driver_id + khoảng ngày
CREATE NONCLUSTERED INDEX IDX_attendance_driver_date
    ON payroll.attendance_records(driver_id, work_date, is_deleted)
    INCLUDE (total_hours, overtime_hours, trip_count, status);

-- ── payroll.payrolls ──────────────────────────────────────────────────────────
CREATE NONCLUSTERED INDEX IDX_payrolls_period
    ON payroll.payrolls(period_id, is_deleted)
    INCLUDE (driver_id, net_salary, status);

CREATE NONCLUSTERED INDEX IDX_payrolls_driver
    ON payroll.payrolls(driver_id, is_deleted)
    INCLUDE (period_id, net_salary, status);

-- ── payroll.violations ────────────────────────────────────────────────────────
CREATE NONCLUSTERED INDEX IDX_violations_driver_date
    ON payroll.violations(driver_id, violation_date, is_deleted)
    INCLUDE (level, penalty_amount, status);

-- ── audit.audit_logs ──────────────────────────────────────────────────────────
-- Partition-friendly index — query thường theo ngày và bảng
CREATE NONCLUSTERED INDEX IDX_audit_table_date
    ON audit.audit_logs(schema_name, table_name, created_at);

CREATE NONCLUSTERED INDEX IDX_audit_user_date
    ON audit.audit_logs(user_id, created_at);

-- ── training.leave_requests ───────────────────────────────────────────────────
CREATE NONCLUSTERED INDEX IDX_leave_driver_status
    ON training.leave_requests(driver_id, status, is_deleted)
    INCLUDE (start_date, end_date, leave_type);

-- ── training.notifications ───────────────────────────────────────────────────
CREATE NONCLUSTERED INDEX IDX_noti_user_unread
    ON training.notifications(user_id, is_read, created_at);

-- ── security.user_sessions ───────────────────────────────────────────────────
CREATE NONCLUSTERED INDEX IDX_sessions_user_active
    ON security.user_sessions(user_id, is_active, expires_at);

-- ── workflow.notification_queue ───────────────────────────────────────────────
CREATE NONCLUSTERED INDEX IDX_nqueue_status_scheduled
    ON workflow.notification_queue(status, scheduled_at)
    WHERE status = N'pending';   -- Filtered index — chỉ index hàng pending


-- ==============================================================================
-- STORED PROCEDURES
-- ==============================================================================

-- ── SP 1: Tạo/Tính lương tự động cho một kỳ ─────────────────────────────────
GO
CREATE OR ALTER PROCEDURE payroll.usp_GeneratePayroll
    @period_id  INT,
    @created_by INT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;  -- Tự ROLLBACK nếu có lỗi runtime

    -- Kiểm tra kỳ lương tồn tại và đang open
    IF NOT EXISTS (
        SELECT 1 FROM payroll.periods
        WHERE id = @period_id AND status = N'open'
    )
    BEGIN
        RAISERROR(N'Kỳ lương không tồn tại hoặc đã đóng.', 16, 1);
        RETURN;
    END;

    DECLARE @overtime_rate  DECIMAL(5,2);
    DECLARE @insurance_rate DECIMAL(5,2);

    SELECT @overtime_rate  = CAST(config_value AS DECIMAL(5,2))
    FROM audit.system_configs WHERE config_key = N'overtime_rate';

    SELECT @insurance_rate = CAST(config_value AS DECIMAL(5,2))
    FROM audit.system_configs WHERE config_key = N'insurance_rate';

    -- Default nếu config thiếu
    SET @overtime_rate  = ISNULL(@overtime_rate,  1.5);
    SET @insurance_rate = ISNULL(@insurance_rate, 0.105);

    BEGIN TRANSACTION;
    BEGIN TRY

        -- Lấy thông tin kỳ lương
        DECLARE @p_start DATE, @p_end DATE;
        SELECT @p_start = start_date, @p_end = end_date
        FROM payroll.periods WHERE id = @period_id;

        -- Chèn payroll cho từng tài xế đang làm việc, chưa có bản ghi kỳ này
        INSERT INTO payroll.payrolls
            (driver_id, period_id, base_salary, trip_count,
             overtime_pay, allowance_total, bonus_total, penalty_total,
             insurance_amount, tax_amount, net_salary, status, created_by)
        SELECT
            d.id                                                           AS driver_id,
            @period_id                                                     AS period_id,
            ISNULL(ec.base_salary, 8000000)                               AS base_salary,
            ISNULL(att.total_trips, 0)                                    AS trip_count,
            -- Tính tăng ca: (base_salary / 26 / 8) * overtime_rate * overtime_hours
            ROUND(
                ISNULL(ec.base_salary, 8000000) / 26.0 / 8.0
                * @overtime_rate
                * ISNULL(att.total_overtime, 0), 0
            )                                                              AS overtime_pay,
            0                                                              AS allowance_total,
            0                                                              AS bonus_total,
            ISNULL(vio.total_penalty, 0)                                  AS penalty_total,
            ROUND(ISNULL(ec.base_salary, 8000000) * @insurance_rate, 0)  AS insurance_amount,
            0                                                              AS tax_amount,
            -- net_salary tạm tính (chưa có allowance/bonus chi tiết)
            ROUND(
                ISNULL(ec.base_salary, 8000000)
                + ROUND(ISNULL(ec.base_salary,8000000)/26.0/8.0 * @overtime_rate * ISNULL(att.total_overtime,0),0)
                - ISNULL(vio.total_penalty, 0)
                - ROUND(ISNULL(ec.base_salary, 8000000) * @insurance_rate, 0)
            , 0)                                                           AS net_salary,
            N'draft'                                                       AS status,
            @created_by                                                    AS created_by
        FROM core.drivers d
        -- Hợp đồng đang hiệu lực
        LEFT JOIN (
            SELECT driver_id, base_salary,
                   ROW_NUMBER() OVER (PARTITION BY driver_id ORDER BY start_date DESC) AS rn
            FROM core.employment_contracts
            WHERE status = N'active' AND is_deleted = 0
        ) ec ON ec.driver_id = d.id AND ec.rn = 1
        -- Tổng chấm công kỳ này
        LEFT JOIN (
            SELECT driver_id,
                   SUM(trip_count)     AS total_trips,
                   SUM(overtime_hours) AS total_overtime
            FROM payroll.attendance_records
            WHERE work_date BETWEEN @p_start AND @p_end
              AND is_deleted = 0
              AND status = N'present'
            GROUP BY driver_id
        ) att ON att.driver_id = d.id
        -- Tổng vi phạm kỳ này
        LEFT JOIN (
            SELECT driver_id, SUM(penalty_amount) AS total_penalty
            FROM payroll.violations
            WHERE violation_date BETWEEN @p_start AND @p_end
              AND is_deleted = 0
              AND status != N'dismissed'
            GROUP BY driver_id
        ) vio ON vio.driver_id = d.id
        WHERE d.status IN (N'active', N'probation')
          AND d.is_deleted = 0
          -- Chưa có payroll kỳ này
          AND NOT EXISTS (
              SELECT 1 FROM payroll.payrolls p2
              WHERE p2.driver_id = d.id
                AND p2.period_id = @period_id
                AND p2.is_deleted = 0
          );

        -- Ghi audit
        INSERT INTO audit.system_logs (user_id, action, table_name, description)
        VALUES (@created_by, N'GENERATE_PAYROLL', N'payroll.payrolls',
                CONCAT(N'Tạo bảng lương kỳ id=', @period_id,
                       N', số tài xế=', @@ROWCOUNT));

        COMMIT TRANSACTION;

    END TRY
    BEGIN CATCH
        ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

-- ── SP 2: Duyệt đơn nghỉ phép ─────────────────────────────────────────────────
CREATE OR ALTER PROCEDURE training.usp_ApproveLeaveRequest
    @leave_id       INT,
    @approver_id    INT,
    @action         NVARCHAR(10),    -- 'approve' hoặc 'reject'
    @response_note  NVARCHAR(500) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    -- Validate
    IF @action NOT IN (N'approve', N'reject')
    BEGIN
        RAISERROR(N'Action phải là ''approve'' hoặc ''reject''.', 16, 1);
        RETURN;
    END;

    IF NOT EXISTS (
        SELECT 1 FROM training.leave_requests
        WHERE id = @leave_id AND status = N'pending' AND is_deleted = 0
    )
    BEGIN
        RAISERROR(N'Đơn nghỉ không tồn tại hoặc đã được xử lý.', 16, 1);
        RETURN;
    END;

    -- Lấy driver_id để kiểm tra trùng ngày
    DECLARE @driver_id INT, @start_date DATE, @end_date DATE;
    SELECT @driver_id = driver_id, @start_date = start_date, @end_date = end_date
    FROM training.leave_requests WHERE id = @leave_id;

    -- Kiểm tra trùng nghỉ phép đã duyệt (chỉ khi approve)
    IF @action = N'approve'
    BEGIN
        IF EXISTS (
            SELECT 1 FROM training.leave_requests
            WHERE driver_id = @driver_id
              AND status = N'approved'
              AND is_deleted = 0
              AND id != @leave_id
              AND start_date <= @end_date
              AND end_date >= @start_date
        )
        BEGIN
            RAISERROR(N'Tài xế đã có đơn nghỉ được duyệt trong khoảng thời gian này.', 16, 1);
            RETURN;
        END;
    END;

    BEGIN TRANSACTION;
    BEGIN TRY

        DECLARE @new_status NVARCHAR(20) = CASE WHEN @action = N'approve' THEN N'approved' ELSE N'rejected' END;

        UPDATE training.leave_requests
        SET status          = @new_status,
            approved_by     = @approver_id,
            approved_at     = SYSDATETIME(),
            rejected_reason = CASE WHEN @action = N'reject' THEN @response_note ELSE NULL END,
            updated_at      = SYSDATETIME()
        WHERE id = @leave_id;

        -- Gửi thông báo cho tài xế
        DECLARE @user_id INT;
        SELECT @user_id = u.id
        FROM core.drivers d
        JOIN security.users u ON u.id = d.user_id
        WHERE d.id = @driver_id;

        IF @user_id IS NOT NULL
        BEGIN
            INSERT INTO training.notifications (user_id, title, content, noti_type, priority)
            VALUES (
                @user_id,
                CASE WHEN @action = N'approve'
                     THEN N'Đơn nghỉ phép đã được duyệt'
                     ELSE N'Đơn nghỉ phép bị từ chối' END,
                ISNULL(@response_note, N'Vui lòng kiểm tra hệ thống để biết thêm chi tiết.'),
                CASE WHEN @action = N'approve' THEN N'info' ELSE N'warning' END,
                3
            );
        END;

        -- Ghi audit
        INSERT INTO audit.audit_logs
            (user_id, action, schema_name, table_name, record_id, new_values)
        VALUES (
            @approver_id, N'UPDATE', N'training', N'leave_requests',
            CAST(@leave_id AS NVARCHAR),
            CONCAT(N'{"status":"', @new_status, N'","note":"', ISNULL(@response_note,''), N'"}')
        );

        COMMIT TRANSACTION;

    END TRY
    BEGIN CATCH
        ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

-- ── SP 3: Chấm công (thêm hoặc cập nhật) ─────────────────────────────────────
CREATE OR ALTER PROCEDURE payroll.usp_UpsertAttendance
    @driver_id      INT,
    @work_date      DATE,
    @status         NVARCHAR(20),
    @check_in       TIME          = NULL,
    @check_out      TIME          = NULL,
    @total_hours    DECIMAL(5,2)  = 0,
    @overtime_hours DECIMAL(5,2)  = 0,
    @trip_count     TINYINT       = 0,
    @note           NVARCHAR(500) = NULL,
    @created_by     INT           = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    -- Validate tài xế tồn tại
    IF NOT EXISTS (SELECT 1 FROM core.drivers WHERE id = @driver_id AND is_deleted = 0)
    BEGIN
        RAISERROR(N'Tài xế không tồn tại.', 16, 1);
        RETURN;
    END;

    -- Validate giờ
    IF @check_out IS NOT NULL AND @check_in IS NOT NULL AND @check_out <= @check_in
    BEGIN
        RAISERROR(N'Giờ ra phải sau giờ vào.', 16, 1);
        RETURN;
    END;

    IF @overtime_hours > @total_hours
    BEGIN
        RAISERROR(N'Giờ tăng ca không thể vượt tổng giờ làm.', 16, 1);
        RETURN;
    END;

    BEGIN TRANSACTION;
    BEGIN TRY

        IF EXISTS (SELECT 1 FROM payroll.attendance_records
                   WHERE driver_id = @driver_id AND work_date = @work_date AND is_deleted = 0)
        BEGIN
            -- Update
            UPDATE payroll.attendance_records
            SET status         = @status,
                check_in       = @check_in,
                check_out      = @check_out,
                total_hours    = @total_hours,
                overtime_hours = @overtime_hours,
                trip_count     = @trip_count,
                note           = @note,
                updated_at     = SYSDATETIME()
            WHERE driver_id = @driver_id AND work_date = @work_date AND is_deleted = 0;
        END
        ELSE
        BEGIN
            -- Insert
            INSERT INTO payroll.attendance_records
                (driver_id, work_date, status, check_in, check_out,
                 total_hours, overtime_hours, trip_count, note, created_by)
            VALUES
                (@driver_id, @work_date, @status, @check_in, @check_out,
                 @total_hours, @overtime_hours, @trip_count, @note, @created_by);
        END;

        COMMIT TRANSACTION;

    END TRY
    BEGIN CATCH
        ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

-- ── SP 4: Ghi vi phạm và trừ lương tự động ────────────────────────────────────
CREATE OR ALTER PROCEDURE payroll.usp_RecordViolation
    @driver_id     INT,
    @violation_date DATE,
    @content       NVARCHAR(500),
    @level         NVARCHAR(20),
    @action        NVARCHAR(255) = NULL,
    @created_by    INT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    -- Validate level
    IF @level NOT IN (N'light', N'medium', N'severe')
    BEGIN
        RAISERROR(N'Level vi phạm không hợp lệ.', 16, 1);
        RETURN;
    END;

    BEGIN TRANSACTION;
    BEGIN TRY

        -- Lấy mức phạt từ system_configs
        DECLARE @penalty DECIMAL(15,2);
        SELECT @penalty = CAST(config_value AS DECIMAL(15,2))
        FROM audit.system_configs
        WHERE config_key = CASE @level
                               WHEN N'light'  THEN N'penalty_light'
                               WHEN N'medium' THEN N'penalty_medium'
                               WHEN N'severe' THEN N'penalty_severe'
                           END;

        SET @penalty = ISNULL(@penalty, 0);

        INSERT INTO payroll.violations
            (driver_id, violation_date, content, level, penalty_amount, action, status, created_by)
        VALUES
            (@driver_id, @violation_date, @content, @level, @penalty, @action, N'open', @created_by);

        DECLARE @vio_id INT = SCOPE_IDENTITY();

        -- Tạo approval request để HR xác nhận
        INSERT INTO workflow.approval_requests
            (request_type, reference_id, requester_id, status)
        VALUES (N'violation', @vio_id, @created_by, N'pending');

        -- Thông báo tài xế
        DECLARE @user_id INT;
        SELECT @user_id = u.id
        FROM core.drivers d
        JOIN security.users u ON u.id = d.user_id
        WHERE d.id = @driver_id;

        IF @user_id IS NOT NULL
        BEGIN
            INSERT INTO training.notifications (user_id, title, content, noti_type, priority)
            VALUES (@user_id,
                    N'Bạn có một vi phạm mới',
                    CONCAT(N'Vi phạm: ', @content, N' | Mức phạt: ',
                           FORMAT(@penalty, 'N0'), N' VNĐ'),
                    N'alert', 4);
        END;

        -- Audit
        INSERT INTO audit.audit_logs
            (user_id, action, schema_name, table_name, record_id, new_values)
        VALUES (
            @created_by, N'INSERT', N'payroll', N'violations',
            CAST(@vio_id AS NVARCHAR),
            CONCAT(N'{"level":"', @level, N'","penalty":', @penalty, N'}')
        );

        COMMIT TRANSACTION;

        SELECT @vio_id AS violation_id, @penalty AS penalty_amount;

    END TRY
    BEGIN CATCH
        ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

-- ── SP 5: Thống kê bảng lương theo kỳ ────────────────────────────────────────
CREATE OR ALTER PROCEDURE payroll.usp_GetPayrollSummary
    @period_id INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        d.driver_code,
        d.full_name,
        pp.month,
        pp.year,
        p.base_salary,
        p.overtime_pay,
        p.allowance_total,
        p.bonus_total,
        p.penalty_total,
        p.insurance_amount,
        p.tax_amount,
        p.gross_salary,
        p.net_salary,
        p.status                     AS payroll_status,
        p.approved_at,
        approver.full_name           AS approved_by_name
    FROM payroll.payrolls p
    JOIN core.drivers d             ON d.id = p.driver_id
    JOIN payroll.periods pp         ON pp.id = p.period_id
    LEFT JOIN security.users approver ON approver.id = p.approved_by
    WHERE p.period_id = @period_id
      AND p.is_deleted = 0
    ORDER BY d.driver_code;
END;
GO

-- ── SP 6: Kiểm tra bằng lái sắp hết hạn ──────────────────────────────────────
CREATE OR ALTER PROCEDURE core.usp_CheckExpiringLicenses
    @days_ahead INT = 30   -- Cảnh báo trước N ngày
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        d.driver_code,
        d.full_name,
        d.phone,
        dl.license_number,
        dl.license_class,
        dl.expiry_date,
        DATEDIFF(DAY, CAST(SYSDATETIME() AS DATE), dl.expiry_date) AS days_remaining
    FROM core.driver_licenses dl
    JOIN core.drivers d ON d.id = dl.driver_id
    WHERE dl.status = N'valid'
      AND dl.is_deleted = 0
      AND d.is_deleted = 0
      AND dl.expiry_date BETWEEN CAST(SYSDATETIME() AS DATE)
                             AND DATEADD(DAY, @days_ahead, CAST(SYSDATETIME() AS DATE))
    ORDER BY dl.expiry_date;
END;
GO

-- ── SP 7: Duyệt lương ─────────────────────────────────────────────────────────
CREATE OR ALTER PROCEDURE payroll.usp_ApprovePayroll
    @payroll_id  INT,
    @approver_id INT,
    @action      NVARCHAR(10)   -- 'approve' | 'reject'
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF @action NOT IN (N'approve', N'reject')
    BEGIN
        RAISERROR(N'Action phải là ''approve'' hoặc ''reject''.', 16, 1);
        RETURN;
    END;

    DECLARE @old_status NVARCHAR(20), @old_net DECIMAL(15,2), @driver_id INT, @period_id INT;
    SELECT @old_status = status, @old_net = net_salary,
           @driver_id = driver_id, @period_id = period_id
    FROM payroll.payrolls WHERE id = @payroll_id AND is_deleted = 0;

    IF @old_status NOT IN (N'draft', N'pending')
    BEGIN
        RAISERROR(N'Bảng lương không ở trạng thái có thể duyệt.', 16, 1);
        RETURN;
    END;

    BEGIN TRANSACTION;
    BEGIN TRY

        DECLARE @new_status NVARCHAR(20) = CASE @action WHEN N'approve' THEN N'approved' ELSE N'rejected' END;

        UPDATE payroll.payrolls
        SET status      = @new_status,
            approved_by = @approver_id,
            approved_at = SYSDATETIME(),
            updated_at  = SYSDATETIME()
        WHERE id = @payroll_id;

        -- Payroll audit riêng
        INSERT INTO audit.payroll_audit
            (payroll_id, driver_id, period_id, action, old_net, new_net, changed_by)
        VALUES
            (@payroll_id, @driver_id, @period_id,
             @new_status, @old_net, @old_net, @approver_id);

        COMMIT TRANSACTION;

    END TRY
    BEGIN CATCH
        ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO


-- ==============================================================================
-- TRIGGERS
-- ==============================================================================

-- ── TRG 1: Auto audit khi INSERT/UPDATE/DELETE payrolls ─────────────────────
CREATE OR ALTER TRIGGER payroll.trg_payrolls_audit
ON payroll.payrolls
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO audit.payroll_audit
        (payroll_id, driver_id, period_id, action, old_net, new_net, changed_by, change_note)
    SELECT
        i.id, i.driver_id, i.period_id,
        N'UPDATE',
        d.net_salary,   -- old value từ deleted
        i.net_salary,   -- new value từ inserted
        i.updated_by,
        N'Trigger auto-audit'
    FROM inserted i
    JOIN deleted d ON d.id = i.id
    WHERE i.net_salary <> d.net_salary;  -- Chỉ log khi net_salary thay đổi
END;
GO

-- ── TRG 2: Auto cập nhật updated_at cho core.drivers ──────────────────────────
CREATE OR ALTER TRIGGER core.trg_drivers_updated_at
ON core.drivers
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE core.drivers
    SET updated_at = SYSDATETIME()
    FROM core.drivers d
    JOIN inserted i ON i.id = d.id;
END;
GO

-- ── TRG 3: Auto cập nhật driver.status khi hợp đồng hết hạn ─────────────────
-- Khi employment_contracts.status → 'terminated', cập nhật driver.status
CREATE OR ALTER TRIGGER core.trg_contract_status_sync
ON core.employment_contracts
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    -- Khi hợp đồng bị chấm dứt → driver → terminated
    UPDATE core.drivers
    SET status     = N'terminated',
        updated_at = SYSDATETIME()
    FROM core.drivers d
    JOIN inserted i ON i.driver_id = d.id
    JOIN deleted  dold ON dold.id = i.id
    WHERE i.status = N'terminated'
      AND dold.status != N'terminated';
END;
GO

-- ── TRG 4: Ngăn xóa role hệ thống ────────────────────────────────────────────
CREATE OR ALTER TRIGGER security.trg_protect_system_roles
ON security.roles
INSTEAD OF DELETE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (SELECT 1 FROM deleted WHERE is_system = 1)
    BEGIN
        RAISERROR(N'Không thể xóa role hệ thống.', 16, 1);
        ROLLBACK;
        RETURN;
    END;

    DELETE security.roles WHERE id IN (SELECT id FROM deleted);
END;
GO

-- ── TRG 5: Auto validate điểm training khi insert result ─────────────────────
CREATE OR ALTER TRIGGER training.trg_training_result_validate
ON training.results
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    -- Nếu score >= pass_score của course thì result = pass, ngược lại fail
    UPDATE training.results
    SET result = CASE
                     WHEN i.score IS NULL THEN N'pending'
                     WHEN i.score >= c.pass_score THEN N'pass'
                     ELSE N'fail'
                 END
    FROM training.results tr
    JOIN inserted i ON i.id = tr.id
    JOIN training.courses c ON c.id = i.course_id
    WHERE i.score IS NOT NULL;
END;
GO

-- ── TRG 6: Auto soft-delete cascade cho driver ────────────────────────────────
-- Khi driver bị soft-delete, cascade sang các bảng liên quan
CREATE OR ALTER TRIGGER core.trg_driver_soft_delete_cascade
ON core.drivers
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    -- Chỉ xử lý khi is_deleted chuyển từ 0 → 1
    IF NOT EXISTS (SELECT 1 FROM inserted i JOIN deleted d ON d.id = i.id
                   WHERE i.is_deleted = 1 AND d.is_deleted = 0)
        RETURN;

    DECLARE @now DATETIME2 = SYSDATETIME();

    -- Soft delete licenses
    UPDATE core.driver_licenses
    SET is_deleted = 1, deleted_at = @now
    WHERE driver_id IN (SELECT id FROM inserted WHERE is_deleted = 1)
      AND is_deleted = 0;

    -- Soft delete health records
    UPDATE core.driver_health_records
    SET is_deleted = 1, deleted_at = @now
    WHERE driver_id IN (SELECT id FROM inserted WHERE is_deleted = 1)
      AND is_deleted = 0;
END;
GO


-- ==============================================================================
-- DỮ LIỆU MẪU (seed data)
-- ==============================================================================

-- ── Permissions ───────────────────────────────────────────────────────────────
INSERT INTO security.permissions (permission_name, module, description) VALUES
    (N'driver.view',        N'driver',   N'Xem hồ sơ tài xế'),
    (N'driver.create',      N'driver',   N'Tạo mới tài xế'),
    (N'driver.update',      N'driver',   N'Sửa hồ sơ tài xế'),
    (N'driver.delete',      N'driver',   N'Xóa tài xế'),
    (N'payroll.view',       N'payroll',  N'Xem bảng lương'),
    (N'payroll.create',     N'payroll',  N'Tạo bảng lương'),
    (N'payroll.approve',    N'payroll',  N'Duyệt bảng lương'),
    (N'leave.approve',      N'training', N'Duyệt nghỉ phép'),
    (N'violation.create',   N'payroll',  N'Ghi vi phạm'),
    (N'report.view',        N'report',   N'Xem báo cáo'),
    (N'system.config',      N'system',   N'Cấu hình hệ thống');

-- ── Roles ─────────────────────────────────────────────────────────────────────
INSERT INTO security.roles (role_name, description, is_system) VALUES
    (N'ADMIN',   N'Quản trị toàn bộ hệ thống', 1),
    (N'HR',      N'Nhân sự quản lý hồ sơ tài xế', 1),
    (N'DRIVER',  N'Tài xế sử dụng hệ thống', 1),
    (N'MANAGER', N'Quản lý trực tiếp, duyệt lương/nghỉ phép', 0);

-- ── Role → Permission mapping ─────────────────────────────────────────────────
-- ADMIN: tất cả quyền
INSERT INTO security.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM security.roles r
CROSS JOIN security.permissions p
WHERE r.role_name = N'ADMIN';

-- HR: driver CRUD + leave approve + violation + report
INSERT INTO security.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM security.roles r
JOIN security.permissions p ON p.permission_name IN (
    N'driver.view', N'driver.create', N'driver.update',
    N'leave.approve', N'violation.create', N'report.view'
)
WHERE r.role_name = N'HR';

-- MANAGER: duyệt lương, duyệt nghỉ phép, xem báo cáo
INSERT INTO security.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM security.roles r
JOIN security.permissions p ON p.permission_name IN (
    N'payroll.view', N'payroll.approve', N'leave.approve', N'report.view'
)
WHERE r.role_name = N'MANAGER';

-- DRIVER: chỉ xem bảng lương của mình
INSERT INTO security.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM security.roles r
JOIN security.permissions p ON p.permission_name IN (N'payroll.view')
WHERE r.role_name = N'DRIVER';

-- ── Users ─────────────────────────────────────────────────────────────────────
-- LƯU Ý: password_hash nên là bcrypt/Argon2 output thực tế từ ứng dụng
-- Đây chỉ là placeholder cho môi trường dev
INSERT INTO security.users (username, password_hash, password_salt, full_name, email, phone, role_id, status)
VALUES
    (N'admin01',  N'$2b$12$PLACEHOLDER_HASH_ADMIN',   N'SALT_A', N'Admin Hệ Thống',    N'admin@company.vn',    N'0935427348',
     (SELECT id FROM security.roles WHERE role_name = N'ADMIN'), N'active'),

    (N'hr01',     N'$2b$12$PLACEHOLDER_HASH_HR01',    N'SALT_B', N'Trần Thị Nhân',     N'nhan_hr@company.vn',  N'0905167210',
     (SELECT id FROM security.roles WHERE role_name = N'HR'), N'active'),

    (N'manager01',N'$2b$12$PLACEHOLDER_HASH_MGR01',   N'SALT_C', N'Nguyễn Quản Lý',   N'manager@company.vn',  N'0912000001',
     (SELECT id FROM security.roles WHERE role_name = N'MANAGER'), N'active'),

    (N'driver01', N'$2b$12$PLACEHOLDER_HASH_DRV01',   N'SALT_D', N'Lê Văn Tài',       N'tai01@company.vn',    N'0867681028',
     (SELECT id FROM security.roles WHERE role_name = N'DRIVER'), N'active'),

    (N'driver02', N'$2b$12$PLACEHOLDER_HASH_DRV02',   N'SALT_E', N'Nguyễn Văn Bình',  N'binh02@company.vn',   N'0934531225',
     (SELECT id FROM security.roles WHERE role_name = N'DRIVER'), N'active'),

    (N'driver03', N'$2b$12$PLACEHOLDER_HASH_DRV03',   N'SALT_F', N'Phạm Văn Hùng',    N'hung03@company.vn',   N'0932212234',
     (SELECT id FROM security.roles WHERE role_name = N'DRIVER'), N'active');

-- ── core.drivers ──────────────────────────────────────────────────────────────
INSERT INTO core.drivers (user_id, driver_code, full_name, date_of_birth, gender, citizen_id, phone, email, hire_date, status, created_by)
VALUES
    ((SELECT id FROM security.users WHERE username = N'driver01'),
     N'DRV001', N'Lê Văn Tài',      N'1990-03-15', N'male', N'012345678901', N'0901234567', N'tai01@company.vn',   N'2022-01-15', N'active', 1),

    ((SELECT id FROM security.users WHERE username = N'driver02'),
     N'DRV002', N'Nguyễn Văn Bình', N'1988-07-22', N'male', N'098765432109', N'0912345678', N'binh02@company.vn',  N'2021-06-01', N'active', 1),

    ((SELECT id FROM security.users WHERE username = N'driver03'),
     N'DRV003', N'Phạm Văn Hùng',   N'1992-11-05', N'male', N'011223344556', N'0933445566', N'hung03@company.vn',  N'2023-03-10', N'active', 1);

-- ── core.employment_contracts ─────────────────────────────────────────────────
INSERT INTO core.employment_contracts (driver_id, contract_code, contract_type, start_date, base_salary, status, created_by)
VALUES
    (1, N'CTR-2022-001', N'indefinite', N'2022-01-15', 8500000, N'active', 1),
    (2, N'CTR-2021-001', N'indefinite', N'2021-06-01', 8000000, N'active', 1),
    (3, N'CTR-2023-001', N'definite',   N'2023-03-10', 7500000, N'active', 1);

-- ── core.driver_licenses ──────────────────────────────────────────────────────
INSERT INTO core.driver_licenses (driver_id, license_number, license_class, issue_date, expiry_date, issuing_authority, status, created_by)
VALUES
    (1, N'BLX-12345678', N'C', N'2020-01-10', N'2025-01-10', N'Cục Đường bộ VN', N'valid', 1),
    (2, N'BLX-98765432', N'B2',N'2019-05-20', N'2024-05-20', N'Cục Đường bộ VN', N'valid', 1),
    (3, N'BLX-11223344', N'B2',N'2021-09-15', N'2026-09-15', N'Cục Đường bộ VN', N'valid', 1);

-- ── payroll.allowance_types ───────────────────────────────────────────────────
INSERT INTO payroll.allowance_types (allowance_code, allowance_name, default_amount, is_taxable, description)
VALUES
    (N'ALL001', N'Phụ cấp đường dài',  150000, 0, N'Áp dụng cho chuyến trên 300km'),
    (N'ALL002', N'Phụ cấp ngủ đêm',   200000, 0, N'Nghỉ đêm ngoài tỉnh'),
    (N'ALL003', N'Phụ cấp xăng dầu',   50000, 0, N'Theo ca làm việc'),
    (N'ALL004', N'Phụ cấp điện thoại', 100000, 0, N'Cố định hàng tháng');

-- ── payroll.periods ───────────────────────────────────────────────────────────
INSERT INTO payroll.periods (month, year, start_date, end_date, status)
VALUES (5, 2026, N'2026-05-01', N'2026-05-31', N'open');

-- ── audit.system_configs ──────────────────────────────────────────────────────
INSERT INTO audit.system_configs (config_key, config_value, data_type, description, updated_by)
VALUES
    (N'base_salary_default', N'8000000', N'number', N'Lương cơ bản mặc định (VND)',         1),
    (N'insurance_rate',      N'0.105',   N'number', N'Tỷ lệ BHXH người lao động đóng',      1),
    (N'overtime_rate',       N'1.5',     N'number', N'Hệ số nhân lương tăng ca',             1),
    (N'penalty_light',       N'200000',  N'number', N'Mức phạt vi phạm nhẹ (VND)',           1),
    (N'penalty_medium',      N'500000',  N'number', N'Mức phạt vi phạm trung bình (VND)',    1),
    (N'penalty_severe',      N'1500000', N'number', N'Mức phạt vi phạm nặng (VND)',          1),
    (N'license_warn_days',   N'30',      N'number', N'Cảnh báo bằng lái sắp hết hạn (ngày)',1),
    (N'max_login_attempts',  N'5',       N'number', N'Số lần đăng nhập sai tối đa',          1);

-- ── training.courses ──────────────────────────────────────────────────────────
INSERT INTO training.courses (course_code, course_name, instructor, max_score, pass_score, is_mandatory, status, created_by)
VALUES
    (N'TRN001', N'An toàn giao thông nâng cao', N'Nguyễn Giảng Viên', 100, 70, 1, N'completed', 1),
    (N'TRN002', N'Kỹ năng lái xe đường dài',    N'Trần Hướng Dẫn',    100, 65, 0, N'ongoing',   1);

-- ── Chấm công ─────────────────────────────────────────────────────────────────
EXEC payroll.usp_UpsertAttendance 1, N'2026-05-01', N'present', N'06:00', N'18:30', 12.5, 2.5, 2, NULL, 1;
EXEC payroll.usp_UpsertAttendance 1, N'2026-05-02', N'present', N'05:30', N'17:00', 11.5, 1.5, 1, NULL, 1;
EXEC payroll.usp_UpsertAttendance 2, N'2026-05-01', N'present', N'07:00', N'19:00', 12.0, 2.0, 2, NULL, 1;
EXEC payroll.usp_UpsertAttendance 3, N'2026-05-01', N'present', N'06:30', N'17:30', 11.0, 1.0, 1, NULL, 1;

-- ── Vi phạm ───────────────────────────────────────────────────────────────────
EXEC payroll.usp_RecordViolation 2, N'2026-05-03', N'Vượt tốc độ 20km/h trên quốc lộ 1A',   N'light',  N'Nhắc nhở, trừ lương', 1;
EXEC payroll.usp_RecordViolation 3, N'2026-05-02', N'Sử dụng điện thoại khi đang lái xe',   N'medium', N'Cảnh cáo, trừ lương', 1;

-- ── Tạo bảng lương ────────────────────────────────────────────────────────────
EXEC payroll.usp_GeneratePayroll 1, 1;

-- ── Scheduler jobs ────────────────────────────────────────────────────────────
INSERT INTO workflow.scheduler_jobs (job_name, job_type, cron_expr, next_run, status)
VALUES
    (N'monthly_payroll_generate',  N'payroll_calc',          N'0 8 1 * *',  DATEADD(MONTH,1,SYSDATETIME()), N'active'),
    (N'license_expiry_alert',      N'license_expiry_alert',  N'0 8 * * 1',  DATEADD(DAY,7,SYSDATETIME()),   N'active'),
    (N'health_cert_expiry_alert',  N'health_expiry_alert',   N'0 8 * * 1',  DATEADD(DAY,7,SYSDATETIME()),   N'active'),
    (N'notification_queue_flush',  N'noti_flush',            N'*/5 * * * *', DATEADD(MINUTE,5,SYSDATETIME()),N'active');


-- ==============================================================================
-- CÁC QUERY BÁO CÁO NÂNG CẤP
-- ==============================================================================

-- Bảng lương tổng hợp (dùng SP)
EXEC payroll.usp_GetPayrollSummary @period_id = 1;

-- Bằng lái sắp hết hạn trong 30 ngày
EXEC core.usp_CheckExpiringLicenses @days_ahead = 30;

-- Tổng vi phạm theo tài xế tháng 5/2026
SELECT
    d.driver_code,
    d.full_name,
    COUNT(v.id)             AS so_vi_pham,
    SUM(v.penalty_amount)   AS tong_phat,
    MAX(v.level)            AS muc_cao_nhat
FROM payroll.violations v
JOIN core.drivers d ON d.id = v.driver_id
WHERE v.violation_date BETWEEN N'2026-05-01' AND N'2026-05-31'
  AND v.is_deleted = 0
GROUP BY d.driver_code, d.full_name
ORDER BY tong_phat DESC;

-- Chấm công tháng 5 theo tài xế
SELECT
    d.full_name,
    COUNT(ar.id)                AS so_ngay_di_lam,
    SUM(ar.total_hours)         AS tong_gio,
    SUM(ar.overtime_hours)      AS tong_tang_ca,
    SUM(ar.trip_count)          AS tong_chuyen,
    SUM(CASE WHEN ar.status = N'absent' THEN 1 ELSE 0 END) AS so_ngay_vang
FROM payroll.attendance_records ar
JOIN core.drivers d ON d.id = ar.driver_id
WHERE ar.work_date BETWEEN N'2026-05-01' AND N'2026-05-31'
  AND ar.is_deleted = 0
GROUP BY d.id, d.full_name
ORDER BY d.full_name;

-- Audit log theo bảng payrolls
SELECT
    al.created_at,
    u.username        AS nguoi_thao_tac,
    al.action,
    al.table_name,
    al.record_id,
    al.old_values,
    al.new_values
FROM audit.audit_logs al
LEFT JOIN security.users u ON u.id = al.user_id
WHERE al.schema_name = N'payroll'
  AND al.table_name  = N'payrolls'
ORDER BY al.created_at DESC;

-- Danh sách đơn nghỉ phép chờ duyệt
SELECT
    d.driver_code,
    d.full_name,
    lr.leave_type,
    lr.start_date,
    lr.end_date,
    lr.leave_days,
    lr.reason,
    lr.created_at     AS ngay_gui_don
FROM training.leave_requests lr
JOIN core.drivers d ON d.id = lr.driver_id
WHERE lr.status = N'pending'
  AND lr.is_deleted = 0
ORDER BY lr.created_at;




-- ==============================================================================
-- PHẦN MỞ RỘNG: VIEWS, ARCHIVE, SECURITY HARDENING, PARTITIONING
-- ==============================================================================


-- ==============================================================================
-- VIEWS: Lớp trừu tượng cho tầng API / Reporting
-- ==============================================================================

-- ── vw_active_drivers: Danh sách tài xế đang làm việc, kèm hợp đồng hiệu lực
GO
CREATE OR ALTER VIEW core.vw_active_drivers
AS
SELECT
    d.id                    AS driver_id,
    d.driver_code,
    d.full_name,
    d.date_of_birth,
    d.gender,
    d.citizen_id,
    d.phone,
    d.email,
    d.address,
    d.hire_date,
    d.status,
    ec.contract_code,
    ec.contract_type,
    ec.base_salary,
    ec.start_date           AS contract_start,
    ec.end_date             AS contract_end,
    dl.license_number,
    dl.license_class,
    dl.expiry_date          AS license_expiry
FROM core.drivers d
LEFT JOIN core.employment_contracts ec
    ON ec.driver_id = d.id
    AND ec.status = N'active'
    AND ec.is_deleted = 0
LEFT JOIN core.driver_licenses dl
    ON dl.driver_id = d.id
    AND dl.status = N'valid'
    AND dl.is_deleted = 0
WHERE d.is_deleted = 0
  AND d.status = N'active';
GO
-- ==============================================================================
-- PHẦN MỞ RỘNG: VIEWS, SPs NÂNG CAO, ARCHIVE, PHÂN TÍCH
-- ==============================================================================


-- ==============================================================================
-- VIEWS - GỌN HÓA CÁC QUERY THƯỜNG DÙNG
-- ==============================================================================

-- ── VIEW 1: Hồ sơ tài xế đầy đủ (active) ─────────────────────────────────────
GO
CREATE OR ALTER VIEW core.vw_driver_profile AS
SELECT
    d.id                        AS driver_id,
    d.driver_code,
    d.full_name,
    d.date_of_birth,
    d.gender,
    d.citizen_id,
    d.phone,
    d.email,
    d.address,
    d.hire_date,
    d.status                    AS driver_status,
    ec.contract_code,
    ec.contract_type,
    ec.base_salary,
    ec.status                   AS contract_status,
    dl.license_number,
    dl.license_class,
    dl.expiry_date              AS license_expiry,
    DATEDIFF(DAY, CAST(SYSDATETIME() AS DATE), dl.expiry_date) AS license_days_left,
    CASE
        WHEN dl.expiry_date < CAST(SYSDATETIME() AS DATE)                           THEN N'Hết hạn'
        WHEN DATEDIFF(DAY, CAST(SYSDATETIME() AS DATE), dl.expiry_date) <= 30      THEN N'Sắp hết hạn'
        ELSE N'Còn hiệu lực'
    END                         AS license_alert,
    dh.health_cert_code,
    dh.expiry_date              AS health_expiry,
    dh.result                   AS health_result,
    u.username,
    u.status                    AS account_status
FROM core.drivers d
LEFT JOIN (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY driver_id ORDER BY start_date DESC) AS rn
    FROM core.employment_contracts WHERE is_deleted = 0
) ec ON ec.driver_id = d.id AND ec.rn = 1
LEFT JOIN (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY driver_id ORDER BY expiry_date DESC) AS rn
    FROM core.driver_licenses WHERE is_deleted = 0 AND status = N'valid'
) dl ON dl.driver_id = d.id AND dl.rn = 1
LEFT JOIN (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY driver_id ORDER BY expiry_date DESC) AS rn
    FROM core.driver_health_records WHERE is_deleted = 0
) dh ON dh.driver_id = d.id AND dh.rn = 1
LEFT JOIN security.users u ON u.id = d.user_id
WHERE d.is_deleted = 0;
GO

-- ── VIEW 2: Dashboard chấm công tháng hiện tại ────────────────────────────────
CREATE OR ALTER VIEW payroll.vw_attendance_current_month AS
SELECT
    d.driver_code,
    d.full_name,
    COUNT(ar.id)                                              AS ngay_di_lam,
    SUM(CASE WHEN ar.status = N'absent' THEN 1 ELSE 0 END)  AS ngay_vang,
    SUM(CASE WHEN ar.status = N'leave'  THEN 1 ELSE 0 END)  AS ngay_nghi_phep,
    ROUND(SUM(ar.total_hours), 1)                             AS tong_gio_lam,
    ROUND(SUM(ar.overtime_hours), 1)                          AS tong_tang_ca,
    SUM(ar.trip_count)                                        AS tong_chuyen
FROM payroll.attendance_records ar
JOIN core.drivers d ON d.id = ar.driver_id
WHERE ar.is_deleted = 0
  AND ar.work_date >= DATEFROMPARTS(YEAR(SYSDATETIME()), MONTH(SYSDATETIME()), 1)
  AND ar.work_date <  DATEADD(MONTH, 1, DATEFROMPARTS(YEAR(SYSDATETIME()), MONTH(SYSDATETIME()), 1))
GROUP BY d.id, d.driver_code, d.full_name;
GO

-- ── VIEW 3: Lương tổng hợp có trạng thái ──────────────────────────────────────
CREATE OR ALTER VIEW payroll.vw_payroll_summary AS
SELECT
    p.id                            AS payroll_id,
    d.driver_code,
    d.full_name,
    pp.month,
    pp.year,
    CONCAT(pp.month, N'/', pp.year) AS ky_luong,
    p.base_salary,
    p.overtime_pay,
    p.allowance_total,
    p.bonus_total,
    p.penalty_total,
    p.insurance_amount,
    p.tax_amount,
    p.gross_salary,
    p.net_salary,
    p.status,
    p.approved_at,
    approver.full_name              AS duyet_boi
FROM payroll.payrolls p
JOIN core.drivers d              ON d.id = p.driver_id
JOIN payroll.periods pp          ON pp.id = p.period_id
LEFT JOIN security.users approver ON approver.id = p.approved_by
WHERE p.is_deleted = 0;
GO

-- ── VIEW 4: Vi phạm đang mở (chưa xử lý) ─────────────────────────────────────
CREATE OR ALTER VIEW payroll.vw_open_violations AS
SELECT
    v.id                AS violation_id,
    d.driver_code,
    d.full_name,
    v.violation_date,
    v.content,
    v.level,
    v.penalty_amount,
    v.action,
    v.status,
    creator.full_name   AS ghi_boi,
    v.created_at
FROM payroll.violations v
JOIN core.drivers d              ON d.id = v.driver_id
LEFT JOIN security.users creator ON creator.id = v.created_by
WHERE v.status = N'open'
  AND v.is_deleted = 0;
GO

-- ── VIEW 5: Đơn nghỉ phép chờ duyệt ──────────────────────────────────────────
CREATE OR ALTER VIEW training.vw_pending_leaves AS
SELECT
    lr.id               AS leave_id,
    d.driver_code,
    d.full_name,
    d.phone,
    lr.leave_type,
    lr.start_date,
    lr.end_date,
    lr.leave_days,
    lr.reason,
    lr.created_at       AS ngay_gui,
    DATEDIFF(DAY, lr.created_at, SYSDATETIME()) AS cho_duyet_ngay
FROM training.leave_requests lr
JOIN core.drivers d ON d.id = lr.driver_id
WHERE lr.status = N'pending'
  AND lr.is_deleted = 0;
GO

-- ── VIEW 6: Kết quả đào tạo tổng hợp ─────────────────────────────────────────
CREATE OR ALTER VIEW training.vw_training_summary AS
SELECT
    d.driver_code,
    d.full_name,
    c.course_code,
    c.course_name,
    c.is_mandatory,
    tr.attempt_number,
    tr.score,
    tr.result,
    tr.completed_at,
    tr.certificate_number
FROM training.results tr
JOIN core.drivers    d ON d.id = tr.driver_id
JOIN training.courses c ON c.id = tr.course_id
WHERE tr.is_deleted = 0
  AND d.is_deleted  = 0;
GO

-- ── VIEW 7: Alert tổng hợp bằng lái + sức khỏe sắp hết hạn ──────────────────
CREATE OR ALTER VIEW core.vw_expiry_alerts AS
SELECT
    d.driver_code,
    d.full_name,
    d.phone,
    N'license'        AS alert_type,
    dl.license_number AS reference_code,
    dl.expiry_date,
    DATEDIFF(DAY, CAST(SYSDATETIME() AS DATE), dl.expiry_date) AS days_remaining
FROM core.driver_licenses dl
JOIN core.drivers d ON d.id = dl.driver_id
WHERE dl.status = N'valid'
  AND dl.is_deleted = 0
  AND d.is_deleted  = 0
  AND dl.expiry_date BETWEEN CAST(SYSDATETIME() AS DATE)
                         AND DATEADD(DAY, 60, CAST(SYSDATETIME() AS DATE))
UNION ALL
SELECT
    d.driver_code,
    d.full_name,
    d.phone,
    N'health'             AS alert_type,
    dh.health_cert_code   AS reference_code,
    dh.expiry_date,
    DATEDIFF(DAY, CAST(SYSDATETIME() AS DATE), dh.expiry_date) AS days_remaining
FROM core.driver_health_records dh
JOIN core.drivers d ON d.id = dh.driver_id
WHERE dh.is_deleted = 0
  AND d.is_deleted  = 0
  AND dh.expiry_date BETWEEN CAST(SYSDATETIME() AS DATE)
                         AND DATEADD(DAY, 60, CAST(SYSDATETIME() AS DATE));
GO


-- ==============================================================================
-- STORED PROCEDURES BỔ SUNG
-- ==============================================================================

-- ── SP 8: Soft Delete tài xế an toàn ─────────────────────────────────────────
CREATE OR ALTER PROCEDURE core.usp_SoftDeleteDriver
    @driver_id  INT,
    @deleted_by INT,
    @reason     NVARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF NOT EXISTS (SELECT 1 FROM core.drivers WHERE id = @driver_id AND is_deleted = 0)
    BEGIN
        RAISERROR(N'Tài xế không tồn tại hoặc đã bị xóa.', 16, 1);
        RETURN;
    END;

    IF EXISTS (
        SELECT 1 FROM payroll.payrolls
        WHERE driver_id = @driver_id
          AND status IN (N'draft', N'pending', N'approved')
          AND is_deleted = 0
    )
    BEGIN
        RAISERROR(N'Tài xế còn bảng lương chưa thanh toán, không thể xóa.', 16, 1);
        RETURN;
    END;

    BEGIN TRANSACTION;
    BEGIN TRY
        DECLARE @now DATETIME2 = SYSDATETIME();

        UPDATE core.drivers
        SET is_deleted = 1, deleted_at = @now, deleted_by = @deleted_by,
            status = N'terminated', updated_at = @now
        WHERE id = @driver_id;

        UPDATE core.employment_contracts
        SET status = N'terminated', is_deleted = 1, deleted_at = @now, updated_at = @now
        WHERE driver_id = @driver_id AND is_deleted = 0;

        INSERT INTO audit.audit_logs
            (user_id, action, schema_name, table_name, record_id, new_values)
        VALUES (
            @deleted_by, N'DELETE', N'core', N'drivers',
            CAST(@driver_id AS NVARCHAR),
            CONCAT(N'{"reason":"', ISNULL(@reason, N''), N'","soft_delete":true}')
        );

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

-- ── SP 9: Đóng kỳ lương ───────────────────────────────────────────────────────
CREATE OR ALTER PROCEDURE payroll.usp_ClosePayrollPeriod
    @period_id INT,
    @closed_by INT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF NOT EXISTS (SELECT 1 FROM payroll.periods WHERE id = @period_id AND status = N'open')
    BEGIN
        RAISERROR(N'Kỳ lương không ở trạng thái open.', 16, 1);
        RETURN;
    END;

    DECLARE @pending_count INT;
    SELECT @pending_count = COUNT(*) FROM payroll.payrolls
    WHERE period_id = @period_id AND status IN (N'draft', N'pending') AND is_deleted = 0;

    IF @pending_count > 0
    BEGIN
        RAISERROR(N'Còn %d bảng lương chưa được duyệt trong kỳ này.', 16, 1, @pending_count);
        RETURN;
    END;

    BEGIN TRANSACTION;
    BEGIN TRY
        DECLARE @driver_count INT;
        SELECT @driver_count = COUNT(*) FROM payroll.payrolls
        WHERE period_id = @period_id AND is_deleted = 0;

        UPDATE payroll.periods
        SET status = N'closed', total_drivers_paid = @driver_count,
            closed_at = SYSDATETIME(), closed_by = @closed_by
        WHERE id = @period_id;

        INSERT INTO audit.system_logs (user_id, action, table_name, description)
        VALUES (@closed_by, N'CLOSE_PERIOD', N'payroll.periods',
                CONCAT(N'Đóng kỳ lương id=', @period_id, N', tổng ', @driver_count, N' tài xế'));

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

-- ── SP 10: Báo cáo KPI tài xế theo tháng ─────────────────────────────────────
CREATE OR ALTER PROCEDURE training.usp_GetDriverKPIReport
    @month INT,
    @year  INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        d.driver_code,
        d.full_name,
        ISNULL(att.ngay_di_lam,   0)  AS ngay_di_lam,
        ISNULL(att.tong_gio_lam,  0)  AS tong_gio_lam,
        ISNULL(att.tong_tang_ca,  0)  AS tong_tang_ca,
        ISNULL(att.tong_chuyen,   0)  AS tong_chuyen,
        ISNULL(vio.so_vi_pham,    0)  AS so_vi_pham,
        ISNULL(vio.tong_phat,     0)  AS tong_phat,
        ev.kpi_score,
        ev.customer_rating,
        ev.safety_score,
        ev.overall_grade,
        p.net_salary,
        CASE
            WHEN ISNULL(vio.so_vi_pham, 0) >= 3    THEN N'Vi pham nhieu'
            WHEN ISNULL(att.ngay_di_lam, 0) < 20   THEN N'Chuyen can thap'
            WHEN ISNULL(ev.kpi_score, 100) < 60    THEN N'KPI thap'
            ELSE N'Binh thuong'
        END AS alert_flag
    FROM core.drivers d
    LEFT JOIN (
        SELECT driver_id,
               COUNT(*)             AS ngay_di_lam,
               SUM(total_hours)     AS tong_gio_lam,
               SUM(overtime_hours)  AS tong_tang_ca,
               SUM(trip_count)      AS tong_chuyen
        FROM payroll.attendance_records
        WHERE MONTH(work_date) = @month AND YEAR(work_date) = @year
          AND status = N'present' AND is_deleted = 0
        GROUP BY driver_id
    ) att ON att.driver_id = d.id
    LEFT JOIN (
        SELECT driver_id,
               COUNT(*)            AS so_vi_pham,
               SUM(penalty_amount) AS tong_phat
        FROM payroll.violations
        WHERE MONTH(violation_date) = @month AND YEAR(violation_date) = @year
          AND is_deleted = 0
        GROUP BY driver_id
    ) vio ON vio.driver_id = d.id
    LEFT JOIN training.driver_evaluations ev
        ON ev.driver_id = d.id
       AND ev.evaluation_month = @month
       AND ev.evaluation_year  = @year
       AND ev.is_deleted = 0
    LEFT JOIN (
        SELECT p2.driver_id, p2.net_salary
        FROM payroll.payrolls p2
        JOIN payroll.periods pp ON pp.id = p2.period_id
        WHERE pp.month = @month AND pp.year = @year AND p2.is_deleted = 0
    ) p ON p.driver_id = d.id
    WHERE d.is_deleted = 0 AND d.status IN (N'active', N'probation')
    ORDER BY ISNULL(vio.tong_phat, 0) DESC, d.driver_code;
END;
GO

-- ── SP 11: Gửi thông báo hàng loạt ───────────────────────────────────────────
CREATE OR ALTER PROCEDURE workflow.usp_SendBatchNotification
    @title     NVARCHAR(200),
    @content   NVARCHAR(MAX),
    @noti_type NVARCHAR(30) = N'info',
    @role_name NVARCHAR(50) = NULL,
    @channel   NVARCHAR(20) = N'in_app'
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO training.notifications (user_id, title, content, noti_type, channel)
    SELECT u.id, @title, @content, @noti_type, @channel
    FROM security.users u
    JOIN security.roles r ON r.id = u.role_id
    WHERE u.is_deleted = 0 AND u.status = N'active'
      AND (@role_name IS NULL OR r.role_name = @role_name);

    IF @channel != N'in_app'
    BEGIN
        INSERT INTO workflow.notification_queue (user_id, channel, payload, scheduled_at)
        SELECT u.id, @channel,
               CONCAT(N'{"title":"', @title, N'","content":"', @content, N'"}'),
               SYSDATETIME()
        FROM security.users u
        JOIN security.roles r ON r.id = u.role_id
        WHERE u.is_deleted = 0 AND u.status = N'active'
          AND (@role_name IS NULL OR r.role_name = @role_name);
    END;

    SELECT @@ROWCOUNT AS notifications_sent;
END;
GO

-- ── SP 12: Archive payroll cũ ─────────────────────────────────────────────────
CREATE OR ALTER PROCEDURE payroll.usp_ArchiveOldPayrolls
    @cutoff_year INT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF OBJECT_ID(N'payroll.payrolls_archive', N'U') IS NULL
    BEGIN
        SELECT TOP 0 p.*
        INTO payroll.payrolls_archive
        FROM payroll.payrolls p;

        ALTER TABLE payroll.payrolls_archive
            ADD archived_at DATETIME2 NOT NULL DEFAULT SYSDATETIME();
    END;

    BEGIN TRANSACTION;
    BEGIN TRY
        INSERT INTO payroll.payrolls_archive
        SELECT p.*
        FROM payroll.payrolls p
        JOIN payroll.periods pp ON pp.id = p.period_id
        WHERE pp.year < @cutoff_year AND p.status = N'paid' AND p.is_deleted = 0;

        DECLARE @archived_count INT = @@ROWCOUNT;

        UPDATE payroll.payrolls
        SET is_deleted = 1, deleted_at = SYSDATETIME()
        FROM payroll.payrolls p
        JOIN payroll.periods pp ON pp.id = p.period_id
        WHERE pp.year < @cutoff_year AND p.status = N'paid' AND p.is_deleted = 0;

        INSERT INTO audit.system_logs (user_id, action, table_name, description)
        VALUES (NULL, N'ARCHIVE', N'payroll.payrolls',
                CONCAT(N'Archive ', @archived_count, N' payroll truoc nam ', @cutoff_year));

        COMMIT TRANSACTION;
        SELECT @archived_count AS archived_rows;
    END TRY
    BEGIN CATCH
        ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

-- ── SP 13: Mở khóa tài khoản ─────────────────────────────────────────────────
CREATE OR ALTER PROCEDURE security.usp_UnlockUser
    @user_id  INT,
    @admin_id INT
AS
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (SELECT 1 FROM security.users WHERE id = @user_id)
    BEGIN
        RAISERROR(N'User không tồn tại.', 16, 1);
        RETURN;
    END;

    UPDATE security.users
    SET failed_login_count   = 0,
        locked_until         = NULL,
        status               = N'active',
        must_change_password = 1,
        updated_at           = SYSDATETIME(),
        updated_by           = @admin_id
    WHERE id = @user_id;

    INSERT INTO audit.audit_logs
        (user_id, action, schema_name, table_name, record_id, new_values)
    VALUES (
        @admin_id, N'UPDATE', N'security', N'users',
        CAST(@user_id AS NVARCHAR),
        N'{"action":"unlock_account","must_change_password":true}'
    );
END;
GO


-- ==============================================================================
-- TRIGGERS BỔ SUNG
-- ==============================================================================

-- ── TRG 7: Cảnh báo HR khi bằng lái chuyển sang expired ──────────────────────
CREATE OR ALTER TRIGGER core.trg_license_expiry_notify
ON core.driver_licenses
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO training.notifications (user_id, title, content, noti_type, priority)
    SELECT
        u.id,
        N'Bang lai tai xe het han',
        CONCAT(N'Tai xe ', d.full_name, N' (', d.driver_code,
               N') - Bang lai ', i.license_number,
               N' het han: ', CONVERT(NVARCHAR, i.expiry_date, 103)),
        N'alert', 4
    FROM inserted i
    JOIN deleted  dold ON dold.id = i.id
    JOIN core.drivers d ON d.id = i.driver_id
    JOIN security.users u ON u.role_id = (SELECT id FROM security.roles WHERE role_name = N'HR')
    WHERE i.status = N'expired' AND dold.status != N'expired'
      AND u.is_deleted = 0;
END;
GO

-- ── TRG 8: Chặn đơn nghỉ phép trùng lặp ─────────────────────────────────────
CREATE OR ALTER TRIGGER training.trg_leave_no_overlap
ON training.leave_requests
INSTEAD OF INSERT
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1 FROM inserted i
        JOIN training.leave_requests lr
            ON lr.driver_id = i.driver_id
           AND lr.status IN (N'pending', N'approved')
           AND lr.is_deleted = 0
           AND lr.start_date <= i.end_date
           AND lr.end_date   >= i.start_date
    )
    BEGIN
        RAISERROR(N'Tài xế đã có đơn nghỉ phép trong khoảng thời gian này.', 16, 1);
        ROLLBACK;
        RETURN;
    END;

    IF EXISTS (SELECT 1 FROM inserted WHERE end_date < start_date)
    BEGIN
        RAISERROR(N'Ngày kết thúc phải >= ngày bắt đầu.', 16, 1);
        ROLLBACK;
        RETURN;
    END;

    INSERT INTO training.leave_requests
        (driver_id, leave_type, start_date, end_date, reason, status, created_at)
    SELECT driver_id, leave_type, start_date, end_date, reason, status, SYSDATETIME()
    FROM inserted;
END;
GO

-- ── TRG 9: Tự động recalculate net_salary khi payroll_items thay đổi ─────────
CREATE OR ALTER TRIGGER payroll.trg_payroll_items_recalc
ON payroll.payroll_items
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @affected TABLE (payroll_id INT);
    INSERT INTO @affected SELECT DISTINCT payroll_id FROM inserted
    UNION SELECT DISTINCT payroll_id FROM deleted;

    UPDATE payroll.payrolls
    SET
        allowance_total  = ISNULL((SELECT SUM(amount) FROM payroll.payroll_items
                                   WHERE payroll_id = p.id AND item_type = N'allowance'), 0),
        bonus_total      = ISNULL((SELECT SUM(amount) FROM payroll.payroll_items
                                   WHERE payroll_id = p.id AND item_type = N'bonus'), 0),
        penalty_total    = ISNULL((SELECT SUM(amount) FROM payroll.payroll_items
                                   WHERE payroll_id = p.id AND item_type = N'penalty'), 0),
        insurance_amount = ISNULL((SELECT SUM(amount) FROM payroll.payroll_items
                                   WHERE payroll_id = p.id AND item_type = N'insurance'), 0),
        tax_amount       = ISNULL((SELECT SUM(amount) FROM payroll.payroll_items
                                   WHERE payroll_id = p.id AND item_type = N'tax'), 0),
        updated_at       = SYSDATETIME()
    FROM payroll.payrolls p
    WHERE p.id IN (SELECT payroll_id FROM @affected);

    -- Recalculate net sau khi cập nhật tổng từng loại
    UPDATE payroll.payrolls
    SET net_salary = base_salary + overtime_pay + allowance_total + bonus_total
                   - penalty_total - insurance_amount - tax_amount,
        updated_at = SYSDATETIME()
    WHERE id IN (SELECT payroll_id FROM @affected);
END;
GO


-- ==============================================================================
-- BẢNG ARCHIVE DÀI HẠN
-- ==============================================================================

IF OBJECT_ID(N'payroll.attendance_archive', N'U') IS NULL
BEGIN
    CREATE TABLE payroll.attendance_archive (
        id             BIGINT        NOT NULL,
        driver_id      INT           NOT NULL,
        work_date      DATE          NOT NULL,
        status         NVARCHAR(20)  NOT NULL,
        total_hours    DECIMAL(5,2)  NOT NULL,
        overtime_hours DECIMAL(5,2)  NOT NULL,
        trip_count     TINYINT       NOT NULL,
        created_at     DATETIME2     NOT NULL,
        archived_at    DATETIME2     NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT PK_attendance_archive PRIMARY KEY (id)
    );
    CREATE INDEX IDX_att_archive_driver ON payroll.attendance_archive(driver_id, work_date);
END;
GO

IF OBJECT_ID(N'audit.audit_logs_archive', N'U') IS NULL
BEGIN
    CREATE TABLE audit.audit_logs_archive (
        id           BIGINT        NOT NULL,
        user_id      INT           NULL,
        action       NVARCHAR(20)  NOT NULL,
        schema_name  NVARCHAR(50)  NOT NULL,
        table_name   NVARCHAR(100) NOT NULL,
        record_id    NVARCHAR(50)  NULL,
        old_values   NVARCHAR(MAX) NULL,
        new_values   NVARCHAR(MAX) NULL,
        created_at   DATETIME2     NOT NULL,
        archived_at  DATETIME2     NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT PK_audit_archive PRIMARY KEY (id)
    );
    CREATE INDEX IDX_audit_archive_date ON audit.audit_logs_archive(created_at);
END;
GO


-- ==============================================================================
-- PHÂN TÍCH TỔNG HỢP & ROADMAP (dạng comment tài liệu kỹ thuật)
-- ==============================================================================
/*
========================================================
DATABASE SCORECARD: TRƯỚC vs SAU NÂNG CẤP
========================================================
Hạng mục                    | Điểm cũ | Điểm mới | Ghi chú
-----------------------------|---------|----------|------------------------------
Schema tổ chức               |  4/10   |  9/10    | Tách 6 schema rõ ràng
Chuẩn hóa 3NF               |  7/10   |  9/10    | Computed columns hợp lý
Index & Performance          |  5/10   |  9/10    | Covering index, composite
Security & Auth              |  3/10   |  8/10    | RBAC, salt, session tracking
Audit & Logging              |  4/10   |  9/10    | before/after JSON, tách payroll
Business Logic               |  5/10   |  8/10    | 13 SPs, 9 Triggers
Scalability                  |  4/10   |  8/10    | BIGINT keys, archive strategy
Data Integrity               |  6/10   |  9/10    | CHECK, FK, soft delete đầy đủ
Workflow & Automation        |  2/10   |  8/10    | Approval, scheduler, queue
Monitoring                   |  3/10   |  7/10    | system_logs + audit logs
-----------------------------|---------|----------|------------------------------
TỔNG                         |  4.3/10 |  8.4/10  |

========================================================
VẤN ĐỀ CRITICAL ĐÃ XỬ LÝ
========================================================
1. PASSWORD STORAGE: Thêm password_salt riêng, failed_login_count, locked_until
   → Ứng dụng PHẢI dùng bcrypt/Argon2 (không thể làm trong SQL thuần)

2. THIẾU RBAC: Thêm security.permissions + security.role_permissions
   → Linh hoạt assign permission chi tiết theo chức năng

3. KHÔNG CÓ SOFT DELETE: is_deleted + deleted_at trên tất cả bảng quan trọng
   → Trigger cascade soft-delete từ drivers xuống child tables

4. AUDIT THIẾU BEFORE/AFTER: audit.audit_logs với old_values/new_values (JSON)
   → audit.payroll_audit riêng cho payroll

5. KHÔNG CÓ WORKFLOW: workflow.approval_requests thống nhất
   → Áp dụng cho: nghỉ phép, lương, vi phạm, hợp đồng

6. INT KEY CHO BẢNG LỚN: attendance_records, audit_logs → BIGINT

7. UNIQUE CONSTRAINT THIẾU: training_results thêm UQ(driver,course,attempt)
   → driver_evaluations thêm UQ(driver, month, year)

8. NULL VÔ LÝ: leave_requests.start_date/end_date bắt buộc NOT NULL
   → evaluation_month/year có CHECK constraint

9. SALARY > 0: base_salary CHECK từ >= 0 sửa thành > 0

10. COVERING INDEX: INCLUDE clause trên tất cả index thường dùng

========================================================
BUSINESS RULES CÒN CẦN TEAM BỔ SUNG
========================================================
□ Leave quota: Bảng leave_quota (driver_id, year, total_days, used_days)
  → SP ApproveLeave phải kiểm tra quota trước khi duyệt

□ Overtime rules đầy đủ (Luật Lao động VN):
  → Ngày thường x1.5, Ngày nghỉ x2.0, Ngày lễ x3.0
  → Cần bảng overtime_rules thay vì 1 config đơn

□ Thuế TNCN lũy tiến:
  → Hiện tax_amount = 0, cần implement biểu thuế PIT VN 2024
  → Hoặc tích hợp phần mềm kế toán (MISA/Fast)

□ Thâm niên thưởng:
  → >= 1 năm: +3%, >= 3 năm: +5%, >= 5 năm: +8% ...

□ GPS check-in:
  → attendance_records cần latitude/longitude
  → Validate khoảng cách tới điểm tập kết

========================================================
ROADMAP NÂNG CẤP THEO ƯU TIÊN
========================================================

PHASE 1 - CRITICAL (Trước production) [1-2 tuần]
  □ Chạy migration script này lên staging, kiểm tra toàn bộ
  □ Implement bcrypt/Argon2 ở tầng ứng dụng
  □ Thiết lập SQL Server Agent Jobs cho scheduler_jobs
  □ Backup strategy:
      Full backup    : Chủ nhật 01:00 → giữ 4 tuần
      Differential   : Hàng ngày 01:00 → giữ 7 ngày
      Transaction Log: Mỗi 15 phút   → giữ 3 ngày
  □ Enable Transparent Data Encryption (TDE)
  □ Tạo SQL Login riêng cho app (KHÔNG dùng sa):
      CREATE LOGIN AppUser WITH PASSWORD = '...';
      GRANT EXECUTE ON SCHEMA::core    TO AppUser;
      GRANT EXECUTE ON SCHEMA::payroll TO AppUser;
      GRANT EXECUTE ON SCHEMA::training TO AppUser;
      -- KHÔNG GRANT ALTER, DROP, CREATE

PHASE 2 - HIGH (Sprint tiếp) [2-4 tuần]
  □ Tích hợp notification_queue với email/SMS provider
  □ API layer với JWT (Access 15 phút, Refresh 7 ngày)
  □ Dashboard dùng views đã tạo
  □ Row-Level Security: driver chỉ xem data của mình
  □ Unit test cho các SPs quan trọng
  □ Enable Query Store để track performance

PHASE 3 - MEDIUM [1-2 tháng]
  □ Table Partitioning cho attendance_records (theo tháng)
  □ Archive job tự động hàng tháng
  □ Power BI / Reporting warehouse riêng
  □ Redis caching cho system_configs, allowance_types

PHASE 4 - OPTIONAL (Scale > 50k tài xế)
  □ Read replicas cho reporting
  □ CQRS pattern (separate read/write models)
  □ Event Sourcing cho payroll audit
  □ SQL Always On Availability Groups
  □ Geo-redundant backup (Azure / AWS)

========================================================
KIẾN TRÚC PRODUCTION ĐỀ XUẤT
========================================================
  [Web/Mobile] → [API Gateway: Rate Limit + JWT]
       → [Services: Driver | Payroll | Notification]
       → [SQL Server Primary] ←sync→ [Read Replica]
       → [Redis Cache] + [Message Queue: RabbitMQ]

  DATABASE ROLES:
    AppRole_Read    : SELECT trên tất cả views
    AppRole_Write   : EXECUTE SPs trong core/payroll/training
    AppRole_Admin   : EXECUTE SPs trong security/audit
    ReportingRole   : SELECT chỉ trên Views
    → KHÔNG BAO GIỜ dùng sa hoặc db_owner trong production

  RTO < 4 giờ | RPO < 15 phút (= log backup interval)
*/
