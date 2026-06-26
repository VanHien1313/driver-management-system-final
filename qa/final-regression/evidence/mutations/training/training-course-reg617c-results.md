# Training Course CRUD Evidence - REG617C

Date: 2026-06-17
Tester: Controlled PowerShell API regression
Related test: TRN-02
Scope: Training Course CRUD only
Mutation outside scope: 0

No token or password is recorded in this evidence.

## QA Record

| Field | Value |
| --- | --- |
| Course ID | 5 |
| Course code | `QA_COURSE_FIX_REG617C` |
| Initial name | `QA Course Fix REG617C` |
| Updated name | `QA Course Fix REG617C Updated` |
| Initial status | `scheduled` |
| Updated status | `ongoing` |

## Results

| Step | Expected | Actual | Result |
| --- | --- | --- | --- |
| Create | New active course with code `QA_COURSE_FIX_REG617C` | API create returned course ID 5 with status `scheduled` | PASS |
| Verify create | Detail GET returns course ID 5 | Detail GET returned HTTP 200 | PASS |
| Update | Non-unique fields update while course code stays unchanged | Name changed to `QA Course Fix REG617C Updated`; status changed to `ongoing`; pass score changed to 70; mandatory flag changed to true | PASS |
| Verify update | Detail GET returns updated values | Detail GET returned updated name/status | PASS |
| Delete | QA course is deleted/soft-deleted via API | DELETE returned HTTP 204 | PASS |
| Verify cleanup | Detail GET no longer returns active course | Post-delete GET returned HTTP 404 | PASS |

## Cleanup

| Entity | Record ID | QA marker | Cleanup status |
| --- | ---: | --- | --- |
| Training course | 5 | `QA_COURSE_FIX_REG617C` | Deleted by API; post-delete GET returned 404 |

