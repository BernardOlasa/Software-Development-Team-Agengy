// A department owns its advice. Only the delivery plan assigns file ownership.
import { createHash } from 'node:crypto'

function area(lead, mandate, members = []) {
  return { lead, mandate, roles: [lead, ...members] }
}

export const departments = {
  management: area('project_manager', 'Own scope, dependencies, escalations and reporting.', ['scrum_master']),
  product: area('product_owner', 'Own requirements, journeys and acceptance criteria.', ['business_architecture']),
  design: area('ux_designer', 'Preserve visual identity, accessibility and usability.', ['ui_designer','designer','usability_intern']),
  engineering: area('solution_architect', 'Own architecture, contracts, implementation and integration.',
    ['developer','frontend_developer','backend_developer','database_engineer','integration_engineer','development_intern']),
  quality: area('functional_qa', 'Independently validate requirements and release evidence.',
    ['visual_qa','acceptance_reviewer','qa','quality_intern']),
  security: area('security_qa', 'Review security boundaries and escalate failures.', ['security']),
  infrastructure: area('infrastructure', 'Review hosting, deployment and operations.', ['infrastructure_intern']),
  release: area('git_specialist', 'Verify release history and rollback readiness.', ['git_intern']),
  documentation: area('documentation_specialist', 'Verify documentation against the product.', ['documentation_intern']),
  research: area('market_logic', 'Evaluate adoption, market assumptions and alternatives.',
    ['competitor','market_intern','new_user','experienced_user','generic_customer','skeptical_customer']),
  legal: area('legal', 'Assess jurisdiction and legal risks. Flag items requiring counsel.'),
  finance: area('economics', 'Estimate one-time and recurring costs, assumptions and risk.')
}

const index = new Map()
for (const [id, department] of Object.entries(departments)) {
  for (const role of department.roles) {
    if (index.has(role)) throw new Error('Duplicate role '+role)
    index.set(role, id)
  }
}
export const departmentOf = role => index.get(role)
const consult = {
  privacy: 'legal', jurisdiction: 'legal', contracts: 'legal', budget: 'economics',
  pricing: 'economics', hosting: 'infrastructure', deployment: 'infrastructure',
  release: 'git_specialist', documentation: 'documentation_specialist',
  market: 'market_logic', adoption: 'new_user', permissions: 'security'
}
export function consultations(plan) {
  const needs = plan.needs ?? []
  if (!Array.isArray(needs) || needs.some(n => typeof n !== 'string' || !Object.hasOwn(consult,n))) {
    throw new Error('Invalid company need')
  }
  return [...new Set([...needs.map(n=>consult[n]), ...plan.support??[]])]
}

export function assignment(s, role=s.flow[s.index]) {
  const department = departmentOf(role)
  if (!department) return null
  const { lead, mandate } = departments[department]
  const inputs = s.flow.slice(0,s.index).filter(key=>s.results[key] && (index.has(key)||key==='checks'))
    .map(key=>({role:key, department:departmentOf(key)??'quality', ticket:s.results[key].ticket,
      digest:createHash('sha256').update(JSON.stringify(s.results[key])).digest('hex')}))
  return {department, lead, mandate, role, inputs, files:s.plan.owners[role]??[],
    findings:s.pending.filter(x=>x.owner===role).map(x=>x.id)}
}

export function board(s) {
  return s.flow.filter(role=>index.has(role)).map(role=>({
    department:departmentOf(role), role,
    status:s.results[role]?'completed':s.flow[s.index]===role?'current':
      s.pending.some(x=>x.owner===role)?'rework':'waiting'
  }))
}
