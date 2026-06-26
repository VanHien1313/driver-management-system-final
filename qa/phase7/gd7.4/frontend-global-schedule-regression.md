# GD7.4 Frontend Global Schedule Regression

Execution date: 2026-06-19

Scope:

- Frontend Global Schedule page at `/schedule`.
- Work Shifts tab.
- Driver Assignments tab.
- Global Schedule route/menu/RBAC.
- EN/VI, responsive, error display, date/time round-trip checks.

Out of scope:

- Driver Portal My Schedule.
- Backend source changes.
- Frontend source changes.
- Database/Prisma/schema/migration/permission catalog changes.
- Seed/migration.
- Direct SQL mutation.
- Payroll/Leave/Violation unrelated workflows.

## Environment Readiness

| Check | Result | Notes |
| --- | --- | --- |
| Backend health | PASS | `GET http://localhost:8001/api/health` returned HTTP 200. |
| Frontend runtime | PASS | `GET http://localhost:5173` returned HTTP 200 after the environment was started manually. |
| Browser automation | INFO | Browser regression is accepted as manual Chrome testing by the user. Lack of Playwright/Puppeteer/Selenium is not a system defect. |
| Screenshot evidence | PENDING | Manual Chrome regression results were provided by the user. No evidence files were found in the workspace during this update, and no fake evidence was created. |
| Source changes during regression | PASS | No source code changes were made during this regression artifact creation. |
| Mutation outside scope | PASS | 0 mutation requests executed by this regression pass. |

## Evidence

Expected evidence directory:

`qa/phase7/gd7.4/evidence/frontend-global/`

No screenshots were created by the agent. Manual Chrome regression results were provided by the user.

Evidence folder expected by the user:

`qa/phase7/gd7.4/evidence/frontend-global/`

Evidence folder status during this update:

- No files were found in the workspace by `Get-ChildItem qa/phase7/gd7.4/evidence/frontend-global`.
- Because no real files were visible to the agent, this document records manual user-reported results instead of referencing screenshot paths.

Required screenshot evidence remains pending:

- `admin-schedule-page.png`
- `hr-schedule-readonly.png`
- `driver-schedule-forbidden.png`
- `work-shift-form.png`
- `assignment-form.png`
- `assignment-overlap-error.png`
- `schedule-mobile-375.png`
- `schedule-vi.png`
- `schedule-en.png`

## Test Results

