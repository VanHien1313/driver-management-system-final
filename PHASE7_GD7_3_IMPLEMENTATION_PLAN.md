# Phase 7 GD7.3 Implementation Plan - Driver Violation Appeal

Status: Analysis and planning only  
Scope: Driver self-service violation appeal  
Proposed endpoint: `POST /api/me/violations/:id/appeal`  
Decision: GO with existing-row one-time appeal, no schema change

This artifact does not change backend source, frontend source, database schema, Prisma schema, seed data, or migrations.

## Current Workflow Findings

### Global Violation API

Current global violation module is under `backend-node/src/payroll/violations/`.

Existing endpoints:

| Endpoint | Method | Permission | Service method |
| --- | --- | --- | --- |
| `/api/violations` | GET | `violation.view` | `listViolations` |
| `/api/violations/:id` | GET | `violation.view` | `getViolationById` |
| `/api/violations` | POST | `violation.manage` | `createViolation` |
| `/api/violations/:id` | PUT | `violation.manage` | `updateViolation` |
| `/api/violations/:id` | DELETE | `violation.manage` | `softDeleteViolation` |
| `/api/violations/:id/appeal` | POST | `violation.manage` | `appealViolation` |
| `/api/violations/:id/resolve` | POST | `violation.resolve` | `resolveViolation` |

Global appeal DTO:

```ts
export class AppealViolationDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  action?: string;
}
```

Global appeal behavior in `ViolationsService.appealViolation`:

1. Loads violation with `findViolationOrThrow(id)` using `{ id, is_deleted: false }`.
2. Rejects only `status === 'resolved'` with `VIOLATION_ALREADY_RESOLVED`.
3. Updates the same `payroll.violations` row:
   - `is_appealed = true`
   - `status = 'appealed'`
   - `action = data.action` when provided
   - `updated_at = new Date()`
4. Returns global `ViolationResponseDto`.

Current global appeal limitations:

- It allows appealing records that are not `resolved`; this includes `open`, `appealed`, and `dismissed` unless blocked elsewhere.
- It does not explicitly prevent repeat appeal.
- It stores appeal text in `action`, which is also used by create/resolve notes.
- It has no dedicated appeal timestamp except generic `updated_at`.
- It has no `appealed_by` actor column.
- It has no appeal history table.
- It does not write explicit audit rows in service code.

### Resolve After Appeal

Global resolve behavior rejects only `status === 'resolved'`, then sets:

- `status = 'resolved'`
- `resolved_at = data.resolved_at || new Date()`
- `action = data.action` when provided
- `updated_at = new Date()`

Therefore an `appealed` violation can be resolved by a user with `violation.resolve`.

### Current Self-Service Violation List

Existing `GET /api/me/violations`:

- Uses `JwtAuthGuard` through `MeController` class guard.
- Does not use `@Permissions()`.
- Resolves current driver from JWT account through `resolveCurrentDriver(userId)`.
- Queries `payroll.violations` by:
  - `driver_id = resolvedDriver.id`
  - `is_deleted = false`
  - optional `status`
  - optional `level`
- Returns safe fields currently selected:
  - `id`
  - `violation_code`
  - `violation_date`
  - `content`
  - `level`
  - `penalty_amount`
  - `status`
  - `resolved_at`
  - `created_at`

Current list does not return `driver_id`, `created_by`, or audit actor fields. It also does not return `action` or `is_appealed` today.

### Database Support

`Database.sql` and Prisma schema show `payroll.violations` contains:

- `id`
- `driver_id`
- `violation_code`
- `violation_date`
- `content`
- `level` constrained to `light`, `medium`, `severe`
- `penalty_amount`
- `action NVARCHAR(255) NULL`
- `status` constrained to `open`, `resolved`, `appealed`, `dismissed`
- `resolved_at`
- `is_appealed BIT NOT NULL DEFAULT 0`
- `is_deleted`
- `deleted_at`
- `created_at`
- `updated_at`
- `created_by`

No dedicated `appeal_reason`, `appealed_at`, `appealed_by`, or `violation_appeals` table exists.

## Schema Reuse Decision

### Option A - Reuse Current Violation Row

Use existing fields for one-time self-service appeal:

- Store driver appeal reason in `action`.
- Set `is_appealed = true`.
- Set `status = 'appealed'`.
- Use `updated_at` as the only available timestamp.

Pros:

- No DB migration.
- No Prisma schema change.
- Matches the current global appeal storage model.
- Small backend/frontend scope.
- Good fit for a simple one-time appeal feature.

Cons:

- No appeal history.
- `action` is overloaded and may be overwritten later by resolve notes.
- No separate reviewer response fields.
- No explicit `appealed_at` or `appealed_by` fields.

