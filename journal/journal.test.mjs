import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { delta, runTelemetry, sample } from './telemetry.mjs'
import { decisionView } from './citations.mjs'
import { validateJournal } from './validate.mjs'
import { exclusiveUsage } from './usage.mjs'

const read = name => JSON.parse(readFileSync(new URL(name + '.json', import.meta.url)))
const components = read('components')
const sources = read('examples/sources')
const byId = items => new Map(items.map(item => [item.id, item]))
function example(id = 'example') {
  return {
    run: {
      id, schemaVersion: 1, promptCommit: '1'.repeat(40), model: 'example', baseCommit: 'd215a50ac18e2409fac8334ab8a372977703c2ad',
      startedAt: '2026-12-14T23:00:00-06:00', usage: null,
    },
    prompts: [], launch: 'Test the bridge.',
    decisions: read('examples/decisions'),
    research: read('examples/research'),
  }
}

const readme = ['README.md', 'WRITING.md'].map(file => readFileSync(new URL(file, import.meta.url), 'utf8')).join('\n')

test('the writing guide covers author fields and their allowed values', () => {
  const { $defs } = read('schema')
  const metadata = new Set(['id', 'timestamp', 'usage', 'commits', 'startedAt', 'timeBasis', 'reconstructed'])
  const resolve = field => field?.$ref ? $defs[field.$ref.split('/').at(-1)] : field
  function fields(schema, prefix = '') {
    const paths = []
    for (const [key, field] of Object.entries(schema.properties)) {
      if (!prefix && metadata.has(key)) continue
      const name = prefix + key
      const item = resolve(field)
      const child = resolve(item.items)
      paths.push([name, item.enum ?? child?.enum])
      if (child?.properties && !(prefix && key === 'measurements'))
        paths.push(...fields(child, name + '[].'))
    }
    return paths
  }
  const tables = readme.split('| Field | Author input | Guidance |').slice(1)
  for (const [i, type] of ['decision', 'study'].entries()) {
    const rows = tables[i].split('\n\n')[0].trim().split('\n').slice(1)
    const expected = fields($defs[type])
    assert.deepEqual(rows.map(row => row.split('`')[1]), expected.map(([name]) => name))
    for (const [index, [, values]] of expected.entries())
      if (values) assert.ok(rows[index].endsWith(values.map(v => '`' + v + '`').join(', ') + ' |'), rows[index])
  }
  const magnitude = read('schema').$defs.decision.properties.magnitude
  const table = readme.split('| Magnitude | Typical reach | Example |')[1].split('\n\n')[0]
  assert.deepEqual([...table.matchAll(/^\| `([^`]+)`/gm)].map(m => m[1]), magnitude.enum)
})

test('Journal guide JSON snippets validate against the example journal and source catalog', async t => {
  const snippets = new Map()
  for (const [, tag, body] of readme.matchAll(/^```json(?: example:(\w+))?\n([\s\S]*?)\n```$/gm)) {
    assert.ok(tag, 'Add an example tag to ' + body.slice(0, 50))
    assert.ok(!snippets.has(tag), 'Duplicate README example ' + tag)
    snippets.set(tag, JSON.parse(body))
  }
  function take(tag) {
    assert.ok(snippets.has(tag), 'Missing README example ' + tag)
    const value = snippets.get(tag)
    snippets.delete(tag)
    return value
  }
  const { compactions, ...counters } = take('counters')
  const dir = mkdtempSync(join(tmpdir(), 'river-counters-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const countersFile = join(dir, 'sample.json')
  writeFileSync(countersFile, JSON.stringify({ ...counters, compactions }))
  const initial = sample({ countersFile })
  assert.deepEqual(initial, counters)
  const run = { ...example().run, endedAt: '2026-12-15T06:00:00Z' }
  const reading = await runTelemetry({ countersFile, initial }, run)
  assert.deepEqual(reading.compactions, compactions)
  const studyFields = take('studyFields')
  const decisionFields = take('decisionFields')
  assert.deepEqual(Object.keys(studyFields), ['sourcesConsulted'])
  assert.deepEqual(Object.keys(decisionFields), ['evidence'])
  const entry = example()
  Object.assign(entry.research[0], studyFields)
  Object.assign(entry.decisions[0], decisionFields)
  entry.prompts.push({ timestamp: entry.run.startedAt, ...take('prompt') })
  entry.research.push({ id: 'local', usage: null, timestamp: entry.run.startedAt, ...take('research') })
  const source = take('source')
  validateJournal([], [source], new Map())
  validateJournal([...components, take('component')], sources, new Map([['example', entry]]))
  assert.deepEqual([...snippets.keys()], [], 'Add validation for the remaining tagged examples')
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

test('version 2 requires a purpose while version 1 remains valid without one', () => {
  const entry = example()
  const check = () => validateJournal(components, sources, new Map([['example', entry]]))
  check()
  entry.run.schemaVersion = 2
  assert.throws(check, /purpose/)
  entry.run.purpose = '   '
  assert.throws(check, /purpose/)
  entry.run.purpose = 'Test the bridge.'
  check()
  entry.run.schemaVersion = 4
  assert.throws(check, /schemaVersion/)
  delete entry.run.schemaVersion
  assert.throws(check, /schemaVersion/)
})

test('v3 can archive and reopen a v1 study without a conclusion', () => {
  const later = example('later')
  later.run.schemaVersion = 3
  later.run.purpose = 'Check the old study.'
  later.research = []
  later.decisions = [later.decisions[1]]
  later.decisions[0].researchRefs = ['example/canopy-growth']
  const first = example()
  delete first.research[1].conclusion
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

test('studies saved before conclusions were added remain valid', () => {
  const entry = example()
  const check = () => validateJournal(components, sources, new Map([['example', entry]]))
  delete entry.research[0].conclusion
  check()
  entry.research[0].conclusion = ' '
  assert.throws(check, /conclusion/)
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

test('study deductions preserve estimates and unknowns without producing impossible counts', () => {
  const subtractUsage = (usage, part) => exclusiveUsage({ usage, nestedStudyIds: ['study'] },
    new Map([['study', { usage: part }]]))
  const total = { basis: 'measured', inputTokens: 100, cachedInputTokens: 80, outputTokens: 10, reasoningTokens: 4 }
  const part = { basis: 'estimated', inputTokens: 25, cachedInputTokens: 20, outputTokens: 3 }
  assert.deepEqual(subtractUsage(total, part),
    { basis: 'estimated', inputTokens: 75, cachedInputTokens: 60, outputTokens: 7 })
  assert.deepEqual(subtractUsage(total, total),
    { basis: 'measured', inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, reasoningTokens: 0 })
  assert.equal(subtractUsage(total, null), null)
  assert.equal(subtractUsage(null, part), null)
  assert.equal(subtractUsage(total, { ...part, inputTokens: 101 }), null)
  assert.equal(subtractUsage(total, { ...part, cachedInputTokens: 0 }), null)
  assert.equal(subtractUsage(total, { ...part, outputTokens: 9, reasoningTokens: 1 }), null)
})

test('exclusive usage only uses recorded nesting and never overwrites the inclusive total', () => {
  const usage = { basis: 'measured', inputTokens: 100, cachedInputTokens: 80, outputTokens: 10 }
  const studies = byId([
    { id: 'cited', usage },
    { id: 'nested', usage: { basis: 'estimated', inputTokens: 60, cachedInputTokens: 50, outputTokens: 6 } },
  ])
  const decision = { usage, researchRefs: ['cited'] }
  assert.equal(exclusiveUsage(decision, studies), null)
  decision.nestedStudyIds = []
  assert.deepEqual(exclusiveUsage(decision, studies), usage)
  decision.nestedStudyIds = ['nested']
  assert.deepEqual(exclusiveUsage(decision, studies),
    { basis: 'estimated', inputTokens: 40, cachedInputTokens: 30, outputTokens: 4 })
  assert.equal(exclusiveUsage({ ...decision, usage: null }, studies), null)
  assert.equal(exclusiveUsage(decision, new Map()), null)
  decision.nestedStudyIds.push('cited')
  assert.equal(exclusiveUsage(decision, studies), null)
  assert.equal(decision.usage.inputTokens, 100)
})

test('nested studies are local, ordered, non-overlapping and owned by one decision', () => {
  const entry = example()
  const [decision, later] = entry.decisions
  const [first, second] = entry.research
  const time = minute => '2026-12-14T23:' + minute + ':00-06:00'
  const measured = { timeBasis: 'measured' }
  Object.assign(decision, measured, { startedAt: time(10), nestedStudyIds: [first.id, second.id] })
  Object.assign(first, measured, { startedAt: time(10), timestamp: time(20) })
  Object.assign(second, measured, { startedAt: time(20), timestamp: time(30) })
  const check = () => validateJournal(components, sources, new Map([['example', entry]]))
  check()
  for (const [ids, pattern] of [
    [[first.id, first.id], /duplicate/],
    [['other/' + first.id], /pattern/],
    [['missing'], /unknown nested study/],
    [[second.id, first.id], /overlaps/],
  ]) {
    decision.nestedStudyIds = ids
    assert.throws(check, pattern)
  }
  decision.nestedStudyIds = [first.id, second.id]
  second.startedAt = time(19)
  assert.throws(check, /overlaps/)
  second.startedAt = time(20)
  decision.startedAt = time(11)
  assert.throws(check, /outside/)
  decision.startedAt = time(10)
  Object.assign(later, measured, { startedAt: time(10), nestedStudyIds: [first.id] })
  assert.throws(check, /multiple decisions/)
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

function trialJournal(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'journal-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const env = { ...process.env }
  for (const key in env) if (key.startsWith('GIT_')) delete env[key]
  delete env.CODEX_HOME
  delete env.CODEX_THREAD_ID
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
  return { cwd, git, invoke, ok, fails, write, dir, commit, before }
}

test('opt-in workflow checks Git history only at finish and preserves rejected work', t => {
  const { cwd, git, invoke, ok, fails, write, dir, commit, before } = trialJournal(t)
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
  const counters = (n, compactions) => write('usage.json', {
    thread: 'trial', response: String(n), private: 'never persist', compactions,
    counts: { inputTokens: n * 10, cachedInputTokens: n, outputTokens: n * 2, reasoningTokens: n === 1 ? null : n },
  })
  counters(1, [])
  fails(/--purpose/, 'start', 'trial', 'test')
  const start = ['start', 'trial', 'test', '--purpose', 'Test the bridge.']
  fails(/file path/, ...start, '--counters', '   ')
  fails(/either/, ...start, '--codex', '--counters', 'usage.json')
  ok(...start, '--counters', 'usage.json')
  assert.doesNotMatch(readFileSync(join(cwd, '.git/journal/trial.json'), 'utf8'), /never persist/)
  const status = () => JSON.parse(invoke('status', 'trial').stdout)
  const { startedAt, compactionCount } = status()
  assert.equal(compactionCount, 0)
  write('usage.json', { thread: 'trial', response: 'bad', counts: {} })
  assert.equal(status().usage, null)
  counters(2)
  assert.equal(status().compactionCount, null)
  assert.deepEqual(status().usage, {
    basis: 'measured', inputTokens: 10, cachedInputTokens: 1, outputTokens: 2,
  })
  fails(/already exists/, 'start', 'trial', 'test')
  assert.equal(readFileSync(path, 'utf8'), 'Test the bridge.')
  fails(/at least one decision/, 'finish', 'trial')
  write('concepts/river/model.json', 2)
  fails(/Uncommitted/, 'finish', 'trial')
  write('concepts/river/model.json', 1)

  const payload = readme.match(/<<'JSON_DECISION'\n([\s\S]*?)\nJSON_DECISION$/m)
  assert.ok(payload, 'Missing README end example')
  ok('begin', 'trial', 'Reduce stalls under the bridge')
  write('concepts/river/model.json', 2)
  const hash = commit()
  const stateFile = '.git/journal/trial.json'
  const pending = JSON.parse(readFileSync(join(cwd, stateFile)))
  write('end.json', JSON.parse(payload[1]))
  ok('end', 'trial', 'end.json')
  write(stateFile, pending)
  write('end.json', { result: 'This must not replace the saved result.' })
  const recovered = invoke('end', 'trial', 'end.json')
  assert.equal(recovered.status, 0, recovered.stderr)
  assert.match(recovered.stderr, /Recovered previously saved interval.*payload ignored/)
  assert.equal(JSON.parse(recovered.stdout).result, JSON.parse(payload[1]).result)
  assert.equal(JSON.parse(readFileSync(join(cwd, dir, 'decisions.json'))).length, 1)
  assert.equal(JSON.parse(invoke('status', 'trial').stdout).pending, null)
  assert.deepEqual(JSON.parse(recovered.stdout).nestedStudyIds, [])

  ok('begin', 'trial', 'Check the bridge')
  counters(4)
  ok('begin', 'trial', 'Is the deck visible?', '--research')
  counters(7)
  const study = { components: ['bridge'], findings: [], outcome: 'inconclusive',
    conclusion: 'Still unknown. Another angle would settle it.', application: 'Retry later.' }
  write('study.json', study)
  ok('end', 'trial', 'study.json')
  counters(6)
  write('check.json', { ...JSON.parse(payload[1]), outcome: 'unchanged' })
  const checked = JSON.parse(invoke('end', 'trial', 'check.json').stdout)
  assert.equal(checked.usage, null)
  assert.deepEqual(checked.nestedStudyIds, ['is-the-deck-visible'])

  ok('begin', 'trial', 'Revisit the bridge')
  const usage = { basis: 'measured', inputTokens: 40, cachedInputTokens: 20, outputTokens: 10 }
  write('manual.json', { ...JSON.parse(payload[1]), outcome: 'unchanged', usage })
  write('note.json', { ...study, question: 'Which angle?' })
  ok('research', 'trial', 'note.json')
  const manual = JSON.parse(invoke('end', 'trial', 'manual.json').stdout)
  assert.deepEqual(manual.usage, usage)
  assert.deepEqual(manual.nestedStudyIds, ['which-angle'])
  const research = JSON.parse(readFileSync(join(cwd, dir, 'research.json')))
  assert.equal(exclusiveUsage(manual, byId(research)), null)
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
  kept.frames = [{ file: 'missing.webp', role: 'diagnostic', caption: 'New scene' }]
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
  const second = new Date().toISOString()
  counters(3, [second, '2000-01-01T00:00:00Z', startedAt, '2100-01-01T00:00:00Z'])
  assert.equal(status().compactionCount, 2)
  write(dir + 'sources.json', [])
  fails(/Incomplete snapshot.*Retry finish/, 'check')
  assert.match(invoke('status', 'trial').stderr, /Incomplete snapshot/)
  ok('finish', 'trial')
  const finished = JSON.parse(readFileSync(join(cwd, dir, 'run.json')))
  assert.equal(finished.usage.inputTokens, 20)
  assert.deepEqual(finished.compactions, [startedAt, second])
  assert.doesNotMatch(JSON.stringify(finished), /never persist|usage\.json|"thread"|"response"/)
  ok('check')
  assert.equal(finished.endCommit, viewerHash)
  fails(/already finished/, 'finish', 'trial')
})

test('a session can report and backfill compactions without token counters', t => {
  const { cwd, git, invoke, ok, fails, write, dir } = trialJournal(t)
  mkdirSync(join(cwd, dir, 'inputs'), { recursive: true })
  writeFileSync(join(cwd, dir, 'inputs/prompt.md'), 'Test the bridge.')
  git('add', dir + 'inputs/prompt.md')
  git('commit', '-qm', 'docs: record trial prompt')
  const events = (compactions, thread = 'session a') => write('events.json', { thread, compactions })
  const status = () => JSON.parse(invoke('status', 'trial').stdout)
  const archive = () => JSON.parse(readFileSync(join(cwd, dir, 'run.json')))
  events([])
  ok('start', 'trial', 'test', '--purpose', 'Test the bridge.', '--counters', 'events.json')
  const { startedAt } = archive()
  events([startedAt])
  assert.equal(status().compactionCount, 1)
  assert.equal(status().usage, null)
  write(dir + 'decisions.json', [{ ...example().decisions[2], timestamp: new Date().toISOString() }])
  events([], 'session b')
  assert.equal(status().compactionCount, null)
  ok('finish', 'trial')
  const finished = archive()
  assert.equal(finished.usage, null)
  assert.ok(!Object.hasOwn(finished, 'compactions'))
  const backfill = ['backfill-compactions', 'trial']
  fails(/unavailable/, ...backfill)
  events([startedAt, 'invalid'])
  fails(/unavailable/, ...backfill)
  assert.deepEqual(archive(), finished)
  events([finished.endedAt, startedAt])
  assert.equal(status().compactionCount, null)
  ok(...backfill)
  assert.deepEqual(archive(), { ...finished, compactions: [startedAt, finished.endedAt] })
  events([])
  ok(...backfill)
  assert.equal(status().compactionCount, 2)
  ok('check', dir)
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

test('portable readings validate token counts and compaction timestamps independently', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'journal-readings-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const countersFile = join(dir, 'reading.json')
  const initial = { thread: 'any session', response: '1', counts: { inputTokens: 3, cachedInputTokens: 1, outputTokens: 2 } }
  const state = { countersFile, initial }
  const run = { startedAt: '2026-01-02T00:00:00Z', endedAt: '2026-01-02T01:00:00Z', usage: null }
  const read = async (compactions, counts = initial.counts) => {
    writeFileSync(countersFile, JSON.stringify({ ...initial, response: '2', counts, compactions }))
    return runTelemetry(state, run, { finishing: true })
  }
  const usage = { basis: 'measured', inputTokens: 0, cachedInputTokens: 0, outputTokens: 0 }
  assert.deepEqual(await read([]), { usage, compactions: [] })
  const start = '2026-01-01T18:00:00-06:00'
  assert.deepEqual(await read([start], {}), { usage: null, compactions: ['2026-01-02T00:00:00.000Z'] })
  for (const invalid of [undefined, null, 0, start, [start, 0], ['2026-01-02'], ['2026-02-30T00:00:00Z']])
    assert.deepEqual(await read(invalid), { usage, compactions: null })
  const oversized = JSON.stringify({ ...initial, compactions: [], extra: 'x'.repeat(16384) })
  for (const invalid of ['{', '{}', oversized]) {
    writeFileSync(countersFile, invalid)
    assert.deepEqual(await runTelemetry(state, run, { finishing: true }), { usage: null, compactions: null })
  }
})
