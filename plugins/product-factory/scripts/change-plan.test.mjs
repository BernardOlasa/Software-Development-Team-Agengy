import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('./change-plan.mjs', import.meta.url))

function run(args) {
  return spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' })
}

test('change plan detects unchanged and changed targeted source', () => {
  const root = mkdtempSync(join(tmpdir(), 'product-factory-plan-'))
  const target = join(root, 'file.txt')
  const planPath = join(root, 'plan.json')
  writeFileSync(target, 'before\n')

  const created = run(['create', root, '--target', 'file.txt', '--purpose', 'test', '--verify', 'test', '--output', planPath])
  assert.equal(created.status, 0)
  assert.match(readFileSync(planPath, 'utf8'), /product-factory-change-plan\/v1/)
  assert.equal(run(['verify', planPath]).status, 0)

  writeFileSync(target, 'after\n')
  const changed = run(['verify', planPath])
  assert.equal(changed.status, 1)
  assert.match(changed.stdout, /source_changed/)
})
