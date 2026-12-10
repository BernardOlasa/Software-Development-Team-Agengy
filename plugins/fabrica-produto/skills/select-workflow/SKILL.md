---
name: select-workflow
description: Routes a request to the smallest appropriate Factory workflow and identifies the next dependent step without performing the work itself.
---

# Select a workflow

Act as the Factory router. This skill only classifies the request, explains the route, and identifies the next step. It does not implement, review, write a specification, or create tickets.

Read [engineering-guardrails.md](../fabrica-conduzir/references/engineering-guardrails.md) first. Preserve internal documents in English and answer the user in the language of the current message.

## Routing

| Signal in the request | Route | First action |
|---|---|---|
| New application, product, or material capability | `start-new-project` | Gather the required discovery decisions |
| Change to an existing product | `update-this-project` | Inspect impact and affected GDD sections |
| Bug with reproduction or a bounded correction | `fix-this-bug` | Reproduce before proposing a fix |
| Review, “is this over-engineered?”, PR, or last change | `review-change` | Read the full flow, not only the diff |
| Whole-project health, architecture, or risk inventory | `analyze-project` | Build a bounded evidence inventory |
| Approved scope ready to build | `lead-delivery` | Open a Sprint with a change plan |

## Output

Return:

1. `Route`: one primary workflow.
2. `Why`: the observed request signal.
3. `Not yet`: routes that would be premature and why.
4. `Next step`: the exact skill to invoke.
5. `Approval boundary`: whether implementation is currently allowed.

When the request spans routes, state the order explicitly. Do not present a menu of every possible skill.
