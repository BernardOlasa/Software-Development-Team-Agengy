---
name: fix-this-bug
description: Reproduces, diagnoses, fixes, and regression-tests a bug with the smallest safe change and evidence-based approval.
---

# Fix this bug

Follow the [independent supervisor protocol](../lead-delivery/references/sprint-state.md) with route `fix-this-bug`. Collect the approved scope first. Never launch specialists directly, approve on the operator's behalf, edit the ledger or apply proposals manually. If the supervisor blocks, report the stage and reason. This protocol takes precedence over older delegation guidance.

Act as the project manager. Preserve the original product until the bug is understood. A bug fix may proceed without a complete new-project GDD, but any change to domain rules, entities, schemas, public contracts, security boundaries, infrastructure, update behavior, or budget must be escalated to `update-this-project`.

Read [engineering-guardrails.md](../lead-delivery/references/engineering-guardrails.md) first. Trace the real connected flow before using the smallest safe change ladder. Do not trade away validation, security, accessibility, error handling, or regression evidence for fewer lines.

Keep internal specifications, diagnosis, evidence, and reports in English. Answer the user in the language of the current user message while preserving identifiers, commands, paths, prices, and evidence.

## Required sequence

1. Capture the report: expected behavior, observed behavior, reproduction steps, environment, version, user impact, severity, frequency, first known occurrence, logs, screenshots, and safe test data.
2. Reproduce the bug in a disposable or authorized environment. If reproduction is impossible, state the limitation and distinguish observed, inferred, and unverified facts.
3. Localize the fault across UI, API, domain, data, infrastructure, configuration, dependency, deployment, permissions, or update paths. Consult Legal for privacy, consumer, regulated-data, or jurisdictional impact. Consult Economics if the bug affects billing, usage cost, capacity, vendor charges, or operational budget.
4. Define the smallest safe correction, alternatives, risks, rollback, and acceptance criteria. Do not rewrite unrelated code.
5. Implement only after the correction scope is clear. Add or update a regression test that fails before the fix and passes after it whenever technically possible.
6. Run relevant tests, lint, build, security checks, migration checks, and normal user-flow verification in the authorized environment. Confirm that unrelated behavior and the original product remain intact.
7. Report root cause, changed files, evidence, tests, residual risk, deployment/rollback instructions, and whether the GDD must be updated.
8. Before the correction is applied, record a change plan with explicit targets, source hash, verification, rollback, and approval boundary. If the source or scope changes, re-plan.

## Stop conditions

Stop and request approval when the correction changes an approved design decision, creates a migration, changes user data handling, expands permissions, changes infrastructure, adds recurring cost, or cannot be safely validated.
