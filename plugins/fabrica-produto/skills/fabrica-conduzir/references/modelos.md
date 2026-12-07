# Seleção de modelos

Escolha por tarefa e registre papel, nível, modelo efetivo ou não confirmado e fallback. Defina um orçamento de contexto por chamada; o orçamento é limite operacional, não promessa de economia sem medição.

| Nível | Uso | Exemplos quando disponíveis |
| --- | --- | --- |
| Leve | Clientes genéricos, hipóteses de estágio e inventários | Claude Haiku ou equivalente do provedor ativo |
| Padrão | Scrum, implementação rotineira, documentação, design e QA | Claude Sonnet ou equivalente do provedor ativo |
| Avançado | Arquitetura complexa, segurança defensiva, Infra crítica ou evidência conflitante | Claude Opus ou equivalente do provedor ativo |

Use a escolha por chamada se o host oferecer. Se houver perfil com modelo fixo, escolha outro perfil adequado ou herde o modelo quando necessário e registre a diferença. No Codex, use a lista disponível no provedor ativo. Com um modelo, preserve os papéis e varie contexto e esforço quando possível. Prefira o contexto selecionado por `contexto.mjs` e devolutivas no esquema curto `status`, `evidencias`, `achados`, `pendencias`, `proxima_acao`.

Rode clientes em instâncias independentes dentro dos limites do host, com perfis, tarefas e dados sintéticos distintos. Agrupe em lotes quando houver mais cenários do que vagas. Se só houver uma sessão, simule os papéis em sequência e declare a limitação. Escale o nível quando o risco ou a baixa qualidade da resposta justificar. Não convoque estagiário por padrão.
