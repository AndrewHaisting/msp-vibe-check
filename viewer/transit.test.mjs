import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze } from '../performance/motion.mjs'
import { haze } from '../scene/environment/haze.js'
import { farPlane } from '../scene/navigation.js'
import { transitRoute } from '../performance/transit-route.mjs'
import { tylerFloor } from '../scene/places/tyler/ground.js'

test('cross the city continuously at flight speed and land above the actual sidewalk', () => {
  const route = transitRoute()
  const heights = {}
  const speeds = []
  for (const [i, pose] of route.entries()) {
    heights[pose.name] = pose.y
    if (!i) continue
    const prev = route[i - 1]
    const speed = Math.hypot(pose.x - prev.x, pose.z - prev.z) * 60
    assert.ok(speed <= 110 && Math.abs(pose.y - prev.y) < 4)
    if (pose.name.endsWith('flight')) speeds.push(speed)
  }
  assert.ok(speeds.length > 2200 && Math.min(...speeds) > 109.9)
  const block = route.find(p => p.name === 'street')
  const ground = tylerFloor(block.x, block.z)
  for (const [name, y] of [['block 400', 400], ['block 150', 150], ['block 40', 40], ['sidewalk', 1.65]])
    assert.ok(Math.abs(heights[name] - ground - y) < 1e-7)
  assert.equal(route[0].night, false)
  assert.equal(route.at(-1).night, true)
  for (const key of ['x', 'y', 'z', 'yaw', 'pitch']) assert.equal(route[0][key], route.at(-1)[key])
})

test('distinguish camera arrival, pending detail, frame stalls and a missing district', () => {
  const poses = transitRoute()
  const frames = poses.map(({ night, y, districts }, i) => ({
    density: haze(y, night), far: farPlane(y), calls: 20, triangles: 20000, interval: 16.7, submit: 2,
    geometries: 5, programs: 1, textures: 1, districts, pending: i < 30, elapsed: (i + 1) * 16,
  }))
  const report = () => analyze({ frames, fences: [{ delay: 1 }, { delay: 2 }] }, poses)
  assert.deepEqual(report().issues, [])
  assert.equal(report().gpuPoll.max, 2)
  assert.equal(report().results[0].settledMs, 496)
  frames[30].interval = 80
  frames.at(-1).districts = {}
  frames[1200].skipped = 1
  const problems = report().issues.join(' ')
  for (const failure of ['frameTimeMax', 'expected tyler released', 'page budget']) assert.ok(problems.includes(failure))
})
