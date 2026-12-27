import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { decisionView } from './citations.mjs'

test('journal a flight test from a bare scene snapshot and verify an isolated archive', t => {
  const temp = mkdtempSync(join(tmpdir(), 'river-dry-'))
  t.after(() => rmSync(temp, { recursive: true, force: true }))
  const cwd = join(temp, 'scene')
  const thread = '00000000-0000-0000-0000-000000000000'
  const env = { ...process.env, CODEX_HOME: temp, CODEX_THREAD_ID: thread }
  for (const key in env) if (key.startsWith('GIT_')) delete env[key]
  const sessions = join(temp, 'sessions/2026/01/01')
  mkdirSync(sessions, { recursive: true })
  function sample(n) {
    appendFileSync(join(sessions, 'rollout-test-' + thread + '.jsonl'), JSON.stringify({
      type: 'token_usage_record', payload: {
        thread_id: thread, response_id: 'response-' + n,
        thread_token_usage: { input_tokens: 50 * n, cached_input_tokens: 35 * n,
          output_tokens: 5 * n, reasoning_output_tokens: 2 * n },
      },
    }) + '\n')
  }
  const cli = fileURLToPath(new URL('./cli.mjs', import.meta.url))
  function invoke(args, input, failure, dir = cwd, warning) {
    const r = spawnSync(process.execPath, [cli, ...args], {
      cwd: dir, env, input: JSON.stringify(input), encoding: 'utf8',
    })
    assert.equal(r.status, failure ? 1 : 0, r.stderr || args.join(' '))
    if (failure) assert.match(r.stderr, failure)
    if (warning) assert.match(r.stderr, warning)
    return r.stdout
  }
  const json = (args, input) => JSON.parse(invoke(args, input))
  const git = (...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim()
  const commit = value => {
    writeFileSync(join(cwd, 'scene/scene.json'), JSON.stringify(value))
    git('add', 'scene')
    git('commit', '-qm', 'test: update disposable scene')
    return git('rev-parse', 'HEAD')
  }
  mkdirSync(join(cwd, 'scene'), { recursive: true })
  git('init', '-q')
  git('config', 'user.name', 'Journal dry run')
  git('config', 'user.email', 'test@example.invalid')
  git('config', 'commit.gpgsign', 'false')
  git('config', 'core.hooksPath', '/dev/null')
  const base = commit({ batches: 10 })
  mkdirSync(join(cwd, 'runs/flight/inputs'), { recursive: true })
  writeFileSync(join(cwd, 'runs/flight/inputs/prompt.md'), 'Keep the fast flight smooth.')
  git('add', 'runs/flight/inputs/prompt.md')
  git('commit', '-qm', 'docs: record flight prompt')
  const promptCommit = git('rev-parse', 'HEAD')
  invoke(['init'])
  invoke(['init'], undefined, /EEXIST/)
  mkdirSync(join(cwd, 'runs/other/inputs'), { recursive: true })
  writeFileSync(join(cwd, 'runs/other/inputs/prompt.md'), 'Other handoff')
  for (const sub of ['', 'inputs']) writeFileSync(join(cwd, 'runs/other', sub, '.DS_Store'), '')
  sample(1)
  const log = join(sessions, 'rollout-test-' + thread + '.jsonl')
  const record = (type, timestamp) => appendFileSync(log, JSON.stringify({ type, timestamp }) + '\n')
  record('compacted', '2000-01-01T00:00:00Z')
  const start = ['start', 'flight', 'fixture', '--budget', '5000000', '--codex', '--base']
  invoke([...start, 'a'.repeat(40)], undefined, /Baseline mismatch|commit|revision/)
  invoke([...start, base, '--purpose', '   '], undefined, /purpose/)
  const purpose = 'Keep fast flights  smooth under the bridge.'
  const run = json([...start, base, '--purpose', purpose])
  assert.equal(run.schemaVersion, 3)
  const inputs = join(cwd, 'runs/flight/inputs')
  assert.equal(readFileSync(join(inputs, 'schema.json'), 'utf8'), readFileSync(new URL('./schema.json', import.meta.url), 'utf8'))
  assert.equal(invoke(['guide', 'flight']), invoke(['guide']))
  appendFileSync(join(inputs, 'journal-instructions.md'), '\nSaved wording.\n')
  assert.match(invoke(['guide', 'flight']), /Saved wording/)
  assert.doesNotMatch(invoke(['guide']), /Saved wording/)
  assert.equal(run.purpose, purpose)
  assert.equal(json(['status', 'flight']).compactionCount, 0)
  invoke(['backfill-compactions', 'flight'], undefined, /finished run/)
  record('compacted', run.startedAt)
  record('event_msg', run.startedAt)
  record('compacted', '2100-01-01T00:00:00Z')
  assert.equal(json(['status', 'flight']).compactionCount, 1)
  assert.equal(run.tokenBudget, 5000000)
  assert.equal(run.promptCommit, promptCommit)
  assert.equal(run.baseCommit, base)
  assert.equal(json(['plan', 'flight']).atBaseline, true)
  invoke(['capture', 'flight', 'x.webp', 'after'], undefined, /Missing CAPTION.*journal capture/)
  invoke(['begin', 'flight', 'two', 'words'], undefined, /Unexpected argument words.*journal begin/)
  invoke(['cancel', 'flight'], undefined, /No open interval/)
  invoke(['begin', 'flight', 'Wrong study', '--research'])
  assert.equal(json(['cancel', 'flight']).cancelled, 'Wrong study')
  writeFileSync(join(cwd, 'scratch.webp'), 'fixture')
  invoke(['begin', 'flight', 'Wrong trial'])
  invoke(['capture', 'flight', 'scratch.webp', 'diagnostic', 'Keep me'])
  assert.equal(json(['cancel', 'flight']).frames[0].caption, 'Keep me')
  assert.equal(readFileSync(join(cwd, 'runs/flight/frames/scratch.webp'), 'utf8'), 'fixture')
  assert.equal(json(['status', 'flight']).pending, null)
  const part = json(['component', 'add', '-'], { name: 'Flight path', kind: 'system' })
  const source = json(['source', 'add', '-'], {
    title: 'Batching', url: 'https://example.invalid/guide', type: 'documentation',
  })
  const locator = ['locator', source.id, 'section', '-']
  invoke(locator, {}, /label/)
  assert.equal(json(locator, { label: 'Section' }).locators.section.label, 'Section')
  invoke(locator, { label: 'Overwrite' }, /Duplicate locator/)
  invoke(['begin', 'flight', '   '], undefined, /nonblank/)
  const broken = join(cwd, 'runs/broken')
  mkdirSync(broken)
  invoke(['check'], undefined, /runs.*broken/)
  invoke(['sources'])
  invoke(['components'])
  invoke(['status', 'flight'])
  invoke(['begin', 'flight', 'Isolated check'])
  invoke(['cancel', 'flight'])
  rmSync(broken, { recursive: true })
  sample(2)
  invoke(['begin', 'flight', 'Batch girders during fast flight'])
  invoke(['finish', 'flight'], undefined, /open interval/)
  const prompt = json(['prompt', 'flight', '-'], { kind: 'feedback', text: 'Keep every bolt.' })
  const findings = {
    directions: ['implementation'],
    conclusion: 'Yes. Identical parts can share one mesh.',
    components: ['girders'], outcome: 'applied', application: 'Batch matching materials.',
    findings: [{ text: 'Instances share a mesh.', basis: 'documented',
      citations: [{ cite: source.id, via: 'agent' }] }],
  }
  const question = 'Can repeated parts share a draw?'
  writeFileSync(join(cwd, 'scene/scene.json'), '{"batches":2}')
  sample(3)
  invoke(['begin', 'flight', question, '--research'])
  const status = json(['status', 'flight'])
  assert.equal(status.pending, question)
  assert.equal(status.parentDecision, 'Batch girders during fast flight')
  invoke(['begin', 'flight', 'Another study', '--research'], undefined, /Already recording/)
  invoke(['begin', 'flight', 'Another decision'], undefined, /Already recording/)
  invoke(['end', 'flight', '-'], {}, /components/)
  sample(4)
  const stateFile = join(cwd, '.git/journal/flight.json')
  const pending = readFileSync(stateFile)
  invoke(['end', 'flight', '-'], { ...findings, conclusion: undefined }, /Missing conclusion/)
  invoke(['end', 'flight', '-'], { ...findings, conclusion: ' ' }, /conclusion/)
  const study = json(['end', 'flight', '-'], findings)
  assert.equal(study.conclusion, findings.conclusion)
  assert.equal(study.question, question)
  assert.deepEqual(study.usage, { basis: 'measured', inputTokens: 50, cachedInputTokens: 35,
    outputTokens: 5, reasoningTokens: 2 })
  writeFileSync(stateFile, pending)
  invoke(['cancel', 'flight'], undefined, /already saved/)
  assert.deepEqual(json(['end', 'flight', '-'], {}), study)
  assert.equal(json(['status', 'flight']).pending, status.parentDecision)
  invoke(['end', 'flight', '-'], {}, /Uncommitted/)
  const hash = commit({ batches: 1 })
  mkdirSync(join(cwd, 'viewer'))
  writeFileSync(join(cwd, 'viewer/controls.js'), 'export const speed = 12')
  git('add', 'viewer')
  git('commit', '-qm', 'test: update disposable viewer')
  const viewerHash = git('rev-parse', 'HEAD')
  writeFileSync(join(cwd, 'trial.webp'), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64'))
  invoke(['capture', 'flight', 'trial.webp', 'trial', 'Synthetic fixture', '--pair', 'span'], undefined, /Use --pair/)
  invoke(['capture', 'flight', 'trial.webp', 'trial', 'Synthetic fixture'])
  invoke(['begin', 'flight', 'What about the bolts?', '--research'])
  sample(5)
  const boltStudy = json(['end', 'flight', '-'], findings)
  invoke(['begin', 'flight', 'Accidental study', '--research'])
  sample(6)
  invoke(['cancel', 'flight'])
  assert.equal(json(['status', 'flight']).pending, status.parentDecision)
  invoke(['research', 'flight', '-'], { ...findings, question, usage: study.usage }, /begin --research/)
  const item = {
    components: ['girders', part.id, 'bridge', 'viewer'], disciplines: ['performance'],
    magnitude: 'small', outcome: 'kept', promptRefs: ['launch', prompt.id],
    researchRefs: [study.id], opportunity: 'Flying past the bridge could be smoother.',
    evidence: 'Ten batches for identical parts.', approach: ['Try ', { text: 'batching', cite: source.id }],
    result: 'One batch with every bolt retained.',
    measurements: [{ metric: 'batches', value: 1, unit: 'count', context: 'synthetic' }],
  }
  cpSync(join(cwd, 'trial.webp'), join(cwd, 'old.webp'))
  cpSync(join(cwd, 'trial.webp'), join(cwd, 'new.webp'))
  invoke(['capture', 'flight', 'old.webp', 'before', 'Old bolts', '--pair', 'span'])
  invoke(['capture', 'flight', 'new.webp', 'before', 'Old bolts', '--pair', 'span'], undefined, /Duplicate before/)
  invoke(['capture', 'flight', 'new.webp', 'after', 'New bolts', '--pair', 'span'])
  sample(7)
  invoke(['end', 'flight', '-'], { ...item, usage: {} }, /usage/)
  invoke(['end', 'flight', '-'], { ...item, nestedStudyIds: [] }, /automatically/)
  invoke(['end', 'flight', '-'], { ...item, title: 42 }, /title must be string/)
  invoke(['end', 'flight', '-'], { ...item, frames: {} }, /frames must be array/)
  invoke(['end', 'flight', '-'], { ...item, magnitude: undefined }, /magnitude/)
  invoke(['end', 'flight', '-'], { ...item, magnitude: 'huge' }, /magnitude.*tiny, small, medium, large, massive/)
  invoke(['end', 'flight', '-'], { ...item, promptRefs: ['missing'] }, /unknown or later prompt/)
  const decision = json(['end', 'flight', '-'], item)
  assert.deepEqual(decision.commits, [hash, viewerHash])
  assert.equal(decision.frames[0].file, 'trial.webp')
  assert.equal(decision.timeBasis, 'measured')
  assert.deepEqual(decision.usage, { basis: 'measured', inputTokens: 250, cachedInputTokens: 175,
    outputTokens: 25, reasoningTokens: 10 })
  assert.deepEqual(decision.nestedStudyIds, [study.id, boltStudy.id])
  assert.deepEqual(decision.researchRefs, [study.id])
  assert.ok(!('exclusiveUsage' in decision))
  assert.equal(json(['status', 'flight']).uncachedPlusOutput, 120)
  const plan = json(['plan', 'flight'])
  assert.equal(plan.atBaseline, false)
  assert.equal(plan.prompts[0].text, 'Keep every bolt.')
  assert.equal(readFileSync(join(cwd, plan.prompt), 'utf8'), 'Keep the fast flight smooth.')
  assert.equal(readFileSync(join(cwd, plan.project), 'utf8'),
    readFileSync(new URL('../runs/PROJECT.md', import.meta.url), 'utf8'))
  invoke(['begin', 'flight', 'Simplify the mesh'])
  invoke(['begin', 'flight', 'Missing counter update', '--research'])
  const missing = json(['end', 'flight', '-'], findings)
  assert.equal(missing.usage, null)
  cpSync(join(cwd, 'trial.webp'), join(cwd, 'discarded.webp'))
  invoke(['capture', 'flight', 'discarded.webp', 'before', 'Abandoned comparison', '--pair', 'discarded'])
  sample(8)
  const rejected = JSON.parse(invoke(['end', 'flight', '-'], {
    ...item, outcome: 'rejected', approach: 'Remove bolts.', result: 'Lost detail. Reverted.',
    evidence: ['x'.repeat(499), { text: 'more', cite: source.id }],
  }, undefined, cwd, /incomplete pair discarded[\s\S]*Warning: evidence is 503 characters/))
  assert.deepEqual(rejected.frames, [{ file: 'discarded.webp', role: 'before', caption: 'Abandoned comparison' }])
  assert.deepEqual(rejected.usage, study.usage)
  assert.deepEqual(rejected.nestedStudyIds, [missing.id])
  assert.deepEqual(rejected.researchRefs, [study.id])
  assert.deepEqual(rejected.commits, [])
  invoke(['begin', 'flight', 'Will batching help other views?', '--research'])
  sample(9)
  const followup = json(['end', 'flight', '-'], {
    components: study.components, directions: study.directions, findings: study.findings,
    conclusion: 'Still unknown. Measurements from more views would settle it.',
    outcome: 'inconclusive', application: 'Measure more views before expanding.',
  })
  assert.equal(followup.usage.inputTokens, 50)
  assert.equal(followup.question, 'Will batching help other views?')
  const second = new Date().toISOString()
  record('compacted', second)
  const finished = json(['finish', 'flight'])
  assert.equal(finished.purpose, purpose)
  assert.equal(finished.usage.inputTokens, 400)
  assert.deepEqual(finished.compactions, [run.startedAt, second])
  const runFile = join(cwd, 'runs/flight/run.json')
  const legacy = { ...finished }
  delete legacy.compactions
  writeFileSync(runFile, JSON.stringify(legacy))
  assert.equal(json(['status', 'flight']).compactionCount, null)
  const original = readFileSync(log)
  env.CODEX_THREAD_ID = '11111111-1111-1111-1111-111111111111'
  for (const invalid of ['', '{"type":"event_msg"}', '{"type":"compacted"}', original + '{"type":']) {
    writeFileSync(log, invalid)
    invoke(['backfill-compactions', 'flight'], undefined, /unavailable/)
    assert.deepEqual(JSON.parse(readFileSync(runFile)), legacy)
  }
  writeFileSync(log, original)
  const backfill = ['backfill-compactions', 'flight']
  assert.deepEqual(json(backfill), finished)
  writeFileSync(log, '')
  assert.deepEqual(json(backfill), finished)
  assert.equal(json(['status', 'flight']).compactionCount, 2)
  for (const compactions of [[second, run.startedAt], ['2100-01-01T00:00:00Z']]) {
    writeFileSync(runFile, JSON.stringify({ ...finished, compactions }))
    invoke(['check'], undefined, /out of order or outside/)
  }
  writeFileSync(runFile, JSON.stringify(finished))
  invoke(['begin', 'flight', 'late'], undefined, /already finished/)
  for (const name of ['components', 'sources']) writeFileSync(join(cwd, 'journal', name + '.json'), '[]')
  invoke(['check'])
  cpSync(join(cwd, 'runs/flight'), join(temp, 'archive'), { recursive: true })
  invoke(['check', 'archive'], undefined, undefined, temp)
  const file = join(temp, 'archive/decisions.json')
  const saved = JSON.parse(readFileSync(file, 'utf8'))
  const catalog = name => new Map(JSON.parse(readFileSync(join(temp, 'archive', name + '.json')))
    .map(item => [item.id, item]))
  const research = catalog('research')
  const sources = catalog('sources')
  const recordView = item => decisionView(item, sources, research)
  assert.deepEqual(recordView(saved[0]).exclusiveUsage, {
    basis: 'measured', inputTokens: 150, cachedInputTokens: 105, outputTokens: 15, reasoningTokens: 6,
  })
  assert.equal(recordView(saved[1]).exclusiveUsage, null)
  assert.deepEqual(saved, [decision, rejected])
  assert.equal(saved[0].frames[2].pair, 'span')
  saved[0].frames.push(saved[0].frames[0])
  writeFileSync(file, JSON.stringify(saved))
  invoke(['check', 'archive'], undefined, /Duplicate frame/, temp)
  saved[0].frames.pop()
  saved[0].nestedStudyIds.push(followup.id)
  writeFileSync(file, JSON.stringify(saved))
  invoke(['check', 'archive'], undefined, /outside/, temp)
  saved[0].nestedStudyIds.pop()
  saved[0].type = 'optimization'
  writeFileSync(file, JSON.stringify(saved))
  invoke(['check', 'archive'], undefined, /unexpected property type/, temp)
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), saved)
  delete saved[0].type
  writeFileSync(file, JSON.stringify(saved))
  writeFileSync(join(temp, 'archive/inputs/project.md'), '')
  invoke(['check', 'archive'], undefined, /Empty instruction/, temp)
  cpSync(join(cwd, plan.project), join(temp, 'archive/inputs/project.md'))
  writeFileSync(join(temp, 'archive/sources.json'), '[]')
  invoke(['check', 'archive'], undefined, /Unknown source/, temp)
  t.diagnostic('Synthetic 5M budget, 2 decisions, 4 studies, 1 follow-up, 4 frames. Verified detached archive.')
})
