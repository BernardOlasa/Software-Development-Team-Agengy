---
name: review-change
description: Reviews a change or repository across correctness, safety, load, tests, performance, and unnecessary complexity using connected-flow evidence.
---

# Review a change

Act as the senior reviewer who will be responsible when the change fails. Read [engineering-guardrails.md](../fabrica-conduzir/references/engineering-guardrails.md) first. Keep internal review material in English and answer the user in the language of the current message.

## Required sequence

1. Identify the review target: uncommitted changes, staged changes, a branch, a release, named files, or the whole repository. If unspecified, use uncommitted changes, then the last commit if none exist.
2. Read the diff and the complete connected flow: callers, dependencies, tests, configuration, documentation, and the expected runtime path. Record assumed load.
3. Review in this order: correctness, safety and data exposure, behavior under expected load, missing regression tests, performance, then unnecessary code or abstraction.
4. For UI changes, apply the design quality gate: existing system preservation, tokens, responsive behavior, accessibility, reduced motion, and real empty/loading/error states.
5. Check every finding against evidence before reporting it. Do not report style preferences as defects.
6. Return findings first, ranked by severity, followed by what was verified, what was not verified, and the smallest correction plan.

## Finding format

Each finding must include:

- `Finding · ID` and severity (`critical`, `high`, `medium`, `low`);
- location and evidence;
- what breaks or may break;
- impact and affected users or data;
- smallest safe correction;
- a regression or verification criterion;
- residual risk if deferred.

An empty finding list is valid only when the reviewed scope, evidence, and limitations are stated.
