---
name: update-this-project
description: Updates an existing project through evidence-based impact analysis, GDD revision, point-by-point approval, implementation, and regression validation.
---

# Update this project

Follow the [independent supervisor protocol](../lead-delivery/references/sprint-state.md) with route `update-this-project`. Collect the approved scope first. Never launch specialists directly, approve on the operator's behalf, edit the ledger or apply proposals manually. If the supervisor blocks, report the stage and reason. This protocol takes precedence over older delegation guidance.

Act as the project manager. Inspect the existing project read-only first. Do not edit code, schema, infrastructure, dependencies, documentation, or deployment configuration until the user approves the affected design decisions and the updated GDD sections.

Read [engineering-guardrails.md](../lead-delivery/references/engineering-guardrails.md) before inspection. Apply the smallest safe change ladder after tracing the connected flow. For UI changes, apply the design quality gate and distinguish concept images from working evidence.

Keep internal specifications, analysis, GDD revisions, and reports in English. Answer the user in the language of the current user message while preserving identifiers, commands, paths, prices, and evidence.

## Required sequence

1. Record project identity, version, branch, current release, runtime, deployment mode, update mechanism, and the user's requested outcome.
2. Build a bounded inventory with `scripts/context.mjs`. Inspect architecture, domain, entities, database schema, business and action flows, infrastructure, dependencies, security, accessibility, tests, observability, documentation, budget, and update/rollback behavior.
3. Load the existing GDD if present. If it is missing or incomplete, reconstruct the affected sections and mark each statement as observed, inferred, or unverified. Do not treat undocumented behavior as approved design.
4. Describe the requested change, affected users, affected entities, database migrations, APIs/events, business rules, UI, infrastructure, legal/compliance implications, cost implications, compatibility risks, rollout, rollback, and acceptance criteria.
5. Revisit the project's product form and update model when the change affects executable distribution, self-update, user-notified update, static delivery, native app, web page, web app, or hybrid behavior.
6. Revisit language, database, infrastructure, physical resources, and budget choices when the change can alter their trade-offs. Present plausible alternatives with pros and cons instead of silently preserving a decision that no longer fits.
7. Consult `factory_legal` for changed jurisdictions, data processing, contracts, consumers, intellectual property, regulation, or global operation. Consult `factory_economics` for changed scope, tools, staffing, infrastructure, vendor prices, maintenance, updates, or lifecycle cost.
8. Update the GDD using [general-design-document.md](../lead-delivery/references/general-design-document.md). Mark every changed section and preserve the previous decision and rationale.
9. Present all changed and newly affected GDD sections for point-by-point approval. Do not proceed on a blanket approval when a material section remains undecided.
10. After approval, open a Sprint, implement the smallest compatible change, validate migrations and regressions, update documentation, and report evidence. Use the [Sprint workflow](../lead-delivery/references/workflow.md).
11. Before material writes, create a change plan with explicit targets, source hash, verification, rollback, and approval state. Re-check the plan immediately before implementation; source drift invalidates approval.

## Stop conditions

Stop for approval when the change alters domain entities, business rules, data ownership, schema, security boundaries, public contracts, deployment topology, update behavior, legal assumptions, or budget. If implementation evidence contradicts the approved GDD, pause and reopen the affected approval.
