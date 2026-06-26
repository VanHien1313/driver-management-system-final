# Frontend

React/Vite frontend for the Driver Management System.

## Technology

- React
- Vite
- React Router
- Axios
- Tailwind CSS
- Custom EN/VI i18n context

## Environment

Create a local `.env` file from the example:

```powershell
copy .env.example .env
```

Set the active NestJS backend API:

```env
VITE_API_BASE_URL=http://localhost:8001/api
```

## Commands

```powershell
npm install
npm run dev
npm run build
```

The current production build passes. Vite may show a chunk-size warning over 500 kB; this is a known non-blocking limitation and should be addressed later with code splitting/performance work.

## Main Routes

- `/login`
- `/dashboard`
- `/reports`
- `/drivers`
- `/drivers/:id`
- `/attendance`
- `/payroll/periods`
- `/payroll/periods/:periodId`
- `/payrolls/:payrollId`
- `/violations`
- `/training/courses`
- `/training/results`
- `/training/evaluations`
- `/leave-requests`
- `/driver-portal`
- `/forbidden`

## Authentication And Route Protection

- Auth state is managed by `src/context/AuthContext.jsx`.
- The shared Axios client and token interceptor live in `src/api/driverApi.js`.
- `PrivateRoute` protects authenticated routes and optional `requiredPermissions`.
- `getDefaultAuthorizedPath(user)` redirects users to the first authorized area.
- DRIVER redirects to `/driver-portal`.

## Permission-Based UI

Menu visibility, routes, and action buttons follow the authenticated user's permissions.

Examples:

- `payroll.view` opens payroll pages.
- `payroll.calculate` shows Generate Payroll.
- `payroll.approve` shows close/approve/reject workflow actions.
- `payroll.pay` shows Mark Paid.
- `leave.manage` shows Leave CRUD.
- `leave.approve` shows Leave Approve/Reject.
- `violation.manage` shows Violation CRUD/Appeal.
- `violation.resolve` shows Resolve.

Backend authorization remains the source of truth.

## Main Layout And UI Primitives

`MainLayout` provides:

- Sidebar navigation filtered by permissions.
- User role pill.
- Language switcher.
- Logout action.
- Responsive shell layout.

Shared UI primitives are in `src/components/ui/`:

- `Button`
- `Card`
- `PageHeader`
- `LoadingState`
- `EmptyState`
- `ErrorState`
- `TableShell`
- `ModalShell`
- `FormField`

These components are used across dashboard, reports, driver portal, CRUD pages, payroll pages, violations, and driver detail.

## Implemented Pages

- Login and Forbidden
- Dashboard
- Reports with JSON table, Excel export, and PDF export
- Drivers and Driver Detail
- Attendance
- Payroll Periods, Payroll Summary, Payroll Detail
- Violations
- Training Courses
- Training Results
- Driver Evaluations
- Leave Requests
- Driver Portal

## Driver Portal

Route: `/driver-portal`

Shown in the menu only for role `DRIVER`.

Features:

- Profile and active license display.
- Attendance tab.
- Payroll tab, limited by backend to approved/paid records.
- Leave Requests tab.
- Create Leave Request modal.
- Training Results tab.
- Violations tab.
- Filters, pagination, loading/error/empty states.
- Friendly ownership error states for unlinked/conflicting driver profiles.

The portal calls `src/api/meApi.js` and never sends `driver_id` for self-service leave creation.

## Reports UI

Reports page supports:

- Permission-filtered report type options.
- Report-specific filters.
- Summary cards.
- Dynamic tables.
- Pagination.
- Excel export.
- PDF export.
- Blob error parsing for export errors.

Export buttons are shown only when the user has `report.export` plus the relevant domain permission.

## i18n And Formatting

The frontend uses custom i18n:

- `src/i18n/I18nContext.jsx`
- `src/i18n/translations/en.js`
- `src/i18n/translations/vi.js`
- `src/components/LanguageSwitcher.jsx`

Behavior:

- EN/VI language switcher.
- Language persisted in localStorage.
- Fallback to English for missing keys.
- Locale-aware date/time/number/VND formatting through `src/utils/formatters.js`.
- Status/enum display labels through `src/utils/displayLabels.js`.
- Error-code mapping through `src/utils/errorMessages.js`.

## Responsive Behavior

Implemented UI polish includes:

- Responsive sidebar/topbar.
- Wrapping page header actions.
- Card-based filter/action areas.
- Horizontal scroll for wide tables.
- Viewport-safe modal sizing and internal scroll.
- Driver Portal tab horizontal scroll on small screens.
- Reports action/export wrapping.

## Limitations

- Frontend automated tests are not implemented yet.
- Production build has a non-blocking Vite chunk-size warning.
- Some workflows still rely on manual QA evidence.
- Driver Portal is basic self-service and does not yet include leave edit/cancel, personal payslip PDF, profile update requests, or violation appeal.

See the root `DEMO_SCRIPT.md` for the final demo flow and `qa/final-regression/` for final regression evidence.
