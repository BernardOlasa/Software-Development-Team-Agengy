# Software-Development-Team-Agengy

Product Factory operates as a software company with 12 departments and 37 specialist profiles. The project manager coordinates scope, accountable owners, evidence and rework. [Department directory](plugins/product-factory/skills/lead-delivery/references/teams.md). Use `$lead-delivery` for delivery work or `$analyze-project` for a project audit. [Workflow](plugins/product-factory/skills/lead-delivery/references/workflow.md) · [Sprint report template](plugins/product-factory/skills/lead-delivery/references/sprint-report.md)

All specifications, skills, references, profiles, templates, hooks, MCP messages, and reports are written in English for universal reuse. The manager must answer each user in the language used by that user, while preserving technical identifiers and evidence.

## Project skills

- `$start-new-project`: rigorous discovery, alternatives, priorities, database, infrastructure, budget, and point-by-point GDD approval before implementation.
- `$update-this-project`: evidence-based impact analysis, GDD revision, point-by-point approval, implementation, and regression validation.
- `$fix-this-bug`: reproduction, diagnosis, smallest safe correction, regression test, and residual-risk report.
 - `$lead-delivery`: delivery coordination and Sprint execution.
 - `$analyze-project`: project audit with verifiable findings.
- `$select-workflow`: routes a request to the smallest appropriate workflow.
- `$review-change`: reviews connected code flow for correctness, safety, load, tests, speed, and unnecessary complexity.

Version 0.10.0 runs an independent Node supervisor. Every new plan must specify `host` as `codex`, `claude` or `antigravity`. Each requires its own signed-in CLI on PATH. The supervisor never switches providers on failure. Existing 0.9.0 executions retain Codex. Use `node plugins/product-factory/scripts/orchestrator.mjs company` or the read-only MCP tool `get_company` to inspect departments. Follow the [operator guide](plugins/product-factory/skills/lead-delivery/references/sprint-state.md) for scope, setup, approvals, tests, rejection, recovery and platform limits. The dashboard is a demonstration only.

The shared engineering guardrails combine bounded context selection, design-quality checks, smallest-safe-change reasoning, approval-bound change plans, explicit rollback, and evidence-based review. See [the investigation and adaptation report](docs/plugin-investigation-2026-12-10.md).

## Install or update

### Claude Code

Add this repository as a marketplace and install the plugin:

```text
/plugin marketplace add BernardOlasa/Software-Development-Team-Agengy
/plugin install product-factory@Software-Development-Team-Agengy
```

The Claude manifest is `.claude-plugin/plugin.json`; skills are loaded from `plugins/product-factory/skills`. The specialists are Claude agents named `product-factory:factory_<role>` in `plugins/product-factory/agents`, generated from the Codex TOML profiles: after adding or changing a profile, run `node generate-claude-agents.mjs` (it also updates the hook matcher) and check with `node generate-claude-agents.mjs --check`. To update, use `/plugin` and select the update, or remove and reinstall the plugin after a new release.

### Google Antigravity

Install the GitHub repository with the Antigravity CLI:

```powershell
agy plugin install https://github.com/BernardOlasa/Software-Development-Team-Agengy
agy plugin list
```

Antigravity uses the seven shared skills and the supervisor loads all 37 profiles directly. Native agent registration and native hooks are not required on this host. The Antigravity manifest is `.antigravity-plugin/plugin.json`. It exposes the skills under `plugins/product-factory/skills`. After installation, start a new conversation or reload skills, then use `/start-new-project`, `/update-this-project`, or `/fix-this-bug`.

### Codex

Clone the repository once, then run the installer:

```powershell
git clone https://github.com/BernardOlasa/Software-Development-Team-Agengy.git
Set-Location .\Software-Development-Team-Agengy
& .\manage.ps1 -Action Install
& .\manage.ps1 -Action Verify
```

For later updates:

```powershell
git pull --ff-only
& .\manage.ps1 -Action Install
& .\manage.ps1 -Action Verify
```

The installer keeps an operation log, snapshot, and local recovery path. If an update fails, use `& .\manage.ps1 -Action Recover` with the same repository copy.

Use PowerShell 7, Node.js 22 or later, and a Codex CLI with `codex plugin add`. To install from a ZIP, extract it into a persistent folder and run the installer from the extracted root. In the example, it is named `Product Factory` inside the current folder.

```powershell
$catalog = (Resolve-Path -LiteralPath './Product Factory').Path
$installer = Join-Path $catalog 'manage.ps1'
& $installer -Action Install
& $installer -Action Verify
```

The installer uses the official CLI to register this dedicated catalog and install the plugin. TOML files are installed as personal Codex profiles. For another profile directory, pass `-AgentsDirectory` to every command. Updates preserve customized files. If a conflict is found, move your copy outside the agents folder and keep it for review before retrying.

When updating, keep the previous catalog available. If the installed package cannot be read from cache, provide that version's extracted catalog with `-PreviousCatalog`. The installer stores a log and previous snapshot in `product-factory-installer` under the Codex configuration folder. Use `-StateDirectory` for another location and repeat it for install, verify, and recovery.

## Reduce context

The package includes deterministic local tools that avoid repeated reads:

```powershell
node plugins/product-factory/scripts/context.mjs path/to/project --query "authentication failure" --budget 4000
node plugins/product-factory/scripts/summary.mjs path/to/report.md --budget 1200
```

`context.mjs` ranks files and returns excerpts within a budget; `summary.mjs` retains headings and evidence fields while removing duplicates. They do not replace semantic validation and do not send data over the network.

## Validate in Codex

`-Action Verify` is read-only. It returns JSON with the expected and installed versions, enabled state, Node, and SHA-256 differences in the plugin cache and profiles. Exit code 2 indicates an inconsistency. The file check is independent of the roles exposed in the chat.

1. Open a **new chat** in a test project and confirm that the skills appear. If needed, restart the Codex app to reload resources.
2. Ask `Use $analyze-project for a read-only audit. Include quality_intern in support.`
3. Check the supervisor history for dispatched tickets, evidence and blocked steps.
4. Call the `get_criteria` tool to confirm the MCP server. Review hook trust in **Settings → Hooks** before testing it. Missing Node, an unavailable profile, and a pending hook are separate failures.

## Recover the last operation

To revert the last installation or unblock an interrupted operation, run `& .\manage.ps1 -Action Recover` with the same directories. Recovery uses the previous snapshot through the CLI, restores the profiles changed by the installer, and preserves later edits. For a first installation that failed, recovery removes the installation the operation started and restores the previous catalog link, if there was one.

If a profile was edited after the update, recovery stops before replacing it. Keep the edit outside the agents folder and repeat the command. If the CLI reports a cache in use, close the app and the sessions using it before retrying. Keep the snapshot directory while it is linked in Codex. Open a new chat after recovery and validate the skills, the MCP server, and the company directory.
