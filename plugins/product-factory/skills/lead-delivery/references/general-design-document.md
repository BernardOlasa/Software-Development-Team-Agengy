# General Design Document (GDD)

This document is the approval contract for starting or materially updating a project. It is written in English internally. The manager must present it to the user in the user's language, preserving technical values.

Approval states are `Approved`, `Approved with changes`, and `Rejected`. Every section must contain a decision, rationale, evidence or assumption, owner, and approval record. A document is not approved while any material section is unresolved.

## 1. Project identity and goal

- Project name and stable ID:
- Users and stakeholders:
- Problem and desired outcome:
- Scope:
- Explicit exclusions:
- Acceptance criteria:
- Version, deadline, and dependencies:
- Jurisdictions and countries:

## 2. Product form and lifecycle

- Product type: executable application, native app, mobile app, web page, web app, static site, service, or hybrid:
- Distribution and installation:
- Self-update, user-approved update, or static release:
- Version discovery, signing, rollback, offline behavior, and support:
- Rationale and alternatives with pros and cons:
- Approval:

## 3. Priorities and trade-offs

Rank these priorities from highest to lowest and define measurable consequences: Security; Speed; User usability; Accessibility; Application size; Application resource consumption; Application budget.

- Ranking:
- Tie-break rules:
- Accepted compromises:
- Approval:

## 4. Language and platform decision

- Primary language:
- Secondary languages and boundaries:
- Candidate options and pros/cons:
- Runtime, ecosystem, hiring, security, performance, accessibility, deployment, and maintenance considerations:
- Decision and rationale:
- Approval:

## 5. Domain-driven design

- Domain and subdomains:
- Bounded contexts:
- Aggregates and invariants:
- Domain events and commands:
- Ownership and consistency boundaries:
- Approval:

## 6. Entity map and entity lifecycle

```text
Entity -> attributes -> relationships -> owner -> lifecycle states -> events
```

- Entity map:
- State transitions:
- Identity, ownership, retention, and deletion rules:
- Approval:

## 7. Database design

- Persistence requirement and consistency model:
- Candidate database types:
- Pros, cons, prerequisites, hosting, backup, recovery, scaling, migration, security, and cost:
- Tables/collections, fields, keys, indexes, constraints, and relationships:
- Migration and rollback plan:
- Approval:

## 8. Business flow

```text
Actor -> business goal -> rule -> decision -> outcome -> audit/evidence
```

- Main business flows:
- Rules and exceptions:
- Approval:

## 9. Action and interaction flow

```text
Trigger -> action -> validation -> state change -> notification -> recovery
```

- User, operator, system, and scheduled actions:
- Error and recovery paths:
- Accessibility and usability requirements:
- Approval:

## 10. System architecture and contracts

- Components and responsibilities:
- APIs, events, queues, workers, middleware, and external integrations:
- Public contracts and compatibility:
- Security boundaries and permissions:
- Approval:

## 11. Infrastructure and operations

- Local-only, client/server, cloud, hybrid, or distributed:
- Middleware and dedicated server requirements:
- Operating systems: Linux, Windows, macOS, Docker, mobile, or other:
- Environments, deployment, observability, backups, rollback, recovery, and capacity:
- Existing physical infrastructure:
- Approval:

## 12. Legal and compliance

- Countries and global scope:
- Applicable requirements and authoritative sources:
- Privacy, consumer, contracts, intellectual property, accessibility, cybersecurity, and cross-border assumptions:
- Open legal questions and qualified-counsel handoff:
- Approval:

## 13. Economics and budget

- Currency and time horizon:
- One-time costs:
- Recurring costs:
- Variable usage costs:
- Low, expected, and high scenarios:
- Staffing, tools, vendors, infrastructure, maintenance, updates, compliance, contingency, and risk:
- Assumptions, sources, confidence, and sensitivity drivers:
- Budget approval criterion:
- Approval:

## 14. Delivery, update, and acceptance plan

- Sprints and milestones:
- Owners and dependencies:
- Test and release gates:
- Update and rollback plan:
- Final acceptance evidence:
- Approval:

## 15. Decision ledger

| ID | Decision | Alternatives | Evidence | Owner | State | Approved by | Date |
| --- | --- | --- | --- | --- | --- | --- | --- |
| GDD-001 |  |  |  |  |  |  |  |
