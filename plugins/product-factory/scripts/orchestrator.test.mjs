import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('./orchestrator.mjs', import.meta.url))
function run(args) { return spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' }) }
function json(result) { return JSON.parse(result.stdout) }

test('orchestrator authorizes only planned roles and gates advancement', () => {
  const root = mkdtempSync(join(tmpdir(), 'product-factory-orchestration-'))
  const init = run(['init', root, '--route', 'start-new-project', '--request', 'Build a product', '--actor', 'manager'])
  assert.equal(init.status, 0)
  const unauthorized = run(['dispatch', root, '--role', 'factory_developer', '--task', 'Build everything', '--actor', 'manager'])
  assert.equal(unauthorized.status, 1)
  const dispatch = json(run(['dispatch', root, '--role', 'factory_business_architecture', '--task', 'Create the project brief', '--actor', 'manager']))
  assert.equal(dispatch.status, 'ok')
  const artifact = join(root, 'project-brief.md'); writeFileSync(artifact, '# Project brief\n')
  assert.equal(run(['complete', root, '--dispatch', dispatch.dispatch.id, '--artifact', 'project-brief.md', '--actor', 'factory_business_architecture']).status, 0)
  assert.equal(run(['approve', root, '--actor', 'user', '--evidence', 'project-brief.md']).status, 0)
  const next = json(run(['advance', root])); assert.equal(next.currentStage, 'design')
  const state = JSON.parse(readFileSync(join(root, '.product-factory', 'orchestration.json'), 'utf8'))
  assert.equal(state.stages[0].status, 'completed')
  assert.equal(state.stages[1].status, 'active')
})
