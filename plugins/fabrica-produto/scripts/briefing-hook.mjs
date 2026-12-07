import { readFileSync } from 'node:fs'

const event = JSON.parse(readFileSync(0, 'utf8'))

if (event.hook_event_name === 'SubagentStart') {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'SubagentStart',
      additionalContext: 'Return only: status, evidence, findings, pending_work, and next_action. Mark observed/inferred/unverified. Omit secrets and personal data.'
    }
  }) + '\n')
}
