# Phase 7 GD7.4 Frontend Schedule Implementation Plan

## Scope

This document plans the frontend implementation for Schedule after the backend Schedule APIs have been completed.

No source code is changed in this planning step. The implementation should not modify backend code, database schema, Prisma schema, migrations, permissions SQL, or existing business logic.

## Current Frontend Findings

The frontend already has a mature pattern for operational modules:

- React/Vite application with route protection in `App.jsx`.
- Permission-aware menu in `MainLayout.jsx`.
- Permission helpers in `utils/permissions.js`.
- Shared API instance in `api/driverApi.js`.
- Self-service API client in `api/meApi.js`.
- Shared UI primitives: `Button`, `Card`, `PageHeader`, `LoadingState`, `EmptyState`, `ErrorState`, `TableShell`, `ModalShell`, and `FormField`.
- EN/VI custom i18n dictionaries.
- Formatter helpers for date, date-time, time, number, currency, and percent.
- Error message mapper in `utils/errorMessages.js`.
- Display label helpers in `utils/displayLabels.js`.

Schedule is not yet present in:

- `App.jsx` routes.
- `MainLayout.jsx` menu.
- `utils/permissions.js` default authorized path.
- `api/scheduleApi.js`.
- Driver Portal tabs.
- EN/VI schedule translation keys.
- Schedule-specific error mappings and assignment type labels.

## Recommended Route And Page Structure

Recommended option: create one global Schedule page at:

`/schedule`

The page should contain two tabs:

1. Work Shifts
2. Driver Assignments

Reasoning:

- One menu item keeps the sidebar simple.
- One route matches the permission boundary: `schedule.view`.
- Work shifts and assignments are tightly related operationally.
- Shared filters, table patterns, modals, and dependency loading can live in one page.
- This is easier to demo and QA than two separate routes.

Tradeoff:

- `SchedulePage.jsx` can become large. Keep the first implementation disciplined with small local helpers. If it grows too much later, split local tab components in a follow-up without changing route behavior.

Rejected for now: two separate routes such as `/work-shifts` and `/driver-assignments`.

Reason:

- More menu clutter.
- More duplicated dependency loading.
- More default-path and route maintenance.

## Files To Create

### `frontend/src/api/scheduleApi.js`

Use the existing shared `api` instance from `driverApi.js`.

Planned functions:

```js
import { api } from './driverApi'

export const getWorkShifts = (params = {}) => api.get('/work-shifts', { params })
export const getWorkShift = (id) => api.get(`/work-shifts/${id}`)
export const createWorkShift = (data) => api.post('/work-shifts', data)
export const updateWorkShift = (id, data) => api.put(`/work-shifts/${id}`, data)
export const deleteWorkShift = (id) => api.delete(`/work-shifts/${id}`)

export const getDriverAssignments = (params = {}) => api.get('/driver-assignments', { params })
export const getDriverAssignment = (id) => api.get(`/driver-assignments/${id}`)
export const createDriverAssignment = (data) => api.post('/driver-assignments', data)
export const updateDriverAssignment = (id, data) => api.put(`/driver-assignments/${id}`, data)
export const deleteDriverAssignment = (id) => api.delete(`/driver-assignments/${id}`)
```

Do not add audit fields such as `assigned_by`, `created_by`, `updated_by`, `is_deleted`, or `deleted_at` to frontend payloads.

### `frontend/src/pages/SchedulePage.jsx`

Create the global Schedule page with:

- `PageHeader`
- `Card`
- `Button`
- `TableShell`
- `ModalShell`
- `FormField`
- `LoadingState`
- `ErrorState`
- `EmptyState`
- `Toast`

Recommended page tabs:

- `workShifts`
- `assignments`

Keep raw tab values stable and translate only labels.

## Files To Modify During Coding

### `frontend/src/App.jsx`

Add route:

```jsx
<Route
  path="/schedule"
  element={
    <PrivateRoute requiredPermissions={['schedule.view']}>
      <MainLayout>
        <SchedulePage />
      </MainLayout>
    </PrivateRoute>
  }
/>
```

