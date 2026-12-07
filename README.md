# Fábrica de Produto para Codex

A Fábrica coordena sete equipes. O gerente atua no chat principal, e 22 perfis incluem o Scrum Master e os demais especialistas. Use `$fabrica-conduzir` para executar uma entrega ou `$analisar-projeto` para diagnosticar um projeto. [Fluxo](plugins/fabrica-produto/skills/fabrica-conduzir/references/fluxo.md) · [Modelo de relatório](plugins/fabrica-produto/skills/fabrica-conduzir/references/relatorio-sprint.md)

## Instalar ou atualizar

### Claude Code

Adicione este repositório como marketplace e instale o plugin:

```text
/plugin marketplace add BernardOlasa/Software-Development-Team-Agengy
/plugin install fabrica-produto@fabrica-produto
```

O manifesto Claude fica em `.claude-plugin/plugin.json`; as skills são carregadas de `plugins/fabrica-produto/skills`. Para atualizar, use `/plugin` e selecione a atualização ou remova/reinstale o plugin após publicar uma nova versão.

### Pelo GitHub

Clone o repositório uma vez. Para atualizar, entre na pasta, baixe a versão publicada e execute o gerenciador:

```powershell
git clone https://github.com/BernardOlasa/Software-Development-Team-Agengy.git
Set-Location .\Software-Development-Team-Agengy
& .\gerenciar.ps1 -Acao Instalar
& .\gerenciar.ps1 -Acao Verificar
```

Nas atualizações seguintes:

```powershell
git pull --ff-only
& .\gerenciar.ps1 -Acao Instalar
& .\gerenciar.ps1 -Acao Verificar
```

O instalador mantém diário, snapshot e recuperação local. Se uma atualização falhar, use `& .\gerenciar.ps1 -Acao Recuperar` com a mesma cópia do repositório.

Use PowerShell 7, Node.js 22 ou superior e uma CLI Codex com `codex plugin add`. Extraia o ZIP numa pasta que possa manter e informe a raiz extraída. No exemplo, ela se chama `Fábrica de Produto Codex` e está dentro da pasta atual.

```powershell
$catalogo = (Resolve-Path -LiteralPath './Fábrica de Produto Codex').Path
$gerenciador = Join-Path $catalogo 'gerenciar.ps1'
& $gerenciador -Acao Instalar
& $gerenciador -Acao Verificar
```

O gerenciador usa a CLI oficial para registrar este catálogo dedicado e instalar o plugin. Os TOMLs são instalados como perfis pessoais do Codex. Para outro diretório de perfis, passe `-DiretorioAgentes` em todos os comandos. A atualização preserva arquivos personalizados. Se encontrar um conflito, mova voluntariamente a sua cópia para fora da pasta de agentes e mantenha-a para revisão antes de tentar outra vez.

Ao atualizar, mantenha o catálogo anterior disponível. Se o pacote da versão instalada não puder ser lido do cache, forneça o catálogo extraído dessa versão com `-CatalogoAnterior`. O gerenciador guarda um diário e um snapshot anterior em `fabrica-installer` dentro da pasta de configuração do Codex. Use `-DiretorioEstado` para outro local e repita o parâmetro em instalação, verificação e recuperação.

## Validar no Codex

## Reduzir contexto

O pacote inclui ferramentas locais e determinísticas para evitar leituras repetidas:

```powershell
node plugins/fabrica-produto/scripts/contexto.mjs caminho/do/projeto --consulta "falha de autenticação" --orcamento 4000
node plugins/fabrica-produto/scripts/resumo.mjs caminho/do/relatorio.md --orcamento 1200
```

`contexto.mjs` ranqueia arquivos e devolve trechos dentro de um orçamento; `resumo.mjs` retém headings e campos de evidência, removendo duplicatas. Elas não substituem validação semântica nem enviam dados para a rede.

`-Acao Verificar` é somente leitura. Retorna JSON com versão esperada e instalada, estado habilitado, Node e diferenças por SHA-256 no cache do plugin e nos perfis. O código de saída 2 indica inconsistência. A verificação de arquivos é independente dos papéis expostos no chat.

1. Abra um **novo chat** em um projeto de teste e confirme que as duas skills aparecem. Se necessário, reinicie o aplicativo Codex para atualizar recursos carregados.
2. Peça `Use $analisar-projeto neste projeto. Faça uma inspeção em leitura e delegue uma verificação a fabrica_estagiario_qualidade. Informe se o perfil nativo foi acionado.`
3. Se o papel ficar indisponível, confira `-Acao Verificar` e tente num chat novo. Durante o fallback, registre o papel executado, a limitação e o modelo efetivo, quando o host o informar.
4. Consulte a ferramenta `consultar_criterios` para confirmar o MCP. Revise a confiança do hook em **Configurações → Hooks** antes de testar seu disparo. Node ausente, perfil indisponível e hook pendente são falhas distintas.

## Recuperar a última operação

Para reverter a última instalação ou desbloquear uma operação interrompida, execute `& $gerenciador -Acao Recuperar` com os mesmos diretórios. A recuperação usa o snapshot anterior com a CLI, restaura os perfis alterados pelo gerenciador e preserva edições posteriores. Para uma primeira instalação que falhou, a recuperação remove a instalação que a operação iniciou e restaura o vínculo anterior, quando havia um.

Se um perfil foi editado depois da atualização, a recuperação para antes de substituí-lo. Guarde a edição fora da pasta de agentes e repita o comando. Se a CLI reportar um cache em uso, feche o aplicativo e as sessões que o estiverem usando antes de repetir. Conserve o diretório do snapshot enquanto ele estiver vinculado no Codex. Abra um novo chat depois da recuperação e valide as skills, o MCP e um perfil nativo.
