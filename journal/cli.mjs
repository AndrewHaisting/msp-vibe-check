import { execFileSync } from 'node:child_process'
import { constants, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { parseArgs } from 'node:util'
import { checkpoint, closeInterval, savedInterval } from './intervals.mjs'
import { validateJournal } from './validate.mjs'
import { sample, delta, runTelemetry, startTelemetry, telemetryOptions } from './telemetry.mjs'

const usage = {
  init: '', guide: '[ID]', components: '', sources: '', check: '[archive-directory]',
  start: 'ID MODEL --purpose TEXT [--base REV] [--budget N] [--effort LEVEL] [--repeat-of ID] [--counters FILE]',
  component: 'add JSON', source: 'add JSON', locator: 'SOURCE ID JSON',
  prompt: 'ID JSON', research: 'ID JSON', decision: 'ID JSON',
  begin: 'ID TITLE [--research]', capture: 'ID IMAGE ROLE CAPTION [--pair NAME]', end: 'ID JSON',
  cancel: 'ID', status: 'ID', plan: 'ID', finish: 'ID', 'backfill-compactions': 'ID',
}
const syntax = command => ('journal ' + command + ' ' + usage[command]).trim()
const help = Object.keys(usage).map(syntax).join('\n') +
  '\nJSON is a file path or - for stdin. Run from the scene repository root.' +
  '\n--counters FILE reads token counts, compaction timestamps or both. For Codex session logs, see journal/README.md#codex-session-adapter.'
const root = 'journal'
const runsDir = 'runs'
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
}

function guide() {
  return ['./README.md', './WRITING.md'].map(file => readFileSync(new URL(file, import.meta.url), 'utf8')).join('\n')
}

function loadRun(dir) {
  const inputs = join(dir, 'inputs')
  for (const name of Object.keys(instructions))
    if (!readFileSync(join(inputs, name), 'utf8').trim()) throw Error('Empty instruction file ' + name)
  const launch = readFileSync(join(inputs, 'prompt.md'), 'utf8')
  if (!launch.trim()) throw Error('Empty prompt in ' + dir)
  const entry = { run: read(dir, 'run'), launch, dir }
  if (!readFileSync(join(inputs, 'journal-instructions.md'), 'utf8').trim())
    throw Error('Empty journal instructions')
  if (entry.run.schemaVersion >= 3) read(inputs, 'schema')
  entry.prompts = read(inputs, 'follow-ups')
  const names = ['decisions', 'research']
  if (entry.run.endedAt) names.push('components', 'sources', 'imports')
  for (const name of names) entry[name] = read(dir, name)
  return entry
}

