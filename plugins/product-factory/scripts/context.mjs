import { readFileSync, readdirSync } from 'node:fs'
import { join, relative, extname, resolve } from 'node:path'
import { parseArgs } from 'node:util'

const ignored = new Set(['.git', 'node_modules', '.codex', '.agents', 'dist', 'build', 'coverage', '__pycache__'])
const allowed = new Set(['.md', '.txt', '.json', '.toml', '.mjs', '.js', '.ts', '.tsx', '.jsx', '.yaml', '.yml', '.ps1', '.cs', '.py'])

function fail(message) { throw new Error(message) }
function tokens(chars) { return Math.ceil(chars / 4) }
function filesUnder(root, current = root, result = []) {
  for (const entry of readdirSync(current, { withFileTypes: true })) {
    if (entry.isDirectory() && ignored.has(entry.name)) continue
    const path = join(current, entry.name)
    if (entry.isDirectory()) filesUnder(root, path, result)
    else if (allowed.has(extname(entry.name).toLowerCase())) result.push(path)
  }
  return result
}

function score(path, content, terms) {
  const haystack = `${path}\n${content}`.toLowerCase()
  return terms.reduce((total, term) => total + (haystack.match(new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) ?? []).length, 0)
}

function excerpt(content, terms, limit = 700) {
  const lines = content.split(/\r?\n/)
  const selected = lines.filter(line => terms.some(term => line.toLowerCase().includes(term)))
  const text = (selected.length ? selected.slice(0, 8) : lines.slice(0, 4)).join('\n').trim()
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text
}

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    query: { type: 'string', short: 'q' },
    budget: { type: 'string', short: 'b' },
    'max-files': { type: 'string', short: 'n' },
    help: { type: 'boolean', short: 'h' }
  }
})

if (values.help) {
  console.log('Usage: node context.mjs <root> --query "terms" [--budget 4000] [--max-files 20]')
  process.exit(0)
}

try {
  const root = resolve(positionals[0] ?? '.')
  const query = String(values.query ?? '').trim().toLowerCase()
  const terms = query ? query.split(/\s+/).filter(Boolean) : []
  const budget = Number(values.budget ?? 4000)
  const maxFiles = Number(values['max-files'] ?? 20)
  if (!Number.isSafeInteger(budget) || budget < 200) fail('--budget must be an integer >= 200.')
  if (!Number.isSafeInteger(maxFiles) || maxFiles < 1) fail('--max-files must be a positive integer.')
  const candidates = filesUnder(root).map(path => {
    const content = readFileSync(path, 'utf8')
    return { path: relative(root, path).replaceAll('\\', '/'), content, score: score(relative(root, path), content, terms) }
  }).sort((a, b) => b.score - a.score || a.path.localeCompare(b.path))
  const selected = []
  let used = 0
  for (const candidate of candidates) {
    const item = { file: candidate.path, relevance: candidate.score, excerpt: excerpt(candidate.content, terms) }
    const cost = JSON.stringify(item).length
    if (selected.length >= maxFiles || used + cost > budget * 4) continue
    selected.push(item)
    used += cost
  }
  console.log(JSON.stringify({ root, query: terms, budgetTokens: budget, estimatedTokens: tokens(used), candidates: candidates.length, files: selected }, null, 2))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
