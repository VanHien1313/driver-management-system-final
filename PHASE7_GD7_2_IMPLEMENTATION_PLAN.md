# Phase 7 GĐ7.2 Implementation Plan

Scope: Leave edit/cancel and personal payroll detail/PDF for Driver Portal  
Mode: Analysis and implementation planning only  
Baseline: `PHASE7_REQUIREMENT_DB_AUDIT.md`  
Status: GO with no mandatory database schema change

This file is a planning artifact. It does not introduce backend code, frontend code, migration SQL, Prisma schema changes, seed data, mutation execution, or commits.

## Current Source Findings

### Existing Driver Self-Service Backend

Current MeModule endpoints:

- `GET /api/me/profile`
- `GET /api/me/attendance`
- `GET /api/me/payrolls`
- `GET /api/me/leave-requests`
- `POST /api/me/leave-requests`
- `GET /api/me/training-results`
- `GET /api/me/violations`

All current `/api/me/*` endpoints use `JwtAuthGuard` and do not use global `@Permissions()`.

Ownership is resolved in `MeService.resolveCurrentDriver(userId)`:

- Queries `core.drivers` through Prisma model `drivers`.
- Filters `user_id = req.user.id`.
- Filters `is_deleted = false`.
- Takes at most two rows to detect conflicts.
- Throws `DRIVER_PROFILE_NOT_FOUND` when no active linked driver exists.
- Throws `DRIVER_PROFILE_LINK_CONFLICT` when more than one active driver links to the same user.

Current `/api/me/payrolls` filters:

- `driver_id = resolvedDriver.id`
- `is_deleted = false`
- `status IN ('approved', 'paid')`

Current `/api/me/leave-requests` filters:

- `driver_id = resolvedDriver.id`
- `is_deleted = false`
- Optional `status`
- Optional `leave_type`

Current self-service leave create:

- DTO contains only `leave_type`, `start_date`, `end_date`, `reason`.
- Does not accept `driver_id`.
- Forces `driver_id = resolvedDriver.id`.
- Forces `status = pending`.
- Uses raw insert because `leave_days` is computed by SQL Server.
- Checks overlap before insert.
- Relies on DB trigger `training.trg_leave_no_overlap` as a second protection layer.

### Global Validation / Error Conventions

Global `ValidationPipe` is configured with:

- `whitelist: true`
- `transform: true`
- custom `VALIDATION_ERROR` response through `buildErrorResponse`

Business errors typically use:

```json
{
  "code": "ERROR_CODE",
  "message": "Readable error message"
}
```

The frontend already prefers `code` mapping through `frontend/src/utils/errorMessages.js`.

### Existing Global Leave API

Global controller:

- `GET /api/leave-requests`
- `GET /api/leave-requests/:id`
- `POST /api/leave-requests`
- `PUT /api/leave-requests/:id`
- `DELETE /api/leave-requests/:id`
- `POST /api/leave-requests/:id/approve`
- `POST /api/leave-requests/:id/reject`

Global permissions:

- Read requires `leave.view`.
- Create/update/delete require `leave.manage`.
- Approve/reject requires `leave.approve`.

Global `UpdateLeaveRequestDto` includes fields that must not be available in self-service:

- `driver_id`
- `status`

Global service rules:

- Update allowed only when current status is `pending`.
- Delete allowed only when current status is `pending`.
- Delete is soft delete: `is_deleted = true`, `deleted_at = now`, `updated_at = now`.
- Update validates leave type, status, and date range.

Global update should not be reused directly for Driver Portal because it can accept `driver_id` and `status`.

### Leave Table / Trigger / Procedure

Table: `training.leave_requests`

Important fields:

- `id`
- `driver_id`
- `leave_type`
- `start_date`
- `end_date`
- `leave_days` computed as `DATEDIFF(DAY, start_date, end_date) + 1`
- `reason`
- `status`
- `approved_by`
- `approved_at`
- `rejected_reason`
- `is_deleted`
- `deleted_at`
- `created_at`
- `updated_at`

Status values:

- `pending`
- `approved`
- `rejected`
- `cancelled`

Leave type values:

- `annual`
- `sick`
- `personal`
- `maternity`
- `unpaid`

Trigger: `training.trg_leave_no_overlap`

