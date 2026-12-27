import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { detail } from './journal.js'
import { exportArchive } from './export.mjs'
import { runForBranch } from './records.mjs'

test('the static dashboard includes finished journals and their linked files without live state', t => {
  const output = mkdtempSync(join(tmpdir(), 'journal-export-'))
  t.after(() => rmSync(output, { recursive: true, force: true }))
  exportArchive(output)
  const read = file => readFileSync(join(output, file), 'utf8')
  assert.match(read('index.html'), /<html data-archive /)
  for (const file of ['open-pulls.js', 'summary.js']) assert.ok(existsSync(join(output, file)))
  const { runs } = JSON.parse(read('runs.json'))
  assert.ok(runs.some(run => run.id === '001-astra-overnighter'))
  for (const run of runs) {
    assert.ok(run.endedAt)
    assert.equal(run.active, null)
    assert.equal(run.now, undefined)
    assert.deepEqual(run.viewers, [])
    for (const file of run.documents) assert.ok(existsSync(join(output, 'input', run.id, file)))
    for (const frame of run.frames) assert.ok(existsSync(join(output, 'frame', run.id, frame.file)))
    for (const decision of run.decisions) {
      for (const hash of decision.commits ?? []) {
        assert.ok(run.commits.some(commit => hash.startsWith(commit.hash)), hash)
      }
    }
  }
})

test('a worktree branch with a suffix still finds its run folder', () => {
  const repo = join(import.meta.dirname, '..')
  assert.equal(runForBranch(repo, '005-one-river'), '005-one-river')
  assert.equal(runForBranch(repo, '005-one-river-overnight'), '005-one-river')
  assert.equal(runForBranch(repo, '999-missing'), undefined)
})

test('the decision view groups interleaved shots and puts before first', () => {
  const frames = [
    { file: 'a2.png', pair: 'a', role: 'after' },
    { file: 'b1.png', pair: 'b', role: 'before' },
    { file: 'a1.png', pair: 'a', role: 'before' },
    { file: 'b2.png', pair: 'b', role: 'after' },
  ]
  const run = { id: 'example', frames }
  const html = detail({ kind: 'decision', run, d: { frames, result: 'Done' } }, { runs: [run] })
  const rows = html.split('<div class="shots">').slice(1)
  assert.equal(rows.length, 2)
  assert.match(rows[0], /a1.png[\s\S]+a2.png/)
  assert.match(rows[1], /b1.png[\s\S]+b2.png/)
})
