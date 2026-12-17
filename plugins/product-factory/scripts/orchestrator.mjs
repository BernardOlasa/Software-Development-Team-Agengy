import { assignment, board, departments } from './company.mjs'
import { existsSync, mkdirSync, readFileSync, realpathSync, unlinkSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { randomUUID } from 'node:crypto'
import { createInterface } from 'node:readline/promises'
import { authenticate, advance, atomic, check, create, current, directory, event, hash, owners, receive, reject, safe, snapshot } from './delivery.mjs'
import { worker, preview, verify } from './workers.mjs'
import { validateReport } from './sprint.mjs'

const [command,root,plan,...extra]=process.argv.slice(2)
const usage='node orchestrator.mjs company | init ROOT PLAN.json | next ROOT PLAN.json | status ROOT | run ROOT | step ROOT'
const json=file=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
const digest=x=>hash(JSON.stringify(x))

function guard(s) {
  check(['0.9.0','0.10.0'].includes(s.version) && s.root===realpathSync(root),'Unexpected project')
  const files=snapshot(root,s.plan)
  for (const [file,value] of Object.entries(files)) {
    check(value===s.baseline[file] || s.applying && s.applying[file]===value,'Project changed: '+file)
  }
  for (const stage of ['ui_designer','checks']) for (const image of s.results[stage]?.images??[]) {
    check(hash(readFileSync(image.file))===image.digest,'Screenshot changed')
  }
}
function show(s) {
  console.log(JSON.stringify({version:s.version,host:s.host??'codex',departments:board(s),execution:s.id,number:s.number??1,stage:current(s),sprint:current(s)==='closed'?'closed':s.results.publish?'publishing':
    s.results.accept?'accepted':s.results.scope?'open':'planning',pending:s.pending,history:s.history.length,
    state:join(directory(root),'state.json'),demo:s.results.checks?.dir,report:s.results.scrum_master?.report},null,2))
}
function review(s) {
  const role=current(s),r=s.results
  if(role==='scope') return {plan:s.plan,host:s.host??'codex',departments:board(s),manager:r.project_manager}
  if(role.startsWith('gdd-')) return {section:r.solution_architect.gdd[Number(role.slice(4))-1],
    contract:role==='gdd-10'?r.solution_architect.contract:undefined}
  if(role.startsWith('visual-')) {
    const id=role.slice(7),i=s.plan.screens.findIndex(x=>x.id===id)
    return {screen:s.plan.screens[i],prototype:r.ui_designer.prototypes.find(x=>x.id===id),images:r.ui_designer.images.slice(i*2,i*2+2)}
  }
  if(role==='accept') return {demo:s.plan.demo,revision:r.checks,review:r.acceptance_reviewer,
    audit:s.plan.route==='analyze-project'?r.product_owner:undefined}
  if(role==='publish') return {report:r.scrum_master.report}
}
async function human(s,material) {
  check(process.stdin.isTTY && process.stdout.isTTY,'Operator terminal required')
  const role=current(s),revision=digest([s.id,s.plan,s.baseline,s.history.length,s.results,material])
  const answer='approve '+revision.slice(0,12)
  const terminal=createInterface({input:process.stdin,output:process.stdout})
  try {
    console.log(JSON.stringify(material,null,2))
    if(role==='accept' && s.results.checks) console.log('Approval authorizes applying the reviewed files after report publication.')
    console.log('Review files and evidence. Rejection owners: '+owners(s).join(', '))
    const reply=await terminal.question('Type "'+answer+'" or "reject OWNER REASON" (Enter pauses): ')
    if(reply.startsWith('reject ')) {
      const [,owner,...words]=reply.split(' ')
      reject(s,[{id:randomUUID(),owner,reason:words.join(' '),severity:'high',evidence:'Operator review '+revision}])
    } else {
      check(reply===answer,'Paused without approval')
      const receipt=role==='publish'?await terminal.question('Reference to the full report already sent: '):undefined
      check(role!=='publish'||receipt.trim().length>=3,'Publication receipt required')
      let signature
      if(s.plan.operatorKey) {
        const challenge=digest([revision,role,receipt])
        signature=await terminal.question('Enter Ed25519 base64 signature over '+challenge+' (UTF-8, no newline): ')
        authenticate(s.plan.operatorKey,challenge,signature)
      }
      advance(s,{revision,receipt,signature,at:new Date().toISOString()})
    }
  } finally { terminal.close() }
}
function apply(s,save) {
  const files=Object.values(s.results).flatMap(x=>x.files??[])
  check(s.results.publish?.receipt && s.results.accept && s.results.checks && !s.pending.length,'Unaccepted delivery')
  s.applying=Object.fromEntries(files.map(f=>[f.path,hash(f.content)]))
  save()
  for(const {path,content} of files) {
    guard(s)
    atomic(safe(s.root,path),content)
  }
  guard(s)
  Object.assign(s.baseline,s.applying)
  advance(s,{written:s.applying})
  delete s.applying
}
function runChecks(s) {
  try { advance(s,verify(s)) }
  catch(error) {
    const owner=s.plan.testOwner
    check(owner && Object.hasOwn(s.plan.owners,owner),error.message)
    reject(s,[{id:randomUUID(),owner,reason:'Acceptance checks failed',severity:'high',evidence:error.message}])
  }
}
async function main() {
  if (command==='company') return console.log(JSON.stringify(departments,null,2))
  if (command==='--help') return console.log(usage)
  check(['init','next','status','step','run'].includes(command) && root && !!plan===['init','next'].includes(command) && !extra.length,usage)
  const dir=directory(root),file=join(dir,'state.json'),lock=join(dir,'lock')
  if(command==='init') {
    const s=create(root,json(resolve(plan)))
    check(!existsSync(join(root,'.product-factory','orchestration.json')),'Archive the legacy execution first')
    mkdirSync(dir,{mode:0o700})
    atomic(file,JSON.stringify({s,digest:digest(s)}))
    return show(s)
  }
  writeFileSync(lock,String(process.pid),{flag:'wx'})
  try {
    const {s,digest:expected}=json(file)
    check(expected===digest(s),'State integrity failure')
    const save=()=>atomic(file,JSON.stringify({s,digest:digest(s)},null,2))
    if(command==='next') {
      check(current(s)==='closed' && s.results.publish?.receipt && s.root===realpathSync(root),'Previous Sprint is not closed')
      const next=create(root,json(resolve(plan)))
      next.number=(s.number??1)+1
      const archive=join(dir,'sprint-'+(s.number??1)+'-'+s.id+'.json')
      atomic(archive,readFileSync(file))
      event(next,'previous',{archive,digest:expected})
      atomic(file,JSON.stringify({s:next,digest:digest(next)},null,2))
      return show(next)
    }
    guard(s)
    if(command==='status') return show(s)
    for(let count=0;count<60;count++) {
      const role=current(s)
      if(role==='closed') break
      guard(s)
      console.error('Stage '+role)
      const material=review(s)
      if(role==='apply') apply(s,save)
      else if(material) await human(s,material)
      else if(role==='checks') runChecks(s)
      else {
        s.ticket=randomUUID()
        event(s,'dispatch',{ticket:s.ticket,host:s.host??'codex',assignment:assignment(s)})
        save()
        const result=worker(s)
        if(role==='scrum_master') validateReport(result.report,s.plan.route==='analyze-project'?'analysis':'delivery',dir,s.number??1)
        receive(s,result)
        if(role==='ui_designer') preview(s,result)
        delete s.ticket
      }
      guard(s)
      save()
      if(command==='step'||s.history.at(-1).type==='REJECTED') break
    }
    show(s)
  } finally { unlinkSync(lock) }
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