function load(command, id) {
  const runs = new Map()
  const data = { components: read(root, 'components'), sources: read(root, 'sources'), runs }
  if (['components', 'sources'].includes(command) || !existsSync(runsDir)) return data
  const dirs = new Set(readdirSync(runsDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('.')).map(entry => entry.name))
  const visible = dir => readdirSync(dir).filter(name => !name.startsWith('.'))
  function add(name) {
    if (!dirs.has(name) || runs.has(name)) return
    const dir = join(runsDir, name)
    const inputs = join(dir, 'inputs')
    if (!existsSync(join(dir, 'run.json')) && visible(dir).length === 1 &&
        existsSync(join(inputs, 'prompt.md')) && visible(inputs).length === 1) return
    try {
      const entry = loadRun(dir)
      if (!entry.run.endedAt && ['check', 'status'].includes(command) &&
          ['components', 'sources', 'imports'].some(file => existsSync(join(dir, file + '.json')))) {
        const message = 'Incomplete snapshot in ' + dir + '. Retry finish to rebuild it.'
        if (command === 'check') throw Error(message)
        console.error(message)
      }
      runs.set(name, entry)
    } catch (error) {
      throw Error(dir + ' — ' + error.message)
    }
  }
  if (['status', 'plan', 'backfill-compactions', 'cancel', 'begin', 'capture'].includes(command)) {
    add(id)
    const target = runs.get(id)
    if (target && !target.run.endedAt && Array.isArray(target.decisions)) {
      for (const item of target.decisions) {
        if (!Array.isArray(item?.researchRefs)) continue
        for (const ref of item.researchRefs)
          if (typeof ref === 'string' && ref.includes('/')) add(ref.split('/')[0])
      }
    }
  } else {
    for (const name of dirs) add(name)
  }
  return data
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
  if (!flags.purpose?.trim())
    throw Error('Missing --purpose TEXT. Use the purpose in the prompt or summarize its goal in one sentence.')
  const run = { schemaVersion: 3, id, model, purpose: flags.purpose, startedAt: now(), baseCommit, promptCommit, usage: null }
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
  const state = { startedAt: run.startedAt, ...startTelemetry(flags) }
  mkdirSync(stateDir, { recursive: true })
  save(stateDir, id, state)
  mkdirSync(join(dir, 'frames'))
  const inputs = join(dir, 'inputs')
  for (const [name, source] of Object.entries(instructions))
    copyFileSync(new URL(source, import.meta.url), join(inputs, name), constants.COPYFILE_EXCL)
  copyFileSync(new URL('./schema.json', import.meta.url), join(inputs, 'schema.json'), constants.COPYFILE_EXCL)
  writeFileSync(join(inputs, 'journal-instructions.md'), guide(), { flag: 'wx' })
  save(inputs, 'follow-ups', [])
  for (const [key, value] of Object.entries(files)) save(dir, key, value)
  print(run)
}

async function finish(data, entry, state) {
  if (state.pending) throw Error('End the open interval before finishing')
  cleanRunPaths()
  const { run, decisions, dir } = entry
  verifyPrompt(dir, run.promptCommit, run.baseCommit)
  const frozen = check(data).get(run.id)
  Object.assign(entry, frozen)
  run.endedAt = now()
  run.endCommit = head()
  const { usage, compactions } = await runTelemetry(state, run, { finishing: true })
  run.usage = usage
  if (compactions) run.compactions = compactions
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
  const slug = (typeof label === 'string' ? label : 'entry').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'entry'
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
  if (name === 'decisions' && target.run.schemaVersion >= 3 && Array.isArray(item.frames)) {
    const groups = Map.groupBy(item.frames.filter(frame => frame?.pair), frame => frame.pair)
    for (const [pair, frames] of groups) {
      if (frames.length === 2 && frames.some(f => f.role === 'before') && frames.some(f => f.role === 'after')) continue
      console.error('Warning: incomplete pair ' + pair + '. Saving standalone images.')
      for (const frame of frames) delete frame.pair
    }
  }
  list.push(item)
  check(data)
  if (name === 'research' && item.conclusion === undefined)
    throw Error('Missing conclusion. Answer the study question in one or two sentences.')
  if (name === 'prompts') save(join(target.dir, 'inputs'), 'follow-ups', list)
  else save(target.dir ?? root, name, list)
  if (name === 'decisions') {
    for (const field of ['opportunity', 'evidence', 'approach', 'result']) {
      const length = [item[field]].flat().reduce((n, part) => n + (part.text ?? part).length, 0)
      if (length > 500) console.error('Warning: ' + field + ' is ' + length + ' characters. Consider shortening it.')
    }
  }
  print(item)
}

