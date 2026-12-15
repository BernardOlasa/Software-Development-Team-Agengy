import { createHash, randomUUID } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

function usage() {
  console.error('Usage: node change-plan.mjs create <root> --target <path>... --purpose "..." --verify "..." [--rollback "..."] [--output <file>]')
  console.error('       node change-plan.mjs verify <plan.json>')
  process.exitCode = 2
}

function args(argv) {
  const [command, ...rest] = argv
  const values = { command, target: [] }
  for (let i = 0; i < rest.length; i += 1) {
    const key = rest[i]
    if (key === '--target') values.target.push(rest[++i])
    else if (key.startsWith('--')) values[key.slice(2)] = rest[++i]
    else if (!values.root) values.root = key
  }
  return values
}

function filesUnder(path) {
  const info = statSync(path)
  if (info.isFile()) return [path]
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
    const child = join(path, entry.name)
    if (entry.isDirectory() && !['.git', 'node_modules', 'dist', 'build', 'coverage'].includes(entry.name)) return filesUnder(child)
    return entry.isFile() ? [child] : []
  })
}

function sourceHash(root, targets) {
  const digest = createHash('sha256')
  const files = [...new Set(targets.flatMap((target) => filesUnder(resolve(root, target))))].sort()
  for (const file of files) digest.update(relative(root, file).replaceAll('\\', '/') + '\0' + readFileSync(file))
  return { algorithm: 'sha256', files: files.map((file) => relative(root, file).replaceAll('\\', '/')), value: digest.digest('hex') }
}

const values = args(process.argv.slice(2))
if (values.command === 'create') {
  if (!values.root || !values.target.length || !values.purpose || !values.verify) usage()
  else {
    const root = resolve(values.root)
    if (!existsSync(root)) throw new Error(`Project root does not exist: ${root}`)
    const plan = {
      schema: 'product-factory-change-plan/v1', id: `PF-${randomUUID()}`,
      status: 'draft', createdAt: new Date().toISOString(), root,
      purpose: values.purpose, targets: values.target,
      source: sourceHash(root, values.target),
      verification: values.verify, rollback: values.rollback ?? 'Describe the safe rollback or state that none exists.',
      approval: { required: true, state: 'pending', sourceHash: null }
    }
    const output = resolve(values.output ?? join(root, '.product-factory', 'plans', `${plan.id}.json`))
    mkdirSync(dirname(output), { recursive: true }); writeFileSync(output, JSON.stringify(plan, null, 2) + '\n')
    console.log(JSON.stringify({ ...plan, output }, null, 2))
  }
} else if (values.command === 'verify') {
  if (!values.root || !existsSync(values.root)) throw new Error(`Plan does not exist: ${values.root}`)
  const plan = JSON.parse(readFileSync(values.root, 'utf8')); const current = sourceHash(plan.root, plan.targets)
  const matches = current.value === plan.source.value
  console.log(JSON.stringify({ plan: plan.id, status: matches ? 'source_unchanged' : 'source_changed', expected: plan.source.value, current: current.value, files: current.files }, null, 2))
  if (!matches) process.exitCode = 1
} else usage()
