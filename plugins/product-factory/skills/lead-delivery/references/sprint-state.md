# Independent Sprint supervisor · 0.10.0

Run from the folder containing scripts/ and skills/ with Node 22.13+ and the authenticated CLI chosen in the plan. Set host explicitly to codex (codex exec), claude (Claude Code CLI) or antigravity (agy). Only the selected provider receives work. An unavailable provider blocks dispatch. Resume an existing 0.9.0 execution with its original Codex provider. Use Chrome or Edge for visual work. Set PF_BROWSER to its executable if detection fails.

## Prepare one Sprint

Keep the plan outside the product. The manager collects requirements in the user's language and records them in English. Inventory the supplied project, including extracted ZIP files, original screens, fonts, palette, crest, navigation, API behavior and approved deviations. Obtain explicit direction for gaps. Include the actual relevant files. Never substitute a generic interface. Keep credentials, personal data and secrets outside the plan, demo, logs and inputs.

```json
{
  "host": "codex",
  "needs": ["hosting"],
  "route": "update-this-project",
  "request": "Preserve the original club identity and add a roster filter.",
  "criteria": ["Original crest remains visible", "Filtering shows only matching players"],
  "inputs": ["original.png", "crest.svg", "roster.test.mjs"],
  "owners": {"frontend_developer": ["index.html"]},
  "support": ["infrastructure"],
  "screens": [{"id":"roster","file":"index.html","reference":"original.png","brand":"Keep the crest, navy palette and heading font"}],
  "demo": "Open index.html as a guest and filter the roster by name.",
  "test": "roster.test.mjs",
  "testOwner": "frontend_developer"
}
```

Use relative forward-slash paths and unique ownership. Existing owned sources are included automatically. Use backend_developer, database_engineer and integration_engineer for their files. Include integration_engineer and contract tests for cross-component changes. Set screens to [] and explain noUI for headless products. For analyze-project, use nonempty inputs, empty owners and screens, and omit test, testOwner and demo. Declare domain needs using the [department map](teams.md). Add other support roles only when relevant. Supply reference material for offline analysis.

The operator reviews the plan and trusted Node test before starting. The test must exercise the declared criteria and integration contract from process.env.PF_CONTRACT. The supervisor runs it in a staged directory using Node permissions. Use an isolated OS environment for untrusted projects. The test runner and browser are local processes. Only include files approved for transmission to the selected provider. Codex workers run read-only. Claude workers receive inline text and images with tools disabled. Antigravity uses sandboxed headless sessions with staged PNG files and local image inspection. Verify workspace and tool permissions on the host. Each worker gets a separate session, selected files, the shared contract and previous results. Large projects need small scoped Sprints. Text excerpts are limited to 16,000 characters per file. Workers return complete UTF-8 files. Binary writes, deletions, builds and hosted demo provisioning are outside this adapter. UI capture expects rendered local HTML at 1440 by 960. Provide a build export for framework projects.

## Operate

```text
node scripts/orchestrator.mjs company
node scripts/orchestrator.mjs init ROOT PLAN.json
node scripts/orchestrator.mjs status ROOT
node scripts/orchestrator.mjs run ROOT
node scripts/orchestrator.mjs step ROOT
```

Use run to resume or step for one stage. The manager presents each decision in the user's language. Only the operator may type the review challenge at their own terminal. Press Enter to pause. To request changes type **reject OWNER REASON** with a listed owner. Review the full contract at GDD item 10 and open each reference and prototype before visual approval. At acceptance inspect the staged files, run the demo, compare final screenshots, verify the test log and inspect all verdicts. Acceptance authorizes applying exactly those proposals after publication. Send the full validated Sprint report to the user before entering its receipt. The receipt is an operator attestation.

A rejection rewinds to the earliest affected owner and invalidates all later decisions. Check failures route to testOwner. Correct the assigned findings and rerun through fresh reviews. A failed process or malformed result leaves the stage pending. Inspect the ticket JSON and rerun. Never edit state to advance. Changed scope or external source drift requires reconciliation and a fresh plan.

The sibling .PROJECT.product-factory directory contains state.json, tickets and staged revisions. Protect this directory. Each execution is one Sprint. Run `node scripts/orchestrator.mjs next ROOT PLAN.json` after closure to archive the previous ledger and begin the next numbered Sprint. Legacy sprint.mjs supports status only. Archive old .product-factory/orchestration.json before starting a new execution. A crash can leave a lock containing a PID. Verify that process has exited before removing only that lock. Resume partial application with run. Individual file replacements are atomic. Keep a version-control backup for rollback.

The terminal challenge prevents accidental approval through ordinary arguments or piped input. A process with the same OS privileges can operate a terminal or rewrite state. Use a separate operator account for stronger separation. Hashes detect drift. The supervisor cannot enforce host-wide tool restrictions or prove a person's identity. Native role hooks depend on host support and trust. The dashboard cannot authorize delivery.

## Operator signature

For signed approvals, set operatorKey to the trusted operator's PEM Ed25519 public key in the plan before initializing. Verify the plan and key independently. Keep the private key on a separate trusted device. At each gate review the material and sign the displayed 64 ASCII characters without a newline, for example with OpenSSL 3 using `openssl pkeyutl -sign -rawin -inkey operator.pem -in challenge.txt -out signature.bin` followed by `openssl base64 -A -in signature.bin`. Paste only the base64 signature. The challenge binds the execution, plan, baseline, current results, decision, history length and any publication receipt. Protect the supervisor and ledger from modification independently.