### Option B - Add `violation_appeals`

Recommended only for future audit-grade workflow.

Potential table fields:

- `id`
- `violation_id`
- `driver_id`
- `appeal_reason`
- `status` such as `submitted`, `reviewed`, `accepted`, `rejected`
- `reviewed_by`
- `reviewed_at`
- `response_note`
- audit timestamps
- soft delete fields if needed

Pros:

- Proper appeal history.
- Supports multiple appeal rounds.
- Supports reviewer response lifecycle.

Cons:

- Requires schema migration and Prisma update.
- Requires new manager/admin review UI/API.
- Larger scope than GĐ7.3.

### Decision

Choose Option A for GĐ7.3.

GO rationale:

- Existing schema is sufficient for one-time driver appeal.
- Status transition can be made strict and safe in MeModule.
- Ownership scoping is already established in `MeService`.
- No mandatory migration is required.

Condition:

- Document limitation that appeal history and reviewer response are not available in GĐ7.3.
- If product later requires multiple appeals or review notes, add `violation_appeals` in a future migration.

## Endpoint Design

### Route

```http
POST /api/me/violations/:id/appeal
```

Controller:

- Add route in `backend-node/src/me/me.controller.ts`.
- Use existing class-level `@UseGuards(JwtAuthGuard)`.
- Do not add `@Permissions()`.

Request body:

```json
{
  "reason": "Driver explanation for the appeal"
}
```

Self-service DTO:

```ts
export class AppealMyViolationDto {
  @IsString()
  @MaxLength(255)
  reason: string;
}
```

Service must trim and reject empty/whitespace-only reason.

Forbidden/untrusted fields:

- `driver_id`
- `status`
- `resolved_by`
- `resolved_at`
- `resolution`
- `appealed_by`
- `is_appealed`
- `action`
- `penalty_amount`
- `level`
- `content`
- `created_by`
- `updated_by`
- any audit fields

Because global `ValidationPipe` uses whitelist, unknown DTO fields should be stripped. Service must still build the update data only from normalized `reason`.

## Ownership Rules

Service algorithm:

1. Read `req.user.id` from JWT.
2. Call `resolveCurrentDriver(userId)`.
3. Query target violation by:
   - `id = param id`
   - `driver_id = resolvedDriver.id`
   - `is_deleted = false`
4. If not found, return `404 MY_VIOLATION_NOT_FOUND`.
5. Validate current record is appealable.
6. Update with ownership and status conditions in the mutation where clause.
7. Return sanitized response.

Anti-enumeration:

The following should all return `MY_VIOLATION_NOT_FOUND`:

- Unknown ID.
- Violation owned by another driver.
- Soft-deleted violation.

Do not reveal whether another driver's violation exists.

## Status Transition

Recommended GĐ7.3 business rule:

- Only `status === 'open'` and `is_appealed === false` can be appealed.
- Appeal sets `status = 'appealed'` and `is_appealed = true`.
- Repeat appeal returns `409 MY_VIOLATION_NOT_APPEALABLE`.
- `resolved`, `dismissed`, and already `appealed` records return `409 MY_VIOLATION_NOT_APPEALABLE` when owned by current driver.
- There is no time-limit rule in current schema/source. Do not invent one for GĐ7.3.

Race-condition mitigation:

Use `updateMany` or equivalent with all conditions in `where`:

```ts
where: {
  id,
  driver_id: driver.id,
  is_deleted: false,
  status: 'open',
  is_appealed: false,
}
```

If affected rows is `0`, re-read by `{ id, driver_id, is_deleted: false }`:

- If missing: `MY_VIOLATION_NOT_FOUND`.
- If present: `MY_VIOLATION_NOT_APPEALABLE`.

This prevents double-submit race from creating a second effective appeal.

## Response Design

Recommended sanitized response:

```json
{
  "id": 123,
  "status": "appealed",
  "is_appealed": true,
  "appeal_reason": "Driver explanation",
  "updated_at": "2026-06-18T...",
  "message": "Appeal submitted"
}
```

Alternative: return the same safe violation row shape used by `/api/me/violations`, extended with `is_appealed` and `appeal_reason`.

Do not return:

- `driver_id`
- `created_by`
- `updated_by`
- `resolved_by`
- audit log IDs
- account/user fields
- data from other drivers

Recommended list endpoint adjustment:

- Add `is_appealed` to `GET /api/me/violations` response so frontend can hide Appeal defensively.
- Consider adding `appeal_reason` mapped from `action` only if product wants drivers to see their submitted reason. If exposed, name it `appeal_reason`, not raw `action`.

## Error Codes

New self-service codes:

| Code | HTTP | Meaning |
| --- | --- | --- |
| `MY_VIOLATION_NOT_FOUND` | 404 | Missing, other driver, or soft-deleted violation. |
| `MY_VIOLATION_NOT_APPEALABLE` | 409 | Owned violation is not open or already appealed. |
| `APPEAL_MY_VIOLATION_FAILED` | 500 | Unexpected failure. |
| `VALIDATION_ERROR` or `INVALID_SELF_SERVICE_QUERY` | 400/422 | Body validation failures, depending current Nest validation convention. |

Recommended validation-specific codes if desired:

- `MY_VIOLATION_APPEAL_REASON_REQUIRED`
- `MY_VIOLATION_APPEAL_REASON_TOO_LONG`

But to stay aligned with existing validation behavior, class-validator can produce `VALIDATION_ERROR`, while service-level trim-empty can use `MY_VIOLATION_NOT_APPEALABLE` only for status and a validation error for reason.

Do not wrap or hide:

- `DRIVER_PROFILE_NOT_FOUND`
- `DRIVER_PROFILE_LINK_CONFLICT`
- `MY_VIOLATION_NOT_FOUND`
- `MY_VIOLATION_NOT_APPEALABLE`

Fallback wrapper:

- `APPEAL_MY_VIOLATION_FAILED`

## Backend Files For Later Coding

Expected create/modify list:

- Modify `backend-node/src/me/me.controller.ts`
  - Add `POST 'violations/:id/appeal'`.

- Modify `backend-node/src/me/me.service.ts`
  - Add `appealMyViolation(userId, violationId, dto)`.
  - Add helper `findMyViolationForMutation` or inline ownership-scoped query.
  - Add helper `throwMyViolationNotFound`.
  - Add helper `throwMyViolationNotAppealable`.
  - Add sanitized mapper.
  - Optionally extend `getMyViolations` select/response with `is_appealed` and `appeal_reason`.

- Add `backend-node/src/me/dto/appeal-my-violation.dto.ts`
  - Only `reason`.

No changes to:

- Global `backend-node/src/payroll/violations/**` behavior.
- Database schema.
- Prisma schema.
- Permission catalog.

## Frontend Scope

Expected changes in later coding phase:

- Modify `frontend/src/api/meApi.js`:

```js
export const appealMyViolation = (id, data) =>
  api.post(`/me/violations/${id}/appeal`, data)
```

- Modify `frontend/src/pages/DriverPortalPage.jsx`:
  - Include row actions for `activeTab === 'violations'`.
  - Show Appeal only when row is appealable:
    - `row.status === 'open'`
    - and `row.is_appealed !== true` if field is returned.
  - Add appeal modal with reason textarea.
  - Validate required trimmed reason.
  - Enforce max length 255 to match DB field.
  - Submit `POST /me/violations/:id/appeal` with payload `{ reason }` only.
  - Do not send `driver_id`, `status`, `action`, `penalty_amount`, or audit fields.
  - Use per-row loading state.
  - On success: close modal, reload Violations tab, show toast.
  - Do not optimistically update before API success.
  - Keep global `ViolationsPage.jsx` unchanged.

- Modify `frontend/src/utils/errorMessages.js`:
  - Map `MY_VIOLATION_NOT_FOUND`.
  - Map `MY_VIOLATION_NOT_APPEALABLE`.
  - Map `APPEAL_MY_VIOLATION_FAILED`.

- Modify `frontend/src/i18n/translations/en.js` and `vi.js`:
  - Add Driver Portal appeal labels/messages.

## i18n Keys

Suggested keys:

```text
driverPortal.violationActions.appeal
driverPortal.violationActions.appealViolation
driverPortal.violationActions.reason
driverPortal.violationActions.submit
driverPortal.violationActions.submitting
driverPortal.violationActions.confirm
driverPortal.success.violationAppealed
driverPortal.errors.appealReasonRequired
driverPortal.errors.appealReasonTooLong
driverPortal.errors.violationNotFound
driverPortal.errors.violationNotAppealable
driverPortal.errors.appealViolationFailed
errors.myViolationNotFound
errors.myViolationNotAppealable
errors.appealMyViolationFailed
```

Vietnamese wording should be UTF-8 clean, for example:

- Khiếu nại vi phạm
- Lý do khiếu nại
- Gửi khiếu nại
- Đã gửi khiếu nại.
- Vi phạm không còn đủ điều kiện khiếu nại.

## Security Checklist