- `INSTEAD OF INSERT`
- Blocks overlap against existing `pending` or `approved` leave requests for the same driver.
- Blocks `end_date < start_date`.
- Does not protect update operations directly.

Procedure: `training.usp_ApproveLeaveRequest`

- Requires target leave to be `pending`.
- On approve, checks overlap with other already approved requests.
- Updates status to `approved` or `rejected`.
- Writes notification and audit logs.

### Existing Global Payroll API

Global controller:

- `GET /api/payrolls`
- `GET /api/payrolls/:id`
- `GET /api/payrolls/:id/items`
- `GET /api/payrolls/:id/audit`
- `POST /api/payroll/periods/:period_id/generate`
- `POST /api/payrolls/:id/approve`
- `POST /api/payrolls/:id/reject`
- `POST /api/payrolls/:id/mark-paid`

Global permissions:

- Detail/list/items/audit require `payroll.view`.
- Workflow actions require `payroll.calculate`, `payroll.approve`, or `payroll.pay`.

Global `PayrollResponseDto` includes fields not suitable for driver self-service:

- `driver_id`
- `approved_by`
- `created_by`
- `updated_by`
- audit-related fields through separate audit endpoint

Global `PayrollItemResponseDto` includes:

- `payroll_id`
- `allowance_type_id`
- `item_type`
- `description`
- `amount`
- `is_deduction`
- `created_at`

For self-service, payroll details should be selected and mapped separately with minimal fields.

### Payroll Tables

Tables:

- `payroll.periods`
- `payroll.payrolls`
- `payroll.payroll_items`
- `audit.payroll_audit`

Important `payroll.payrolls` fields:

- `id`
- `driver_id`
- `period_id`
- `base_salary`
- `trip_count`
- `overtime_pay`
- `allowance_total`
- `bonus_total`
- `penalty_total`
- `insurance_amount`
- `tax_amount`
- `gross_salary`
- `net_salary`
- `status`
- `approved_by`
- `approved_at`
- `paid_at`
- `is_deleted`
- audit timestamps/users

Published self-service payroll status:

- `approved`
- `paid`

Draft, pending, and rejected records must remain hidden from Driver Portal.

### PDF Export Infrastructure

Existing report PDF export uses:

- `pdfkit`
- `ReportsPdfExportService`
- `PDFDocument`
- PDF response helpers in `ReportsController`

Font strategy:

1. Try `assets/fonts/NotoSans-Regular.ttf` and `assets/fonts/NotoSans-Bold.ttf`.
2. Try Windows Arial fonts.
3. Fallback to Helvetica.

The current implementation is report-table oriented. Personal payslip should reuse PDFKit/font/header patterns, but should not reuse global report export authorization or report query paths.

Current report PDF response headers:

- `Content-Type: application/pdf`
- `Content-Disposition: attachment; filename="..."`

### Existing Driver Portal Frontend

Frontend files:

- `frontend/src/pages/DriverPortalPage.jsx`
- `frontend/src/api/meApi.js`
- shared UI primitives
- i18n translations
- `errorMessages.js`
- `formatters.js`
- `displayLabels.js`

Current Driver Portal behavior:

- Lazy-loads tab data.
- Uses `API_BY_TAB` mapping.
- Leave modal currently only creates a new leave request.
- Leave create payload contains only `leave_type`, `start_date`, `end_date`, `reason`.
- Payroll tab currently shows list data only.
- No payroll detail modal.
- No payslip download action.

## Backend Endpoint Design

### 1. Update My Leave Request

Endpoint:

```http
PUT /api/me/leave-requests/:id
```

Guard:

- `JwtAuthGuard`
- No `@Permissions()`

Path params:

- `id`: positive integer

Request body:

```json
{
  "leave_type": "annual",
  "start_date": "YYYY-MM-DD",
  "end_date": "YYYY-MM-DD",
  "reason": "optional text"
}
```

Allowed update fields:

- `leave_type`
- `start_date`
- `end_date`
- `reason`

Forbidden/untrusted fields:

- `driver_id`
- `status`
- `approved_by`
- `approved_at`
- `approval_date`
- `reject_reason`
- `rejected_reason`
- `leave_days`
- `created_by`
- `updated_by`
- `is_deleted`
- all audit fields

Service algorithm:

