import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { randomUUID } from 'node:crypto'

const schema = 'product-factory-orchestration/v1'
const stateDir = '.product-factory'
const stateFile = 'orchestration.json'

const routeStages = {
  'start-new-project': [
    ['discovery', ['factory_business_architecture', 'factory_new_user', 'factory_experienced_user', 'factory_generic_customer', 'factory_market_logic', 'factory_competitor', 'factory_legal', 'factory_economics'], 'project-brief.md'],
    ['design', ['factory_designer', 'factory_business_architecture', 'factory_new_user', 'factory_qa'], 'design-approval.md'],
    ['implementation', ['factory_developer', 'factory_development_intern', 'factory_infrastructure', 'factory_git_specialist', 'factory_documentation_specialist'], 'implementation-report.md'],
    ['validation', ['factory_qa', 'factory_security', 'factory_usability_intern', 'factory_new_user', 'factory_experienced_user'], 'validation-report.md'],
    ['delivery', ['factory_scrum_master', 'factory_git_specialist', 'factory_documentation_specialist'], 'sprint-report.md']
  ],
  'update-this-project': [
    ['impact-analysis', ['factory_business_architecture', 'factory_developer', 'factory_infrastructure', 'factory_security', 'factory_legal', 'factory_economics'], 'impact-analysis.md'],
    ['design', ['factory_designer', 'factory_business_architecture', 'factory_qa'], 'design-approval.md'],
    ['implementation', ['factory_developer', 'factory_infrastructure', 'factory_git_specialist', 'factory_documentation_specialist'], 'implementation-report.md'],
    ['validation', ['factory_qa', 'factory_security', 'factory_usability_intern'], 'validation-report.md'],
    ['delivery', ['factory_scrum_master', 'factory_git_specialist', 'factory_documentation_specialist'], 'sprint-report.md']
  ],
  'fix-this-bug': [
    ['diagnosis', ['factory_developer', 'factory_business_architecture', 'factory_security', 'factory_qa'], 'diagnosis.md'],
    ['correction', ['factory_developer', 'factory_development_intern'], 'correction-report.md'],
    ['validation', ['factory_qa', 'factory_security', 'factory_usability_intern'], 'validation-report.md'],
    ['delivery', ['factory_scrum_master', 'factory_git_specialist', 'factory_documentation_specialist'], 'sprint-report.md']
  ],
  'lead-delivery': [
    ['planning', ['factory_scrum_master', 'factory_business_architecture', 'factory_infrastructure', 'factory_economics', 'factory_legal'], 'execution-plan.md'],
    ['implementation', ['factory_developer', 'factory_infrastructure', 'factory_git_specialist', 'factory_documentation_specialist'], 'implementation-report.md'],
    ['validation', ['factory_qa', 'factory_security', 'factory_usability_intern'], 'validation-report.md'],
    ['delivery', ['factory_scrum_master', 'factory_git_specialist', 'factory_documentation_specialist'], 'sprint-report.md']
  ],
  'analyze-project': [
    ['inventory', ['factory_business_architecture', 'factory_developer', 'factory_security', 'factory_infrastructure', 'factory_git_specialist', 'factory_documentation_specialist', 'factory_legal', 'factory_economics', 'factory_market_logic'], 'analysis-inventory.md'],
    ['review', ['factory_qa', 'factory_security', 'factory_usability_intern', 'factory_infrastructure', 'factory_business_architecture'], 'audit-report.md'],
    ['delivery', ['factory_scrum_master', 'factory_git_specialist', 'factory_documentation_specialist'], 'sprint-report.md']
  ]
}

function fail(message) { console.error(JSON.stringify({ status: 'blocked', error: message })); process.exitCode = 1 }
function help() { console.log('Usage: orchestrator.mjs init|status|dispatch|complete|approve|advance <root> [options]') }
function parse(argv) {
  const [command, ...rest] = argv; const out = { command, roles: [] }
  for (let i = 0; i < rest.length; i += 1) {
    const key = rest[i]
    if (key === '--role') out.roles.push(rest[++i])
    else if (key.startsWith('--')) out[key.slice(2)] = rest[++i]
    else if (!out.root) out.root = key
  }
  return out
}
function pathFor(root) { return join(resolve(root), stateDir, stateFile) }
function readState(root) {
  const file = pathFor(root); if (!existsSync(file)) throw new Error(`No orchestration state. Run init for ${root}.`)
  return JSON.parse(readFileSync(file, 'utf8'))
}
function saveState(root, state) {
  const file = pathFor(root); mkdirSync(join(resolve(root), stateDir), { recursive: true }); writeFileSync(file, JSON.stringify(state, null, 2) + '\n')
}
function stage(state) { return state.stages[state.currentStage] }
function event(state, type, data = {}) { state.history.push({ at: new Date().toISOString(), type, ...data }) }
function output(state, extra = {}) { console.log(JSON.stringify({ status: 'ok', route: state.route, currentStage: state.stages[state.currentStage].name, ...extra }, null, 2)) }