Do not change existing route behavior.

### `frontend/src/layouts/MainLayout.jsx`

Add one menu item:

- label key: `menu.schedule`
- path: `/schedule`
- required permissions: `['schedule.view']`

Visibility must continue using existing permission filtering. DRIVER must not see the global Schedule item because DRIVER has no global `schedule.view`.

### `frontend/src/utils/permissions.js`

Add `/schedule` to `getDefaultAuthorizedPath(user)` only as a fallback for users with `schedule.view`.

Recommended ordering:

- Keep DRIVER portal first.
- Keep Dashboard first for roles that have dashboard access.
- Add Schedule after Dashboard and before the more specialized operational modules.

Do not change `canAccessDriverPortal`, `canViewAnyReport`, or permission helper semantics.

### `frontend/src/api/meApi.js`

Add self-service schedule functions:

```js
export const getMySchedule = (params = {}) => api.get('/me/schedule', { params })
export const getMyScheduleDetail = (id) => api.get(`/me/schedule/${id}`)
```

Do not send `driver_id` from Driver Portal.

### `frontend/src/pages/DriverPortalPage.jsx`

Add a read-only My Schedule tab.

Recommended tab value:

`schedule`

Use `getMySchedule` and `getMyScheduleDetail`.

Do not add mutations in Driver Portal schedule. No create, update, delete, cancel, or status action in this phase.

### `frontend/src/i18n/translations/en.js` and `vi.js`

Add Schedule keys in both dictionaries. Vietnamese must be valid UTF-8.

Suggested groups:

- `menu.schedule`
- `schedule.title`
- `schedule.subtitle`
- `schedule.tabs.workShifts`
- `schedule.tabs.assignments`
- `schedule.filters.*`
- `schedule.columns.*`
- `schedule.workShifts.*`
- `schedule.assignments.*`
- `schedule.forms.*`
- `schedule.actions.*`
- `schedule.success.*`
- `schedule.errors.*`
- `driverPortal.tabs.schedule`
- `driverPortal.schedule.*`
- `assignmentTypes.*`

### `frontend/src/utils/displayLabels.js`

Extend labels:

- Assignment statuses: `scheduled`, `in_progress`, `completed`, `cancelled`
- Assignment types: `shift`, `standby`, `training`, `admin`, `other`

Recommended helper:

```js
export function translateAssignmentType(t, value)
```

Keep raw values unchanged for API payloads and filters.

### `frontend/src/utils/errorMessages.js`

Map backend error codes to i18n keys:

- `WORK_SHIFT_NOT_FOUND`
- `WORK_SHIFT_CODE_EXISTS`
- `WORK_SHIFT_IN_USE`
- `WORK_SHIFT_UPDATE_EMPTY`
- `CREATE_WORK_SHIFT_FAILED`
- `UPDATE_WORK_SHIFT_FAILED`
- `DELETE_WORK_SHIFT_FAILED`
- `DRIVER_ASSIGNMENT_NOT_FOUND`
- `DRIVER_ASSIGNMENT_UPDATE_EMPTY`
- `DRIVER_ASSIGNMENT_TIME_INVALID`
- `DRIVER_ASSIGNMENT_OVERLAP`
- `DRIVER_ASSIGNMENT_LEAVE_CONFLICT`
- `DRIVER_ASSIGNMENT_STATUS_INVALID`
- `DRIVER_ASSIGNMENT_NOT_DELETABLE`
- `DRIVER_NOT_FOUND`
- `DRIVER_NOT_ASSIGNABLE`
- `WORK_SHIFT_INACTIVE`
- `CREATE_DRIVER_ASSIGNMENT_FAILED`
- `UPDATE_DRIVER_ASSIGNMENT_FAILED`
- `DELETE_DRIVER_ASSIGNMENT_FAILED`
- `MY_ASSIGNMENT_NOT_FOUND`
- `MY_SCHEDULE_DATE_RANGE_INVALID`
- `GET_MY_SCHEDULE_FAILED`
- `GET_MY_ASSIGNMENT_FAILED`

