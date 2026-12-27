import assert from 'node:assert/strict'
import { test } from 'node:test'
import { segmentFrames, route, segments } from '../performance/route.mjs'
import { calmRounds } from '../performance/capacity.mjs'
import { assess, assessTravel, bySegment, summarize, targets, visibilityIssue } from '../performance/score.mjs'
import { farPlane } from '../scene/globe.js'

const poses = route(['river', 'climb'])
const steady = { interval: 16.7, gpu: 2, submit: 1, calls: 100, triangles: 1e6, far: 1e6, memory: 1e6, missing: 0 }
const frames = poses.map(() => ({ ...steady }))
const result = changes => ({ compact: true, gpu: 'ANGLE (Apple, Apple GPU)', summary: summarize(frames), ...changes })

test('every journey is finite, and a focus journey adds to the standard ones', () => {
  assert.equal(route().length, Object.keys(segments).length * segmentFrames)
  const extra = route(['river'], [{ from: [0, 5, 0, 0, 0], to: [10, 5, 0, 1, 0], night: true }])
  assert.equal(extra.length, segmentFrames * 2)
  assert.equal(extra.at(-1).x, 10)
  assert.throws(() => route(['river'], [{ from: [0], to: [1] }]))
})

test('one long stall shows in its own journey and fails the run', () => {
  const stalled = frames.map((f, i) => i === segmentFrames + 5 ? { ...f, interval: 90 } : f), legs = bySegment(stalled, poses)
  assert.equal(legs.river.frameTimeMax, 16.7)
  assert.equal(legs.climb.frameTimeMax, 90)
  assert.ok(assess('compact', result({ summary: summarize(stalled) })).some(issue => issue.startsWith('frameTimeMax')))
})

test('software rendering, the wrong profile and heavy openings fail', () => {
  assert.deepEqual(assess('compact', result()), [])
  assert.ok(assess('compact', result({ gpu: 'SwiftShader' })).length)
  assert.ok(assess('desktop', result()).length)
  assert.ok(assess('compact', result({ loads: { startupBytes: targets.compact.startupBytes + 1, coldLoadMs: 1 } })).some(issue => issue.startsWith('startupBytes')))
})

test('cutting the visible distance to save time is caught', () => {
  const seen = poses.map(({ y }) => ({ ...steady, far: farPlane(y) }))
  assert.equal(visibilityIssue(seen, poses), null)
  seen[segmentFrames + 40].far *= .9
  assert.match(visibilityIssue(seen, poses), /climb frame 220/)
})

test('a view that costs too much to draw fails by name', () => {
  const costs = { river: { fastest: 1, calm: true }, 'roofs night': { fastest: targets.compact.frameCost + 1, calm: true } }
  assert.deepEqual(assess('compact', result({ costs })), ['roofs night costs 6.0 ms over 5'])
  costs['roofs night'].calm = false
  assert.match(assess('compact', result({ costs }))[0], /could not be judged/)
})

test('travel fails when a return visit is slow, a frame stalls or memory keeps growing', () => {
  const lap = (clear, changes) => ({ arrivals: [{ clear, gap: 20 }, { clear, gap: 20 }], flight: { gap: 20, tiles: 1e8 }, heap: 1e8, ...changes })
  assert.deepEqual(assessTravel([lap(2), lap(.1), lap(.1)]), [])
  assert.equal(assessTravel([lap(2), lap(1), lap(.1)]).length, 2)
  assert.match(assessTravel([lap(2), lap(.1), lap(.1, { heap: 2e8 })])[0], /heap kept growing/)
  assert.match(assessTravel([lap(2), lap(.1), lap(.1, { flight: { gap: 90, tiles: 1e8 } })])[0], /longest gap 90/)
  assert.match(assessTravel([lap(undefined)])[0], /Infinity/)
})

test('samples taken while another program is busy are repeated, and a busy computer is reported', async () => {
  const readings = [9, 20, 9, 9, 9], quiet = calmRounds()
  const steady = await quiet.take(3, async i => [{ ms: i, yardstick: readings[i] }])
  assert.deepEqual([steady.calm, steady.rounds.map(([s]) => s.ms)], [true, [0, 2, 3]])
  const busy = await quiet.take(3, async () => [{ ms: 30, yardstick: 20 }])
  assert.deepEqual([busy.calm, busy.rounds.length], [false, 9])
})
