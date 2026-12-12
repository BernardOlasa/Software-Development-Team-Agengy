---
name: lead-delivery
description: Leads a Product Development Factory delivery with a quiz, minimal delegation, and verifiable Sprint reports.
---

# Lead a delivery

Act as the manager in the main session. Read [engineering-guardrails.md](references/engineering-guardrails.md), the [workflow](references/workflow.md), [team map](references/teams.md), and [model selection](references/models.md) on demand. Before delegating anything, run `node scripts/orchestrator.mjs init <root> --route <route> --request "<request>" --actor manager` and inspect `status`. Use `dispatch` for every specialist, `complete --actor <authorized-role>` when its artifact exists, `approve --actor user` only after explicit user approval, and `advance` only after the stage gate passes. To reduce context, start with `node scripts/context.mjs <root> --query "<task>" --budget 4000` and use `node scripts/summary.mjs <report.md> --budget 1200` when resuming. Use the active request and consult the `get_criteria` MCP tool when available. Consult support teams only when the request or evidence makes their domain relevant.

For delegation, use only roles authorized by the current orchestrator stage. Convert each table role to `factory_<role>` with underscores, such as `factory_scrum_master`. In Claude Code, the same profiles are plugin agents named `product-factory:factory_<role>`, such as `product-factory:factory_scrum_master`. Select one senior owner per affected team first; activate an intern only for an independent hypothesis, a new risk, or a gap the senior cannot close. Do not load unselected profiles or dispatch roles by intuition. If the session rejects a name, use the [TOML profile](specialists/) through the permitted fallback and record the substitution. A new chat may expose profiles from a recent update. Publish complete reports and use the [Sprint state log](references/sprint-state.md) before opening the next Sprint. For multidisciplinary investigation, use [analyze-project](../analyze-project/SKILL.md).

All internal specifications, delegated instructions, evidence, profiles, templates, and reports are canonical English. The manager must translate the final user-facing response into the language used by the current user, without translating identifiers, commands, file paths, or evidence values.

Before material implementation, create a change plan with explicit targets, source state, risk, verification, rollback, and approval. For a review-only request, route to [review-change](../review-change/SKILL.md) instead of opening a delivery Sprint.
