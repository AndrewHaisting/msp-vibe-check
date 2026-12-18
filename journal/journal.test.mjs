import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { renderReadme } from './readme.mjs'
import { delta, sample } from './telemetry.mjs'
import { decisionView } from './citations.mjs'
import { validateJournal } from './validate.mjs'

const read = name => JSON.parse(readFileSync(new URL(name + '.json', import.meta.url)))
const components = read('components')
const sources = read('examples/sources')
const byId = items => new Map(items.map(item => [item.id, item]))
function example(id = 'example') {
  return {
    run: {
      id, schemaVersion: 2, promptCommit: '1'.repeat(40), model: 'example', baseCommit: 'd215a50ac18e2409fac8334ab8a372977703c2ad',
      startedAt: '2026-12-14T23:00:00-06:00', usage: null,
    },
    prompts: [], launch: 'Test the bridge.',
    decisions: read('examples/decisions'),
    research: read('examples/research'),
  }
}

const readme = readFileSync(new URL('./README.md', import.meta.url), 'utf8')

test('README field tables match the schema', () => {
  assert.equal(readme, renderReadme(readme), 'Refresh the field tables with npm run journal:docs')
  const magnitude = read('schema').$defs.decision.properties.magnitude
  const table = readme.split('| Magnitude | Typical reach | Example |')[1].split('\n\n')[0]
  assert.deepEqual([...table.matchAll(/^\| `([^`]+)`/gm)].map(m => m[1]), magnitude.enum)
})

test('README JSON snippets validate against the example journal and source catalog', t => {
  const snippets = [...readme.matchAll(/^```json\n([\s\S]*?)\n```$/gm)].map(m => JSON.parse(m[1]))
  assert.equal(snippets.length, 4, 'Check every JSON block in its intended context')
  const [component, studyFields, decisionFields, counters] = snippets
  const dir = mkdtempSync(join(tmpdir(), 'river-counters-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const countersFile = join(dir, 'sample.json')
  writeFileSync(countersFile, JSON.stringify(counters))
  assert.deepEqual(sample({ countersFile }), counters)
  assert.deepEqual(Object.keys(studyFields), ['sourcesConsulted'])
  assert.deepEqual(Object.keys(decisionFields), ['evidence'])
  const entry = example()
  Object.assign(entry.research[0], studyFields)
  Object.assign(entry.decisions[0], decisionFields)
  validateJournal([...components, component], sources, new Map([['example', entry]]))
})

test('original decisions preserve phrase links and a deduplicated bibliography', () => {
  const entry = example()
  validateJournal(components, sources, new Map([['example', entry]]))
  const view = decision => decisionView(decision, byId(sources), byId(entry.research))
  const [bridge, trees, rejected] = entry.decisions.map(view)
  assert.match(bridge.answers.evidence[1].href, /pdf#page=43$/)
  assert.equal(bridge.answers.evidence.map(p => p.text).join(''),
    'The engineering cross section shows two decks. A photograph from below shows plates at the joints.')
  assert.deepEqual(bridge.sources.map(s => s.id), ['hennepin-engineering', 'hennepin-underside'])
  assert.deepEqual(trees.sources.map(s => s.id), ['space-colonization', 'usgs-3dep'])
  assert.deepEqual(rejected.sources, [])
})

test('inline links work independently of a research entry', () => {
  const [decision] = example().decisions
  decision.researchRefs = []
  assert.equal(decisionView(decision, byId(sources), new Map()).sources.length, 2)
})

test('v1 preserves classifications and validates them before importing studies into v2', () => {
  const first = example()
  first.run.schemaVersion = 1
  for (const item of first.decisions) item.type = 'verification'
  first.decisions[0].commits = []
  first.research[0].scope = ['bridge', 'viewer']
  const runs = new Map([['example', first]])
  const check = () => validateJournal(components, sources, runs)
  const before = structuredClone(first)
  Object.assign(first, check().get('example'))
  assert.deepEqual(first.decisions, before.decisions)
  assert.deepEqual(first.research, before.research)
  first.run.endedAt = '2026-12-15T06:00:00-06:00'
  first.run.endCommit = first.run.baseCommit
  const next = example('next')
  next.decisions[0].researchRefs = ['example/under-the-deck']
  runs.set('next', next)
  const imported = check().get('next').imports['example/under-the-deck'].study
  assert.deepEqual(imported.components, ['deck', 'girders', 'bridge', 'viewer'])
  assert.ok(!('scope' in imported))
  first.decisions[0].type = 'banana'
  assert.throws(check, /example .*decisions.json .*type/)
  first.run.schemaVersion = 3
  assert.throws(check, /schemaVersion/)
})

test('earlier research is addressable by run ID', () => {
  const later = example('later')
  later.research = []
  later.decisions = [later.decisions[1]]
  later.decisions[0].researchRefs = ['example/canopy-growth']
  const first = example()
  first.research[1].promptRefs = ['launch']
  first.research[1].sourcesConsulted = ['hennepin-underside']
  function seal(entry, runs) {
    const frozen = validateJournal(components, sources, runs).get(entry.run.id)
    Object.assign(entry, structuredClone(frozen))
    entry.run.endedAt = '2026-12-15T06:00:00-06:00'
    entry.run.endCommit = entry.run.baseCommit
  }
  seal(first, new Map([['example', first]]))
  seal(later, new Map([['later', later], ['example', first]]))
  assert.equal(later.imports['example/canopy-growth'].launch, first.launch)
  const offline = () => validateJournal([], [], new Map([['later', later]]))
  offline()
  assert.ok(later.sources.some(s => s.id === 'hennepin-underside'))
  const studies = new Map([['example/canopy-growth', later.imports['example/canopy-growth'].study]])
  const view = decisionView(later.decisions[0], byId(later.sources), studies)
  assert.ok(!view.sources.some(s => s.id === 'hennepin-underside'))
  delete later.imports['example/canopy-growth']
  assert.throws(offline, /Unknown research/)
})

test('imported studies and local citations share compatible locators only', () => {
  const first = example()
  const runs = new Map([['example', first]])
  Object.assign(first, structuredClone(validateJournal(components, sources, runs).get('example')))
  first.run.endedAt = '2026-12-15T06:00:00-06:00'
  first.run.endCommit = first.run.baseCommit
  const later = example('later')
  later.research = []
  later.decisions = [later.decisions[0]]
  later.decisions[0].researchRefs = ['example/under-the-deck']
  later.decisions[0].evidence[1].cite = 'hennepin-engineering#piers'
  runs.set('later', later)
  const library = structuredClone(sources)
  library[0].locators = { piers: { label: 'Piers' } }
  const snapshot = () => validateJournal(components, library, runs).get('later')
  const frozen = snapshot()
  assert.deepEqual(Object.keys(byId(frozen.sources).get(library[0].id).locators).sort(), ['cross-section', 'piers'])
  library[0].locators['cross-section'] = { label: 'Different' }
  assert.throws(snapshot, /Conflicting locator/)
  library[0].title = 'Different'
  assert.throws(snapshot, /Conflicting definitions/)
  Object.assign(later, frozen)
  later.run.endedAt = first.run.endedAt
  later.run.endCommit = first.run.endCommit
  validateJournal([], [], new Map([['later', later]]))
})

test('only documented findings require citations and only inconclusive studies can have no findings', () => {
  const entry = example()
  const check = () => validateJournal(components, sources, new Map([['example', entry]]))
  const study = entry.research[0]
  delete study.directions
  delete study.findings[0].citations[0].via
  check()
  study.findings = [{ text: 'A local observation', basis: 'documented' }]
  assert.throws(check, /citations/)
  for (const basis of ['observed', 'measured', 'artistic', 'inferred', 'derived', 'estimated']) {
    study.findings[0].basis = basis
    check()
  }
  study.findings = []
  assert.throws(check, /findings/)
  study.outcome = 'inconclusive'
  check()
})

test('an unlinked study preserves uncited sources and rejects unknown or duplicate IDs', () => {
  const entry = example()
  entry.decisions = []
  entry.research = [entry.research[0]]
  const study = entry.research[0]
  const snapshot = () => validateJournal(components, sources, new Map([['example', entry]])).get('example')
  study.sourcesConsulted = ['usgs-3dep']
  assert.ok(snapshot().sources.some(s => s.id === 'usgs-3dep'))
  study.sourcesConsulted = ['missing']
  assert.throws(snapshot, /Unknown source missing.*See journal sources/)
  study.sourcesConsulted = ['usgs-3de']
  assert.throws(snapshot, /Did you mean usgs-3dep/)
  study.sourcesConsulted = ['usgs-3dep', 'usgs-3dep']
  assert.throws(snapshot, /sourcesConsulted/)
})

test('bad links, unknown IDs, unsafe URLs, inconsistent counters and missing fields fail', () => {
  for (const [edit, pattern] of [
    [d => { d.evidence[1].cite = 'hennepin-enginering#cross-section' }, /Did you mean hennepin-engineering/],
    [d => { d.evidence[1].cite = 'hennepin-engineering#missing' }, /Unknown locator/],
    [d => { d.approach = [{ text: 'missing', cite: 'missing' }] }, /Unknown source/],
    [d => { d.researchRefs = ['other/missing'] }, /Unknown research/],
    [d => { d.components = ['griders'] }, /Did you mean girders/],
    [d => { d.result = 42 }, /decisions.json \/0\/result must be nonblank text.*cite/],
    [d => { d.components = ['riverbed'] }, /unknown component/],
    [(d, entry) => entry.decisions.push(d), /Duplicate decision/],
    [(d, entry) => { entry.research[0].findings[0].citations = [] }, /citations/],
    [(d, entry, library) => { library[0].url = 'javascript:alert(1)' }, /pattern/],
    [d => { d.usage = { basis: 'measured', inputTokens: 2, cachedInputTokens: 3, outputTokens: 1 } }, /token counts/],
    [d => { d.scope = ['bridge'] }, /unexpected property scope/],
    [(_, entry) => { entry.research[0].scope = ['bridge'] }, /unexpected property scope/],
    [d => { d.components = ['viewer', 'viewer'] }, /duplicate/],
    [d => { d.type = 'fix' }, /unexpected property type/],
    [d => { delete d.disciplines }, /disciplines/],
    [d => { d.commits = [] }, /needs a commit/],
    [d => { d.outcome = 'partially_kept'; d.commits = [] }, /needs a commit/],
    [d => { d.startedAt = '2026-12-16T00:00:00Z'; d.timeBasis = 'measured' }, /order/],
    [d => { delete d.result }, /result/],
  ]) {
    const entry = example()
    const library = structuredClone(sources)
    edit(entry.decisions[0], entry, library)
    assert.throws(() => validateJournal(components, library, new Map([['example', entry]])), pattern)
  }
})

test('opt-in workflow checks Git history only at finish and preserves rejected work', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'river-journal-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const env = { ...process.env }
  for (const key in env) if (key.startsWith('GIT_')) delete env[key]
  const git = (...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim()
  const cli = fileURLToPath(new URL('./cli.mjs', import.meta.url))
  function invoke(...args) {
    return spawnSync(process.execPath, [cli, ...args], { cwd, env, encoding: 'utf8' })
  }
  function ok(...args) {
    const result = invoke(...args)
    assert.equal(result.status, 0, result.stderr)
  }
  function fails(pattern, ...args) {
    const result = invoke(...args)
    assert.equal(result.status, 1)
    assert.match(result.stderr, pattern)
  }
  const write = (file, data) => writeFileSync(join(cwd, file), JSON.stringify(data))
  const dir = 'runs/trial/'
  git('init', '-q')
  git('config', 'user.name', 'Journal test')
  git('config', 'user.email', 'journal@example.invalid')
  git('config', 'commit.gpgsign', 'false')
  git('config', 'core.hooksPath', '/dev/null')
  mkdirSync(join(cwd, 'journal'))
  write('journal/components.json', components)
  write('journal/sources.json', [])
  mkdirSync(join(cwd, 'concepts/river'), { recursive: true })
  write('concepts/river/model.json', 1)
  const commit = () => {
    git('add', 'concepts/river')
    git('commit', '-qm', 'scene')
    return git('rev-parse', 'HEAD')
  }
  const before = commit()
  ok('check')
  fails(/pattern/, 'start', '../trial', 'test')
  const path = join(cwd, dir, 'inputs', 'prompt.md')
  mkdirSync(join(cwd, dir, 'inputs'), { recursive: true })
  writeFileSync(path, 'Test the bridge.')
  fails(/first run commit/, 'start', 'trial', 'test')
  git('add', path)
  git('commit', '-qm', 'docs: record trial prompt')
  writeFileSync(path, 'Changed prompt')
  fails(/Prompt differs/, 'start', 'trial', 'test')
  writeFileSync(path, 'Test the bridge.')
  const counters = n => write('usage.json', {
    thread: 'trial', response: String(n), private: 'never persist',
    counts: { inputTokens: n * 10, cachedInputTokens: n, outputTokens: n * 2, reasoningTokens: n === 1 ? null : n },
  })
  counters(1)
  fails(/file path/, 'start', 'trial', 'test', '--counters', '   ')
  fails(/either/, 'start', 'trial', 'test', '--codex', '--counters', 'usage.json')
  ok('start', 'trial', 'test', '--counters', 'usage.json')
  assert.doesNotMatch(readFileSync(join(cwd, '.git/river-journal/trial.json'), 'utf8'), /never persist/)
  write('usage.json', { thread: 'trial', response: 'bad', counts: {} })
  assert.equal(JSON.parse(invoke('status', 'trial').stdout).usage, null)
  counters(2)
  assert.deepEqual(JSON.parse(invoke('status', 'trial').stdout).usage, {
    basis: 'measured', inputTokens: 10, cachedInputTokens: 1, outputTokens: 2,
  })
  fails(/already exists/, 'start', 'trial', 'test')
  assert.equal(readFileSync(path, 'utf8'), 'Test the bridge.')
  fails(/at least one decision/, 'finish', 'trial')
  write('concepts/river/model.json', 2)
  fails(/Uncommitted/, 'finish', 'trial')
  write('concepts/river/model.json', 1)

  // Exercise the documented payload with real CLI defaults and a retained edit.
  const examples = [...readme.matchAll(/ end [^ ]+ - <<'JSON'\n([\s\S]*?)\nJSON$/gm)]
  assert.equal(examples.length, 1)
  ok('begin', 'trial', 'Reduce stalls under the bridge')
  write('concepts/river/model.json', 2)
  const hash = commit()
  const stateFile = '.git/river-journal/trial.json'
  const pending = JSON.parse(readFileSync(join(cwd, stateFile)))
  write('end.json', JSON.parse(examples[0][1]))
  ok('end', 'trial', 'end.json')
  write(stateFile, pending)
  ok('end', 'trial', 'end.json')
  assert.equal(JSON.parse(readFileSync(join(cwd, dir, 'decisions.json'))).length, 1)
  assert.equal(JSON.parse(invoke('status', 'trial').stdout).pending, null)
  write(dir + 'sources.json', [])
  assert.match(invoke('check').stderr, /Incomplete snapshot.*Retry finish/)
  mkdirSync(join(cwd, 'viewer'))
  write('viewer/config.json', {})
  fails(/Uncommitted/, 'finish', 'trial')
  git('add', 'viewer')
  git('commit', '-qm', 'test: add viewer')
  const viewerHash = git('rev-parse', 'HEAD')
  const rejected = { ...example().decisions[2], timestamp: new Date().toISOString() }
  const kept = { ...rejected, id: 'kept', outcome: 'kept', commits: [before] }
  write(dir + 'decisions.json', [rejected])
  ok('check')
  fails(/missing decisions/, 'finish', 'trial')
  write(dir + 'decisions.json', [rejected, kept])
  fails(/outside this run/, 'finish', 'trial')
  kept.commits = [hash]
  kept.frames = [{ file: 'missing.webp', role: 'after', caption: 'New scene' }]
  write(dir + 'decisions.json', [rejected, kept])
  fails(/Missing frame/, 'check')
  kept.frames = []
  write(dir + 'decisions.json', [rejected, kept])
  fails(new RegExp(viewerHash), 'finish', 'trial')
  kept.commits.push(viewerHash)
  write(dir + 'decisions.json', [rejected, kept])
  writeFileSync(path, 'New direction')
  fails(/Prompt differs/, 'finish', 'trial')
  writeFileSync(path, 'Test the bridge.')
  counters(3)
  ok('finish', 'trial')
  assert.equal(JSON.parse(readFileSync(join(cwd, dir, 'run.json'))).usage.inputTokens, 20)
  ok('check')
  assert.equal(JSON.parse(readFileSync(join(cwd, dir, 'run.json'))).endCommit, viewerHash)
  fails(/already finished/, 'finish', 'trial')
})

test('telemetry never guesses across resets, missing readings or different threads', () => {
  const before = { thread: 'a', response: '1', counts: { inputTokens: 7, cachedInputTokens: 1, outputTokens: 4 } }
  const after = { thread: 'a', response: '2', counts: { inputTokens: 9, cachedInputTokens: 2, outputTokens: 5 } }
  assert.equal(delta(before, null), null)
  assert.equal(delta(before, before), null)
  assert.equal(delta(after, before), null)
  assert.equal(delta(before, { ...after, thread: 'b' }), null)
  assert.deepEqual(delta(before, after), { basis: 'measured', inputTokens: 2, cachedInputTokens: 1, outputTokens: 1 })
})
