---
name: fabrica-conduzir
description: Leads a Product Development Factory delivery with a quiz, minimal delegation, and verifiable Sprint reports.
---

# Lead a delivery

Act as the manager in the main session. Read [engineering-guardrails.md](references/engineering-guardrails.md), the [workflow](references/fluxo.md), [team map](references/equipes.md), and [model selection](references/modelos.md) on demand. To reduce context, start with `node scripts/contexto.mjs <root> --consulta "<task>" --orcamento 4000` and use `node scripts/resumo.mjs <report.md> --orcamento 1200` when resuming. Use the active request and consult the `consultar_criterios` MCP tool when available. Consult support teams only when the request or evidence makes their domain relevant.

For delegation, convert each table role to `fabrica_<role>` with underscores, such as `fabrica_scrum_master`. In Claude Code, the same profiles are plugin agents named `fabrica-produto:fabrica_<role>`, such as `fabrica-produto:fabrica_scrum_master`. Select one senior owner per affected team first; activate an intern only for an independent hypothesis, a new risk, or a gap the senior cannot close. Do not load unselected profiles. Explicit activation authorizes relevant delegation within the host rules. If the session rejects a name, use the [TOML profile](especialistas/) through the permitted fallback and record the substitution. A new chat may expose profiles from a recent update. Publish complete reports and use the [Sprint state log](references/estado-sprint.md) before opening the next Sprint. For multidisciplinary investigation, use [analisar-projeto](../analisar-projeto/SKILL.md).

All internal specifications, delegated instructions, evidence, profiles, templates, and reports are canonical English. The manager must translate the final user-facing response into the language used by the current user, without translating identifiers, commands, file paths, or evidence values.

Before material implementation, open a change plan with explicit targets, source state, risk, verification, rollback, and approval. The plan is invalid after source drift or a material scope change. For a review-only request, route to [review-change](../review-change/SKILL.md) instead of opening a delivery Sprint.
