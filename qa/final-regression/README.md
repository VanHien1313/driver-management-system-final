# Final Regression QA Artifacts

This folder contains Phase 6.8 final regression plans, execution results, and evidence.

## Key Files

- `FINAL_REGRESSION_CHECKLIST.md`: full regression checklist.
- `FINAL_TEST_RESULTS.md`: final result tracking table.
- `TEST_DATA_READINESS.md`: data readiness and mutation safety notes.
- `api-smoke-tests.ps1`: safe PowerShell API smoke script.
- `PAYROLL_WORKFLOW_EXECUTION_PLAN.md`: controlled payroll workflow plan and actual execution notes.
- `CONTROLLED_MUTATION_TEST_GUIDE.md`: mutation workflow guidance.
- `evidence/`: screenshots and execution notes.
- `results/`: CSV outputs from smoke scripts.

## Final Recorded Status

- Total: 98
- PASS: 78
- FAIL: 0
- BLOCKED: 0
- NOT RUN: 20
- Defects: 0
- Safe API smoke: 29/29 PASS

Do not summarize this as "all tests passed" because 20 checklist items remain NOT RUN.

## Payroll Regression Evidence

Controlled payroll workflow was executed on QA data only:

- QA period ID: 5
- Period: 05/2027
- Payroll IDs: 11-17
- Generate called exactly once
- Approve/reject/mark-paid/close workflows passed
- QA payroll records are retained as evidence

Evidence files:

- `evidence/mutations/payroll/payroll-reg617d-period-created.md`
- `evidence/mutations/payroll/payroll-reg617d-generated.md`
- `evidence/mutations/payroll/payroll-reg617d-approved.md`
- `evidence/mutations/payroll/payroll-reg617d-rejected.md`
- `evidence/mutations/payroll/payroll-reg617d-paid.md`
- `evidence/mutations/payroll/payroll-reg617d-period-closed.md`
- `evidence/mutations/payroll/payroll-reg617d-retention-summary.md`

## Recommended Execution Order For Future Runs

1. Confirm dev/test database and restore capability.
2. Start backend and frontend.
3. Run backend/frontend builds.
4. Run safe API smoke tests.
5. Run manual UI checklist.
6. Prepare mutation readiness.
7. Execute only approved QA mutation workflows.
8. Save screenshots and markdown evidence under `evidence/`.
9. Update `FINAL_TEST_RESULTS.md`.
10. Record defects before any source-code fix.

## Commands

Backend:

```powershell
cd backend-node
npm run start:dev
```

Frontend:

```powershell
cd frontend
npm run dev
```

Safe API smoke:

```powershell
cd d:\Web_express
powershell -ExecutionPolicy Bypass -File .\qa\final-regression\api-smoke-tests.ps1
```

## Safety Notes

- Windows PowerShell 5.1 does not support `-SkipHttpErrorCheck`; the smoke script uses try/catch and `-UseBasicParsing`.
- Mutation tests are not part of the safe smoke script.
- Do not run mutation tests on an important database.
- Do not run Prisma migrate as part of regression.
- Do not write access tokens or passwords to evidence.
- Do not rerun payroll Generate on a retained QA period.
