import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, symlinkSync } from 'node:fs'
import { generateKeyPairSync, sign } from 'node:crypto'
import { authenticate, hash, create, receive, current, reject, advance, sections, directory, safe } from './delivery.mjs'
import { verify, preview, capture } from './workers.mjs'

function fixture() {
  const root=mkdtempSync(join(tmpdir(),'factory-'))
  const p={host:'codex',route:'start-new-project',request:'Preserve the Niteroiense identity',criteria:['Original crest and blue background'],
    screens:[{id:'home',file:'home.html',reference:'original.png',brand:'Niteroiense blue'}],
    test:'accept.test.mjs',testOwner:'frontend_developer',demo:'Open home.html as a guest',
    inputs:['original.png','accept.test.mjs'],owners:{frontend_developer:['home.html'],backend_developer:['api.mjs']}}
  writeFileSync(join(root,p.test),"import test from 'node:test'\nimport assert from 'node:assert/strict'\nimport fs from 'node:fs'\nimport {name} from './api.mjs'\ntest('brand',()=>assert.ok(fs.readFileSync('home.html','utf8').includes(name)))")
  writeFileSync(join(root,'original.png'),Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),Buffer.alloc(100)]))
  return {root,p}
}
const html='<html><body style="background:blue;color:white">Niteroiense</body></html>'
function response(s) {
  const role=current(s)
  s.ticket='ticket'
  const r={ticket:s.ticket,role,summary:'Observed behavior',evidence:'See home.html',files:[],contractHash:s.results.solution_architect?.digest,
    resolutions:s.pending.map(x=>({id:x.id,evidence:'Fixed regression'}))}
  if(role==='solution_architect') Object.assign(r,{contract:{version:'1.0',auth:'guest',entities:'team',errors:'404',examples:'team name',tests:'contract test',schema:{type:'object',properties:{name:{type:'string'}}}},
    gdd:sections.map(title=>({title,decision:'preserve',rationale:'scope',evidence:'request',owner:'architect'}))})
  if(role==='ui_designer') r.prototypes=[{id:'home',html,tokens:'blue'}]
  if(role==='frontend_developer') r.files=[{path:'home.html',content:html}]
  if(role==='backend_developer') r.files=[{path:'api.mjs',content:"export const name='Niteroiense'"}]
  if(role==='integration_engineer' || role.endsWith('_qa') || role==='acceptance_reviewer') Object.assign(r,{verdict:'APPROVED',checks:[{id:s.plan.criteria[0],pass:true,evidence:'Observed original colors'}],findings:[]})
  return r
}
function until(s,target) {
  while(current(s)!==target) {
    assert.notEqual(current(s),'closed')
    if(/^(scope|gdd-|visual-|accept$|publish)/.test(current(s))) advance(s,{revision:'operator test fixture'})
    else if(current(s)==='checks') advance(s,{log:'fixture'})
    else receive(s,response(s))
  }
}
const finding=owner=>({id:'PF-01',severity:'high',owner,reason:'Brand lost',evidence:'Missing crest'})
function run(...args) {
  return spawnSync(process.execPath,args,{cwd:import.meta.dirname,encoding:'utf8'})
}
test('all routes preserve order and audit excludes writes',()=>{
  const {root,p}=fixture()
  for(const route of ['start-new-project','update-this-project','fix-this-bug','lead-delivery']) {
    const s=create(root,{...p,route})
    assert.equal(s.flow.filter(x=>x.startsWith('gdd-')).length,15)
    assert.ok(s.flow.indexOf('visual-home')<s.flow.indexOf('backend_developer'))
    assert.ok(s.flow.indexOf('security_qa')<s.flow.indexOf('accept'))
  }
  assert.throws(()=>create(root,{...p,route:'analyze-project'}))
  const audit=create(root,{...p,route:'analyze-project',owners:{},screens:[]})
  until(audit,'accept')
  assert.ok(!audit.flow.includes('apply'))
})
test('ownership and paths are exclusive',()=>{
  const {root,p}=fixture()
  assert.throws(()=>create(root,{...p,owners:{...p.owners,backend_developer:['HOME.html']}}))
  for(const bad of ['../bad','C:/tmp','/tmp','foo/.git/config','x:ads','CON.txt']) assert.throws(()=>safe(root,bad))
  symlinkSync(tmpdir(),join(root,'linked'),'junction')
  assert.throws(()=>safe(root,'linked/test'))
})
test('unauthorized dispatch, empty artifacts and stale contracts fail closed',()=>{
  const {root,p}=fixture(),s=create(root,p)
  assert.throws(()=>receive(s,{...response(s),role:'backend_developer'}))
  assert.throws(()=>receive(s,{...response(s),evidence:' '}))
  until(s,'solution_architect')
  assert.throws(()=>receive(s,{...response(s),gdd:[]}))
  assert.throws(()=>receive(s,{...response(s),contract:{}}))
  until(s,'frontend_developer')
  for(const bad of [{ticket:'old'},{files:[]},{files:[{path:'api.mjs',content:'bad'}]},{contractHash:'stale'}]) assert.throws(()=>receive(s,{...response(s),...bad}))
})
for(const owner of ['frontend_developer','backend_developer','ui_designer','solution_architect']) test('rejection, recovery and retest for '+owner,()=>{
  const {root,p}=fixture(),s=create(root,p)
  until(s,'visual_qa')
  for(const bad of [{verdict:'FAILED'},{checks:[]},{verdict:'REJECTED',findings:[]},{findings:[finding(owner)]}]) assert.throws(()=>receive(s,{...response(s),...bad}))
  receive(s,{...response(s),verdict:'REJECTED',findings:[finding(owner)]})
  const next=JSON.parse(JSON.stringify(s))
  assert.equal(current(next),owner)
  assert.ok(!next.results.functional_qa && !next.results.checks)
  if(owner==='solution_architect') assert.ok(!next.results['gdd-1'])
  if(owner==='ui_designer') assert.ok(!next.results['visual-home'])
  assert.throws(()=>receive(next,{...response(next),resolutions:[]}))
  until(next,'accept')
  assert.equal(next.pending.length,0)
  assert.equal(next.history.filter(x=>x.stage==='functional_qa' && x.type==='completed').length,2)
})
test('CLI protects state, Sprint and human gates',()=>{
  const {root,p}=fixture(),plan=join(root,'plan.json')
  writeFileSync(plan,JSON.stringify(p))
  const cli=(c,...args)=>run('orchestrator.mjs',c,root,...args)
  assert.equal(cli('init',plan).status,0)
  assert.notEqual(cli('init',plan).status,0)
  for(const c of ['advance','approve','complete','dispatch']) assert.notEqual(cli(c,'--actor','user').status,0)
  assert.notEqual(run('sprint.mjs',directory(root),'close','--sprint','1').status,0)
  const file=join(directory(root),'state.json')
  const data=JSON.parse(readFileSync(file))
  data.s.index=99
  writeFileSync(file,JSON.stringify(data))
  assert.match(cli('status').stderr,/integrity/)
})
test('hook denies direct native workers in both namespaces',()=>{
  for(const subagent_type of ['factory_visual_qa','product-factory:factory_visual_qa','unrelated']) {
    const r=spawnSync(process.execPath,['briefing-hook.mjs'],{cwd:import.meta.dirname,input:JSON.stringify({hook_event_name:'PreToolUse',tool_input:{subagent_type}}),encoding:'utf8'})
    if(subagent_type==='unrelated') assert.equal(r.stdout,'')
    else assert.equal(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision,'deny')
  }
})
test('actual Node test and Chromium capture reject generic UI and pass restored brand',{skip:!process.env.PF_BROWSER},()=>{
  const {root,p}=fixture(),s=create(root,p)
  mkdirSync(directory(root))
  writeFileSync(join(root,'reference.html'),html)
  const original=capture(join(root,'reference.html'))
  writeFileSync(join(root,'original.png'),readFileSync(original.file))
  until(s,'checks')
  preview(s,s.results.ui_designer)
  const file=s.results.frontend_developer.files[0]
  file.content='<html>Generic</html>'
  assert.throws(()=>verify(s),/Checks failed/)
  file.content=html
  const result=verify(s)
  assert.match(result.log,/# pass 1/)
  assert.equal(result.images[0].digest,s.results.ui_designer.images[1].digest)
  assert.equal(result.images[0].digest,original.digest)
})

test('operator signatures fail on replay against a different revision',()=>{
  const {publicKey,privateKey}=generateKeyPairSync('ed25519')
  const pem=publicKey.export({format:'pem',type:'spki'})
  const sig=sign(null,Buffer.from('revision'),privateKey).toString('base64')
  authenticate(pem,'revision',sig)
  assert.throws(()=>authenticate(pem,'changed',sig),/Invalid operator/)
  assert.throws(()=>authenticate(pem,'revision','forged'),/Invalid operator/)
})
test('CLI blocks noninteractive approval, concurrent access, open Sprint rollover and input drift',()=>{
  const {root,p}=fixture(),s=create(root,p),dir=directory(root)
  const plan=join(root,'plan.json')
  mkdirSync(dir)
  writeFileSync(plan,JSON.stringify(p))
  const save=()=>writeFileSync(join(dir,'state.json'),JSON.stringify({s,digest:hash(JSON.stringify(s))}))
  const cli=(command,...args)=>run('orchestrator.mjs',command,root,...args)
  until(s,'scope')
  save()
  assert.match(cli('step').stderr,/Operator terminal required/)
  assert.match(cli('next',plan).stderr,/not closed/)
  writeFileSync(join(root,p.test),'modified')
  assert.match(cli('status').stderr,/Project changed/)
  writeFileSync(join(dir,'lock'),'1234')
  assert.match(cli('run').stderr,/EEXIST/)
})
test('apply requires a receipt and is resumable from a staged snapshot',()=>{
  const {root,p}=fixture(),s=create(root,p),dir=directory(root)
  mkdirSync(dir)
  until(s,'publish')
  advance(s,{})
  const save=()=>writeFileSync(join(dir,'state.json'),JSON.stringify({s,digest:hash(JSON.stringify(s))}))
  save()
  assert.match(run('orchestrator.mjs','run',root).stderr,/Unaccepted/)
  s.results.publish.receipt='fixture'
  s.applying={'home.html':hash(html)}
  writeFileSync(join(root,'home.html'),html)
  save()
  const applied=run('orchestrator.mjs','run',root)
  assert.equal(applied.status,0,applied.stderr)
  assert.equal(JSON.parse(applied.stdout).sprint,'closed')
  assert.match(readFileSync(join(root,'api.mjs'),'utf8'),/Niteroiense/)
  writeFileSync(join(root,'plan.json'),JSON.stringify(p))
  const next=run('orchestrator.mjs','next',root,join(root,'plan.json'))
  assert.equal(next.status,0,next.stderr)
  assert.equal(JSON.parse(next.stdout).number,2)
})

test('integration review returns cross-component gaps to the implementation owner',()=>{
  const {root,p}=fixture(),s=create(root,p)
  until(s,'integration_engineer')
  assert.ok(!p.owners.integration_engineer)
  assert.throws(()=>receive(s,{...response(s),verdict:undefined}),/QA gate/)
  receive(s,{...response(s),verdict:'REJECTED',findings:[finding('frontend_developer')]})
  assert.equal(current(s),'frontend_developer')
  assert.equal(s.history.at(-1).targetDepartment,'engineering')
  assert.ok(!s.results.backend_developer)
  assert.ok(!s.results.checks)
})
test('a 0.9.0 ledger stays on Codex and can be inspected without rewriting the execution',()=>{
  const {root,p}=fixture(),s=create(root,p),dir=directory(root)
  mkdirSync(dir)
  delete s.host
  delete s.plan.host
  s.version='0.9.0'
  const data=JSON.stringify({s,digest:hash(JSON.stringify(s))})
  writeFileSync(join(dir,'state.json'),data)
  const result=run('orchestrator.mjs','status',root)
  assert.equal(result.status,0,result.stderr)
  assert.equal(JSON.parse(result.stdout).host,'codex')
  assert.equal(readFileSync(join(dir,'state.json'),'utf8'),data)
})
