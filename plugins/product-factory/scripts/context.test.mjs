import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const script = fileURLToPath(new URL('./context.mjs', import.meta.url))

test('context respects the budget and prioritizes the query', () => {
  const root = mkdtempSync(join(tmpdir(), 'product-factory-context-'))
  try {
    writeFileSync(join(root, 'unrelated.md'), 'unrelated text\n'.repeat(200))
    writeFileSync(join(root, 'target.md'), 'authentication failure token\n'.repeat(20))
    const result = spawnSync(process.execPath, [script, root, '--query', 'authentication', '--budget', '200', '--max-files', '1'], { encoding: 'utf8' })
    assert.equal(result.status, 0, result.stderr)
    const output = JSON.parse(result.stdout)
    assert.equal(output.files.length, 1)
    assert.equal(output.files[0].file, 'target.md')
    assert.ok(output.estimatedTokens <= 200)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