const values = parse(process.argv.slice(2))
try {
  if (values.command === 'init') {
    if (values.actor !== 'manager') throw new Error('Only the manager can initialize orchestration. Use --actor manager.')
    if (!values.root || !values.route || !routeStages[values.route] || !values.request) throw new Error('init requires <root>, --route, and --request.')
    const root = resolve(values.root); const definitions = routeStages[values.route]
    const state = {
      schema, id: `PF-${randomUUID()}`, root, route: values.route, request: values.request,
      status: 'active', currentStage: 0,
      stages: definitions.map(([name, roles, artifact]) => ({ name, allowedRoles: roles, requiredArtifact: artifact, status: 'pending', dispatches: [], approval: null })),
      history: []
    }
    state.stages[0].status = 'active'; event(state, 'orchestration_initialized', { stage: state.stages[0].name })
    saveState(root, state); output(state, { id: state.id, allowedRoles: stage(state).allowedRoles, requiredArtifact: stage(state).requiredArtifact })
  } else if (values.command === 'status') {
    const state = readState(values.root); output(state, { id: state.id, stages: state.stages.map(({ name, status, approval, dispatches }) => ({ name, status, approval, dispatches: dispatches.map(({ id, role, status }) => ({ id, role, status })) })) })
  } else if (values.command === 'dispatch') {
    const state = readState(values.root); const current = stage(state)
    if (current.status !== 'active') throw new Error(`Stage ${current.name} is ${current.status}; advance or reopen it before dispatch.`)
    if (!values.roles.length || !values.task || values.actor !== 'manager') throw new Error('dispatch requires --role, --task, and --actor manager.')
    for (const role of values.roles) if (!current.allowedRoles.includes(role)) throw new Error(`Role ${role} is not authorized for stage ${current.name}. Allowed roles: ${current.allowedRoles.join(', ')}.`)
    const dispatch = { id: `D-${randomUUID()}`, roles: values.roles, role: values.roles[0], task: values.task, actor: values.actor, status: 'authorized', createdAt: new Date().toISOString(), artifact: null }
    current.dispatches.push(dispatch); event(state, 'dispatch_authorized', { dispatchId: dispatch.id, roles: values.roles, stage: current.name }); saveState(values.root, state)
    output(state, { dispatch })
  } else if (values.command === 'complete') {
    const state = readState(values.root); const current = stage(state); const dispatch = current.dispatches.find((item) => item.id === values.dispatch)
    if (!dispatch) throw new Error(`Dispatch ${values.dispatch} is not in the current stage.`)
    if (dispatch.status !== 'authorized') throw new Error(`Dispatch ${values.dispatch} is already ${dispatch.status}.`)
    if (!values.artifact || !values.actor) throw new Error('complete requires --artifact <path> and --actor <authorized role>.')
    if (!dispatch.roles.includes(values.actor)) throw new Error(`Actor ${values.actor} is not authorized for dispatch ${dispatch.id}.`)
    const artifact = resolve(state.root, values.artifact); if (!artifact.startsWith(resolve(state.root))) throw new Error('Artifact must remain inside the project root.')
    if (!existsSync(artifact)) throw new Error(`Required artifact does not exist: ${values.artifact}`)
    dispatch.status = 'completed'; dispatch.artifact = relative(state.root, artifact).replaceAll('\\', '/'); dispatch.completedAt = new Date().toISOString(); event(state, 'dispatch_completed', { dispatchId: dispatch.id, artifact: dispatch.artifact }); saveState(values.root, state)
    output(state, { dispatch })
  } else if (values.command === 'approve') {
    const state = readState(values.root); const current = stage(state)
    if (!values.actor || values.actor !== 'user') throw new Error('Only an explicit user approval can close a stage. Use --actor user.')
    if (!values.evidence) throw new Error('approve requires --evidence <artifact>.')
    const evidence = resolve(state.root, values.evidence); if (!existsSync(evidence)) throw new Error(`Approval evidence does not exist: ${values.evidence}`)
    const incomplete = current.dispatches.filter((item) => item.status !== 'completed')
    if (incomplete.length) throw new Error(`Stage ${current.name} has incomplete dispatches: ${incomplete.map((item) => item.id).join(', ')}.`)
    const required = resolve(state.root, current.requiredArtifact); if (!existsSync(required)) throw new Error(`Stage gate requires ${current.requiredArtifact}.`)
    current.status = 'approved'; current.approval = { actor: 'user', evidence: relative(state.root, evidence).replaceAll('\\', '/'), at: new Date().toISOString() }; event(state, 'stage_approved', { stage: current.name, evidence: current.approval.evidence }); saveState(values.root, state)
    output(state, { approval: current.approval })
  } else if (values.command === 'advance') {
    const state = readState(values.root); const current = stage(state)
    if (current.status !== 'approved') throw new Error(`Stage ${current.name} is not approved. User approval is required before advance.`)
    current.status = 'completed'; if (state.currentStage === state.stages.length - 1) { state.status = 'completed'; event(state, 'orchestration_completed', { stage: current.name }); saveState(values.root, state); output(state, { completed: true }) }
    else { state.currentStage += 1; stage(state).status = 'active'; event(state, 'stage_advanced', { stage: stage(state).name }); saveState(values.root, state); output(state, { allowedRoles: stage(state).allowedRoles, requiredArtifact: stage(state).requiredArtifact }) }
  } else if (values.command === 'help' || values.command === '--help' || !values.command) {
    help()
  } else {
    throw new Error('Commands: init, status, dispatch, complete, approve, advance.')
  }
} catch (error) { fail(error.message) }
