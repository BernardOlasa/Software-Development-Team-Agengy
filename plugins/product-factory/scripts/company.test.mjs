import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { departments, board, assignment } from './company.mjs'
import { create, receive, reject, current } from './delivery.mjs'
import { invoke, hosts } from './providers.mjs'

const temporary=()=>mkdtempSync(join(tmpdir(),'pf-company-'))
function audit(host, needs=[]) {
  const root=temporary()
  writeFileSync(join(root,'brief.md'),'Audit target')
  return create(root,{host,needs,route:'analyze-project',request:'Review product',criteria:['Identify issues'],
    inputs:['brief.md'],support:['legal'],owners:{},screens:[]})
}

test('every specialist belongs to exactly one department and has a Claude mirror',()=>{
  const roles=Object.values(departments).flatMap(d=>d.roles)
  assert.equal(roles.length,37)
  assert.equal(Object.keys(departments).length,12)
  for(const [dir,ext] of [['skills/lead-delivery/specialists','toml'],['agents','md']]) {
    assert.deepEqual(readdirSync(join(import.meta.dirname,'..',dir)).filter(n=>n.startsWith('factory_')).sort(),
      roles.map(r=>'factory_'+r+'.'+ext).sort())
  }
})
test('scope selects unique support departments and rejects unknown inputs',()=>{
  const s=audit('claude',['budget','pricing','privacy','hosting','release'])
  assert.deepEqual(board(s).slice(0,5).map(x=>x.department),['management','finance','legal','infrastructure','release'])
  assert.equal(s.flow.filter(x=>x==='legal').length,1)
  assert.equal(board(audit('codex')).some(x=>x.department==='finance'),false)
  assert.throws(()=>audit('auto'),/host/)
  assert.throws(()=>audit(undefined),/host/)
  assert.throws(()=>audit('antigravity',['unknown']),/need/)
})
test('a manager handoff is traceable and rejection invalidates downstream advice',()=>{
  const s=audit('antigravity',['budget'])
  function work() {
    s.ticket=current(s)+'-ticket'
    receive(s,{ticket:s.ticket,role:current(s),summary:'Review summary',evidence:'brief.md',files:[]})
  }
  work()
  assert.equal(current(s),'scope')
  assert.equal(assignment(s),null)
  assert.equal(s.history[0].department,'management')
  assert.equal(s.results.project_manager.ticket,'project_manager-ticket')
  // Inspect the assignment at the planned consultation without approving the scope.
  const preview={...s,index:s.flow.indexOf('economics')}
  const task=assignment(preview)
  assert.equal(task.department,'finance')
  assert.equal(task.inputs[0].ticket,'project_manager-ticket')
  assert.match(task.inputs[0].digest,/^[a-f0-9]{64}$/)
  reject(s,[{id:'PF-101',severity:'high',owner:'project_manager',reason:'Missing scope',evidence:'brief.md'}])
  assert.equal(s.history.at(-1).targetDepartment,'management')
  assert.deepEqual(assignment(s).findings,['PF-101'])
  assert.deepEqual(s.results,{})
})
for (const host of hosts) test(host+' routes only to its CLI and parses one response',()=>{
  const cwd=temporary(),output=join(cwd,'result.json'),image=join(cwd,'test.png')
  writeFileSync(image,'image fixture')
  const response=JSON.stringify({role:'project_manager'})
  const actual=invoke(host,{cwd,output,prompt:'example',images:[image]},(exe,args,opts)=>{
    assert.equal(exe,host==='antigravity'?'agy':host)
    assert.ok(!args.some(a=>a.includes('dangerously')))
    assert.ok(opts.input.includes('example'))
    if(host==='codex') {
      assert.ok(args.includes('read-only') && args.includes(image))
      writeFileSync(output,response)
      return {status:0}
    }
    if(host==='claude') {
      assert.ok(args.includes('--strict-mcp-config'))
      assert.equal(JSON.parse(opts.input).message.content[1].type,'image')
      return {status:0,stdout:JSON.stringify({type:'result',subtype:'success',result:response})}
    }
    assert.ok(args.includes('--sandbox'))
    assert.equal(JSON.parse(opts.input).event,'user')
    assert.match(opts.input,/pf-evidence-0/)
    return {status:0,stdout:JSON.stringify({event:'result',result:{status:'SUCCESS',response}})}
  })
  assert.deepEqual(actual,{role:'project_manager'})
  assert.equal(JSON.parse(readFileSync(output,'utf8')).role,'project_manager')
  let calls=0
  assert.throws(()=>invoke(host,{cwd,output,prompt:'secret'},()=>{calls++;return {status:1,stderr:'denied'}}),/failed/)
  assert.equal(calls,1)
})
test('MCP exposes the same department map and retains get_criteria',()=>{
  const input=[{method:'tools/list'},{method:'tools/call',params:{name:'get_company'}}]
    .map((x,id)=>JSON.stringify({...x,id,jsonrpc:'2.0'})).join('\n')+'\n'
  const result=spawnSync(process.execPath,['criteria-mcp.mjs'],{cwd:import.meta.dirname,input,encoding:'utf8'})
  assert.equal(result.status,0)
  const [list,data]=result.stdout.trim().split(/\r?\n/).map(x=>JSON.parse(x).result)
  assert.deepEqual(list.tools.map(t=>t.name),['get_criteria','get_company'])
  assert.deepEqual(JSON.parse(data.content[0].text),departments)
})
