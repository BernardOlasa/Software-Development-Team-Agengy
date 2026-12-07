# Registro de Sprints

Use Node.js 22+ e o script `scripts/sprint.mjs` do pacote em um sistema de arquivos local com suporte a hard links, como NTFS. Escolha um diretório novo por execução, como `docs/fabrica/nome-projeto/data-nome-da-tarefa`. Em um diagnóstico em leitura, mantenha o diretório e os relatórios fora do produto auditado. Guarde o caminho no relatório inicial e nos checkpoints. Duas execuções simultâneas precisam de diretórios diferentes. A cópia portátil tem o script na raiz. Preserve somente as referências e evidências necessárias, com segredos e dados pessoais redigidos.

Execute as operações abaixo usando o caminho absoluto do script e do diretório quando necessário.

```text
node sprint.mjs "<execução>" iniciar --acordo "<acordo.md>" --confirmacao "<referência do aceite explícito>"
node sprint.mjs "<execução>" status
node sprint.mjs "<execução>" abrir
node sprint.mjs "<execução>" validar --sprint N "<relatório.md>"
node sprint.mjs "<execução>" publicar --sprint N --comprovante "<referência da mensagem já enviada>"
node sprint.mjs "<execução>" encerrar --sprint N
```

Em diagnóstico, acrescente `--analise` ao comando `iniciar`. Substitua `N` pelo número informado por `abrir` ou `status`. O script valida o relatório no modo da execução. Abra cada Sprint antes de implementar e publique a cópia arquivada indicada por `sprintAtual.relatorio.arquivo`. O comprovante é uma referência oferecida pelo host ou um atestado do gerente baseado em mensagem observada, com chat, Sprint e identificação da mensagem quando disponível. O script registra a declaração do gerente. A comprovação de que a mensagem apareceu na interface depende da evidência do host.

Após interrupção, leia `status`. Se o relatório foi validado e a mensagem estiver ausente ou não puder ser confirmada, publique o relatório arquivado e só depois registre o comprovante. Se a mensagem já estiver visível no histórico, registre a referência que observou. Abra outro Sprint somente após esse registro. Se o host só exibir a resposta final, volte em um novo turno antes de registrar a publicação e continuar.

Quando arquivos ou Node estiverem indisponíveis, inclua identificador, acordo confirmado, número, estado, pendências e próxima ação em cada relatório no chat. Retome pela mensagem publicada. Declare controle manual.
