import { spawnSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import {
  linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, rmdirSync, unlinkSync, writeFileSync
} from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const usage = `Usage: node sprint.mjs <execution-directory> <command>

  start --agreement <file.md> --confirmation <approval-reference> [--analysis]
  status
  open
  validate --sprint <number> <report.md>
  publish --sprint <number> --receipt <message-reference-or-attestation>
  close --sprint <number>

Record publication only after sending the complete report in the chat.
The receipt records an operator declaration. The script does not query the chat.
`

const commands = {
  start: { files: 0, options: ['agreement', 'confirmation', 'analysis'] },
  status: { files: 0, options: [] },
  open: { files: 0, options: [] },
  validate: { files: 1, options: ['sprint'] },
  publish: { files: 0, options: ['sprint', 'receipt'] },
  close: { files: 0, options: ['sprint'] }
}

const nextAction = {
  'not-started': 'Confirm the agreement with the user and run start.',
  aligned: 'Open the first Sprint.',
  open: 'Prepare the report and run validate.',
  validated: 'Send the complete report in the chat, then run publish.',
  published: 'Open the next Sprint or close the execution.',
  closed: 'The execution is closed.'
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
  return join(root, 'documents', sha256, name)
}

function numberedName(number) {
  return `sprint-${String(number).padStart(3, '0')}.md`
}

// Publishes a complete file without replacing another writer. The hard link
// reserves the name and publishes the file in one operation, including on NTFS.
function commitFile(path, bytes) {
  const temporary = join(dirname(path), `.pending-${randomUUID()}`)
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
  const file = artifactPath(root, sha256, name)
  mkdirSync(dirname(file), { recursive: true })
  try {
    commitFile(file, bytes)
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  }
  assert(hash(readFileSync(file)) === sha256, `Artifact changed: ${file}`)
  return { file, sha256 }
}

function verifyArtifact(root, sha256, name) {
  assert(typeof sha256 === 'string' && /^[a-f0-9]{64}$/.test(sha256),
    'Missing or invalid hash in the execution state.')
  const file = artifactPath(root, sha256, name)
  assert(hash(readFileSync(file)) === sha256, `Artifact changed: ${file}`)
  return { file, sha256 }
}

function applyEvent(state, event) {
  const current = state.sprints.at(-1)
  switch (event.type) {
    case 'start':
      assert(state.phase === 'not-started', 'The agreement for this execution is already recorded.')
      assert(filled(event.confirmation) && ['analysis', 'delivery'].includes(event.mode),
        'Invalid agreement mode or confirmation.')
      state.mode = event.mode
      state.agreement = {
        ...verifyArtifact(state.directory, event.sha256, 'agreement.md'),
        confirmation: event.confirmation,
        confirmedAt: event.at
      }
      state.phase = 'aligned'
      break
    case 'open':
      assert(['aligned', 'published'].includes(state.phase),
        'Confirm the agreement first and publish the previous Sprint report before opening another.')
      assert(event.sprint === state.sprints.length + 1, 'Sprint number out of sequence.')
      state.sprints.push({ number: event.sprint, openedAt: event.at })
      state.phase = 'open'
      break
    case 'validate':
      assert(current?.number === event.sprint && state.phase === 'open',
        'Only the open Sprint can receive a validated report.')
      current.report = {
        ...verifyArtifact(state.directory, event.sha256, numberedName(event.sprint)),
        validatedAt: event.at
      }
      state.phase = 'validated'
      break
    case 'publish':
      assert(current?.number === event.sprint && state.phase === 'validated',
        'Validate the current Sprint report before recording its publication.')
      assert(filled(event.receipt), 'Provide the reference or attestation of the published message.')
      current.publication = { receipt: event.receipt, declaredAt: event.at }
      state.phase = 'published'
      break
    case 'close':
      assert(current?.number === event.sprint && state.phase === 'published',
        'Publish the current Sprint report before closing.')
      state.closedAt = event.at
      state.phase = 'closed'
      break
    default:
      throw new Error(`Unknown event in the execution state: ${event.type}`)
  }
}

function eventName(sequence) {
  const digits = String(sequence).padStart(8, '0')
  assert(digits.length === 8, 'Execution record limit reached.')
  return `${digits}.json`
}

function readState(root, events) {
  const state = { version: 1, directory: root, id: basename(root), phase: 'not-started', sprints: [] }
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
    assert(name === eventName(sequence), `Event sequence broken at ${name}.`)
    const event = JSON.parse(readFileSync(join(events, name), 'utf8'))
    assert(event?.version === 1 && event.sequence === sequence && filled(event.at),
      `Invalid record: ${name}`)
    applyEvent(state, event)
  }
  return { state, sequence: records.length + 1 }
}

