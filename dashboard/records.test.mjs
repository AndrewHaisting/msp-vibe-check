import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { describe, fileUsage } from './records.mjs'

test('live file counters measure from run start while the first decision is open', t => {
  const dir = mkdtempSync(join(tmpdir(), 'dashboard-counters-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const countersFile = join(dir, 'counts.json')
  const initial = { thread: 'session', response: 'first',
    counts: { inputTokens: 100, cachedInputTokens: 80, outputTokens: 10 } }
  const pending = { title: 'First decision', startedAt: '2026-12-27T16:18:00Z' }
  const state = { countersFile, initial, pending }
  const read = () => describe({ dir, path: dir }, { state, decisions: [], research: [], usage: fileUsage(state) })
  assert.equal(read().tokens, null)
  const current = { thread: 'session', response: 'next',
    counts: { inputTokens: 180, cachedInputTokens: 130, outputTokens: 25 } }
  writeFileSync(countersFile, JSON.stringify(current))
  assert.deepEqual(read().tokens, { fresh: 30, cached: 50, output: 15, spent: 45 })
  assert.equal(read().now.title, pending.title)
  writeFileSync(countersFile, JSON.stringify({ ...current, thread: 'different' }))
  assert.equal(read().tokens, null)
})

test('saved compactions win over live ones and unrecorded ones stay unknown', () => {
  const read = (info, compactions) =>
    describe({ dir: 'missing', path: 'missing' }, { info, compactions, decisions: [], research: [] }).compactions
  assert.deepEqual(read({ compactions: ['saved'] }, ['live']), ['saved'])
  assert.deepEqual(read({}, ['live']), ['live'])
  assert.equal(read({}, null), null)
})
