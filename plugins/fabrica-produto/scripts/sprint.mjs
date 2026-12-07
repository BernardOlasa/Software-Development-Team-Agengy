import { spawnSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import {
  linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, rmdirSync, unlinkSync, writeFileSync
} from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const usage = `Usage: node sprint.mjs <execution-directory> <command>

  iniciar --acordo <arquivo.md> --confirmacao <referência-do-aceite> [--analise]
  status
  abrir
  validar --sprint <número> <relatório.md>
  publicar --sprint <número> --comprovante <referência-ou-atestado-da-mensagem>
  encerrar --sprint <número>

Record publication only after sending the complete report in the chat.
The receipt records an operator declaration. The script does not query the chat.
`

const commands = {
  iniciar: { files: 0, options: ['acordo', 'confirmacao', 'analise'] },
  status: { files: 0, options: [] },
  abrir: { files: 0, options: [] },
  validar: { files: 1, options: ['sprint'] },
  publicar: { files: 0, options: ['sprint', 'comprovante'] },
  encerrar: { files: 0, options: ['sprint'] }
}

const nextAction = {
  'nao-iniciada': 'Confirm the agreement with the user and run iniciar.',
  alinhada: 'Open the first Sprint.',
  aberto: 'Prepare the report and run validar.',
  validado: 'Send the complete report in the chat, then run publicar.',
  publicado: 'Open the next Sprint or close the execution.',
  encerrada: 'The execution is closed.'
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

function filled(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function hash(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

function artifactPath(root, sha256, name) {
  return join(root, 'documentos', sha256, name)
}

function numberedName(number) {
  return `sprint-${String(number).padStart(3, '0')}.md`
}

// Publica um arquivo completo sem substituir outro escritor. O hard link faz
// a reserva do nome e a publicação em uma única operação, inclusive no NTFS.
function commitFile(path, bytes) {
  const temporary = join(dirname(path), `.pendente-${randomUUID()}`)
  try {
    writeFileSync(temporary, bytes, { flag: 'wx', flush: true })
    linkSync(temporary, path)
  } finally {
    try {
      unlinkSync(temporary)
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }
}

function saveArtifact(root, name, bytes) {
  const sha256 = hash(bytes)
  const arquivo = artifactPath(root, sha256, name)
  mkdirSync(dirname(arquivo), { recursive: true })
  try {
    commitFile(arquivo, bytes)
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  }
  assert(hash(readFileSync(arquivo)) === sha256, `Artefato alterado: ${arquivo}`)
  return { arquivo, sha256 }
}

function verifyArtifact(root, sha256, name) {
  assert(typeof sha256 === 'string' && /^[a-f0-9]{64}$/.test(sha256),
    'Hash ausente ou inválido no estado da execução.')
  const arquivo = artifactPath(root, sha256, name)
  assert(hash(readFileSync(arquivo)) === sha256, `Artefato alterado: ${arquivo}`)
  return { arquivo, sha256 }
}

function applyEvent(state, event) {
  const current = state.sprints.at(-1)
  switch (event.tipo) {
    case 'iniciar':
      assert(state.fase === 'nao-iniciada', 'O acordo desta execução já foi registrado.')
      assert(filled(event.confirmacao) && ['analise', 'conducao'].includes(event.modo),
        'Modo ou confirmação do acordo inválidos.')
      state.modo = event.modo
      state.acordo = {
        ...verifyArtifact(state.diretorio, event.sha256, 'acordo.md'),
        confirmacao: event.confirmacao,
        confirmadoEm: event.em
      }
      state.fase = 'alinhada'
      break
    case 'abrir':
      assert(['alinhada', 'publicado'].includes(state.fase),
        'Confirme o acordo primeiro e publique o relatório do Sprint anterior antes de abrir outro.')
      assert(event.sprint === state.sprints.length + 1, 'Número de Sprint fora da sequência.')
      state.sprints.push({ numero: event.sprint, abertoEm: event.em })
      state.fase = 'aberto'
      break
    case 'validar':
      assert(current?.numero === event.sprint && state.fase === 'aberto',
        'Somente o Sprint aberto pode receber um relatório validado.')
      current.relatorio = {
        ...verifyArtifact(state.diretorio, event.sha256, numberedName(event.sprint)),
        validadoEm: event.em
      }
      state.fase = 'validado'
      break
    case 'publicar':
      assert(current?.numero === event.sprint && state.fase === 'validado',
        'Valide o relatório do Sprint atual antes de registrar sua publicação.')
      assert(filled(event.comprovante), 'Informe a referência ou o atestado da mensagem publicada.')
      current.publicacao = { comprovante: event.comprovante, declaradaEm: event.em }
      state.fase = 'publicado'
      break
    case 'encerrar':
      assert(current?.numero === event.sprint && state.fase === 'publicado',
        'Publique o relatório do Sprint atual antes de encerrar.')
      state.encerradoEm = event.em
      state.fase = 'encerrada'
      break
    default:
      throw new Error(`Evento desconhecido no estado da execução: ${event.tipo}`)
  }
}

function eventName(sequence) {
  const digits = String(sequence).padStart(8, '0')
  assert(digits.length === 8, 'Limite de registros da execução atingido.')
  return `${digits}.json`
}

function readState(root, events) {
  const state = { versao: 1, diretorio: root, id: basename(root), fase: 'nao-iniciada', sprints: [] }
  let files
  try {
    files = readdirSync(events)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    files = []
  }
  const records = files.filter(name => /^\d{8}\.json$/.test(name)).sort()
  for (const [index, name] of records.entries()) {
    const sequence = index + 1
    assert(name === eventName(sequence), `Sequência de eventos interrompida em ${name}.`)
    const event = JSON.parse(readFileSync(join(events, name), 'utf8'))
    assert(event?.versao === 1 && event.sequencia === sequence && filled(event.em),
      `Registro inválido: ${name}`)
    applyEvent(state, event)
  }
  return { state, sequence: records.length + 1 }
}

function firstVisibleLine(content) {
  let fence = ''
  let commentOpen = false
  for (let line of content.toString('utf8').replace(/^\uFEFF/, '').split(/\r\n?|\n/)) {
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) {
        fence = ''
      }
      continue
    }
    if (!commentOpen && marker && (marker[1][0] === '~' || !marker[2].includes('`'))) {
      fence = marker[1]
      continue
    }
    while (commentOpen || line.trimStart().startsWith('<!--')) {
      const end = line.indexOf('-->', commentOpen ? 0 : line.indexOf('<!--') + 4)
      if (end < 0) {
        commentOpen = true
        line = ''
        break
      }
      commentOpen = false
      line = line.slice(end + 3)
    }
    if (line.trim()) return line
  }
  return ''
}

function validateReport(content, mode, root, sprint) {
  const title = /^# (?:Sprint Report|Relatório de Sprint)[ \t]+(\d+)(?:[ \t]+\S.*|[·—–:][ \t]*\S.*)?[ \t]*$/
    .exec(firstVisibleLine(content))
  assert(title && Number(title[1]) === sprint,
    `O primeiro título visível deve ser # Relatório de Sprint ${String(sprint).padStart(3, '0')}.`)

  const validator = fileURLToPath(new URL('./verificar-relatorio.mjs', import.meta.url))
  const temporary = mkdtempSync(join(root, '.validando-'))
  const file = join(temporary, numberedName(sprint))
  try {
    writeFileSync(file, content, { flag: 'wx' })
    const args = [validator, file]
    if (mode === 'analise') args.push('--analise')
    const result = spawnSync(process.execPath, args, { encoding: 'utf8', windowsHide: true })
    if (result.error) throw result.error
    assert(result.status === 0, result.stderr?.trim() || result.stdout?.trim() ||
      'O validador não concluiu a verificação do relatório.')
  } finally {
    rmSync(file, { force: true })
    rmdirSync(temporary)
  }
}

function prepareEvent(type, values, files, state) {
  if (type === 'abrir') return { sprint: state.sprints.length + 1 }
  if (type === 'iniciar') {
    assert(state.fase === 'nao-iniciada', 'O acordo desta execução já foi registrado.')
    assert(filled(values.acordo) && filled(values.confirmacao),
      'Informe o arquivo do acordo e a referência de sua confirmação.')
    const content = readFileSync(values.acordo)
    assert(filled(content.toString('utf8')), 'O arquivo do acordo está vazio.')
    const { sha256 } = saveArtifact(state.diretorio, 'acordo.md', content)
    return { confirmacao: values.confirmacao.trim(), modo: values.analise ? 'analise' : 'conducao', sha256 }
  }

  const sprint = Number(values.sprint)
  assert(/^\d+$/.test(values.sprint ?? '') && Number.isSafeInteger(sprint) && sprint > 0,
    'Informe o número do Sprint com --sprint.')
  if (type === 'validar') {
    assert(state.fase === 'aberto' && state.sprints.at(-1)?.numero === sprint,
      'Somente o Sprint aberto pode receber um relatório validado.')
    const content = readFileSync(files[0])
    validateReport(content, state.modo, state.diretorio, sprint)
    const { sha256 } = saveArtifact(state.diretorio, numberedName(sprint), content)
    return { sprint, sha256 }
  }
  if (type === 'publicar') {
    assert(filled(values.comprovante), 'Informe a publicação com --comprovante.')
    return { sprint, comprovante: values.comprovante.trim() }
  }
  return { sprint }
}

function run() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      acordo: { type: 'string' },
      confirmacao: { type: 'string' },
      analise: { type: 'boolean' },
      sprint: { type: 'string' },
      comprovante: { type: 'string' }
    }
  })
  if (values.help) {
    process.stdout.write(usage)
    return
  }
  const [dir, command, ...files] = positionals
  const definition = Object.hasOwn(commands, command) ? commands[command] : undefined
  assert(filled(dir) && definition && files.length === definition.files &&
    Object.keys(values).every(option => definition.options.includes(option)), usage.trim())
  const root = resolve(dir)
  const events = join(root, 'eventos')
  const { state, sequence } = readState(root, events)
  if (command !== 'status') {
    const details = prepareEvent(command, values, files, state)
    const event = { versao: 1, sequencia: sequence, tipo: command, em: new Date().toISOString(), ...details }
    applyEvent(state, event)
    mkdirSync(events, { recursive: true })
    try {
      commitFile(join(events, eventName(sequence)), JSON.stringify(event) + '\n')
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
      throw new Error('Outra ação alterou a execução durante este comando. Consulte status e retome.')
    }
  }
  const result = { ...state, sprintAtual: state.sprints.at(-1) ?? null, proximaAcao: nextAction[state.fase] }
  process.stdout.write(JSON.stringify(result, null, 2) + '\n')
}

try {
  run()
} catch (error) {
  process.stderr.write(`${error.message}\n`)
  process.exitCode = 1
}
