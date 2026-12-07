import { readFileSync } from 'node:fs'

const required = [
  'Meta e status', 'O que foi feito', 'Erros e pendências', 'Infraestrutura',
  'Decisões e alternativas', 'Equipe e modelos', 'Permissões', 'Próximo Sprint',
  'Resultado esperado ao final dos Sprints', 'Nota e ação do gerente'
]

const findingFields = [
  'Área', 'Estado', 'Gravidade', 'Confiança', 'Evidência e localização',
  'Impacto', 'Responsável', 'Critério de correção'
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
    if (!/^# Relatório de Sprint(?:[ \t]+\S.*)?[ \t]*$/.test(title)) {
      errors.push('O diagnóstico deve começar com o título # Relatório de Sprint.')
    }
  }
  for (let index = 1; index < parts.length; index += 2) {
    const title = parts[index].trim()
    if (sections.has(title)) errors.push(`Seção repetida: ${title}`)
    sections.set(title, parts[index + 1].trim())
  }
  for (const title of required) {
    if (!sections.get(title)) errors.push(`Preencha a seção: ${title}`)
  }
  if (analysis) {
    validateFindings(sections.get('Erros e pendências') ?? '', errors)
  }

  const coverage = sections.get('Infraestrutura') ?? ''
  const coverageLines = coverage.split('\n').map(line => line.trim()).filter(Boolean)
  const coverageStatus = /^- Cobertura: (revisada|não verificada|fora do escopo)$/i.exec(coverageLines[0] ?? '')
  if (!coverageStatus || coverageLines.length < 2) {
    errors.push('Infraestrutura exige cobertura e uma explicação com evidência ou lacuna.')
  } else if (analysis && coverageStatus[1].toLowerCase() === 'fora do escopo') {
    errors.push('Infraestrutura deve ser revisada ou marcada como não verificada no diagnóstico.')
  }

  const decisions = sections.get('Decisões e alternativas') ?? ''
  if (!/^Sem decisão material\.?$/i.test(decisions)) {
    const entries = decisions.split(/^### Decisão · (.+)$/gm)
    if (entries.length < 3 || entries[0].trim()) {
      errors.push('Use um bloco por decisão ou registre Sem decisão material.')
    }
    for (let index = 1; index < entries.length; index += 2) {
      const title = entries[index].trim()
      const body = entries[index + 1]
      const alternatives = [...body.matchAll(/^- Alternativa ([1-3]):[^\S\n]+(\S.*)$/gm)]
        .map(match => Number(match[1]))
      const hasLacuna = /^- Lacuna de alternativas:[^\S\n]+\S/m.test(body)
      if (!field(body, 'Critérios e evidências') || !field(body, 'Escolha')) {
        errors.push(`Decisão "${title}" exige critérios e escolha.`)
      }
      if (alternatives.some((number, position) => number !== position + 1) ||
          (alternatives.length < 3 && !hasLacuna)) {
        errors.push(`Decisão "${title}" exige três alternativas em ordem ou justificativa da lacuna.`)
      }
    }
  }

  const note = sections.get('Nota e ação do gerente') ?? ''
  if (!/^- Nota: (?:10|[0-9])\/10\s*$/m.test(note) ||
      !field(note, 'Fundamento') || !field(note, 'Próxima ação')) {
    errors.push('O gerente deve informar nota de 0 a 10, fundamento e próxima ação.')
  }
  return errors
}

function validateFindings(markdown, errors) {
  if (/^Sem achados\.?$/i.test(markdown)) return

  const records = markdown.split(/^### Achado · (.+)$/gm)
  if (records.length < 3 || records[0].trim()) {
    errors.push('Use blocos ### Achado · ID ou registre Sem achados.')
    return
  }

  const seen = new Set()
  for (let index = 1; index < records.length; index += 2) {
    const id = records[index].trim()
    if (!/^[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-\d+$/.test(id)) {
      errors.push(`ID de achado inválido: ${id}. Use um ID como FAB-01.`)
    } else if (seen.has(id)) {
      errors.push(`ID de achado repetido: ${id}.`)
    }
    seen.add(id)

    const lines = records[index + 1].split('\n')
    for (const label of findingFields) {
      const prefix = `- ${label}:`
      const values = lines.filter(line => line.startsWith(prefix))
      if (values.length !== 1 || !hasFindingValue(values[0].slice(prefix.length))) {
        errors.push(`Achado "${id}" exige um valor para ${label}.`)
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
    throw new Error('Uso: node verificar-relatorio.mjs <relatório.md> [--analise]')
  }
  const errors = validateReport(readFileSync(path, 'utf8'), mode === '--analise')
  if (errors.length) throw new Error(errors.join('\n'))
  process.stdout.write('Relatório aprovado na verificação de formato.\n')
} catch (error) {
  process.stderr.write(`${error.message}\n`)
  process.exitCode = 1
}
