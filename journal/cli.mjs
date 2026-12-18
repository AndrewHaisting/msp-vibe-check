import { execFileSync } from 'node:child_process'
import { constants, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { parseArgs } from 'node:util'
import { validateJournal } from './validate.mjs'
import { sample, delta } from './telemetry.mjs'

const help = `journal init | components | sources | check [archive-directory]
journal start ID MODEL [--base REV] [--budget N] [--effort LEVEL] [--repeat-of ID] [--codex]
journal component add JSON | source add JSON
journal prompt ID JSON | research ID JSON | decision ID JSON
journal begin ID TITLE [--research]
journal capture ID IMAGE ROLE CAPTION
journal end ID JSON
journal status ID | plan ID | finish ID
JSON is a file path or - for stdin. Run from the scene repository root.`
const root = 'journal'
const runsDir = 'runs'
// The original and Astra snapshots predate the scene directory rename.
const scenePaths = ['scene', 'concepts/river']
const trackedPaths = [...scenePaths, 'viewer']
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const now = () => new Date().toISOString()
const head = () => git('rev-parse', 'HEAD')
const print = value => console.log(JSON.stringify(value, null, 2))
const read = (dir, name) => JSON.parse(readFileSync(join(dir, name + '.json'), 'utf8'))

function save(dir, name, value) {
  const file = join(dir, name + '.json')
  const tmp = file + '.' + process.pid
  writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' })
  renameSync(tmp, file)
}

function payload(file) {
  const data = JSON.parse(readFileSync(file === '-' ? 0 : file, 'utf8'))
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('Expected a JSON object')
  return data
}

const instructions = {
  'project.md': '../runs/PROJECT.md',
  'agent-instructions.md': '../AGENTS.md',
  'journal-instructions.md': './README.md',
}

function loadRun(dir) {
  const inputs = join(dir, 'inputs')
  for (const name of Object.keys(instructions))
    if (!readFileSync(join(inputs, name), 'utf8').trim()) throw Error('Empty instruction file ' + name)
  const launch = readFileSync(join(inputs, 'prompt.md'), 'utf8')
  if (!launch.trim()) throw Error('Empty prompt in ' + dir)
  const entry = { run: read(dir, 'run'), launch, dir }
  entry.prompts = read(inputs, 'follow-ups')
  const names = ['decisions', 'research']
  if (entry.run.endedAt) names.push('components', 'sources', 'imports')
  for (const name of names) entry[name] = read(dir, name)
  return entry
}

function load() {
  const runs = new Map()
  if (existsSync(runsDir)) {
    for (const entry of readdirSync(runsDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      const dir = join(runsDir, entry.name)
      // A handoff has a prompt but no journal yet.
      if (!existsSync(join(dir, 'run.json')) && readdirSync(dir).length === 1 &&
          existsSync(join(dir, 'inputs', 'prompt.md')) && readdirSync(join(dir, 'inputs')).length === 1) continue
      runs.set(entry.name, loadRun(dir))
    }
  }
  return { components: read(root, 'components'), sources: read(root, 'sources'), runs }
}

function check({ components, sources, runs }) {
  const archives = validateJournal(components, sources, runs)
  for (const { dir, decisions } of runs.values()) {
    for (const decision of decisions) {
      for (const { file } of decision.frames ?? []) {
        const path = join(dir, 'frames', file)
        if (!statSync(path, { throwIfNoEntry: false })?.isFile()) throw Error('Missing frame ' + path)
      }
    }
  }
  return archives
}

function cleanRunPaths() {
  if (git('status', '--porcelain', '--', ...trackedPaths))
    throw Error('Uncommitted changes to the scene or viewer')
}

function history(base, end, ...paths) {
  git('merge-base', '--is-ancestor', base, end)
  return git('rev-list', '--reverse', base + '..' + end, '--', ...paths).split('\n').filter(Boolean)
}

function verifyPrompt(dir, promptCommit, baseCommit) {
  const path = join(dir, 'inputs', 'prompt.md')
  const parent = git('show', '-s', '--format=%P', promptCommit)
  if (!/^[a-f0-9]{40}$/.test(parent) || (baseCommit && baseCommit !== parent) ||
      git('diff-tree', '--no-commit-id', '--name-status', '-r', parent, promptCommit) !== 'A\t' + path)
    throw Error('The first run commit must add only ' + path)
  const launch = readFileSync(path, 'utf8')
  if (!launch.trim()) throw Error('Empty prompt')
  if (git('status', '--porcelain', '--', path) ||
      launch !== execFileSync('git', ['show', promptCommit + ':' + path], { encoding: 'utf8' }))
    throw Error('Prompt differs from its first commit. Record new instructions as follow-ups.')
  return { baseCommit: parent, launch }
}

function start(data, id, model, flags, stateDir) {
  if (data.runs.has(id)) throw Error('Run already exists ' + id)
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) throw Error('Invalid run ID pattern')
  const dir = join(runsDir, id)
  const promptCommit = head()
  const { baseCommit, launch } = verifyPrompt(dir, promptCommit)
  cleanRunPaths()
  if (!scenePaths.some(path => statSync(path, { throwIfNoEntry: false })?.isDirectory()))
    throw Error('Expected scene/ or concepts/river/')
  if (flags.base && baseCommit !== git('rev-parse', '--verify', '--end-of-options', flags.base + '^{commit}'))
    throw Error('Baseline mismatch at ' + baseCommit)
  const run = { schemaVersion: 1, id, model, startedAt: now(), baseCommit, promptCommit, usage: null }
  if (flags.budget !== undefined) {
    if (!/^\d+$/.test(flags.budget) || !Number.isSafeInteger(Number(flags.budget))) throw Error('Invalid budget')
    run.tokenBudget = Number(flags.budget)
  }
  if (flags.effort) run.effort = flags.effort
  if (flags['repeat-of']) run.repeatOf = flags['repeat-of']
  const files = { run, research: [], decisions: [] }
  data.runs.set(id, { ...files, launch, dir, prompts: [] })
  check(data)
  if ([...data.runs.values()].some(e => e.run !== run && !e.run.endedAt))
    throw Error('Resume the open run or use another worktree')
  mkdirSync(stateDir, { recursive: true })
  const state = { startedAt: run.startedAt, codex: !!flags.codex }
  if (state.codex) {
    state.initial = sample()
    if (!state.initial) console.error('No initial counters. Run usage will be unknown.')
  }
  save(stateDir, id, state)
  mkdirSync(join(dir, 'frames'))
  const inputs = join(dir, 'inputs')
  for (const [name, source] of Object.entries(instructions))
    copyFileSync(new URL(source, import.meta.url), join(inputs, name), constants.COPYFILE_EXCL)
  save(inputs, 'follow-ups', [])
  for (const [key, value] of Object.entries(files)) save(dir, key, value)
  print(run)
}

function finish(data, entry, state) {
  if (state.pending) throw Error('End the open interval before finishing')
  cleanRunPaths()
  const { run, decisions, dir } = entry
  verifyPrompt(dir, run.promptCommit, run.baseCommit)
  const frozen = check(data).get(run.id)
  Object.assign(entry, frozen)
  run.endedAt = now()
  run.endCommit = head()
  if (state.codex) run.usage ??= delta(state.initial, sample())
  check(data)
  const all = new Set(history(run.promptCommit, run.endCommit))
  const missing = new Set(history(run.promptCommit, run.endCommit, ...trackedPaths))
  for (const decision of decisions) {
    for (const hash of decision.commits) {
      if (!all.has(hash)) throw Error(decision.id + ' references a commit outside this run ' + hash)
      missing.delete(hash)
    }
  }
  if (missing.size) throw Error('Scene or viewer commits missing decisions\n' + [...missing].join('\n'))
  for (const [key, value] of Object.entries(frozen)) save(dir, key, value)
  save(dir, 'run', run)
  print(run)
}

function append(data, target, name, item) {
  const list = target[name]
  const label = item.title ?? item.name ?? item.question ?? name.slice(0, -1)
  const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'entry'
  if (item.id === undefined) {
    item.id = slug
    for (let i = 2; list.some(x => x.id === item.id); i++) item.id = slug + '-' + i
  }
  if (target.run) {
    item.timestamp ??= now()
    if (name !== 'prompts') item.usage ??= null
    if (name === 'decisions') {
      item.commits ??= []
      item.researchRefs ??= []
    }
  }
  list.push(item)
  check(data)
  if (name === 'prompts') save(join(target.dir, 'inputs'), 'follow-ups', list)
  else save(target.dir ?? root, name, list)
  print(item)
}

function report(entry, state, plan) {
  const { run, prompts, decisions, research } = entry
  const elapsed = time => (Date.parse(time) - Date.parse(run.startedAt)) / 1000
  if (plan) return print({
    baseCommit: run.baseCommit, promptCommit: run.promptCommit, atBaseline: head() === run.baseCommit,
    project: join(entry.dir, 'inputs', 'project.md'), prompt: join(entry.dir, 'inputs', 'prompt.md'), tokenBudget: run.tokenBudget,
    prompts: prompts.map(p => ({ ...p, offsetSeconds: elapsed(p.timestamp) })),
  })
  const usage = run.usage ?? (!run.endedAt && state.codex ? delta(state.initial, sample()) : null)
  print({
    ...run, usage, elapsedSeconds: elapsed(run.endedAt ?? now()),
    currentBudget: prompts.findLast(p => p.tokenBudget !== undefined)?.tokenBudget ?? run.tokenBudget,
    uncachedPlusOutput: usage ? usage.inputTokens - usage.cachedInputTokens + usage.outputTokens : null,
    decisions: decisions.length, studies: research.length, prompts: prompts.length,
    pending: state.pending?.title ?? null,
  })
}

function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    budget: { type: 'string' }, effort: { type: 'string' }, base: { type: 'string' },
    'repeat-of': { type: 'string' }, codex: { type: 'boolean' },
    research: { type: 'boolean' }, help: { type: 'boolean' },
  } })
  const [command, id, arg, extra, caption] = positionals
  if (!command || values.help) return console.log(help)
  const counts = { init: 1, components: 1, sources: 1, start: 3, component: 3, source: 3,
    prompt: 3, research: 3, decision: 3, begin: 3, capture: 5, end: 3, status: 2, plan: 2, finish: 2 }
  if (command === 'check' ? positionals.length > 2 : counts[command] !== positionals.length) throw Error(help)
  for (const key of Object.keys(values))
    if (command !== (key === 'research' ? 'begin' : 'start')) throw Error('Unexpected option --' + key)
  if (command === 'check' && id) {
    const entry = loadRun(id)
    if (!entry.run.endedAt) throw Error('Expected a finished archive')
    check({ components: [], sources: [], runs: new Map([[entry.run.id, entry]]) })
    return console.log('Archive valid')
  }
  if (command === 'init') {
    if (git('rev-parse', '--show-prefix')) throw Error('Run from the repository root')
    mkdirSync(root)
    copyFileSync(new URL('./components.json', import.meta.url), join(root, 'components.json'))
    save(root, 'sources', [])
    return
  }
  const data = load()
  check(data)
  if (command === 'check') return console.log('Journal valid (' + data.runs.size + ' runs)')
  if (command === 'components' || command === 'sources') return print(data[command])
  if (command === 'component' || command === 'source') {
    if (id !== 'add') throw Error(help)
    return append(data, data, command + 's', payload(arg))
  }
  if (git('rev-parse', '--show-prefix')) throw Error('Run from the repository root')
  const stateDir = git('rev-parse', '--git-path', 'river-journal')
  if (command === 'start') return start(data, id, arg, values, stateDir)
  const entry = data.runs.get(id)
  if (!entry) throw Error('Unknown run ' + id)
  const state = existsSync(join(stateDir, id + '.json')) ? read(stateDir, id) : {}
  if (state.startedAt !== entry.run.startedAt) Object.assign(state, { pending: null, codex: false })
  if (command === 'status' || command === 'plan') return report(entry, state, command === 'plan')
  if (entry.run.endedAt) throw Error('Run already finished ' + id)
  if (command === 'finish') return finish(data, entry, state)
  const pending = state.pending
  if (command === 'begin') {
    if (pending) throw Error('Already recording ' + pending.title)
    cleanRunPaths()
    state.pending = { title: arg, research: !!values.research, startedAt: now(),
      base: head(), counters: state.codex ? sample() : null, frames: [] }
  } else if (command === 'capture') {
    if (!pending || pending.research) throw Error('Begin a decision before capturing')
    const file = basename(arg)
    if (!/^[a-zA-Z0-9_-]+\.(webp|png|jpg)$/.test(file) ||
        !['before','after','trial','reference','diagnostic'].includes(extra) || !caption.trim())
      throw Error('Invalid frame name, role or caption')
    copyFileSync(arg, join(entry.dir, 'frames', file), constants.COPYFILE_EXCL)
    pending.frames.push({ file, role: extra, caption })
  } else if (command === 'end') {
    if (!pending) throw Error('No open interval')
    cleanRunPaths()
    const item = payload(arg)
    item.startedAt = pending.startedAt
    item.timestamp = now()
    item.timeBasis = 'measured'
    item.usage ??= state.codex ? delta(pending.counters, sample()) : null
    if (pending.research) item.question ??= pending.title
    else {
      item.title ??= pending.title
      item.commits ??= history(pending.base, head(), ...trackedPaths)
      if (pending.frames.length) item.frames = [...pending.frames, ...(item.frames ?? [])]
    }
    append(data, entry, pending.research ? 'research' : 'decisions', item)
    delete state.pending
  } else {
    if (command === 'decision' && pending) throw Error('Use end for the open interval')
    return append(data, entry, command === 'research' ? command : command + 's', payload(arg))
  }
  mkdirSync(stateDir, { recursive: true })
  state.startedAt = entry.run.startedAt
  save(stateDir, id, state)
}

try {
  main()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
