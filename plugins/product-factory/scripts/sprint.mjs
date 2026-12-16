import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  mkdtempSync, readFileSync, readdirSync, rmSync, rmdirSync, writeFileSync
} from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const usage = 'Legacy Sprint writes disabled. Use orchestrator.mjs run. Legacy inspection: node sprint.mjs DIRECTORY status'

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

export function validateReport(content, mode, root, sprint) {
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

function run() {
  const [dir,command,...extra]=process.argv.slice(2)
  assert(filled(dir) && command==='status' && !extra.length,usage)
  const root=resolve(dir)
  const { state }=readState(root,join(root,'events'))
  const result = { ...state, currentSprint: state.sprints.at(-1) ?? null, nextAction: nextAction[state.phase] }
  process.stdout.write(JSON.stringify(result, null, 2) + '\n')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) try {
  run()
} catch (error) {
  process.stderr.write(`${error.message}\n`)
  process.exitCode = 1
}
