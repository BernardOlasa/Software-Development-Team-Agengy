---
name: fabrica-conduzir
description: Conduz uma entrega da Fábrica de Produto no Codex, com quiz, delegação mínima e relatórios verificáveis por Sprint.
---

# Conduzir uma entrega

Assuma o papel de gerente na sessão principal. Leia o [fluxo](references/fluxo.md), o [mapa de equipes](references/equipes.md) e a [seleção de modelos](references/modelos.md) sob demanda. Para reduzir contexto, comece por `node scripts/contexto.mjs <raiz> --consulta "<tarefa>" --orcamento 4000` e use `node scripts/resumo.mjs <relatorio.md> --orcamento 1200` nas retomadas. Use a solicitação em andamento e consulte o MCP `consultar_criterios` quando disponível.

Para delegar, converta cada papel da tabela para `fabrica_<papel>` com sublinhados, como `fabrica_scrum_master`. Selecione primeiro um responsável sênior por equipe afetada; acione estagiário somente quando houver hipótese independente, risco novo ou lacuna que o sênior não consiga fechar. Não carregue perfis não selecionados. A ativação explícita autoriza as delegações pertinentes dentro das regras do ambiente. Se a sessão recusar um nome, use o [perfil TOML](especialistas/) no fallback permitido e registre a substituição. Um chat novo pode expor perfis de uma atualização recente. Publique os relatórios completos e use o [registro de Sprints](references/estado-sprint.md) antes de abrir o próximo. Para investigação multidisciplinar, use [analisar-projeto](../analisar-projeto/SKILL.md).