1. Resolve current driver from JWT.
2. Parse and validate `id`.
3. Find leave by:
   - `id`
   - `driver_id = currentDriver.id`
   - `is_deleted = false`
4. If not found, return `404 MY_LEAVE_REQUEST_NOT_FOUND`.
5. If status is not `pending`, return `409 MY_LEAVE_REQUEST_NOT_PENDING`.
6. Build effective values from existing record + DTO.
7. Validate leave type and date range.
8. Check overlap with same driver:
   - status in `pending`, `approved`
   - `is_deleted = false`
   - `id != current leave id`
   - `start_date <= newEnd`
   - `end_date >= newStart`
9. If overlap exists, return `409 LEAVE_DATE_OVERLAP`.
10. Update only allowed fields plus `updated_at`.
11. Query the updated row using a safe `select`.
12. Return safe leave response.

Current record exclusion is required because the DB trigger only guards insert and a naive overlap check would match the record being updated.

Recommended response:

```json
{
  "id": 123,
  "leave_type": "annual",
  "start_date": "YYYY-MM-DD",
  "end_date": "YYYY-MM-DD",
  "leave_days": 2,
  "reason": "text",
  "status": "pending",
  "approved_at": null,
  "rejected_reason": null,
  "created_at": "..."
}
```

Do not return `driver_id` unless future frontend needs it. Current self-service list does not need it.

Recommended error codes:

- `MY_LEAVE_REQUEST_NOT_FOUND`
- `MY_LEAVE_REQUEST_NOT_PENDING`
- `INVALID_SELF_SERVICE_QUERY`
- `LEAVE_DATE_OVERLAP`
- `UPDATE_MY_LEAVE_REQUEST_FAILED`

Status recommendation:

- Missing record, other driver's record, or deleted record should all return `404 MY_LEAVE_REQUEST_NOT_FOUND` to reduce enumeration.
- Non-pending own record should return `409 MY_LEAVE_REQUEST_NOT_PENDING`.

### 2. Cancel My Leave Request

Endpoint:

```http
DELETE /api/me/leave-requests/:id
```

Guard:

- `JwtAuthGuard`
- No `@Permissions()`

Service algorithm:

1. Resolve current driver from JWT.
2. Find leave by:
   - `id`
   - `driver_id = currentDriver.id`
   - `is_deleted = false`
3. If not found, return `404 MY_LEAVE_REQUEST_NOT_FOUND`.
4. If status is not `pending`, return `409 MY_LEAVE_REQUEST_NOT_PENDING`.
5. Cancel the request.

Cancel implementation options:

| Option | Behavior | Pros | Cons |
| --- | --- | --- | --- |
| Soft delete | Set `is_deleted = true`, `deleted_at`, `updated_at`; return 204 | Matches existing global delete | User cannot see cancelled history in self-service list |
| Status cancel | Set `status = cancelled`, `updated_at`; return safe row | More transparent; status enum already supports `cancelled` | Differs from current global delete behavior |

Recommendation:

- For minimum risk in GĐ7.2, reuse current soft-delete semantics and return `204`.
- If product wants cancelled leave history visible to the driver, use `status = cancelled` instead, but document the behavior change.

Recommended error codes:

- `MY_LEAVE_REQUEST_NOT_FOUND`
- `MY_LEAVE_REQUEST_NOT_PENDING`
- `DELETE_MY_LEAVE_REQUEST_FAILED`

### 3. Get My Payroll Detail

Endpoint:

```http
GET /api/me/payrolls/:id
```

Guard:

- `JwtAuthGuard`
- No `@Permissions()`

Service algorithm:

1. Resolve current driver from JWT.
2. Find payroll by:
   - `id`
   - `driver_id = currentDriver.id`
   - `is_deleted = false`
3. If not found, return `404 MY_PAYROLL_NOT_FOUND`.
4. If status is not `approved` or `paid`, return either:
   - `404 MY_PAYROLL_NOT_FOUND` to avoid publication-state enumeration, or
   - `403/409 MY_PAYROLL_NOT_PUBLISHED` if a clearer UX is preferred.
5. Select period fields.
6. Select safe payroll fields.
7. Select items for that payroll.
8. Map Decimal/Date values to JSON-safe output.

Recommendation:

