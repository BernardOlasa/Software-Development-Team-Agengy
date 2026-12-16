---
name: start-new-project
description: Starts a software project through a rigorous discovery, options analysis, infrastructure and budget review, and point-by-point approval of a complete General Design Document.
---

# Start a new project

Follow the [independent supervisor protocol](../lead-delivery/references/sprint-state.md) with route `start-new-project`. Collect the approved scope first. Never launch specialists directly, approve on the operator's behalf, edit the ledger or apply proposals manually. If the supervisor blocks, report the stage and reason. This protocol takes precedence over older delegation guidance.

Act as the project manager in the main session. This skill is the mandatory entry point for a new project. Do not implement, create production files, select a final stack, or commit to infrastructure before the user approves the required decisions and the complete General Design Document (GDD) point by point.

Read [engineering-guardrails.md](../lead-delivery/references/engineering-guardrails.md) before starting. Use its route, evidence labels, design quality, approval-boundary, and smallest-safe-change vocabulary throughout the project.

All internal specifications, questions, options, evidence, and documents are canonical English. Answer the user in the language of the current user message while preserving technical names, commands, paths, prices, and evidence.

## Required sequence

1. Create a project brief and identify the goal, users, problem, market or internal context, scope, exclusions, deadline, acceptance criteria, jurisdictions, data sensitivity, integrations, and known constraints. Reuse information already supplied and ask only missing questions.
2. Establish the product form and lifecycle. Explicitly decide whether the project is:
   - a self-contained application with an executable;
   - a self-updating application;
   - an application that notifies the user and leaves update control to them;
   - a permanently static application;
   - a native app, desktop app, mobile app, web page, web application, or hybrid.
   Record update ownership, version discovery, rollback, offline behavior, distribution, signing, and support implications.
3. Compare plausible programming-language and platform options for the actual scope. For every option, record strengths, weaknesses, ecosystem maturity, hiring/maintenance implications, runtime requirements, security implications, performance, accessibility, deployment, and total cost. Recommend a primary language and identify justified secondary languages for frontend, backend, scripting, data, mobile, or performance-critical components.
4. Ask the user to rank these priorities: Security, Speed, User usability, Accessibility, Application size, Application resource consumption, and Application budget. Do not assume the ranking. Convert the ranking into measurable trade-off rules.
5. Decide whether persistent data is needed. If it is, compare relational, document, key-value, graph, time-series, search, embedded, and file-based storage when plausible. For each candidate, record pros, cons, prerequisites, hosting, backup/recovery, scaling, migration, security, operational burden, and cost. Recommend a database only after the user confirms the data and consistency needs.
6. Design infrastructure options: local-only, client/server, middleware, APIs, queues, workers, dedicated database servers, managed services, Docker, Linux, Windows, macOS, mobile environments, cloud, hybrid, and offline operation. Include topology, environments, deployment, observability, backup, rollback, recovery, and access boundaries.
7. Inventory physical infrastructure already available: computers, servers, storage, network, operating systems, GPU or special hardware, licenses, cloud accounts, domains, certificates, backup media, and support capacity. Ask for the infrastructure and maintainability budget and separate one-time, recurring, variable, and risk costs.
8. Consult support teams only when applicable. Consult `factory_legal` for countries, internet regulation, privacy, contracts, consumers, intellectual property, regulated data, or cross-border processing. Consult `factory_economics` for budgets, prices, tools, vendors, staffing, infrastructure, lifecycle cost, updates, or financial risk.
9. Build the complete GDD using [general-design-document.md](../lead-delivery/references/general-design-document.md). It must include domain-driven design, database design, business flow, action flow, entity flow, entity map, architecture, security, infrastructure, cost model, operations, update strategy, and acceptance criteria.
10. Present the GDD in numbered sections. Obtain explicit approval for every section and record `Approved`, `Approved with changes`, or `Rejected` with the user's decision. A general approval is insufficient when any section is unresolved.
11. Before implementation, create a change plan with explicit targets, verification, rollback, and the approved GDD/source state. Invalidate it if the approved design or source changes.
12. Only after every required section is approved, save the agreement, open Sprint 1, and delegate implementation. Use the [Sprint workflow](../lead-delivery/references/workflow.md), [team map](../lead-delivery/references/teams.md), [model selection](../lead-delivery/references/models.md), and [Sprint state log](../lead-delivery/references/sprint-state.md).

## Stop conditions

Stop and ask the user when the product form, update model, primary language, priority ranking, database need, infrastructure, physical resources, budget, jurisdiction, or any GDD section is unknown or disputed. Do not silently choose a default for a material decision.

If a later implementation discovers that an approved GDD assumption is false, pause implementation, record the evidence, update the affected section, and request approval again before changing the design.
