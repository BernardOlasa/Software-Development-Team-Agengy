import { spawnSync } from 'node:child_process'
import { copyFileSync, constants, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export const hosts = ['codex','claude','antigravity']

function parseReply(text) {
  const cleaned = text.trim().replace(/^```(?:json)?\s*\n([\s\S]*?)\n```$/i,'$1')
  const value = JSON.parse(cleaned)
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected a worker object')
  return value
}

export function invoke(host, {cwd,output,prompt,images=[]}, run=spawnSync) {
  if (!hosts.includes(host)) throw new Error('Unknown worker host')
  let executable, args, input
  if (host==='codex') {
    executable='codex'
    args=['exec','--ignore-user-config','--ephemeral','--sandbox','read-only','--skip-git-repo-check',
      '-o',output,...images.flatMap(x=>['-i',x]),'-']
    input=prompt
  } else if (host==='claude') {
    executable='claude'
    args=['-p','--no-session-persistence','--permission-mode','dontAsk','--tools','',
      '--strict-mcp-config','--input-format','stream-json','--output-format','stream-json','--verbose']
    const content=[{type:'text',text:prompt},...images.map(file=>({
      type:'image',source:{type:'base64',media_type:'image/png',data:readFileSync(file).toString('base64')}
    }))]
    input=JSON.stringify({type:'user',message:{role:'user',content}})+'\n'
  } else {
    executable='agy'
    args=['--sandbox','--disable-slash-commands','--input-format','stream-json',
      '--output-format','stream-json','--print-timeout','570s']
    const names=images.map((file,i)=>{
      const name='pf-evidence-'+i+'.png'
      copyFileSync(file,join(cwd,name),constants.COPYFILE_EXCL)
      return name
    })
    const instructions=names.length
      ? '\nOpen each local image with view_file in this order: '+names.join(', ')+'. Return blocked if any cannot be viewed.'
      : '\nUse only supplied evidence. Do not call tools.'
    input=JSON.stringify({event:'user',message:{content:prompt+instructions}})+'\n'
  }
  const r=run(executable,args,{cwd,input,encoding:'utf8',windowsHide:true,timeout:600000,maxBuffer:32*1024*1024})
  if (r.status!==0) throw new Error(host+' worker failed: '+(r.error?.message||r.stderr?.slice(-500)||'check CLI authentication'))
  if (host==='codex') return parseReply(readFileSync(output,'utf8'))
  let response
  if (host==='claude') {
    const results=r.stdout.trim().split(/\r?\n/).map(line=>JSON.parse(line)).filter(x=>x.type==='result')
    if (results.length!==1) throw new Error('Claude returned no unique result')
    const [envelope]=results
    if (envelope.is_error || envelope.type!=='result' || envelope.subtype!=='success') throw new Error('Claude did not finish successfully')
    response=envelope.result
  } else {
    const events=r.stdout.trim().split(/\r?\n/).map(line=>JSON.parse(line))
    const results=events.filter(e=>e.event==='result')
    if (results.length!==1 || results[0].result?.status!=='SUCCESS') throw new Error('Antigravity did not finish successfully')
    response=results[0].result.response
  }
  const result=parseReply(response)
  writeFileSync(output,JSON.stringify(result),{flag:'wx',mode:0o600})
  return result
}