- Use a generic `404 MY_PAYROLL_NOT_FOUND` for missing, other driver, and unpublished payrolls.
- Logically this also satisfies `MY_PAYROLL_NOT_PUBLISHED` without revealing that a hidden payroll exists.
- If frontend needs a specific message for own unpublished payroll later, add a controlled code only after product approves the enumeration tradeoff.

Recommended response:

```json
{
  "id": 10,
  "period": {
    "id": 5,
    "year": 2027,
    "month": 5,
    "period_name": "05/2027",
    "start_date": "2027-05-01",
    "end_date": "2027-05-31"
  },
  "status": "paid",
  "base_salary": 8000000,
  "trip_count": 10,
  "overtime_pay": 0,
  "allowance_total": 0,
  "bonus_total": 0,
  "penalty_total": 0,
  "insurance_amount": 840000,
  "tax_amount": 0,
  "gross_salary": 8000000,
  "net_salary": 7160000,
  "paid_at": "2027-06-01T00:00:00.000Z",
  "items": [
    {
      "id": 1,
      "item_type": "allowance",
      "description": "Allowance",
      "amount": 100000,
      "is_deduction": false
    }
  ]
}
```

Do not return:

- `driver_id`
- `approved_by`
- `created_by`
- `updated_by`
- `approved_at` unless product explicitly wants publication timestamp
- payroll audit IDs/history
- draft calculation metadata

Recommended error codes:

- `MY_PAYROLL_NOT_FOUND`
- `MY_PAYROLL_NOT_PUBLISHED` if not using the generic 404 policy
- `GET_MY_PAYROLL_FAILED`

### 4. Download My Payslip PDF

Endpoint:

```http
GET /api/me/payrolls/:id/payslip.pdf
```

Guard:

- `JwtAuthGuard`
- No `@Permissions()`
- No `report.export`

Service/controller algorithm:

1. Resolve current driver.
2. Query payroll by current driver and ID.
3. Enforce `status IN ('approved', 'paid')`.
4. Query items and period.
5. Only after ownership and publication checks pass, generate PDF.
6. Send PDF response.

Recommended filename:

```text
payslip-YYYY-MM.pdf
```

Recommended headers:

- `Content-Type: application/pdf`
- `Content-Disposition: attachment; filename="payslip-YYYY-MM.pdf"`

PDF content layout:

- Title: Payslip.
- Driver name/code can be included because it is the current driver's own record.
- Period month/year.
- Status.
- Gross salary.
- Overtime pay.
- Allowance total.
- Bonus total.
- Penalty total.
- Insurance amount.
- Tax amount.
- Net salary.
- Paid at.
- Itemized earnings/deductions table if items exist.

PDF strategy:

- Reuse PDFKit and font configuration pattern from `ReportsPdfExportService`.
- Do not call global report export endpoints.
- Prefer a small dedicated `MePayslipPdfService` or private helper in `MeService` only if scope remains manageable.
- Keep font caveat explicit: NotoSans/Arial should be available for stable Vietnamese output; otherwise fallback Helvetica may not render Vietnamese correctly.

Recommended error codes:

- `MY_PAYROLL_NOT_FOUND`
- `GET_MY_PAYSLIP_FAILED`
- Optional: `MY_PAYROLL_NOT_PUBLISHED`

## DTO Design

Recommended new backend DTOs:

### `update-my-leave-request.dto.ts`

Fields:

- `leave_type?: string`
- `start_date?: string`
- `end_date?: string`
- `reason?: string | null`

Validators:

- `@IsOptional()`
- `@IsString()`
- `@IsIn(['annual', 'sick', 'personal', 'maternity', 'unpaid'])`
- `@IsDateString()`

No `driver_id`.
No `status`.
No approval/audit fields.

### `my-payroll-detail-response.dto.ts`

Optional but useful for Swagger/type clarity.

Fields:

- payroll summary fields
- nested `period`
- nested `items`

### `my-payroll-item-response.dto.ts`

Fields:

- `id`
- `item_type`
- `description`
- `amount`
- `is_deduction`

Do not include `payroll_id` unless frontend needs it.

## Ownership Strategy

All endpoints must reuse the same ownership strategy:

