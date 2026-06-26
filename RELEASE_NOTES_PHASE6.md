# Release Notes - Phase 6

Recommended tag: `v0.6.0-phase6`

## Overview

Phase 6 stabilizes the Driver Management System before Phase 7.

The current application uses:

- NestJS backend in `backend-node/`
- React/Vite frontend in `frontend/`
- Existing SQL Server database schema

This checkpoint includes authentication, permission-based RBAC, reporting, driver self-service, i18n, UI polish, and final regression artifacts.

## Completed Capabilities

- JWT authentication.
- Permission-based RBAC.
- Roles: ADMIN, HR, MANAGER, ACCOUNTANT, DRIVER.
- Backend permission guards and decorators.
- Frontend route, menu, and action gating.
- Dashboard.
- Reports JSON, Excel, and PDF exports.
- Leave workflow.
- Violation workflow.
- Payroll workflow.
- Driver Portal through ownership-scoped `/api/me/*`.
- English/Vietnamese i18n.
- Locale-aware date, number, and VND formatting.
- Responsive UI polish.
- Shared UI primitives.

## Security

- Backend permission guards protect global business APIs.
- Frontend route, menu, and action gating mirror the permission model for user experience.
- DRIVER has no global module permissions.
- Driver self-service ownership is resolved from the JWT-authenticated account.
- Self-service clients do not provide trusted `driver_id`.
- Citizen ID is masked in driver profile responses.
- Auth hash/salt fields are not returned through profile APIs.
- Driver payroll self-service returns only `approved` and `paid` records.

## Final QA

- Health: HTTP 200.
- Database connected: true.
- Safe API smoke: 29/29 PASS.
- Total regression tests: 98.
- PASS: 78.
- FAIL: 0.
- BLOCKED: 0.
- NOT RUN: 20.
- Defects: 0.

Do not summarize this checkpoint as all tests passed because 20 regression checklist items remain NOT RUN.

Final smoke output:

- `qa/final-regression/results/phase6-final-smoke.csv`

## Controlled Workflow Evidence

Executed controlled regression workflows:

- Low-risk CRUD workflows.
- Manager RBAC UI action visibility evidence.
- Leave Approve/Reject.
- Violation Appeal/Resolve.
- Payroll workflow.

Payroll evidence:

- QA period ID: 5.
- Period: 05/2027.
- Payroll IDs: 11-17.
- Generate called exactly once.
- Approve, Reject, Mark Paid, and Close Period passed.
- QA records are retained in the dev database as evidence.

Evidence folder:

- `qa/final-regression/evidence/`

## Build Verification

Final checkpoint build logs were not supplied with this release artifact request.

Recorded regression results in `qa/final-regression/FINAL_TEST_RESULTS.md` include:

- Backend build: PASS.
- Frontend build: PASS, with a non-blocking Vite chunk-size warning.

Release checklist readiness remains pending final build-log confirmation unless those recorded regression build entries are accepted as the final build evidence.

## Known Limitations

- 20 regression tests remain NOT RUN.
- Vite production bundle has a non-blocking chunk-size warning over 500 kB.
- Automated frontend test runner is not implemented yet.
- Backend automated E2E coverage is limited.
- PDF Unicode rendering can depend on deployment font availability.
- Driver Portal is basic self-service.
- Production deployment hardening is not complete.
- QA payroll/leave/violation records may remain in the dev database as evidence.

## Future Roadmap

Planned/future items:

- My Schedule/Shifts.
- Leave edit/cancel.
- Personal payslip PDF.
- Driver violation appeal.
- Profile update requests.
- Notifications.
- Automated E2E and frontend testing.
- Deployment, performance, and security hardening.

These roadmap items are not part of the current implemented Phase 6 scope.