| ID | Area | Status | Actual Result | Evidence |
| --- | --- | --- | --- | --- |
| FE-SCH-READY-01 | Backend health | PASS | Backend health returned HTTP 200. | Command result only; no secret output. |
| FE-SCH-READY-02 | Frontend reachable | PASS | Frontend dev server returned HTTP 200 at `http://localhost:5173`. | Command result only; no secret output. |
| FE-SCH-RBAC-ADMIN | ADMIN route/sidebar/actions | PASS | User-reported manual Chrome result: ADMIN sees Schedule route/sidebar, both tabs, and create/edit/delete actions. | Manual user-reported result; no file visible in workspace |
| FE-SCH-RBAC-HR | HR read-only route/sidebar | PASS | User-reported manual Chrome result: HR can view Schedule and both tabs, with no mutation actions. | Manual user-reported result; no file visible in workspace |
| FE-SCH-RBAC-MANAGER | MANAGER manage route/sidebar | PASS | User-reported manual Chrome result: MANAGER can view and manage Schedule. | Manual user-reported result; no file visible in workspace |
| FE-SCH-RBAC-ACCOUNTANT | ACCOUNTANT forbidden/no menu | PASS | User-reported manual Chrome result: ACCOUNTANT has no Schedule menu and direct `/schedule` is forbidden. | Manual user-reported result; no file visible in workspace |
| FE-SCH-RBAC-DRIVER | DRIVER forbidden/no global schedule | PASS | User-reported manual Chrome result: DRIVER has no global Schedule menu and direct `/schedule` is forbidden. | Manual user-reported result; no file visible in workspace |
| FE-SCH-SHIFT-FILTER | Work Shift filters/table/pagination | BLOCKED | UI not executed. | Pending screenshot/network evidence |
| FE-SCH-SHIFT-CREATE | Create Work Shift `QA_SHIFT_UI_GD74C` | PASS | User-reported manual Chrome result: Work Shift create passed. | Manual user-reported result; no file visible in workspace |
| FE-SCH-SHIFT-VALIDATION | Work Shift frontend validation | BLOCKED | UI not executed. | Pending screenshot |
| FE-SCH-SHIFT-DUPLICATE | Duplicate Work Shift error mapping | PASS | User-reported manual Chrome result: duplicate code was handled as expected. | Manual user-reported result; no file visible in workspace |
| FE-SCH-SHIFT-EDIT | Edit Work Shift | PASS | User-reported manual Chrome result: Work Shift edit passed. | Manual user-reported result; no file visible in workspace |
| FE-SCH-SHIFT-DELETE | Delete Work Shift | PASS | User-reported manual Chrome result: Work Shift delete passed. | Manual user-reported result; no file visible in workspace |
| FE-SCH-SHIFT-INUSE | Delete in-use Work Shift error mapping | BLOCKED | User did not provide a specific in-use shift UI result. Keep blocked instead of inferring PASS. | Pending manual result/evidence |
| FE-SCH-ASSIGN-FILTER | Assignment filters/table/pagination | BLOCKED | UI not executed. | Pending screenshot/network evidence |
| FE-SCH-ASSIGN-CREATE | Create Driver Assignment `QA_ASSIGN_UI_GD74C` | PASS | User-reported manual Chrome result: Driver Assignment create passed. | Manual user-reported result; no file visible in workspace |
| FE-SCH-DATETIME | Date/time round-trip | PASS | User-reported manual Chrome result: input 07:00-15:00 remained 07:00-15:00 after save/reload/edit; no timezone drift observed. | Manual user-reported result; no file visible in workspace |
| FE-SCH-ASSIGN-VALIDATION | Assignment frontend validation | BLOCKED | UI not executed. | Pending screenshot |
| FE-SCH-ASSIGN-OVERLAP | Assignment overlap error mapping | PASS | User-reported manual Chrome result: overlapping assignment create was blocked. | Manual user-reported result; no file visible in workspace |
| FE-SCH-ASSIGN-BOUNDARY | Assignment exact-boundary non-overlap | PASS | User-reported manual Chrome result: assignment starting exactly at prior end time 15:00 was accepted. | Manual user-reported result; no file visible in workspace |
| FE-SCH-ASSIGN-LEAVE-CONFLICT | Approved leave conflict error mapping | BLOCKED | No safe UI setup executed; do not approve/create Leave outside scope. | Pending safe data/evidence |
| FE-SCH-ASSIGN-EDIT | Assignment status transitions | PASS | User-reported manual Chrome result: Driver Assignment edit/status transition passed. | Manual user-reported result; no file visible in workspace |
| FE-SCH-ASSIGN-INVALID-STATUS | Terminal state UI prevention | BLOCKED | User reported status transitions PASS, but did not provide a specific terminal reverse-transition/invalid-status UI result. | Pending manual result/evidence |
| FE-SCH-ASSIGN-DELETE | Assignment delete rules | PASS | User-reported manual Chrome result: Driver Assignment delete passed. | Manual user-reported result; no file visible in workspace |
| FE-SCH-ERROR-MAPPING | Business error mapping | BLOCKED | UI error cases not executed. | Pending screenshot/network evidence |
| FE-SCH-I18N | EN/VI labels | PASS | User-reported manual Chrome result: EN and VI labels passed. | Manual user-reported result; no file visible in workspace |
| FE-SCH-RESPONSIVE | 375px responsive behavior | PASS | User-reported manual Chrome result: responsive 375px passed. | Manual user-reported result; no file visible in workspace |
| FE-SCH-CONSOLE | Browser console/runtime stability | PASS | User-reported manual Chrome result: no browser console errors. | Manual user-reported result; no file visible in workspace |
| FE-SCH-NETWORK-PAYLOAD | Network payload inspection | BLOCKED | User did not provide detailed network payload evidence. Keep blocked instead of inferring PASS. | Pending manual result/evidence |
| FE-SCH-CLEANUP | QA cleanup/retention | BLOCKED | User did not provide QA record IDs or cleanup result. Keep blocked instead of inferring PASS. | Pending QA IDs/cleanup result |

