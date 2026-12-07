import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const script = fileURLToPath(new URL('./contexto.mjs', import.meta.url))

test('contexto respeita orçamento e prioriza consulta', () => {
  const root = mkdtempSync(join(tmpdir(), 'fabrica-contexto-'))
  try {
    writeFileSync(join(root, 'irrelevante.md'), 'texto sem relação\n'.repeat(200))
    writeFileSync(join(root, 'alvo.md'), 'falha autenticação token\n'.repeat(20))
    const result = spawnSync(process.execPath, [script, root, '--consulta', 'autenticação', '--orcamento', '200', '--max-arquivos', '1'], { encoding: 'utf8' })
    assert.equal(result.status, 0, result.stderr)
    const output = JSON.parse(result.stdout)
    assert.equal(output.arquivos.length, 1)
    assert.equal(output.arquivos[0].arquivo, 'alvo.md')
    assert.ok(output.tokensEstimados <= 200)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
