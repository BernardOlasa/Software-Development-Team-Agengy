# Model selection

Choose by task and record role, level, effective or unconfirmed model, and fallback. Define a context budget per call; a budget is an operational limit, not a promise of savings without measurement.

| Level | Use | Examples when available |
| --- | --- | --- |
| Light | Generic customers, intern hypotheses, and inventories | Claude Haiku or the active provider equivalent |
| Standard | Scrum, routine implementation, documentation, design, and QA | Claude Sonnet or the active provider equivalent |
| Advanced | Complex architecture, defensive security, critical infrastructure, legal interpretation, economics, or conflicting evidence | Claude Opus or the active provider equivalent |

Use per-call selection when the host supports it. If a profile has a fixed model, choose another suitable profile or inherit the model when necessary and record the difference. In Codex, use the list available from the active provider. With one model, preserve roles and vary context and effort when possible. Prefer context selected by `contexto.mjs` and short returns using `status`, `evidencias`, `achados`, `pendencias`, and `proxima_acao`.

Run customer profiles in independent instances within host limits, with distinct profiles, tasks, and synthetic data. Batch them when scenarios exceed available slots. If only one session exists, simulate roles sequentially and state the limitation. Increase the level when risk or poor response quality justifies it. Do not activate interns by default.