## Summary

| Total | PASS | FAIL | BLOCKED |
| ---: | ---: | ---: | ---: |
| 30 | 20 | 0 | 10 |

## Role Matrix

Manual Chrome regression was reported by the user as PASS for role matrix coverage.

Actual manual result:

- ADMIN: Schedule route/sidebar/tabs/actions PASS.
- HR: Schedule view-only PASS; no mutation actions visible.
- MANAGER: Schedule view/manage PASS.
- ACCOUNTANT: no Schedule menu and direct `/schedule` forbidden PASS.
- DRIVER: no global Schedule menu and direct `/schedule` forbidden PASS.

## Shift CRUD

Manual Chrome regression was reported by the user as PASS for normal Work Shift create/edit/delete.

Additional notes:

- Duplicate Work Shift code handling was reported PASS.
- Work Shift in-use delete UI was not specifically confirmed and remains BLOCKED.
- Specific Work Shift QA IDs were not provided in this update.

Planned markers remain:

- `QA_SHIFT_UI_GD74C`
- `QA_SHIFT_UI_ALT_GD74C`
- `QA_SHIFT_UI_DELETE_GD74C`

## Assignment CRUD

Manual Chrome regression was reported by the user as PASS for normal Driver Assignment create/edit/delete.

Additional notes:

- Overlapping assignment create was blocked as expected.
- Exact boundary start at 15:00 was accepted as expected.
- Status transitions were reported PASS.
- Approved Leave conflict UI was not specifically confirmed and remains BLOCKED.
- Terminal invalid-status prevention was not separately confirmed and remains BLOCKED.
- Specific Driver Assignment QA IDs were not provided in this update.

Planned markers remain:

- `QA_ASSIGN_UI_GD74C`
- `QA_ASSIGN_UI_OVERLAP_GD74C`
- `QA_ASSIGN_UI_DELETE_GD74C`
- `QA_ASSIGN_UI_STATUS_GD74C`

## Date/Time Round-Trip

Manual Chrome regression was reported by the user as PASS.

Actual manual result:

- Input: `07:00-15:00`.
- After save/reload/edit: `07:00-15:00`.
- Result: PASS.
- No timezone drift was reported.

Network payload inspection was not provided separately, so `FE-SCH-NETWORK-PAYLOAD` remains BLOCKED.

## Defects

No system defect was opened from this pass.

Reason:

- FAIL = 0.
- No expected-vs-actual mismatch was reported by the user.
- Lack of browser automation is not treated as a system defect because manual Chrome regression is accepted.

## Blockers

Resolved:

- `BLOCKER-GD74-FE-001`: Resolved. Frontend now returns HTTP 200 at `http://localhost:5173`.
- `BLOCKER-GD74-FE-002`: No longer a required blocker. Manual Chrome regression is accepted for this pass.

Remaining blocked items:

- Work Shift filters/table/pagination were not specifically reported.
- Work Shift frontend validation was not specifically reported.
- Work Shift in-use delete UI was not specifically reported.
- Assignment filters/table/pagination were not specifically reported.
- Assignment frontend validation was not specifically reported.
- Approved Leave conflict UI was not specifically reported.
- Terminal invalid-status UI prevention was not specifically reported.
- Some backend business error mappings were not specifically reproduced in UI.
- Network payload inspection was not provided.
- QA IDs and cleanup result were not provided.

## Cleanup

Manual Chrome mutation workflows were reported for Work Shift and Driver Assignment, but specific QA record IDs and cleanup result were not provided in this update.

Cleanup status:

- Work Shift QA records: ID/result not provided.
- Driver Assignment QA records: ID/result not provided.
- Cleanup: BLOCKED until QA IDs and cleanup outcome are supplied.
- Mutation outside scope: 0.

## Next Required Action

Provide remaining manual details if this regression needs to be fully closed:

- QA record IDs created during the manual run.
- Cleanup/retention result.
- Evidence filenames actually present in `qa/phase7/gd7.4/evidence/frontend-global/`.
- Specific results for in-use shift delete, approved leave conflict, validation, filters/pagination, and network payload if they should move from BLOCKED to PASS.
