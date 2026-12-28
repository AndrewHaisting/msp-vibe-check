import assert from 'node:assert/strict'
import test from 'node:test'
import { compactionMarker, spotlight, withCompactions } from './journal.js'
import { ago, estimateCost, runCounts, runList, runSummary } from './ui.js'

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

const liveRun = {
  id: '002-ride', startedAt, commits: [], research: [], tokens,
  now: { title: 'Light the <bridge>', startedAt: endedAt },
  frames: [{ file: 'a.png' }, { file: 'b.png' }],
  decisions: [
    { id: 'old', title: 'Older work', timestamp: startedAt, result: 'Old' },
    { id: 'new', title: 'Newest work', timestamp: endedAt, outcome: 'kept', result: ['Matches ', { text: 'the map', cite: 'x' }],
      frames: [{ file: 'a.png', role: 'before' }, { file: 'b.png', role: 'after' }] },
  ],
}

test('a live run highlights its current task and the entry it finished last', () => {
  const html = spotlight(liveRun)
  assert.match(html, /Working on[\s\S]+Light the &#60;bridge&#62;[\s\S]+Just finished[\s\S]+Newest work[\s\S]+Matches the map/)
  assert.match(html, /b\.png/)
  assert.doesNotMatch(html, /a\.png|Older work/)
})

test('a live run between tasks or with nothing finished still explains itself', () => {
  const html = spotlight({ ...liveRun, now: undefined, decisions: [] })
  assert.match(html, /Choosing what to do next/)
  assert.doesNotMatch(html, /Just finished/)
})

const visibleText = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
const summaryText = (...args) => visibleText(runSummary(...args))

test('the run header shows cost over tokens, duration and counts', () => {
  const live = { ...liveRun, model: 'gpt-6' }
  assert.equal(summaryText(live, Date.parse(startedAt) + 90 * 6e4), 'duration 1h 30m 3M tokens $96.00')
  assert.match(summaryText({ ...live, endedAt }), /duration 2h 0m/)
  assert.match(summaryText({ ...live, model: 'mystery-1' }), /tokens 3M$/)
  assert.equal(summaryText({ ...live, tokens: null, startedAt: undefined }), 'duration — cost —')
  assert.equal(visibleText(runCounts({ ...live, commits: [{}] })), '2 decisions 0 studies 1 commit')
})

test('the run header counts compactions only when they were recorded', () => {
  const summary = compactions => summaryText({ ...liveRun, model: 'gpt-6', endedAt, compactions })
  assert.match(summary([startedAt, endedAt]), /^duration 2h 0m compactions 2 3M tokens/)
  assert.match(summary([startedAt]), /compaction 1 /)
  assert.match(summary([]), /compactions 0 /)
  assert.doesNotMatch(summary(null), /compaction/)
})

test('compactions sit between the entries finished before and after them', () => {
  const entries = [
    { kind: 'frame', id: 'latest', at: Date.parse('2026-12-27T12:00:00Z') },
    { kind: 'decision', id: 'middle', at: '2026-12-27T05:00:00-06:00' },
    { kind: 'commit', id: 'first', at: '2026-12-27T10:00:00Z' },
  ]
  const rows = withCompactions(entries, ['2026-12-27T10:30:00Z', '2026-12-27T11:30:00Z'])
  assert.deepEqual(rows.map(row => row.id ?? row.number), ['latest', 2, 'middle', 1, 'first'])
  assert.match(visibleText(compactionMarker(rows[1])), /^Context compaction 2/)
  assert.deepEqual(withCompactions(entries, null), entries)
})