Fallback should remain backend message, then `common.somethingWentWrong`.

## Global Schedule UX

### Header

Use `PageHeader`.

Title:

`schedule.title`

Subtitle:

`schedule.subtitle`

Actions:

- Create Work Shift when active tab is Work Shifts and user has `schedule.manage`.
- Create Assignment when active tab is Driver Assignments and user has `schedule.manage`.
- Refresh button for both tabs.

### Permission Behavior

Use existing `hasPermission(user, 'schedule.manage')`.

Expected:

- ADMIN: view and manage.
- MANAGER: view and manage.
- HR: view-only.
- ACCOUNTANT: no Schedule menu and direct route forbidden.
- DRIVER: no global Schedule menu and direct route forbidden.

Do not grant any global Schedule permission to DRIVER.

## Work Shift Tab

### Filters

Suggested filters:

- search text for code/name.
- `is_active`: all, active, inactive.
- pagination `skip`/`limit`.

Keep query params aligned with backend DTO. Do not invent unsupported params during implementation.

### Table Columns

Recommended columns:

- Shift Code
- Shift Name
- Default Start Time
- Default End Time
- Active
- Description
- Actions

Actions only for `schedule.manage`:

- Edit
- Delete

Delete should keep existing confirm flow style and reload the list after success.

### Form Fields

Payload should include only editable business fields:

- `shift_code`
- `shift_name`
- `default_start_time`
- `default_end_time`
- `description`
- `is_active`

Do not send audit fields or deleted fields.

Use `<input type="time">` for default time fields. Before sending, normalize to the backend-accepted format confirmed by DTO/service, for example `HH:mm` or `HH:mm:ss`. Do not assume if source requires seconds; check DTO during coding.

### Validation

Frontend validation should be light:

- code required.
- name required.
- default start/end required if backend requires them.
- default time format valid.

Backend remains source of truth.

## Driver Assignment Tab

### Dependencies

Needed for create/edit form:

- Drivers for driver select.
- Active work shifts for shift select.

Use existing `getDrivers` from `driverApi.js`.

Use `getWorkShifts({ is_active: true, limit: 100 })` or the backend-supported equivalent for shift select. Do not load deleted/inactive shifts as assignable choices unless backend allows it.

### Filters

Suggested filters:

- `driver_id`
- `shift_id`
- `status`
- `assignment_type`
- `date_from`
- `date_to`
- pagination `skip`/`limit`

Keep raw enum values:

- Status: `scheduled`, `in_progress`, `completed`, `cancelled`
- Type: `shift`, `standby`, `training`, `admin`, `other`

Do not send display labels to the API.

### Table Columns

Recommended columns:

- Driver
- Shift
- Start
- End
- Assignment Type
- Status
- Location
- Task Description
- Actions

Use `formatDateTime(value, language)` for start/end display.

### Actions

Only users with `schedule.manage` can see mutation actions.

Recommended action visibility:

- Edit: only when backend workflow allows updates.
- Delete: only for `scheduled` and `cancelled`.

Do not rely on UI only. Backend remains authoritative.

### Form Fields

Payload should include only editable fields supported by backend:

- `driver_id`
- `shift_id`
- `start_datetime`
- `end_datetime`
- `assignment_type`
- `status` only when the backend DTO supports status update.
- `location`
- `task_description`
- `notes`

Never send:

- `assigned_by`
- `is_deleted`
- `deleted_at`
- audit actor fields

### Status Transition UX

The UI should mirror backend status rules without replacing backend validation.

Recommended display:

- On create: default `scheduled`.
- From `scheduled`: allow `scheduled`, `in_progress`, `cancelled`.
- From `in_progress`: allow `in_progress`, `completed`, `cancelled`.
- From `completed` or `cancelled`: avoid edit controls unless backend explicitly allows a non-status field update.
- Delete allowed only for `scheduled` and `cancelled`.

