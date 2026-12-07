---
name: analisar-projeto
description: Audita um projeto com as equipes da Fábrica e entrega um relatório priorizado de problemas e oportunidades verificáveis.
---

# Analisar projeto

Use o pedido em andamento. Para delegar, use os perfis da [condução](../fabrica-conduzir/SKILL.md). Comece com o inventário limitado por orçamento (`scripts/contexto.mjs`) e, em retomadas, carregue o resumo (`scripts/resumo.mjs`) antes de abrir relatórios completos. Aplique [quiz e Sprints](../fabrica-conduzir/references/fluxo.md) e o [mapa de equipes](../fabrica-conduzir/references/equipes.md). Preserve o produto auditado. Salve estado, relatórios e artefatos em um diretório fora dele. Se o usuário quiser corrigir o projeto, alinhe o escopo em uma condução posterior.

1. Fixe versão, escopo e evidências. Cubra arquitetura, código, dados, qualidade, segurança defensiva, usabilidade, adoção, mercado, Infra, Git e documentação. Acione um sênior por área pertinente e só acione contrapontos/estagiários para risco ou hipótese que altere a decisão; registre o que não foi acionado. Para build, lint ou testes que possam gravar ou acionar rotinas, use cópia descartável em ambiente autorizado e verifique que o original ficou intacto. Quando o isolamento não for possível, limite-se à inspeção e registre o que ficou sem verificar.
2. Exija parecer de Infra mesmo sem IaC ou acesso a servidores. Examine topologia, hospedagem, rede, dados, deploy e rollback, recuperação e observabilidade. Distinga o observado do inferido e do não verificável.
3. Registre cada achado com ID, área, estado, gravidade, confiança, localização, evidência redigida, impacto, responsável sugerido e critério de correção. Deduplique e priorize. Indique lacunas por área e como confirmá-las.
4. Abra a execução com `--analise`, use os blocos de achados do [modelo](../fabrica-conduzir/references/relatorio-sprint.md), mantenha um resumo incremental por Sprint e publique o relatório completo de cada Sprint. No último relatório reúna cobertura, achados priorizados, soluções e dependências de correção.
