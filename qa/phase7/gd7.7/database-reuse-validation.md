# PHASE 7 — GĐ7.7.1A: DATABASE REUSE VALIDATION & SCHEMA JUSTIFICATION
**Status:** Architecture Decision Gate
**Date:** 2026-06-26

---

## 1. Executive Summary
This document provides a technical validation of whether the Notification module can reuse the existing database structure or requires a new schema migration. After an exhaustive audit of `schema.prisma` and the domain models, **it was discovered that `notifications` and `notification_queue` tables already natively exist in the schema**. Therefore, we can fully implement the Notification module with 0 migrations by directly reusing these native tables.

**Final Verdict:** **OPTION A** - Notification có thể tái sử dụng CSDL hiện có. Không cần migration.

---

## 2. Existing Database Inventory
*Key tables extracted from `schema.prisma`:*

| Table | Purpose | Primary Key | Main Columns | Domain Module |
| :--- | :--- | :--- | :--- | :--- |
| `notifications` | Store user-facing alerts | `id` (BigInt) | `user_id`, `title`, `content`, `noti_type`, `is_read` | Training / Core |
| `notification_queue` | Async message delivery | `id` (BigInt) | `user_id`, `channel`, `payload`, `status` | Workflow |
| `approval_requests` | Workflow state machine | `id` (Int) | `request_type`, `requester_id`, `status` | Workflow |
| `audit_logs` | System tracking / compliance | `id` (BigInt) | `user_id`, `action`, `table_name`, `old/new_values` | Audit |
| `system_logs` | General system errors/info | `id` (BigInt) | `action`, `description` | Audit |

---

## 3. Reuse Feasibility Matrix

| Table | Can Reuse? | Advantages | Limitations | Final Verdict |
| :--- | :--- | :--- | :--- | :--- |
| **`notifications`** | **YES** | Perfect domain fit. Has `is_read`, `read_at`, `user_id`, and a dedicated index for Unread Count. | Lacks explicit `reference_type` and `reference_id` columns. | **SELECTED (Primary)** |
| **`notification_queue`** | **YES** | Built-in async retry logic. Has `channel` (email/sms/in_app) & `status`. | Not for direct UI rendering. | **SELECTED (Background)** |
| `approval_requests` | NO | None for notifications. | Mixing states. Lacks `is_read`. Violates DDD. | REJECTED |
| `audit_logs` | NO | None for notifications. | Immutable log structure. Cannot mark as read. | REJECTED |

---

## 4. Gap Analysis (For `notifications` table)
While the `notifications` table is a perfect match, there is one minor gap:
- **Gap:** Missing explicit `reference_id` and `reference_type` columns to help the Frontend create clickable routing links (e.g., click to go to Leave Request #5).
- **Resolution (Zero-Migration Workaround):** The `content` column is defined as `String? @db.NVarChar(Max)`. We will store stringified JSON in the `content` field. 
  *Example:* `{"message": "Your leave is approved", "link": "/leave-requests/5"}`. 
  The frontend will safely parse this JSON to extract both the message and the actionable URL, completely bypassing the need for a schema change.

---

## 5. Domain Driven Design (DDD) Review
- **`notifications` Table:** Belongs purely to the User Communication / Notification Domain. Reusing it preserves domain boundaries perfectly.
- **`approval_requests` Table:** Belongs to the Workflow Domain. Injecting UI notification states (`is_read`) into a workflow state machine is an anti-pattern.
- **Conclusion:** Reusing the existing `notifications` table respects bounded contexts.

---

## 6. Scalability Review
Reusing the `notifications` + `notification_queue` tables natively supports massive horizontal scaling:
- **Email/Firebase Push:** The `notification_queue` table has `channel` and `payload`. A future cronjob or Redis worker can simply query `status = 'pending'` and dispatch emails without touching the UI logic.
- **WebSocket:** Emitting an event via Socket.io immediately after inserting into the `notifications` table is fully supported.
- **Cleanup:** `notifications` already has an `expires_at` column, making batch-deletion of old notifications trivial for DB optimization.

---

## 7. Performance Review
- **Query Unread Count:** The schema already contains `@@index([user_id, is_read, created_at], map: "IDX_noti_user_unread")`. Querying `SELECT count(*) WHERE user_id = X AND is_read = false` will be lightning fast (O(log N)).
- **Query Latest:** Indexed heavily on `created_at`.
- **Conclusion:** Performance is heavily optimized out-of-the-box. A dedicated table migration would literally just recreate this exact index.

---

## 8. Migration Impact Assessment
- **Prisma Schema Changes:** 0
- **Migration Scope:** 0
- **Existing Module Impact:** LOW
- **Regression Risk:** LOW (Since no DB structures change, existing modules remain safe).
- **Deployment Risk:** LOW (No downtime for `prisma migrate deploy`).

---

## 9. Decision Matrix
| Criteria | Option A: Reuse `notifications` | Option B: Migrate New Table |
| :--- | :--- | :--- |
| **Maintainability** | High (0 migrations) | Low (Creates redundant schema) |
| **Performance** | High (Pre-indexed) | High |
| **Domain Separation** | High (Perfect fit) | High |
| **Future Expansion** | High (Queue table exists) | High |
| **Complexity** | Low (Use JSON in `content`) | Medium (Requires DB outage) |
| **Regression Risk** | 0% | Moderate |

---

## 10. Final Architecture Decision

**OPTION A: Notification có thể tái sử dụng CSDL hiện có. Không cần migration.**

**Giải thích chi tiết:**
Thông qua phân tích kỹ thuật chuyên sâu file `schema.prisma`, hệ thống đã được thiết kế sẵn bảng `notifications` (chứa đầy đủ các cột thiết yếu như `user_id`, `is_read`, `read_at`, `noti_type`) kèm theo index siêu tốc `IDX_noti_user_unread`. Bên cạnh đó là bảng `notification_queue` phục vụ xử lý bất đồng bộ.
Vì vậy, việc tạo bảng mới là hoàn toàn dư thừa, gây rác database và vi phạm nguyên tắc DRY. Chúng ta sẽ sử dụng trực tiếp bảng `notifications`. Sự thiếu hụt nhỏ về cột `reference_id` sẽ được giải quyết triệt để bằng cách lưu trữ JSON payload vào cột `content` (NVarChar Max), đảm bảo 100% Zero-Migration.

*(Tài liệu này xác nhận Không có bất kỳ lệnh `prisma migrate` nào được phép chạy trong GĐ7.7).*