If backend returns `DRIVER_ASSIGNMENT_STATUS_INVALID` or `DRIVER_ASSIGNMENT_NOT_DELETABLE`, show the mapped friendly error.

## Driver Portal My Schedule

### Tab

Add a new Driver Portal tab:

`driverPortal.tabs.schedule`

The tab should be read-only.

### API

Use:

- `GET /api/me/schedule`
- `GET /api/me/schedule/:id`

Do not send `driver_id`.

### Filters

Recommended filters:

- `date_from`
- `date_to`
- `status`

Support pagination like the other Driver Portal tabs.

### Fields To Display

List/detail can display:

- Shift code/name.
- Start datetime.
- End datetime.
- Assignment type.
- Status.
- Location.
- Task description.
- Notes.
- Created/updated timestamps if useful.

Do not display internal IDs unless needed for support. Do not display driver relation or audit metadata.

### UX

Keep it simple:

- Table on desktop with horizontal scroll.
- Compact cards or table scroll on mobile.
- Detail modal using `ModalShell` if detail endpoint is used.
- No mutations.
- No calendar library in the first implementation.

## Date And Time Handling

Use existing formatters for display:

- `formatDate`
- `formatDateTime`
- `formatTime`

For `datetime-local` form controls:

- Convert API ISO value to local input value with a helper such as `toDateTimeLocalValue(value)`.
- Convert local input value back to an ISO timestamp before sending with a helper such as `fromDateTimeLocalValue(value)`.
- Do not slice ISO strings directly for form input because timezone offsets can shift displayed values.

Suggested local helper inside `SchedulePage.jsx`:

```js
function toDateTimeLocalValue(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (part) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function fromDateTimeLocalValue(value) {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}
```

For date range filters, use date-only values and send them as `YYYY-MM-DD` if backend accepts date strings. Do not convert date filters into shifted UTC instants unless backend DTO requires that.

## API Error Handling

Use `getErrorMessage(error, t)` after adding schedule mappings.

Important user-facing cases:

- Duplicate shift code.
- Work shift in use.
- Assignment overlap.
- Driver leave conflict.
- Assignment not deletable.
- Invalid status transition.
- Invalid self-service schedule date range.
- My assignment not found.

Avoid exposing raw backend/Prisma errors.

## i18n Plan

Add EN and VI keys together in the same coding phase.

Suggested top-level keys:

- `schedule.*` for the global page.
- `assignmentTypes.*` for assignment type labels.
- `driverPortal.tabs.schedule`.
- `driverPortal.schedule.*` for My Schedule.
- `errors.*` for schedule/backend error mappings.

Vietnamese labels should be natural and UTF-8 clean. Avoid mojibake.

## Responsive Plan

Use existing UI primitives:

- `PageHeader` actions should wrap.
- Filter cards should use `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`.
- Tables should be wrapped by `TableShell`.
- Tabs should use `overflow-x-auto` and `whitespace-nowrap`.
- Assignment modals should use `ModalShell maxWidth="max-w-4xl"` if fields are dense.
- Driver Portal My Schedule should remain usable at 375px width.

## Security And RBAC Invariants

Do not change:

- Permission strings.
- Role permission catalog.
- Route protection semantics.
- Existing Driver Portal ownership behavior.
- Existing global APIs.

Frontend must not:

- Show global Schedule menu to DRIVER.
- Send `driver_id` to `/api/me/schedule`.
- Send `assigned_by` or audit fields in global assignment payloads.
- Trust UI filters for ownership.
- Convert backend enum values into translated labels before sending API requests.

## Implementation Subphase Recommendation

### GD7.4 Frontend A

Add the foundation:

- `scheduleApi.js`.
- `/schedule` route.
- Schedule menu item.
- Default authorized path update.
- Schedule i18n keys.
- Error mappings.
- Display labels.
- `SchedulePage.jsx` skeleton with tabs and read-only list loading.

