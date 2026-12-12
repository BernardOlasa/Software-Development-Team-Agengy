import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const event = JSON.parse(readFileSync(0, 'utf8'))

if (event.hook_event_name === 'SubagentStart') {
  const cwd = event.cwd || process.cwd()
  const role = event.agent_type || event.agent_name || event.agent || ''
  let orchestration = 'No orchestration state was found. Do not perform delegated work. Return status: blocked and ask the manager to run orchestrator init and dispatch.'
  const statePath = join(cwd, '.product-factory', 'orchestration.json')
  if (existsSync(statePath)) {
    try {
      const state = JSON.parse(readFileSync(statePath, 'utf8'))
      const current = state.stages[state.currentStage]
      const dispatch = current?.dispatches?.find((item) => item.status === 'authorized' && item.roles.includes(role))
      orchestration = dispatch
        ? `Authorized dispatch ${dispatch.id} for stage ${current.name}. Task: ${dispatch.task}. Work only within that task and return the required artifact: ${current.requiredArtifact}.`
        : `No authorized dispatch exists for role ${role || 'this agent'} in stage ${current?.name || 'unknown'}. Do not perform work; return status: blocked and ask the manager to create an authorized dispatch.`
    } catch { orchestration = 'Orchestration state is invalid. Do not perform delegated work; return status: blocked and ask the manager to repair the state.' }
  }
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'SubagentStart',
      additionalContext: `${orchestration} Return only: status, evidence, findings, pending_work, and next_action. Mark observed/inferred/unverified. Omit secrets and personal data.`
    }
  }) + '\n')
}
