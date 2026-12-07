import { readFileSync } from 'node:fs'

const required = [
  'Goal and status', 'Work completed', 'Errors and pending work', 'Infrastructure',
  'Decisions and alternatives', 'Team and models', 'Permissions', 'Next Sprint',
  'Expected result at the end of the Sprints', 'Manager score and action'
]

const findingFields = [
  'Area', 'State', 'Severity', 'Confidence', 'Evidence and location',
  'Impact', 'Owner', 'Correction criterion'
]

function visibleMarkdown(markdown) {
  // Report headings and fields use the root level of the document.
  let fence = null
  let inComment = false
  const visible = []
  for (const line of markdown.replace(/^\uFEFF/, '').split(/\r\n?|\n/)) {
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length &&
          /^[ \t]*$/.test(marker[2])) {
        fence = null
      }
      visible.push('')
      continue
    }
    if (!inComment && marker && (marker[1][0] === '~' || !marker[2].includes('`'))) {
      fence = marker[1]
      visible.push('')
      continue
    }

    let outsideComment = ''
    let start = 0
    while (start < line.length) {
      const boundary = line.indexOf(inComment ? '-->' : '<!--', start)
      if (boundary === -1) {
        if (!inComment) outsideComment += line.slice(start)
        break
      }
      if (!inComment) outsideComment += line.slice(start, boundary)
      start = boundary + (inComment ? 3 : 4)
      inComment = !inComment
    }
    visible.push(outsideComment)
  }
  return visible.join('\n')
}

function validateReport(markdown, analysis) {
  const cleaned = visibleMarkdown(markdown)
  const parts = cleaned.split(/^## (.+)$/gm)
  const sections = new Map()
  const errors = []
  if (analysis) {
    const title = cleaned.split('\n').find(line => line.trim()) ?? ''
    if (!/^# Sprint Report(?:[ \t]+\S.*)?[ \t]*$/.test(title)) {
      errors.push('The analysis must begin with the title # Sprint Report.')
    }
  }
  for (let index = 1; index < parts.length; index += 2) {
    const title = parts[index].trim()
    if (sections.has(title)) errors.push(`Repeated section: ${title}`)
    sections.set(title, parts[index + 1].trim())
  }
  for (const title of required) {
    if (!sections.get(title)) errors.push(`Fill in section: ${title}`)
  }
  if (analysis) {
    validateFindings(sections.get('Errors and pending work') ?? '', errors)
  }

  const coverage = sections.get('Infrastructure') ?? ''
  const coverageLines = coverage.split('\n').map(line => line.trim()).filter(Boolean)
  const coverageStatus = /^- Coverage: (reviewed|unverified|out of scope)$/i.exec(coverageLines[0] ?? '')
  if (!coverageStatus || coverageLines.length < 2) {
    errors.push('Infrastructure requires coverage and an explanation with evidence or a gap.')
  } else if (analysis && coverageStatus[1].toLowerCase() === 'fora do escopo') {
    errors.push('Infrastructure must be reviewed or marked unverified in an analysis.')
  }

  const decisions = sections.get('Decisions and alternatives') ?? ''
  if (!/^No material decision\.?$/i.test(decisions)) {
    const entries = decisions.split(/^### Decision · (.+)$/gm)
    if (entries.length < 3 || entries[0].trim()) {
      errors.push('Use one block per decision or record No material decision.')
    }
    for (let index = 1; index < entries.length; index += 2) {
      const title = entries[index].trim()
      const body = entries[index + 1]
      const alternatives = [...body.matchAll(/^- Alternative ([1-3]):[^\S\n]+(\S.*)$/gm)]
        .map(match => Number(match[1]))
      const hasLacuna = /^- Alternative gap:[^\S\n]+\S/m.test(body)
      if (!field(body, 'Criteria and evidence') || !field(body, 'Choice')) {
        errors.push(`Decision "${title}" requires criteria and a choice.`)
      }
      if (alternatives.some((number, position) => number !== position + 1) ||
          (alternatives.length < 3 && !hasLacuna)) {
        errors.push(`Decision "${title}" requires three ordered alternatives or a documented gap.`)
      }
    }
  }

  const note = sections.get('Manager score and action') ?? ''
  if (!/^- Score: (?:10|[0-9])\/10\s*$/m.test(note) ||
      !field(note, 'Rationale') || !field(note, 'Next action')) {
    errors.push('The manager must provide a score from 0 to 10, rationale, and next action.')
  }
  return errors
}

function validateFindings(markdown, errors) {
  if (/^No findings\.?$/i.test(markdown)) return

  const records = markdown.split(/^### Finding · (.+)$/gm)
  if (records.length < 3 || records[0].trim()) {
    errors.push('Use ### Finding · ID blocks or record No findings.')
    return
  }

  const seen = new Set()
  for (let index = 1; index < records.length; index += 2) {
    const id = records[index].trim()
    if (!/^[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-\d+$/.test(id)) {
      errors.push(`Invalid finding ID: ${id}. Use an ID such as FAB-01.`)
    } else if (seen.has(id)) {
      errors.push(`Duplicate finding ID: ${id}.`)
    }
    seen.add(id)

    const lines = records[index + 1].split('\n')
    for (const label of findingFields) {
      const prefix = `- ${label}:`
      const values = lines.filter(line => line.startsWith(prefix))
      if (values.length !== 1 || !hasFindingValue(values[0].slice(prefix.length))) {
        errors.push(`Finding "${id}" requires a value for ${label}.`)
      }
    }
  }
}

function hasFindingValue(text) {
  const trimmed = text.trim()
  return /[\p{L}\p{N}]/u.test(trimmed) &&
    !/^(?:tbd|todo|preencher|a preencher|a definir|n\/a)$/i.test(trimmed)
}

function field(body, label) {
  return body.split('\n').some(line => line.startsWith(`- ${label}:`) &&
    line.slice(label.length + 3).trim())
}

const [path, mode, ...extra] = process.argv.slice(2)
try {
  if (!path || (mode && mode !== '--analise') || extra.length) {
    throw new Error('Usage: node verificar-relatorio.mjs <report.md> [--analise]')
  }
  const errors = validateReport(readFileSync(path, 'utf8'), mode === '--analise')
  if (errors.length) throw new Error(errors.join('\n'))
  process.stdout.write('Report passed format validation.\n')
} catch (error) {
  process.stderr.write(`${error.message}\n`)
  process.exitCode = 1
}