function firstVisibleLine(content) {
  let fence = ''
  let commentOpen = false
  for (let line of content.toString('utf8').replace(/^﻿/, '').split(/\r\n?|\n/)) {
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
  const title = /^# Sprint Report[ \t]+(\d+)(?:[ \t]+\S.*|[·—–:][ \t]*\S.*)?[ \t]*$/
    .exec(firstVisibleLine(content))
  assert(title && Number(title[1]) === sprint,
    `The first visible title must be # Sprint Report ${String(sprint).padStart(3, '0')}.`)

  const validator = fileURLToPath(new URL('./verify-report.mjs', import.meta.url))
  const temporary = mkdtempSync(join(root, '.validating-'))
  const file = join(temporary, numberedName(sprint))
  try {
    writeFileSync(file, content, { flag: 'wx' })
    const args = [validator, file]
    if (mode === 'analysis') args.push('--analysis')
    const result = spawnSync(process.execPath, args, { encoding: 'utf8', windowsHide: true })
    if (result.error) throw result.error
    assert(result.status === 0, result.stderr?.trim() || result.stdout?.trim() ||
      'The validator did not finish checking the report.')
  } finally {
    rmSync(file, { force: true })
    rmdirSync(temporary)
  }
}

function prepareEvent(type, values, files, state) {
  if (type === 'open') return { sprint: state.sprints.length + 1 }
  if (type === 'start') {
    assert(state.phase === 'not-started', 'The agreement for this execution is already recorded.')
    assert(filled(values.agreement) && filled(values.confirmation),
      'Provide the agreement file and the reference of its confirmation.')
    const content = readFileSync(values.agreement)
    assert(filled(content.toString('utf8')), 'The agreement file is empty.')
    const { sha256 } = saveArtifact(state.directory, 'agreement.md', content)
    return { confirmation: values.confirmation.trim(), mode: values.analysis ? 'analysis' : 'delivery', sha256 }
  }

  const sprint = Number(values.sprint)
  assert(/^\d+$/.test(values.sprint ?? '') && Number.isSafeInteger(sprint) && sprint > 0,
    'Provide the Sprint number with --sprint.')
  if (type === 'validate') {
    assert(state.phase === 'open' && state.sprints.at(-1)?.number === sprint,
      'Only the open Sprint can receive a validated report.')
    const content = readFileSync(files[0])
    validateReport(content, state.mode, state.directory, sprint)
    const { sha256 } = saveArtifact(state.directory, numberedName(sprint), content)
    return { sprint, sha256 }
  }
  if (type === 'publish') {
    assert(filled(values.receipt), 'Provide the publication with --receipt.')
    return { sprint, receipt: values.receipt.trim() }
  }
  return { sprint }
}

function run() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      agreement: { type: 'string' },
      confirmation: { type: 'string' },
      analysis: { type: 'boolean' },
      sprint: { type: 'string' },
      receipt: { type: 'string' }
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
  const events = join(root, 'events')
  const { state, sequence } = readState(root, events)
  if (command !== 'status') {
    const details = prepareEvent(command, values, files, state)
    const event = { version: 1, sequence, type: command, at: new Date().toISOString(), ...details }
    applyEvent(state, event)
    mkdirSync(events, { recursive: true })
    try {
      commitFile(join(events, eventName(sequence)), JSON.stringify(event) + '\n')
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
      throw new Error('Another action changed the execution during this command. Check status and resume.')
    }
  }
  const result = { ...state, currentSprint: state.sprints.at(-1) ?? null, nextAction: nextAction[state.phase] }
  process.stdout.write(JSON.stringify(result, null, 2) + '\n')
}

try {
  run()
} catch (error) {
  process.stderr.write(`${error.message}\n`)
  process.exitCode = 1
}
