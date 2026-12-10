# Plugin investigation and adaptation plan

Date: 2026-12-10

The investigation examined the public repositories `Nutlope/hallmark`, `DietrichGebert/ponytail`, `mattpocock/skills`, and `denizbarish/claudeflare`. All four repositories declare MIT licensing at the inspected revision. This project does not copy their source, prompts, references, names, or visual assets. It adapts general engineering patterns to the Product Development Factory's existing English-first workflow.

## Hallmark

Hallmark is a UI/design quality skill. Its approach is a non-waivable floor plus a small number of deliberate creative decisions: preflight the existing project, preserve its design signals, choose a direction, build from tokens, and run automated visual/slop gates. It also records a portable design system and insists that generated concepts are not evidence of a working product.

Adapted here: UI preflight, design-system preservation, explicit responsive/accessibility/reduced-motion states, material/evidence distinction, and a design quality gate in `engineering-guardrails.md`.

Not adopted: Hallmark's theme catalog, Together AI dependency, visual vocabulary, or its website-specific slop rules as universal project requirements.

## Ponytail

Ponytail applies a smallest-safe-change ladder after understanding the real flow. Its review skill reads callers and runtime behavior instead of only the diff, ranks correctness, safety, load, tests, speed, and lean code, and reports deferred shortcuts through a debt ledger. It also exposes measured session/cost signals.

Adapted here: the change ladder, connected-flow review, `shortcut:` ownership, and the new `review-change` route. Existing `contexto.mjs` and `resumo.mjs` remain the token-budget tools; no always-on statusline or session telemetry was added.

## Matt Pocock skills

The repository separates user-invoked orchestration skills from model-invoked reusable engineering skills. Its key flow is router → domain/spec clarification → tickets with dependencies → implementation → review, with dedicated practices for domain modeling, deep modules, TDD, and retrospectives.

Adapted here: the new `select-workflow` router, explicit route dependencies, connected approval boundaries, and the intention to separate orchestration from reusable guardrails. The Factory's GDD and Sprint model remain the source of truth instead of adding an external issue tracker requirement.

## ClaudeFlare

ClaudeFlare is a Cloudflare operations plugin whose central pattern is a read-only default and a write protocol: preflight, explicit plan, source/input hash, named targets, risk and lockout warnings, user approval, apply, verification, snapshots, and rollback. Hooks guard dangerous calls and protect secret files. Its own threat model explicitly states that string-based hooks are defense in depth rather than a sandbox.

Adapted here: the generic change-plan contract and `scripts/change-plan.mjs`, approval binding to a source hash, explicit targets, verification and rollback fields, and honest limitations. Cloudflare-specific API rules, token handling, and command allowlists are intentionally not copied into a general product plugin.

## Resulting architecture

The Factory remains the manager-led product workflow. `start-new-project`, `update-this-project`, `fix-this-bug`, and `fabrica-conduzir` now share one guardrail vocabulary. `select-workflow` chooses the smallest entry point; `review-change` is the independent quality lane; change plans provide the boundary before material writes; Sprint reports remain the evidence record.

## Verification plan

1. Run the new change-plan script against a disposable fixture and verify that an unchanged source passes.
2. Modify a targeted file and verify that the plan reports `source_changed`.
3. Run the existing Node test suite for the Factory scripts.
4. Update the plugin version and reinstall only after the checks pass.