async function report(entry, state, plan) {
  const { run, prompts, decisions, research } = entry
  const elapsed = time => (Date.parse(time) - Date.parse(run.startedAt)) / 1000
  if (plan) return print({
    baseCommit: run.baseCommit, promptCommit: run.promptCommit, atBaseline: head() === run.promptCommit,
    project: join(entry.dir, 'inputs', 'project.md'), prompt: join(entry.dir, 'inputs', 'prompt.md'), tokenBudget: run.tokenBudget,
    prompts: prompts.map(p => ({ ...p, offsetSeconds: elapsed(p.timestamp) })),
  })
  const { usage, compactions } = run.endedAt ? run : await runTelemetry(state, run)
  print({
    ...run, usage, compactionCount: compactions?.length ?? null, elapsedSeconds: elapsed(run.endedAt ?? now()),
    currentBudget: prompts.findLast(p => p.tokenBudget !== undefined)?.tokenBudget ?? run.tokenBudget,
    uncachedPlusOutput: usage ? usage.inputTokens - usage.cachedInputTokens + usage.outputTokens : null,
    decisions: decisions.length, studies: research.length, prompts: prompts.length,
    pending: state.pending?.title ?? null,
    parentDecision: state.pending?.parent?.title,
  })
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    ...telemetryOptions, budget: { type: 'string' }, effort: { type: 'string' }, base: { type: 'string' },
    purpose: { type: 'string' }, 'repeat-of': { type: 'string' },
    research: { type: 'boolean' }, pair: { type: 'string' }, help: { type: 'boolean' },
  } })
  const [command, id, arg, extra, caption] = positionals
  if (!command || values.help) return console.log(help)
  if (!Object.hasOwn(usage, command)) throw Error('Unknown command ' + command + '. See journal --help')
  const args = positionals.slice(1)
  const required = usage[command].split(/\[| --/)[0].trim().split(' ').filter(Boolean)
  const max = ['check', 'guide'].includes(command) ? 1 : required.length
  if (required[0] === 'add' && id !== 'add') throw Error('Expected add. Usage: ' + syntax(command))
  if (args.length < required.length) throw Error('Missing ' + required[args.length] + '. Usage: ' + syntax(command))
  if (args.length > max) throw Error('Unexpected argument ' + args[max] + '. Usage: ' + syntax(command))
  for (const key of Object.keys(values))
    if (command !== (key === 'research' ? 'begin' : key === 'pair' ? 'capture' : 'start')) throw Error('Unexpected option --' + key)
  if (command === 'guide') {
    if (!id) return process.stdout.write(guide())
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) throw Error('Invalid run ID')
    return process.stdout.write(readFileSync(join(runsDir, id, 'inputs/journal-instructions.md'), 'utf8'))
  }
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
  const data = load(command, id)
  check(data)
  if (command === 'check') return console.log('Journal valid (' + data.runs.size + ' runs)')
  if (command === 'components' || command === 'sources') return print(data[command])
  if (command === 'locator') {
    const source = data.sources.find(item => item.id === id)
    if (!source) throw Error('Unknown source ' + id)
    if (Object.hasOwn(source.locators ?? {}, arg)) throw Error('Duplicate locator ' + id + '#' + arg)
    source.locators = { ...source.locators, [arg]: payload(extra) }
    check(data)
    save(root, 'sources', data.sources)
    return print(source)
  }
  if (command === 'component' || command === 'source') {
    return append(data, data, command + 's', payload(arg))
  }
  if (git('rev-parse', '--show-prefix')) throw Error('Run from the repository root')
  const stateDir = git('rev-parse', '--git-path', 'journal')
  if (command === 'start') return start(data, id, arg, values, stateDir)
  const entry = data.runs.get(id)
  if (!entry) throw Error('Unknown run ' + id)
  let state = existsSync(join(stateDir, id + '.json')) ? read(stateDir, id) : {}
  if (state.startedAt !== entry.run.startedAt) state = {}
  if (command === 'status' || command === 'plan') return report(entry, state, command === 'plan')
  if (command === 'backfill-compactions') {
    const { run, dir } = entry
    if (!run.endedAt) throw Error('Expected a finished run')
    if (run.compactions) return print(run)
    const { compactions } = await runTelemetry(state, run)
    if (!compactions) throw Error('Original compaction telemetry unavailable')
    run.compactions = compactions
    check(data)
    save(dir, 'run', run)
    return print(run)
  }
  if (entry.run.endedAt) throw Error('Run already finished ' + id)
  if (command === 'finish') return finish(data, entry, state)
  const pending = state.pending
  if (command === 'begin') {
    if (!arg.trim()) throw Error('Expected a nonblank title or research question')
    if (pending && (pending.research || !values.research)) throw Error('Already recording ' + pending.title)
    if (pending && savedInterval(entry, pending)) throw Error('Interval already saved. Retry end to recover it.')
    if (!pending) cleanRunPaths()
    state.pending = { title: arg, research: !!values.research, startedAt: now(),
      base: head(), counters: checkpoint(state), frames: [], parent: pending }
    if (!values.research) state.pending.researchStart = entry.research.length
  } else if (command === 'cancel') {
    if (!pending) throw Error('No open interval')
    if (savedInterval(entry, pending)) throw Error('Interval already saved. Retry end to recover it.')
    if (pending.parent) checkpoint(state)
    closeInterval(state)
  } else if (command === 'capture') {
    if (!pending || pending.research) throw Error('Begin a decision before capturing')
    const file = basename(arg)
    if (!/^[a-zA-Z0-9_-]+\.webp$/.test(file) ||
        !['before','after','trial','reference','diagnostic'].includes(extra) || !caption.trim())
      throw Error('Invalid frame role or caption, or name not ending in .webp')
    const frame = { file, role: extra, caption }
    if (values.pair !== undefined) {
      if (entry.run.schemaVersion < 3) throw Error('Optional pairs require journal v3 or later')
      if (!['before', 'after'].includes(extra) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(values.pair))
        throw Error('Use --pair with a lowercase slug and a before or after frame')
      if (pending.frames.some(f => f.pair === values.pair && f.role === extra))
        throw Error('Duplicate ' + extra + ' in pair ' + values.pair)
      frame.pair = values.pair
    }
    copyFileSync(arg, join(entry.dir, 'frames', file), constants.COPYFILE_EXCL)
    pending.frames.push(frame)
  } else if (command === 'end') {
    if (!pending) throw Error('No open interval')
    if (!pending.parent) cleanRunPaths()
    const saved = savedInterval(entry, pending)
    if (saved) {
      closeInterval(state)
      save(stateDir, id, state)
      console.error('Recovered previously saved interval ' + saved.id + '. New payload ignored.')
      return print(saved)
    }
    const item = payload(arg)
    item.startedAt = pending.startedAt
    item.timestamp = now()
    item.timeBasis = 'measured'
    const reading = checkpoint(state)
    item.usage ??= delta(pending.counters, reading)
    if (pending.research) item.question ??= pending.title
    else {
      if ('nestedStudyIds' in item) throw Error('The CLI records nestedStudyIds automatically')
      if (pending.researchStart != null) {
        item.nestedStudyIds = entry.research.slice(pending.researchStart)
          .filter(study => Date.parse(study.timestamp) >= Date.parse(pending.startedAt))
          .map(study => study.id)
      }
      item.title ??= pending.title
      item.commits ??= history(pending.base, head(), ...trackedPaths)
      if (pending.frames.length && Array.isArray(item.frames ?? []))
        item.frames = [...pending.frames, ...(item.frames ?? [])]
    }
    if (pending.parent) save(stateDir, id, state)
    append(data, entry, pending.research ? 'research' : 'decisions', item)
    closeInterval(state)
  } else {
    if (command === 'decision' && pending) throw Error('Use end for the open interval')
    const item = payload(arg)
    if (command === 'research' && pending) {
      if (pending.research) throw Error('Use end for the open study')
      if (item.usage != null) throw Error('Use begin --research and end to measure a study inside a decision')
      console.error('Untimed study. Use begin --research and end for separate usage next time.')
    }
    return append(data, entry, command === 'research' ? command : command + 's', item)
  }
  mkdirSync(stateDir, { recursive: true })
  state.startedAt = entry.run.startedAt
  save(stateDir, id, state)
  if (command === 'cancel') {
    if (pending.frames.length) console.error('Captured files remain in ' + join(entry.dir, 'frames'))
    print({ cancelled: pending.title, frames: pending.frames })
  }
}

try {
  await main()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
