# Sprint state log

Use Node.js 22+ and the package `scripts/sprint.mjs` on a local filesystem that supports hard links, such as NTFS. Choose a new directory per execution, such as `docs/factory/project-name/task-name`. In a read-only audit, keep the directory and reports outside the audited product. Store the path in the initial report and checkpoints. Concurrent executions need different directories. The portable copy has the script at its root. Preserve only necessary references and evidence, with secrets and personal data redacted.

Run the operations below using absolute script and directory paths when necessary.

```text
node sprint.mjs "<execução>" iniciar --acordo "<acordo.md>" --confirmacao "<referência do aceite explícito>"
node sprint.mjs "<execução>" status
node sprint.mjs "<execução>" abrir
node sprint.mjs "<execução>" validar --sprint N "<relatório.md>"
node sprint.mjs "<execução>" publicar --sprint N --comprovante "<referência da mensagem já enviada>"
node sprint.mjs "<execução>" encerrar --sprint N
```

For an audit, add `--analise` to `iniciar`. Replace `N` with the number returned by `abrir` or `status`. The script validates the report in the execution mode. Open each Sprint before implementation and publish the archived copy at `sprintAtual.relatorio.arquivo`. The receipt is a host reference or a manager attestation based on an observed message, including chat, Sprint, and message ID when available. The script records the manager declaration. Proof that the message appeared in the interface depends on host evidence.

After interruption, read `status`. If the report was validated and the message is absent or cannot be confirmed, publish the archived report and only then record the receipt. If the message is visible in history, record the reference you observed. Open another Sprint only after this record. If the host shows only the final response, return in a new turn before recording publication and continuing.

When files or Node are unavailable, include the ID, confirmed agreement, number, state, pending work, and next action in every chat report. Resume from the published message. Declare manual control.
