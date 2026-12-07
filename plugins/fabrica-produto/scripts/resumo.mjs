import { readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'

function compact(input, budget) {
  const lines = input.split(/\r?\n/)
  const seen = new Set()
  const keep = []
  const important = /^(#|##|###|- (Area|State|Severity|Confidence|Evidence|Impact|Owner|Criterion|Pending|Next action|Score|Área|Estado|Gravidade|Confiança|Evidência|Impacto|Responsável|Critério|Pendência|Próxima ação|Nota):)/i
  for (const line of lines) {
    const normalized = line.trim().replace(/\s+/g, ' ')
    if (!normalized || seen.has(normalized)) continue
    if (important.test(normalized) || (keep.length < 12 && normalized.length < 220)) {
      keep.push(normalized)
      seen.add(normalized)
    }
  }
  const limit = budget * 4
  let output = keep.join('\n')
  if (output.length > limit) output = `${output.slice(0, Math.max(0, limit - 2)).trimEnd()}…`
  return output
}

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { orcamento: { type: 'string', short: 'b' }, saida: { type: 'string', short: 'o' }, ajuda: { type: 'boolean', short: 'h' } }
})
if (values.ajuda) {
  console.log('Usage: node resumo.mjs <report.md> --orcamento 1200 [--saida summary.md]')
  process.exit(0)
}
try {
  const input = positionals[0] ? readFileSync(positionals[0], 'utf8') : readFileSync(0, 'utf8')
  const budget = Number(values.orcamento ?? 1200)
  if (!Number.isSafeInteger(budget) || budget < 100) throw new Error('--orcamento must be an integer >= 100.')
  const output = compact(input, budget)
  if (values.saida) writeFileSync(values.saida, `${output}\n`, { flag: 'wx' })
  else process.stdout.write(`${output}\n`)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
