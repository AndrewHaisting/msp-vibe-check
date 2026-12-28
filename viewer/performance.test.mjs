import test from 'node:test'
import assert from 'node:assert/strict'
import { buildScene } from '../scene/build.mjs'
import { haze } from '../scene/environment/haze.js'
import { farPlane } from '../scene/navigation.js'
import { route } from '../performance/route.mjs'
import { analyze, replayIssues } from '../performance/motion.mjs'
import { inputIssues, motionIssues } from '../performance/targets.mjs'
import { assess, compare, needsReplay, summarize, timingIssue, visibilityIssue } from '../performance/score.mjs'

test('renderer access stays out of production', async () => {
  assert.ok(!(await buildScene()).includes('riverBench'))
  assert.ok((await buildScene({ journal: true })).includes('riverBench'))
})

test('the same route runs on each tier and focus adds coverage', () => {
  const poses = route()
  assert.equal(poses.length, 1080)
  assert.deepEqual(route(), poses)
  const extra = [{ from: [0, 1, 2, 3, 4], to: [1, 2, 3, 4, 5], night: true }]
  assert.deepEqual(route(extra).slice(0, 1080), poses)
  assert.equal(route(extra).at(-1).x, 1)
  assert.throws(() => route([{ ...extra[0], night: 'yes' }]))
})

const sizes = { raw: 7000000, gzip: 3000000 }
const loads = [{ ms: 6000, transfers: [{ path: '/', bytes: sizes.gzip }] }]

function sample() {
  const poses = route()
  const frames = poses.map(() => ({
    interval: 16.7, submit: 3, calls: 200, triangles: 1000, textures: 10, programs: 5, geometries: 12,
  }))
  const summary = summarize(frames, poses, loads, sizes)
  const compact = { frames, summary, gpu: 'Apple M1 Max', width: 560, height: 1113, compact: true }
  return { poses, results: { compact } }
}

test('slowest frame counters stay paired even when peaks differ', () => {
  const { poses, results: { compact: { frames } } } = sample()
  frames[3].calls = 300
  frames[12].interval = 50
  frames[12].triangles = 500
  const summary = summarize(frames, poses, loads, sizes)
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
  const metrics = { ...compact.summary, startupBytes: 3250001, coldLoadMs: 6501 }
  assert.equal(assess('compact', bad, metrics).length, 4)
})

test('growth warns within budget and an incompatible baseline skips comparison', () => {
  const base = sample()
  const next = sample()
  const data = next.results.compact
  for (const frame of data.frames) frame.submit = 6
  assert.deepEqual(compare(base, next), [])
  data.frames[220].calls = 240
  data.frames[220].textures = 12
  data.summary = summarize(data.frames, next.poses, loads, sizes)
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
  assert.match(timingIssue(frames, retry), /P99/)
})

test('full speed flight reverses in half a second and returns at night', () => {
  const poses = route()
  const [start, end, back, home] = [540, 719, 899, 1079].map(i => poses[i])
  assert.ok(Math.abs(Math.hypot(end.x - start.x, end.z - start.z) * 60 / 179 - 110) < 1)
  assert.ok(poses[795].yaw - poses[765].yaw > 3.1)
  assert.equal(back.yaw, end.yaw + Math.PI)
  assert.deepEqual([home.x, home.z, home.night], [start.x, start.z, true])
})

test('extra haze and shorter clipping fail independently of timing', () => {
  const poses = route()
  const frames = poses.map(({ y, night }) => ({ density: haze(y, night), far: farPlane(y) }))
  assert.equal(visibilityIssue(frames, poses), null)
  frames[540].density *= 1.01
  assert.match(visibilityIssue(frames, poses), /flight frame 540/)
  frames[540].density = 0
  frames[900].far -= 1
  assert.match(visibilityIssue(frames, poses), /return frame 900/)
})

test('startup budget includes separate requests and keeps the larger transfer on retry', () => {
  const { poses, results: { compact } } = sample()
  const asset = { path: '/detail', bytes: 250001 }
  const first = { ms: 10500, transfers: [...loads[0].transfers, asset, asset] }
  const metrics = summarize(compact.frames, poses, [first, ...loads], sizes)
  assert.equal(metrics.coldLoadMs, 6000)
  assert.equal(metrics.startupBytes, 3500002)
  assert.deepEqual(assess('compact', compact, metrics), ['startupBytes 3500002 exceeds 3250000'])
  assert.throws(() => summarize(compact.frames, poses, [{ transfers: [asset] }], sizes), /startup HTML/)
})

test('Tyler Street checks arrival, departure and reentry at focus endpoints', async () => {
  const { default: focus } = await import('../performance/tyler-street.json', { with: { type: 'json' } })
  const poses = route(focus)
  const frames = poses.map(({ y, night, districts }) => ({ density: haze(y, night), far: farPlane(y), districts: { ...districts } }))
  const mounts = poses.flatMap(p => p.districts?.tyler ?? [])
  assert.deepEqual(mounts.filter((mounted, i) => mounted !== mounts[i - 1]), [true, false, true])
  assert.equal(visibilityIssue(frames, poses), null)
  const away = frames.find(f => f.districts.tyler === false)
  away.districts.tyler = true
  assert.match(visibilityIssue(frames, poses), /expected tyler released/)
  away.districts.tyler = false
  frames.at(-1).districts = { other: true }
  assert.match(visibilityIssue(frames, poses), /expected tyler loaded/)
})

test('counts identify growth while CPU time and missed frames bound motion', () => {
  const { results: { compact } } = sample()
  const rich = { ...compact.summary, peakTriangles: 38000000, peakCalls: 1234 }
  assert.deepEqual(assess('compact', compact, rich), [])
  assert.deepEqual(motionIssues(rich, 1080), [])
  for (const [key, value] of Object.entries({ frameTimeP99: 18, frameTimeMax: 51, lateFrames: 3, submitP95: 6.1 })) {
    assert.match(motionIssues({ ...rich, [key]: value }, 1080)[0], new RegExp(key))
  }
  const { frames } = compact
  const copy = structuredClone(frames)
  for (const i of [4, 185, 606]) {
    frames[i].interval = 33
    copy[i + 26].interval = 33
  }
  assert.match(timingIssue(frames, copy), /lateFrames/)
})

test('the input probe caps app work and reports touch delivery separately', () => {
  const data = { ready: 4000, results: [{ phase: 'first', render: { p95: 8, max: 25 }, next: { p95: 66 } }] }
  assert.deepEqual(inputIssues('compact', data), [])
  assert.match(inputIssues('desktop', data)[0], /callbackP95/)
  data.ready++
  data.results[0].render.max = 60
  assert.equal(inputIssues('compact', data).length, 2)
})

test('smooth callbacks still fail a repeated GPU backlog', () => {
  const { poses, results: { compact: { frames } } } = sample()
  for (const [i, { y, night, districts }] of poses.entries())
    Object.assign(frames[i], { density: haze(y, night), far: farPlane(y), districts: { ...districts } })
  function run(delay) {
    const fences = Array.from({ length: 108 }, () => ({ delay }))
    return { frames, ...analyze({ frames, fences }, poses) }
  }
  const timely = run(3), late = run(4)
  assert.deepEqual(timely.issues, [])
  assert.match(late.issues[0], /GPU completion/)
  assert.deepEqual(replayIssues(late, timely, poses), [])
  assert.deepEqual(replayIssues(late, late, poses), ['slow GPU completion twice'])
})
