import { readFileSync } from 'node:fs'

const event=JSON.parse(readFileSync(0,'utf8'))
const input=event.tool_input??{}
const role=input.subagent_type??input.agent_type??event.agent_type??event.agent_name??event.agent??''
const message='Managed Product Factory roles must run through orchestrator.mjs. Native delegation cannot complete a ticket.'
if (/^(product-factory:)?factory_[a-z_]+$/.test(role)) {
  if (event.hook_event_name==='PreToolUse') {
    console.log(JSON.stringify({hookSpecificOutput:{hookEventName:'PreToolUse',permissionDecision:'deny',permissionDecisionReason:message}}))
  } else if (event.hook_event_name==='SubagentStart') {
    console.log(JSON.stringify({hookSpecificOutput:{hookEventName:'SubagentStart',additionalContext:message+' Stop and return blocked.'}}))
  }
}