1. JWT authenticates user.
2. `MeService.resolveCurrentDriver(userId)` resolves driver.
3. Query target row with `driver_id = resolvedDriver.id`.
4. Return the same not-found error for missing/deleted/other-driver records when possible.
5. Never accept `driver_id` from query/body.
6. Use minimal `select` projection.
7. Convert Decimal, BigInt, and Date values to JSON-safe values.

## SQL / Query Strategy

### Leave Update

Use Prisma `findFirst` and `update`:

- `findFirst({ where: { id, driver_id, is_deleted: false } })`
- overlap `findFirst` with `id: { not: id }`
- `update({ where: { id }, data: allowedFields })`

Use transaction if the implementation wants to keep overlap check and update atomic. This is recommended because trigger protection does not cover updates.

### Leave Cancel

Minimum-risk option:

- `update({ where: { id }, data: { is_deleted: true, deleted_at: new Date(), updated_at: new Date() } })`
- return 204.

Alternative:

- `update status = 'cancelled'`
- return safe row.

### Payroll Detail

Use Prisma `findFirst`:

- where `id`, `driver_id`, `is_deleted: false`, `status: { in: ['approved', 'paid'] }`
- include/select `periods`
- separately query `payroll_items`

### Payslip PDF

Do not load by ID first without driver scope. Query only with ownership scope before PDF generation.

## Frontend Scope

### API Client

Extend `frontend/src/api/meApi.js`:

- `updateMyLeaveRequest(id, data) => api.put('/me/leave-requests/${id}', data)`
- `cancelMyLeaveRequest(id) => api.delete('/me/leave-requests/${id}')`
- `getMyPayrollDetail(id) => api.get('/me/payrolls/${id}')`
- `downloadMyPayslip(id) => api.get('/me/payrolls/${id}/payslip.pdf', { responseType: 'blob' })`

No API should send `driver_id`.

### Driver Portal Leave Tab

Add row actions:

- Edit: visible only when `row.status === 'pending'`.
- Cancel: visible only when `row.status === 'pending'`.

UI behavior:

- Reuse the existing create leave modal as a create/edit modal, or create a separate edit mode state.
- Keep payload to `leave_type`, `start_date`, `end_date`, `reason`.
- Confirm before cancel.
- Reload the leave tab after update/delete.
- Preserve lazy-load tab behavior.
- Preserve filters and pagination where possible.

Expected friendly errors:

- `LEAVE_DATE_OVERLAP`: existing friendly message.
- `MY_LEAVE_REQUEST_NOT_PENDING`: pending-only message.
- `MY_LEAVE_REQUEST_NOT_FOUND`: not found or already unavailable.

### Driver Portal Payroll Tab

Add row actions:

- View Details.
- Download Payslip PDF.

UI options:

- Recommended: detail modal using existing `ModalShell`, `Card`, `TableShell`, `Button`.
- Alternative: expanded row; less ideal for mobile.

PDF download:

- Use blob response.
- If blob is JSON error, parse it like Reports export parsing.
- Create object URL and trigger download with filename from `Content-Disposition` when present, otherwise fallback to `payslip-YYYY-MM.pdf`.
- Keep loading state per payroll ID/action.

Security reminder:

- Frontend action visibility is convenience only. Backend remains authoritative.

## i18n Keys To Add Later

Do not add translations during this audit. Proposed keys:

```text
driverPortal.leaveActions.edit
driverPortal.leaveActions.cancel
driverPortal.leaveActions.update
driverPortal.leaveActions.updating
driverPortal.leaveActions.confirmCancel
driverPortal.success.leaveUpdated
driverPortal.success.leaveCancelled
driverPortal.errors.leaveNotPending
driverPortal.errors.leaveNotFound
driverPortal.payrollDetail.title
driverPortal.payrollDetail.viewDetails
driverPortal.payrollDetail.downloadPayslip
driverPortal.payrollDetail.loading
driverPortal.payrollDetail.downloadFailed
driverPortal.payrollDetail.items
driverPortal.payrollDetail.noItems
driverPortal.payrollDetail.fields.baseSalary
driverPortal.payrollDetail.fields.overtimePay
driverPortal.payrollDetail.fields.allowanceTotal
driverPortal.payrollDetail.fields.bonusTotal
driverPortal.payrollDetail.fields.penaltyTotal
driverPortal.payrollDetail.fields.insuranceAmount
driverPortal.payrollDetail.fields.taxAmount
driverPortal.payrollDetail.fields.grossSalary
driverPortal.payrollDetail.fields.netSalary
driverPortal.payrollDetail.fields.paidAt
driverPortal.payrollDetail.columns.itemType
driverPortal.payrollDetail.columns.description
driverPortal.payrollDetail.columns.amount
driverPortal.payrollDetail.columns.deduction
errors.myLeaveRequestNotFound
errors.myLeaveRequestNotPending
errors.myPayrollNotFound
errors.myPayrollNotPublished
errors.getMyPayslipFailed
```