### GD7.4 Frontend B

Implement Work Shift tab:

- List, filters, pagination.
- Create/edit/delete modal.
- Error handling and toasts.
- ADMIN/MANAGER manage, HR view-only.

### GD7.4 Frontend C

Implement Driver Assignment tab:

- Dependency loading for drivers and active shifts.
- List, filters, pagination.
- Create/edit/delete modal.
- Status transition-aware action visibility.
- Overlap/leave conflict error display.

### GD7.4 Frontend D

Implement Driver Portal My Schedule:

- Extend `meApi.js`.
- Add tab and list/detail UI.
- Read-only filters and pagination.
- Verify DRIVER still has no global schedule access.

### GD7.4 Frontend QA

Run frontend build and role smoke:

- ADMIN.
- HR.
- MANAGER.
- ACCOUNTANT.
- DRIVER.

## Test Plan

### Build

- `cd frontend`
- `npm run build`

### Global Schedule Role Matrix

ADMIN:

- Sees Schedule menu.
- Can list Work Shifts and Driver Assignments.
- Can create/edit/delete Work Shifts.
- Can create/update/delete Driver Assignments according to backend status rules.

MANAGER:

- Same Schedule capabilities if role has `schedule.view` and `schedule.manage`.

HR:

- Sees Schedule menu.
- Can view lists/details.
- Does not see create/edit/delete actions.

ACCOUNTANT:

- Does not see Schedule menu.
- Direct `/schedule` is Forbidden.

DRIVER:

- Does not see global Schedule menu.
- Direct `/schedule` is Forbidden.
- Uses Driver Portal My Schedule only.

### Work Shift Tests

- List with pagination.
- Filter by active/inactive.
- Create a QA shift.
- Duplicate shift code shows friendly error.
- Update non-unique field.
- Delete unused QA shift.
- Delete in-use shift is blocked with friendly error.

### Driver Assignment Tests

- List with date/status/type/driver/shift filters.
- Create scheduled QA assignment.
- Update scheduled to in_progress.
- Update in_progress to completed.
- Update in_progress to cancelled.
- Delete scheduled.
- Delete cancelled.
- Delete in_progress/completed blocked.
- Overlap conflict shows friendly error.
- Leave conflict shows friendly error.

### Driver Portal My Schedule Tests

- Login `driver01`.
- Sidebar still only shows My Portal.
- My Schedule tab loads only own assignments.
- Detail displays sanitized fields.
- Status filter works.
- Date range filter works.
- Pagination works.
- No mutation buttons.
- Unknown/other-driver detail cannot be accessed through self-service endpoint.

### i18n And Responsive

- Switch EN/VI.
- Schedule menu and page labels translate.
- Assignment status/type labels translate.
- Vietnamese long labels do not break buttons or tabs.
- Tables scroll horizontally on mobile.
- Modals fit within viewport and scroll internally.

## Risks

- Timezone conversion for assignment start/end can shift values if ISO strings are sliced directly.
- Assignment status transition UI can drift from backend rules; backend must remain authoritative.
- A single `SchedulePage.jsx` can grow large; keep helper functions organized and split later if needed.
- Dependency selects for drivers/shifts may be heavy if loaded without pagination; use sensible limits and search if backend supports it.
- Existing self-service schedule regression may still require safe QA data for cancelled/completed/other-driver cases.

## GO / NO-GO

GO for frontend implementation if:

- Backend Schedule APIs remain build-pass and available in dev.
- `schedule.view` and `schedule.manage` permissions are present.
- Role matrix remains: ADMIN and MANAGER manage, HR view-only, ACCOUNTANT none, DRIVER none globally.
- No pending backend defect affects list/create/update/delete contract.

Recommended next coding scope:

`GD7.4 Frontend A`: create `scheduleApi.js`, add route/menu/i18n/error/display-label foundation, and add a read-only `SchedulePage.jsx` skeleton.

