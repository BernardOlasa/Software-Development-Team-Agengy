# Software-Development-Team-Agengy

The Factory coordinates seven delivery teams and two on-demand support teams. The manager works in the main chat, while 24 profiles provide the Scrum Master, specialist, Legal, and Economics roles. Use `$fabrica-conduzir` for delivery work or `$analisar-projeto` for a project audit. [Workflow](plugins/fabrica-produto/skills/fabrica-conduzir/references/fluxo.md) · [Sprint report template](plugins/fabrica-produto/skills/fabrica-conduzir/references/relatorio-sprint.md)

All specifications, skills, references, profiles, templates, hooks, MCP messages, and reports are written in English for universal reuse. The manager must answer each user in the language used by that user, while preserving technical identifiers and evidence.

## Project skills

- `$start-new-project`: rigorous discovery, alternatives, priorities, database, infrastructure, budget, and point-by-point GDD approval before implementation.
- `$update-this-project`: evidence-based impact analysis, GDD revision, point-by-point approval, implementation, and regression validation.
- `$fix-this-bug`: reproduction, diagnosis, smallest safe correction, regression test, and residual-risk report.
- `$lead-delivery` / `$fabrica-conduzir`: delivery coordination and Sprint execution.
- `$analyze-project` / `$analisar-projeto`: project audit with verifiable findings.
- `$select-workflow`: routes a request to the smallest appropriate workflow.
- `$review-change`: reviews connected code flow for correctness, safety, load, tests, speed, and unnecessary complexity.

The shared engineering guardrails combine bounded context selection, design-quality checks, smallest-safe-change reasoning, approval-bound change plans, explicit rollback, and evidence-based review. See [the investigation and adaptation report](docs/plugin-investigation-2026-12-10.md).

## Install or update

### Claude Code

Add this repository as a marketplace and install the plugin:

```text
/plugin marketplace add BernardOlasa/Software-Development-Team-Agengy
/plugin install fabrica-produto@fabrica-produto
```

The Claude manifest is `.claude-plugin/plugin.json`; skills are loaded from `plugins/fabrica-produto/skills`. The specialists are Claude agents in `plugins/fabrica-produto/agents`, generated from the Codex TOML profiles: after adding or changing a profile, run `node gerar-agentes-claude.mjs` (it also updates the hook matcher) and check with `node gerar-agentes-claude.mjs --verificar`. To update, use `/plugin` and select the update, or remove and reinstall the plugin after a new release.

## Install with Google Antigravity

Install the public GitHub repository with the Antigravity CLI:

```powershell
agy plugin install https://github.com/BernardOlasa/Software-Development-Team-Agengy
agy plugin list
```

The Antigravity manifest is `.antigravity-plugin/plugin.json`. It exposes the skills under `plugins/fabrica-produto/skills`. After installation, start a new conversation or reload skills, then use `/start-new-project`, `/update-this-project`, or `/fix-this-bug`.

### From GitHub

Clone the repository once, then run the installer:

```powershell
git clone https://github.com/BernardOlasa/Software-Development-Team-Agengy.git
Set-Location .\Software-Development-Team-Agengy
& .\gerenciar.ps1 -Acao Instalar
& .\gerenciar.ps1 -Acao Verificar
```

For later updates:

```powershell
git pull --ff-only
& .\gerenciar.ps1 -Acao Instalar
& .\gerenciar.ps1 -Acao Verificar
```

The installer keeps an operation log, snapshot, and local recovery path. If an update fails, use `& .\gerenciar.ps1 -Acao Recuperar` with the same repository copy.

Use PowerShell 7, Node.js 22 or later, and a Codex CLI with `codex plugin add`. Extract the ZIP into a persistent folder and provide the extracted root. In the example, it is named `Product Development Factory` inside the current folder.

```powershell
$catalogo = (Resolve-Path -LiteralPath './Fábrica de Produto Codex').Path
$gerenciador = Join-Path $catalogo 'gerenciar.ps1'
& $gerenciador -Acao Instalar
& $gerenciador -Acao Verificar
```

The manager uses the official CLI to register this dedicated catalog and install the plugin. TOML files are installed as personal Codex profiles. For another profile directory, pass `-DiretorioAgentes` to every command. Updates preserve customized files. If a conflict is found, voluntarily move your copy outside the agents folder and retain it for review before retrying.

When updating, keep the previous catalog available. If the installed package cannot be read from cache, provide that version's extracted catalog with `-CatalogoAnterior`. The manager stores a log and previous snapshot in `fabrica-installer` under the Codex configuration folder. Use `-DiretorioEstado` for another location and repeat it for install, verify, and recovery.

## Validar no Codex

## Reduzir contexto

The package includes deterministic local tools that avoid repeated reads:

```powershell
node plugins/fabrica-produto/scripts/contexto.mjs caminho/do/projeto --consulta "falha de autenticação" --orcamento 4000
node plugins/fabrica-produto/scripts/resumo.mjs caminho/do/relatorio.md --orcamento 1200
```

`contexto.mjs` ranks files and returns excerpts within a budget; `resumo.mjs` retains headings and evidence fields while removing duplicates. They do not replace semantic validation and do not send data over the network.

`-Acao Verificar` é somente leitura. Retorna JSON com versão esperada e instalada, estado habilitado, Node e diferenças por SHA-256 no cache do plugin e nos perfis. O código de saída 2 indica inconsistência. A verificação de arquivos é independente dos papéis expostos no chat.

1. Abra um **novo chat** em um projeto de teste e confirme que as duas skills aparecem. Se necessário, reinicie o aplicativo Codex para atualizar recursos carregados.
2. Peça `Use $analisar-projeto neste projeto. Faça uma inspeção em leitura e delegue uma verificação a fabrica_quality_intern. Informe se o perfil nativo foi acionado.`
3. Se o papel ficar indisponível, confira `-Acao Verificar` e tente num chat novo. Durante o fallback, registre o papel executado, a limitação e o modelo efetivo, quando o host o informar.
4. Consulte a ferramenta `consultar_criterios` para confirmar o MCP. Revise a confiança do hook em **Configurações → Hooks** antes de testar seu disparo. Node ausente, perfil indisponível e hook pendente são falhas distintas.

## Recover the last operation

Para reverter a última instalação ou desbloquear uma operação interrompida, execute `& $gerenciador -Acao Recuperar` com os mesmos diretórios. A recuperação usa o snapshot anterior com a CLI, restaura os perfis alterados pelo gerenciador e preserva edições posteriores. Para uma primeira instalação que falhou, a recuperação remove a instalação que a operação iniciou e restaura o vínculo anterior, quando havia um.

Se um perfil foi editado depois da atualização, a recuperação para antes de substituí-lo. Guarde a edição fora da pasta de agentes e repita o comando. Se a CLI reportar um cache em uso, feche o aplicativo e as sessões que o estiverem usando antes de repetir. Conserve o diretório do snapshot enquanto ele estiver vinculado no Codex. Abra um novo chat depois da recuperação e valide as skills, o MCP e um perfil nativo.
