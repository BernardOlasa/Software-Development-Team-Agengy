import { readFileSync } from 'node:fs'

const event = JSON.parse(readFileSync(0, 'utf8'))

if (event.hook_event_name === 'SubagentStart') {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'SubagentStart',
      additionalContext: 'Retorne ao gerente somente: status, evidências, achados, pendências e próxima_ação. Marque observado/inferido/não_verificado. Omita segredos e dados pessoais.'
    }
  }) + '\n')
}