Update `errorMessages.js` mapping when implementation adds error codes.

## Security Threat Review

### Leave Update

| Threat | Mitigation |
| --- | --- |
| IDOR | Query by `id`, `driver_id = resolvedDriver.id`, `is_deleted = false`. |
| Ownership bypass | Do not accept `driver_id`; resolve from JWT only. |
| Mass assignment | DTO excludes `driver_id`, `status`, approval, and audit fields; service updates allowed fields only. |
| Status tampering | Server does not accept status; only pending records can be updated. |
| Race condition | Use transaction for overlap pre-check and update. |
| Overlap race | Pre-check excluding current ID; consider DB-level update trigger later if race becomes critical. |
| Record enumeration | Return `MY_LEAVE_REQUEST_NOT_FOUND` for missing/other-driver/deleted rows. |
| Data leakage | Return safe mapped leave row only. |
| Stale UI state | Backend returns `MY_LEAVE_REQUEST_NOT_PENDING` if record was approved/rejected after UI loaded. |
| Repeat requests | Non-pending or deleted state blocks repeated update. |

### Leave Cancel

| Threat | Mitigation |
| --- | --- |
| IDOR | Same ownership query as update. |
| Ownership bypass | No `driver_id` in request. |
| Status tampering | Server controls cancellation/deletion. |
| Approval bypass | Approved/rejected records cannot be cancelled by driver. |
| Record enumeration | Use generic not-found for missing/other-driver/deleted. |
| Repeat cancellation | Deleted/non-pending record returns not found or pending-only conflict. |
| Data leakage | 204 or safe row only; no audit fields. |

### Payroll Detail

| Threat | Mitigation |
| --- | --- |
| IDOR | Query payroll by `id`, resolved driver ID, `is_deleted = false`. |
| Unpublished payroll leakage | Require `status IN ('approved', 'paid')`. |
| Record enumeration | Prefer generic `MY_PAYROLL_NOT_FOUND` for missing/other-driver/unpublished. |
| Data leakage | Exclude audit fields, approver IDs, created/updated user IDs. |
| Mass assignment | Read-only endpoint. |

### Payslip PDF

| Threat | Mitigation |
| --- | --- |
| IDOR | Ownership and status check before PDF generation. |
| PDF authorization | JWT required; no global report permission. |
| Data leakage | Render only safe payroll fields/items. |
| Enumeration | Generic not-found policy. |
| Expensive generation | Generate one personal PDF only after query passes. |
| Blob error handling | Frontend parses JSON errors from Blob. |

## Test Plan

### Backend Leave Tests

- Driver updates own pending leave: 200, fields updated.
- Driver updates own approved leave: 409 `MY_LEAVE_REQUEST_NOT_PENDING`.
- Driver updates own rejected leave: 409 `MY_LEAVE_REQUEST_NOT_PENDING`.
- Driver updates other driver's leave: 404 `MY_LEAVE_REQUEST_NOT_FOUND`.
- Body contains `driver_id`: ignored/stripped, no ownership change.
- Body contains `status`: ignored/stripped or validation stripped, no status change.
- Update overlaps another pending/approved leave: 409 `LEAVE_DATE_OVERLAP`.
- Update with same original date range: no self-overlap false positive.
- Invalid date range: `INVALID_SELF_SERVICE_QUERY` or validation error.
- No token: 401.

### Backend Leave Cancel Tests

- Driver cancels own pending leave: 204 or safe cancelled response.
- Driver cancels approved leave: 409 `MY_LEAVE_REQUEST_NOT_PENDING`.
- Driver cancels rejected leave: 409 `MY_LEAVE_REQUEST_NOT_PENDING`.
- Driver cancels other driver's leave: 404.
- Driver cancels already deleted leave: 404.
- No token: 401.