| Threat | Mitigation |
| --- | --- |
| IDOR | Query and update by `id`, resolved `driver_id`, and `is_deleted=false`. |
| Forged driver ID | DTO has no `driver_id`; service never reads ownership from client. |
| Mass assignment | DTO only has `reason`; service writes only `action`, `status`, `is_appealed`, `updated_at`. |
| Status tampering | Client cannot send status; server sets `appealed`. |
| Repeat appeal | Require `status='open'` and `is_appealed=false` in mutation `where`. |
| Race condition | Atomic `updateMany` with status/is_appealed conditions and affected-row check. |
| Empty/whitespace reason | Trim and reject empty string before mutation. |
| Too-long reason | `MaxLength(255)` to match `action NVARCHAR(255)`. |
| Record enumeration | Unknown, other-driver, and deleted records all return `MY_VIOLATION_NOT_FOUND`. |
| Data leakage | Response excludes driver_id, created_by, audit IDs, account data. |
| Stale UI state | Backend returns `MY_VIOLATION_NOT_APPEALABLE` after concurrent resolve/appeal. |
| Global permission bypass | Route is under `/api/me`, uses only JwtAuthGuard, and never opens global API to DRIVER. |

## Test Plan

### Backend API

Use QA violations only.

1. Appeal own open violation.
   - Expected: HTTP 200/201, status `appealed`, `is_appealed=true`.
2. Appeal own already appealed violation.
   - Expected: HTTP 409 `MY_VIOLATION_NOT_APPEALABLE`.
3. Appeal own resolved violation.
   - Expected: HTTP 409 `MY_VIOLATION_NOT_APPEALABLE`.
4. Appeal own dismissed violation if safe QA data exists.
   - Expected: HTTP 409 `MY_VIOLATION_NOT_APPEALABLE`.
5. Appeal other-driver violation.
   - Expected: HTTP 404 `MY_VIOLATION_NOT_FOUND`.
6. Appeal unknown ID.
   - Expected: HTTP 404 `MY_VIOLATION_NOT_FOUND`.
7. Appeal soft-deleted violation.
   - Expected: HTTP 404 `MY_VIOLATION_NOT_FOUND`.
8. Empty body `{}`.
   - Expected validation error or reason-required error.
9. Whitespace-only reason.
   - Expected validation/reason-required error.
10. Too-long reason > 255 chars.
    - Expected validation error.
11. Forbidden fields only.
    - Expected reason-required error after whitelist strips fields.
12. Valid reason plus forbidden fields.
    - Expected successful appeal using only reason; forbidden fields ignored.
13. No token.
    - Expected HTTP 401.
14. Concurrent double appeal if safe.
    - Expected one success and one `MY_VIOLATION_NOT_APPEALABLE`.

### Frontend Driver Portal

1. Violation tab loads own violations.
2. Appeal button appears only for open appealable row.
3. Appeal button hidden for appealed/resolved/dismissed rows.
4. Modal opens with reason field.
5. Empty/whitespace reason blocked client-side.
6. Too-long reason blocked client-side or server-side with mapped message.
7. Submit success closes modal, reloads tab, and shows success toast.
8. No optimistic update before API success.
9. Stale row/server `MY_VIOLATION_NOT_APPEALABLE` shows friendly message.
10. EN/VI labels render without raw keys.
11. Mobile 375px modal usable.
12. DRIVER still cannot access global `/violations` route.

### Regression Guardrails

- DRIVER remains without global permissions.
- Global `/api/violations/:id/appeal` still requires `violation.manage`.
- Global `ViolationsPage.jsx` remains unchanged.
- Existing Driver Portal leave/payroll functions remain unchanged.

## Risks

- `action` is semantically overloaded; resolve may overwrite the driver appeal reason later.
- No appeal history or reviewer response exists in schema.
- Existing global appeal allows broader status cases than recommended self-service. MeModule should be stricter.
- Current self-service violations list does not expose `is_appealed`; adding it is safe but should be deliberate.
- Backend message literals have some mojibake in existing services; new strings should be clean UTF-8 or English.
- Race handling must use conditional update, not find-then-update only.

## Go / No-Go

GO WITH CONDITIONS.

Conditions:

- GĐ7.3 implements one-time appeal only.
- Appeal is allowed only for own `open` violation where `is_appealed=false`.
- Reason is required after trimming and max 255 chars.
- No DB migration or Prisma schema change is introduced.
- Limitation is documented: no appeal history and `action` may be overwritten by later resolution.

No blockers remain for the minimal implementation.

## Recommended Next Coding Scope

GĐ7.3 implementation should be a small, contained change:

1. Add `AppealMyViolationDto` in MeModule.
2. Add `POST /api/me/violations/:id/appeal` in `MeController`.
3. Add `appealMyViolation` in `MeService` with ownership-scoped conditional update.
4. Extend self-service violation response with `is_appealed` and optionally `appeal_reason`.
5. Add `appealMyViolation` to `meApi.js`.
6. Add Appeal modal/action only in Driver Portal Violations tab.
7. Add i18n and error mappings.
8. Build backend/frontend, then run targeted API/UI regression.
