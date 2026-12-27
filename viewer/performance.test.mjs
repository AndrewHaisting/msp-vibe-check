import assert from 'node:assert/strict'
import { test } from 'node:test'
import { segmentFrames, route, segments } from '../performance/route.mjs'
import { assess, bySegment, summarize, targets, visibilityIssue } from '../performance/score.mjs'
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
  assert.ok(assess('compact', result({ loads: { startupBytes: targets.startupBytes + 1, coldLoadMs: 1 } })).some(issue => issue.startsWith('startupBytes')))
})

test('cutting the visible distance to save time is caught', () => {
  const seen = poses.map(({ y }) => ({ ...steady, far: farPlane(y) }))
  assert.equal(visibilityIssue(seen, poses), null)
  seen[segmentFrames + 40].far *= .9
  assert.match(visibilityIssue(seen, poses), /climb frame 220/)
})
