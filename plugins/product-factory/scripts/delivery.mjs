import { consultations, departmentOf } from './company.mjs'
import { hosts } from './providers.mjs'
import { createHash, randomUUID, createPublicKey, verify } from 'node:crypto'
import { existsSync, readFileSync, realpathSync, lstatSync, mkdirSync, renameSync, writeFileSync } from 'node:fs'
import { join, dirname, basename } from 'node:path'

export function check(ok, message) { if (!ok) throw new Error(message) }
export const hash = x => createHash('sha256').update(x).digest('hex')
const filled = x => typeof x === 'string' && x.trim().length >= 3 && !/^(todo|tbd|n\/a)$/i.test(x.trim())
const unique = a => Array.isArray(a) && a.every(filled) && new Set(a).size === a.length
export const template = name => readFileSync(new URL('../skills/lead-delivery/references/'+name+'.md',import.meta.url),'utf8')
export const sections = [...template('general-design-document').matchAll(/^## (.+)$/gm)].map(m=>m[1].trim())
export const makers = ['frontend_developer','backend_developer','database_engineer','integration_engineer']
export const reviews = ['functional_qa','visual_qa','security_qa','acceptance_reviewer']
const routes = ['start-new-project','update-this-project','lead-delivery','fix-this-bug','analyze-project']
export function safe(root, name) {
  check(filled(name), 'Missing file name')
  let path = root
  for (const part of name.split('/')) {
    check(/^[\p{L}\p{N}_][\p{L}\p{N}_. -]*$/u.test(part) && !/[. ]$/.test(part) &&
      !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(part),'Unsafe path '+name)
    path = join(path,part)
    const stat = lstatSync(path,{throwIfNoEntry:false})
    check(!stat || (!stat.isSymbolicLink() && (stat.isDirectory() || (stat.isFile() && stat.nlink===1))), 'Unsafe link '+part)
  }
  return path
}
export function directory(root) {
  const project = realpathSync(root)
  return join(dirname(project),'.'+basename(project)+'.product-factory')
}
export function atomic(file, data) {
  mkdirSync(dirname(file),{recursive:true})
  const tmp = file+'.'+randomUUID()
  writeFileSync(tmp,data,{flag:'wx',mode:0o600,flush:true})
  renameSync(tmp,file)
}
export function snapshot(root, plan) {
  const files = [...plan.inputs,...Object.values(plan.owners).flat()]
  return Object.fromEntries(files.map(name=>{
    const path = safe(root,name)
    check(!plan.inputs.includes(name) || existsSync(path),'Missing input '+name)
    return [name, existsSync(path) ? hash(readFileSync(path)) : null]
  }))
}
export function authenticate(publicKey, revision, signature) {
  const key=createPublicKey(publicKey)
  check(key.asymmetricKeyType==='ed25519' &&
    verify(null,Buffer.from(revision),key,Buffer.from(signature,'base64')),'Invalid operator signature')
}
export function create(root,p) {
  if (p.operatorKey!==undefined) check(filled(p.operatorKey) && p.operatorKey.startsWith('-----BEGIN PUBLIC KEY-----') &&
    createPublicKey(p.operatorKey).asymmetricKeyType==='ed25519','Require an Ed25519 public key')
  check(routes.includes(p.route) && filled(p.request) && unique(p.criteria) && p.criteria.length,'Invalid scope')
  check(hosts.includes(p.host), 'Select a worker host explicitly: codex, claude or antigravity')
  const audit = p.route==='analyze-project'
  check(Array.isArray(p.screens) && unique(p.inputs) && p.owners && typeof p.owners==='object','Missing scope')
  const roles = Object.keys(p.owners)
  check(roles.every(r=>makers.includes(r) && unique(p.owners[r]) && p.owners[r].length),'Invalid ownership')
  const files = [...p.inputs,...Object.values(p.owners).flat()]
  check(unique(files.map(f=>f.normalize().toLowerCase())),'Overlapping files')
  check(unique(p.support??[]) && (p.support??[]).every(r=>['legal','economics','infrastructure','market_logic','competitor','new_user','experienced_user','generic_customer','skeptical_customer','business_architecture','security','qa','designer','developer','documentation_specialist','git_specialist','market_intern','quality_intern','infrastructure_intern','usability_intern','development_intern','documentation_intern','git_intern'].includes(r)), 'Invalid support role')
  if (audit) check(!roles.length && !p.screens.length && p.inputs.length,'Audit is read-only')
  else {
    check(roles.includes(p.testOwner) && p.inputs.includes(p.test) && /\.test\.mjs$/.test(p.test) && filled(p.demo),'Require testOwner, a trusted acceptance test and demo instructions')
    check(p.screens.length || (!roles.includes('frontend_developer') && filled(p.noUI)), 'Explain absence of UI')
    check(unique(p.screens.map(x=>x.id)), 'Duplicate screens')
    for (const x of p.screens) {
      check(/^[a-z][a-z0-9_-]*$/.test(x.id) && p.owners.frontend_developer?.includes(x.file) && /\.html$/.test(x.file) &&
        p.inputs.includes(x.reference) && /\.png$/i.test(x.reference) && filled(x.brand),'Invalid screen or missing reference')
    }
  }
  const flow = ['project_manager','scope',...consultations(p),'product_owner']
  if (!audit) {
    flow.push('solution_architect', ...sections.map((_,i)=>'gdd-'+(i+1)))
    if (p.screens.length) flow.push('ux_designer','ui_designer',...p.screens.map(x=>'visual-'+x.id))
    flow.push(...makers.filter(r=>roles.includes(r) || (r==='integration_engineer' && roles.length>1)), 'checks',...reviews.filter(r=>r!=='visual_qa'||p.screens.length),'accept')
  } else flow.push('functional_qa','security_qa','acceptance_reviewer','accept')
  flow.push('scrum_master','publish',...audit?[]:['apply'],'closed')
  return {version:'0.10.0',host:p.host,id:randomUUID(),root:realpathSync(root),plan:p,baseline:snapshot(root,p),flow,index:0,results:{},history:[],pending:[]}
}
export const current = s=>s.flow[s.index]
export function event(s,type,data={}) {
  s.history.push({at:new Date().toISOString(),stage:current(s),department:departmentOf(current(s)),type,...data})
}
export function advance(s,result) {
  const role=current(s)
  check(role && role!=='closed','Already closed')
  s.results[role]=result
  event(s,'completed',{result})
  s.index++
}
export function owners(s) {
  return s.flow.slice(0,s.index).filter(r=>consultations(s.plan).includes(r) || [...makers,'project_manager','product_owner','solution_architect','ux_designer','ui_designer'].includes(r))
}
export function reject(s,findings) {
  check(Array.isArray(findings) && findings.length && unique(findings.map(x=>x.id)) &&
    findings.every(x=>owners(s).includes(x.owner) && ['low','medium','high','critical'].includes(x.severity)
      && filled(x.reason) && filled(x.evidence)),'Missing or invalid finding')
  const target = Math.min(...findings.map(x=>s.flow.indexOf(x.owner)))
  event(s,'REJECTED',{findings,target:s.flow[target],targetDepartment:departmentOf(s.flow[target])})
  s.pending.push(...findings)
  for (const stage of s.flow.slice(target)) delete s.results[stage]
  s.index=target
}
export function receive(s,r) {
  const role=current(s), p=s.plan
  check(s.ticket && r.ticket===s.ticket && r.role===role && filled(r.evidence) && filled(r.summary),'Invalid dispatch or evidence')
  check(!('images' in r) && !('dir' in r), 'Reserved evidence fields')
  const files = p.owners[role]??[]
  check(Array.isArray(r.files) && r.files.length===files.length && files.every(f=>r.files.some(v=>v.path===f && filled(v.content))),'Missing or unauthorized files')
  if (role==='solution_architect') {
    check(r.gdd?.length===sections.length && sections.every((title,i)=>r.gdd[i].title===title &&
      ['decision','rationale','evidence','owner'].every(k=>filled(r.gdd[i][k]))),'Incomplete GDD')
    const c=r.contract
    check(filled(c?.version) && ['auth','entities','errors','examples','tests'].every(k=>filled(c[k])) &&
      (c.schema?.type==='object' && Object.keys(c.schema.properties??{}).length || (c.schema?.openapi && Object.keys(c.schema.paths??{}).length)),'Incomplete contract')
    r.digest=hash(JSON.stringify(c))
  }
  if (role==='integration_engineer' || files.length || reviews.includes(role) && s.results.solution_architect) {
    check(r.contractHash===s.results.solution_architect.digest,'Stale contract')
  }
  if (role==='ui_designer') check(Array.isArray(r.prototypes) && p.screens.every(x=>r.prototypes.some(y=>y.id===x.id && /<html\b/i.test(y.html) && filled(y.tokens))), 'Missing prototype')
  if (reviews.includes(role) || (role==='integration_engineer' && !files.length)) {
    check(Array.isArray(r.findings),'Missing verdict details')
    if (r.verdict==='REJECTED') return reject(s,r.findings)
    check(r.verdict==='APPROVED' && !r.findings.length && Array.isArray(r.checks) &&
      r.checks.length===p.criteria.length && p.criteria.every(id=>r.checks.some(c=>c.id===id && c.pass===true && filled(c.evidence))), 'QA gate failed')
  }
  const assigned=s.pending.filter(x=>x.owner===role)
  check(assigned.every(x=>r.resolutions?.some(y=>y.id===x.id && filled(y.evidence))),'Unresolved findings')
  s.pending=s.pending.filter(x=>x.owner!==role)
  advance(s,r)
}
