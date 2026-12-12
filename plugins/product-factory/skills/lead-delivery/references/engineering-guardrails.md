# Engineering guardrails

This reference combines the factory's delivery rules with four complementary engineering patterns: deliberate design quality, the smallest safe change, a routed specification-to-delivery flow, and approval-bound reversible changes.

## 1. Route before work

Classify the request before reading deeply:

- New product or a material new capability: `start-new-project`.
- Existing product change: `update-this-project`.
- Reproducible defect with a bounded correction: `fix-this-bug`.
- Review, audit, or over-engineering concern: `review-change` or `analyze-project`.
- Approved implementation: `lead-delivery` / `fabrica-conduzir`.

If more than one route applies, choose the smallest entry route and record the next route as a dependency. Do not silently turn a bug fix into a redesign.

## 2. Preflight evidence

Before proposing a change, record the project root, branch or version, runtime, entry points, relevant files, existing design system, data flow, tests, expected load, deployment path, and rollback path. Label every statement `observed`, `inferred`, or `unverified`.

For UI work, inspect existing fonts, tokens, palette, spacing, motion libraries, framework, screenshots or a running product before choosing a visual direction. Preserve an existing design system unless the user explicitly requests a redesign. Never invent metrics, testimonials, logos, or product evidence.

## 3. Smallest safe change ladder

After understanding the real flow, stop at the first option that satisfies the acceptance criteria:

1. Do not add anything if the request is already satisfied.
2. Reuse an existing project capability.
3. Use the standard library or native platform feature.
4. Reuse an installed dependency.
5. Prefer a small local implementation.
6. Add an abstraction, dependency, or refactor only when evidence shows it is necessary.

This ladder must never remove validation, security, accessibility, error handling, or a required regression test. If a deliberate shortcut remains, record it as `shortcut:` with an owner and revisit condition.

## 4. Change plan and approval binding

Before material writes, create a change plan containing:

- unique plan id and purpose;
- explicit target files, resources, or entities;
- base revision and source hash when available;
- alternatives considered and selected option;
- risk, lockout or data-loss warnings;
- preflight, verification, and acceptance commands;
- rollback steps and known non-reversible effects;
- required user approval and approval state.

Approval applies only to the exact plan and its source hash. If the target, source, risk, or acceptance criteria changes, invalidate the plan and request approval again. Never treat a natural-language “looks good” from an earlier plan as approval for a changed plan.

## 5. Review and evidence

Review the changed code and its callers, tests, README, configuration, and real execution path. Rank findings by correctness, safety, load, testability, speed, and unnecessary complexity. Each finding needs an id, severity, evidence location, impact, correction criterion, and residual risk.

Completion requires a reproducible verification result, not merely a successful edit. State what was not checked and why.

## 6. Orchestration enforcement

The manager must create `.product-factory/orchestration.json` with `scripts/orchestrator.mjs` before delegation. A specialist is authorized only by a `dispatch` in the active stage. The dispatch names the role, task, and expected artifact. A specialist without an authorized dispatch must return `blocked`; it must not select a different task. A stage cannot advance until every dispatch is completed, the required artifact exists, and the user explicitly approves the stage. The orchestrator is a workflow guard, not an operating-system sandbox; the host still controls which tools and agent types are available.

## 7. Design quality gate

For a UI or visual change, the report must include the preserved design signals, the new visual direction, the primary user action, responsive behavior, focus-visible behavior, reduced-motion behavior, empty/loading/error states, and the material used. Run the available UI checks or capture the real screen. A generated concept image is not evidence that the implementation works.
