import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { exportArchive } from './export.mjs'

test('the static dashboard includes finished journals and their linked files without live state', t => {
  const output = mkdtempSync(join(tmpdir(), 'journal-export-'))
  t.after(() => rmSync(output, { recursive: true, force: true }))
  exportArchive(output)
  const read = file => readFileSync(join(output, file), 'utf8')
  assert.match(read('index.html'), /<html data-archive /)
  const { runs } = JSON.parse(read('runs.json'))
  assert.ok(runs.some(run => run.id === '001-astra-overnighter'))
  for (const run of runs) {
    assert.ok(run.endedAt && run.pinned)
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