### Backend Payroll Tests

- Detail approved payroll: 200.
- Detail paid payroll: 200.
- Detail draft/pending/rejected payroll: 404 or `MY_PAYROLL_NOT_PUBLISHED` depending chosen policy.
- Detail other driver's payroll: 404.
- Unknown ID: 404.
- PDF approved payroll: 200, `Content-Type: application/pdf`.
- PDF paid payroll: 200, `Content-Disposition` filename `payslip-YYYY-MM.pdf`.
- PDF unauthorized/no token: 401.
- PDF other driver/unpublished: 404.

### Frontend Tests

- Pending leave rows show Edit and Cancel.
- Non-pending leave rows show no Edit/Cancel.
- Edit leave modal pre-fills selected row.
- Update success reloads Leave tab.
- Cancel confirmation works and reloads Leave tab.
- Overlap error displays friendly message.
- Pending-only error displays friendly message.
- Payroll rows show View Details and Download Payslip.
- Payroll detail modal loads and formats VND/date values.
- PDF download succeeds.
- PDF JSON error displays friendly error.
- EN/VI labels render.
- Mobile layout remains usable.

## File-By-File Change List For Later Coding Phase

Backend:

- `backend-node/src/me/me.controller.ts`
  - Add `PUT /leave-requests/:id`.
  - Add `DELETE /leave-requests/:id`.
  - Add `GET /payrolls/:id`.
  - Add `GET /payrolls/:id/payslip.pdf`.

- `backend-node/src/me/me.service.ts`
  - Add `updateMyLeaveRequest`.
  - Add `cancelMyLeaveRequest`.
  - Add `getMyPayrollDetail`.
  - Add payslip PDF generation or delegate to a new service.
  - Add safe mappers and private helpers.

- `backend-node/src/me/dto/update-my-leave-request.dto.ts`
  - New DTO.

- `backend-node/src/me/dto/my-payroll-detail-response.dto.ts`
  - Optional response DTO.

- `backend-node/src/me/dto/my-payroll-item-response.dto.ts`
  - Optional response DTO.

- Optional `backend-node/src/me/me-payslip-pdf.service.ts`
  - Recommended if PDF rendering makes `MeService` too large.

Frontend:

- `frontend/src/api/meApi.js`
  - Add update/cancel/detail/download functions.

- `frontend/src/pages/DriverPortalPage.jsx`
  - Add leave edit/cancel actions.
  - Add payroll detail modal.
  - Add payslip download handling.

- `frontend/src/i18n/translations/en.js`
  - Add proposed keys.

- `frontend/src/i18n/translations/vi.js`
  - Add proposed keys.

- `frontend/src/utils/errorMessages.js`
  - Map new error codes.

No database or Prisma schema change is required for GĐ7.2.

## Recommended Implementation Order

1. Backend DTO and MeController route declarations.
2. Backend leave update/cancel service methods with ownership tests.
3. Backend payroll detail service method.
4. Backend payslip PDF service/helper.
5. Frontend API client.
6. Frontend Driver Portal leave edit/cancel UI.
7. Frontend payroll detail and PDF download UI.
8. i18n/error mapping.
9. Build and regression.

## Risks

- Leave update overlap check must exclude the current leave ID.
- Trigger protects insert, not update, so service-level update overlap protection is required.
- Soft-delete cancel hides cancelled records from current list; this may be acceptable for parity with global delete but should be confirmed.
- Reusing global payroll response directly would leak internal fields.
- PDF generation must happen only after ownership/publication checks.
- Unicode PDF output depends on font availability.
- Blob error parsing must not regress report export behavior.
- Frontend must not send `driver_id` or `status` in self-service leave requests.

## Go / No-Go

GO for GĐ7.2 implementation.

Reasons:

- No mandatory database schema change.
- Ownership can be verified with existing `core.drivers.user_id`.
- Leave pending-only update/cancel rules are clear.
- Leave overlap strategy is clear.
- Payroll detail can be restricted to existing approved/paid records.
- PDF generator strategy can reuse existing PDFKit/font pattern safely.
- No endpoint or required payload field remains TBD.

Condition:

- Product should confirm whether cancel means soft-delete or visible `status = cancelled`. Default recommendation for low-risk parity is soft-delete with 204.
