import test from 'node:test'
import assert from 'node:assert/strict'
import { buildScene } from '../scene/build.mjs'
import { route } from '../performance/route.mjs'
import { assess, compare, needsReplay, summarize, timingIssue } from '../performance/score.mjs'

test('renderer access stays out of production', async () => {
  assert.ok(!(await buildScene()).includes('riverBench'))
  assert.ok((await buildScene({ journal: true })).includes('riverBench'))
})

test('the same route runs on each tier and focus adds coverage', () => {
  const poses = route()
  assert.equal(poses.length, 540)
  assert.deepEqual(route(), poses)
  const extra = [{ from: [0, 1, 2, 3, 4], to: [1, 2, 3, 4, 5], night: true }]
  assert.deepEqual(route(extra).slice(0, 540), poses)
  assert.equal(route(extra).at(-1).x, 1)
  assert.throws(() => route([{ ...extra[0], night: 'yes' }]))
})

function sample() {
  const poses = route()
  const frames = poses.map(() => ({
    interval: 16.7, submit: 3, calls: 200, triangles: 1000, textures: 10, programs: 5, geometries: 12,
  }))
  const summary = summarize(frames, poses, 8000, { raw: 7000000, gzip: 4500000 })
  const compact = { frames, summary, gpu: 'Apple M1 Max', width: 560, height: 1113, compact: true }
  return { poses, results: { compact } }
}

test('slowest frame counters stay paired even when peaks differ', () => {
  const { poses, results: { compact: { frames } } } = sample()
  frames[3].calls = 300
  frames[12].interval = 50
  frames[12].triangles = 500
  const summary = summarize(frames, poses, 8000, {})
  assert.equal(summary.worstDrawCalls, 200)
  assert.equal(summary.worstTriangles, 500)
  assert.equal(summary.peakCalls, 300)
  assert.equal(summary.lateFrames, 1)
  assert.equal(summary.frameTimeP99, 16.7)
  assert.throws(() => summarize([], poses, 0, {}))
})

test('reject software, quality cuts and absolute budget failures', () => {
  const { results: { compact } } = sample()
  assert.deepEqual(assess('compact', compact, compact.summary), [])
  const bad = { ...compact, gpu: 'ANGLE SwiftShader', width: 400 }
  const metrics = { ...compact.summary, peakTriangles: 2350001, peakCalls: 451, coldLoadMs: 10001 }
  assert.equal(assess('compact', bad, metrics).length, 5)
})

test('growth warns within budget and an incompatible baseline skips comparison', () => {
  const base = sample()
  const next = sample()
  const data = next.results.compact
  for (const frame of data.frames) frame.submit = 6
  assert.deepEqual(compare(base, next), [])
  data.frames[220].calls = 240
  data.frames[220].textures = 12
  data.summary = summarize(data.frames, next.poses, 8000, { gzip: 4500000 })
  assert.deepEqual(assess('compact', data, data.summary), [])
  assert.match(compare(base, next).join(' '), /peakTextures.*walk peakCalls/)
  next.poses.pop()
  assert.match(compare(base, next)[0], /Comparison skipped/)
})

test('only repeatable stalls or sustained timing misses fail', () => {
  const frames = sample().results.compact.frames
  const retry = sample().results.compact.frames
  assert.equal(needsReplay(frames), false)
  frames[20].interval = 33
  assert.equal(needsReplay(frames), true)
  assert.equal(timingIssue(frames, retry), null)
  retry[100].interval = 33
  assert.equal(timingIssue(frames, retry), null)
  retry[21].interval = 33
  assert.match(timingIssue(frames, retry), /frame 20/)
  for (const frame of [...frames, ...retry]) frame.interval = 20
  assert.equal(needsReplay(frames), true)
  assert.match(timingIssue(frames, retry), /p99/)
})
