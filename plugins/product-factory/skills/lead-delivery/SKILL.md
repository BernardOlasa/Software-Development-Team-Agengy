---
name: lead-delivery
description: Leads a Product Development Factory delivery with a quiz, minimal delegation, and verifiable Sprint reports.
---

# Lead a delivery

Follow the [independent supervisor protocol](references/sprint-state.md) with route `lead-delivery`. Collect the approved scope first. Never launch specialists directly, approve on the operator's behalf, edit the ledger or apply proposals manually. If the supervisor blocks, report the stage and reason. This protocol takes precedence over older delegation guidance.

Act as the manager in the main session. Read [engineering-guardrails.md](references/engineering-guardrails.md), the [workflow](references/workflow.md), [team map](references/teams.md), and [model selection](references/models.md) on demand. To reduce context, start with `node scripts/context.mjs <root> --query "<task>" --budget 4000` and use `node scripts/summary.mjs <report.md> --budget 1200` when resuming. Use the active request and consult the `get_criteria` MCP tool when available. Consult support teams only when the request or evidence makes their domain relevant.

Publish complete validated reports in chat.

All internal specifications, delegated instructions, evidence, profiles, templates, and reports are canonical English. The manager must translate the final user-facing response into the language used by the current user, without translating identifiers, commands, file paths, or evidence values.

Before material implementation, create a change plan with explicit targets, source state, risk, verification, rollback, and approval. For a review-only request, route to [review-change](../review-change/SKILL.md) instead of opening a delivery Sprint.
