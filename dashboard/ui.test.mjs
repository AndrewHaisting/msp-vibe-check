import assert from 'node:assert/strict'
import test from 'node:test'
import { ago, estimateCost, runList } from './ui.js'

const tokens = { spent: 3e6, fresh: 2e6, cached: 1e8, output: 1e6 }
const startedAt = '2026-12-27T10:00:00Z', endedAt = '2026-12-27T12:00:00Z'

test('the run list shows cost and date, tags live runs and skips runs that have not started', () => {
  const runs = [
    { id: '003-waiting' },
    { id: '002-river-<ride>', startedAt, tokens, model: 'GPT-6' },
    { id: '001-early', startedAt, endedAt, tokens, model: 'claude-opus-5-6' },
  ]
  const [live, past, ...rest] = runList(runs).split('</li>').filter(Boolean)
  assert.equal(rest.length, 0)
  assert.match(live, /river-&#60;ride&#62;[\s\S]+live-tag[\s\S]+started [\s\S]+\$96\.00[\s\S]+3M tokens/)
  assert.match(past, /early[\s\S]+datetime="2026-12-27T12:00:00Z"[\s\S]+\$56\.00/)
  assert.doesNotMatch(past, /live-tag/)
})

test('a run without a known price shows tokens without dollars', () => {
  assert.equal(estimateCost(tokens, 'mystery-1'), null)
  assert.equal(estimateCost(tokens, undefined), null)
  const html = runList([{ id: '001-x', startedAt, endedAt, tokens, model: 'mystery-1' }])
  assert.match(html, /3M tokens/)
  assert.doesNotMatch(html, /run-dollars/)
})

test('dates read relative to now', () => {
  const at = '2026-12-27T12:00:00Z'
  const after = ms => ago(at, Date.parse(at) + ms)
  assert.equal(after(5e3), 'just now')
  assert.equal(after(6e4), '1 minute ago')
  assert.equal(after(3 * 36e5), '3 hours ago')
  assert.equal(after(864e5), 'yesterday')
  assert.equal(after(9 * 864e5), 'last week')
})
