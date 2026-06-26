# PHASE 7 — GĐ7.7.1: NOTIFICATION ARCHITECTURE & EVENT DESIGN
**Module:** System Notifications
**Status:** Architecture Review

---

## 1. Executive Summary
This document outlines the final architecture for the **Notification Module** (GĐ 7.7). After a comprehensive read-only audit of the existing `backend-node`, `frontend`, and `schema.prisma`, it is confirmed that **no notification system currently exists**. 
The proposed architecture introduces a scalable, unified Notification table that integrates seamlessly with all existing domains (Leave, Payroll, Violations, Schedule, Training, Profile Update). 

---

## 2. Current System Audit
- **Files Read:** Scanned entire `frontend/src`, `backend-node/src`, and `schema.prisma`.
- **Findings:** Zero instances of `notifications`, `inbox`, `messages`, or `announcements` logic were found.
- **Conclusion:** We are building this module from scratch. There is no legacy debt to migrate.

---

## 3. Database Audit & Architecture Proposal
**Options Evaluated:**
- **Option A:** Create a dedicated `notifications` table. (PRO: Clean, decoupled, scalable. CON: Requires 1 migration).
- **Option B:** Reuse `approval_requests`. (PRO: 0 migrations. CON: Conceptually wrong, limits scalability, mixes system logs with user alerts).
- **Option C:** Reuse `audit_logs`. (PRO: 0 migrations. CON: Audit logs are for compliance, not for user state tracking like `is_read`).

**Final Decision:** **Option A (Dedicated Table)**
*Reasoning:* Notifications are a core cross-cutting concern. A dedicated table provides the cleanest implementation, allows indexing on `recipient_id` and `is_read`, and sets the foundation for future features like Websockets or Push Notifications.

---

## 4. Notification Model Proposal
```prisma
model notifications {
  id              Int       @id @default(autoincrement())
  recipient_id    Int       // FK to users.id
  title           String    @db.VarChar(255)
  message         String    @db.Text
  type            String    @db.VarChar(50) 
  reference_type  String?   @db.VarChar(50) // e.g. 'leave_requests'
  reference_id    Int?      
  is_read         Boolean   @default(false)
  read_at         DateTime? @db.Timestamptz(6)
  created_at      DateTime  @default(now()) @db.Timestamptz(6)
  updated_at      DateTime  @updatedAt @db.Timestamptz(6)

  recipient       users     @relation(fields: [recipient_id], references: [id])
  
  @@index([recipient_id, is_read])
}
```

---

## 5. Event Sources & Type Catalog
The Notification service will listen to events from the following completed modules:

| Module | Events -> Notification Type | Triggers To |
| :--- | :--- | :--- |
| **Leave** | `LEAVE_APPROVED`, `LEAVE_REJECTED` | Requester (Driver) |
| **Payroll** | `PAYSLIP_CREATED` | Owner (Driver) |
| **Violation** | `VIOLATION_CREATED` | Violator (Driver) |
| **Appeal** | `APPEAL_APPROVED`, `APPEAL_REJECTED` | Appellant (Driver) |
| **Schedule** | `SCHEDULE_ASSIGNED`, `SCHEDULE_UPDATED`, `SCHEDULE_CANCELLED` | Assignee (Driver) |
| **Training** | `TRAINING_ASSIGNED` | Trainee (Driver) |
| **Evaluation** | `EVALUATION_CREATED` | Driver |
| **Profile Update** | `PROFILE_UPDATE_APPROVED`, `PROFILE_UPDATE_REJECTED` | Requester (Driver) |

*Extensibility:* The `type` enum-like string allows infinite horizontal scaling for future modules.

---

## 6. Delivery Strategy
**Options Evaluated:**
- **A. Database Polling (REST):** Frontend polls `GET /unread-count` every X seconds.
- **B. Realtime WebSocket (Socket.io):** Backend emits events directly to active users.
- **C. Firebase Cloud Messaging (FCM):** High overhead, best for Mobile apps.

**Recommendation:** **Option A as Core + Option B as Enhancement**
For the scope of this project, implementing a solid REST Foundation (Option A) is mandatory. If time permits, adding Socket.io (Option B) will drastically improve the "Wow factor" for the final thesis presentation without breaking the REST fallback.

---

## 7. RBAC (Role-Based Access Control)
- **Recipients (All Users):** Every user (Driver, Admin, HR, Manager, Accountant) can receive notifications.
- **Creators (System):** Notifications are generated programmatically by the Backend via Interceptors, Subscribers, or Services when business actions occur.
- **Readers (Self-only):** Users can strictly only read and manage notifications where `recipient_id == req.user.id`.

---

## 8. API Design Proposal
RESTful architecture mapped to the `me` scope:
- `GET /api/me/notifications` (List with pagination `?skip=0&limit=20`)
- `GET /api/me/notifications/unread-count` (Badge counter)
- `POST /api/me/notifications/:id/read` (Mark specific as read)
- `POST /api/me/notifications/read-all` (Mark all as read)

---

## 9. Frontend Strategy
- **Header Bell Icon:** A globally available bell icon in `MainLayout.jsx` displaying the `unread-count` badge.
- **Notification Dropdown/Drawer:** Clicking the bell opens a scrollable list of recent notifications.
- **Actionable Links:** Clicking a notification marks it as read and redirects the user using `reference_type` and `reference_id` (e.g., `/leave-requests/1`).
- **State Management:** Use a React Context or simple custom hook (`useNotifications`) to share the unread count globally across components.

---

## 10. Security Review
- **IDOR (Insecure Direct Object Reference):** High Risk. Must enforce strict `WHERE recipient_id = req.user.id` on all endpoints.
- **Mass Assignment:** Zero external input allowed. Notification payloads are generated internally.
- **Notification Spoofing:** Impossible, as there is no public `POST /api/notifications` endpoint exposed to the internet.

---

## 11. Scalability Architecture
Current design uses Postgres DB. In the future:
1. **Message Broker:** If traffic spikes, event triggers can be pushed to RabbitMQ/Kafka.
2. **Push Notifications:** The Notification Service can easily implement the Strategy Pattern to fan-out alerts to Email, SMS, or Firebase (Mobile App) based on user preferences.

---

## 12. Implementation Roadmap
1. **GĐ7.7.2:** Backend Implementation (Prisma schema + Migration + Module + Services + APIs).
2. **GĐ7.7.3:** Event Integration (Inject NotificationService into Leave, Payroll, Violations, etc.).
3. **GĐ7.7.4:** Frontend Implementation (Bell Icon, Dropdown, Context, i18n).
4. **GĐ7.7.5:** Final QA & Regression.
