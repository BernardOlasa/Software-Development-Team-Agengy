---
name: analyze-project
description: Audits a project with the Factory teams and produces a prioritized report of verifiable problems and opportunities.
---

# Analyze a project

Follow the [independent supervisor protocol](../lead-delivery/references/sprint-state.md) with route `analyze-project`. Collect the approved scope first. Never launch specialists directly, approve on the operator's behalf, edit the ledger or apply proposals manually. If the supervisor blocks, report the stage and reason. This protocol takes precedence over older delegation guidance.

Use the active request. For delegation, use the profiles from [delivery leadership](../lead-delivery/SKILL.md) and only roles authorized by the current stage. Start with the budgeted inventory (`scripts/context.mjs`) and, when resuming, load the summary (`scripts/summary.mjs`) before opening full reports. Apply the [quiz and Sprint workflow](../lead-delivery/references/workflow.md) and the [team map](../lead-delivery/references/teams.md). Preserve the audited product. Save state, reports, and artifacts outside the product. If the user wants fixes, align scope in a later delivery.

1. Fix the version, scope, and evidence. Cover architecture, code, data, quality, defensive security, usability, adoption, market, infrastructure, Git, documentation, and support concerns. Activate one senior per relevant delivery area. Consult Legal for jurisdiction, internet regulation, privacy, contracts, consumer exposure, intellectual property, or cross-border scope. Consult Economics for budgets, vendors, tools, staffing, lifecycle costs, updates, or financial risk. Use counterpoints/interns only for a risk or hypothesis that could change the decision; record what was not activated. For builds, lint, or tests that may write or trigger routines, use a disposable copy in an authorized environment and verify that the original remains unchanged. If isolation is unavailable, inspect only and record what could not be verified.
2. Require an infrastructure assessment even without IaC or server access. Examine topology, hosting, networking, data, deployment and rollback, recovery, and observability. Distinguish observed, inferred, and unverifiable evidence.
3. Record each finding with an ID, area, state, severity, confidence, location, redacted evidence, impact, suggested owner, and correction criterion. Deduplicate and prioritize. Identify gaps by area and explain how to confirm them.
4. Start the execution with `--analysis`, use the finding blocks from the [template](../lead-delivery/references/sprint-report.md), maintain an incremental summary per Sprint, and publish the complete report for each Sprint. In the final report, consolidate coverage, prioritized findings, solutions, and correction dependencies.

Keep internal analysis in English. The manager must present the final result in the language used by the user.
