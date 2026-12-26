import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { grade, origin, outer, skew } from '../scene/alignment.js'
import { constrain } from '../scene/navigation.js'
import { pointAt, station, length, level } from '../scene/river/course.js'
import { createFlight } from './flight.js'

test('flight follows the lens, normalizes diagonals and respects precision speed', () => {
  const camera = new PerspectiveCamera()
  camera.position.set(0, 10, 80)
  camera.rotation.x = Math.PI / 4
  const start = camera.position.clone()
  const keys = new Set(['w', 'a'])
  const { fly } = createFlight(camera, constrain)
  fly(keys, 1)
  assert.ok(Math.abs(camera.position.distanceTo(start) - 0.96) < 1e-8)
  assert.ok(camera.position.y > 10 && camera.position.z < 80 && camera.position.x < 0)
  start.copy(camera.position)
  keys.add('z')
  fly(keys, 0.05)
  assert.ok(Math.abs(camera.position.distanceTo(start) - 0.1) < 1e-8)
})

test('sustained movement can climb past 100 m and stops on both sides of the deck', () => {
  const camera = new PerspectiveCamera()
  const { fly } = createFlight(camera, constrain)
  const p = camera.position
  function hold(key) {
    const keys = new Set([key])
    for (let i = 0; i < 800; i++) fly(keys, 0.08)
  }
  p.set(13.2, 1.85, 141)
  hold('w')
  hold('a')
  assert.ok(Math.abs(p.x - (13.2 - 768)) < 1e-8)
  assert.ok(Math.abs(p.z - (141 - 768)) < 1e-8)
  hold('e')
  hold('s')
  hold('d')
  assert.ok(p.y > 768 && p.y < 772)
  assert.ok(Math.abs(p.x - 13.2) < 1e-8 && Math.abs(p.z - 141) < 1e-8)
  hold('q')
  hold('q')
  assert.equal(p.y, level(p.x, p.z) + 1)
  p.set(46.9, 1.55, 131)
  hold('e')
  assert.ok(Math.abs(p.y - 8.9231) < 0.001)
  p.set(42.23, 14.4, 46.3)
  hold('q')
  assert.ok(Math.abs(p.y - 14.381) < 0.001)
  assert.equal(p.z, 46.3)
  hold('w')
  assert.ok(p.z < 0)
  p.set(30, 12, 50)
  hold('d')
  assert.ok(p.x < 39)
  p.set(88, 12, 100)
  hold('a')
  assert.ok(p.x > 83)
})

test('sprinting along the bridge stays clear of the curved deck from either side', () => {
  const camera = new PerspectiveCamera()
  const { fly } = createFlight(camera, constrain)
  const p = camera.position
  for (const above of [true, false]) {
    p.set(47, above ? 15 : 8, 144)
    camera.userData.input = { sprint: true, rise: above ? -1 : 1 }
    const keys = new Set(['w'])
    for (let i = 0; i < 60; i++) {
      fly(keys, 0.08)
      const station = (p.x - origin) * Math.sin(skew) + p.z * Math.cos(skew)
      const clearance = p.y - grade(station)
      assert.ok(above ? clearance >= 1.739 : clearance <= -3.399)
    }
    assert.ok(Math.abs(p.z) < 1e-6)
  }
})

test('a long diagonal move slides along each skewed girder without jumping to the deck', () => {
  const camera = new PerspectiveCamera()
  const { travel } = createFlight(camera, constrain)
  for (const side of [-1, 1]) {
    const p = camera.position.set(side < 0 ? 32 : 88, 12, 142)
    travel(80, -70 * side)
    assert.ok(Math.abs(p.z - 62) < 1e-8)
    const lateral = (p.x - origin) * Math.cos(skew) - p.z * Math.sin(skew)
    assert.ok(Math.abs(lateral - side * (outer + 0.9)) < 1e-8)
    assert.equal(p.y, 12)
  }
})

test('Shift descends, the stick is analog, and sprint needs forward input', () => {
  const camera = new PerspectiveCamera()
  const { fly } = createFlight(camera, constrain)
  camera.position.set(0, 50, 90)
  for (let i = 0; i < 60; i++) fly(new Set(['shift']), 1 / 60)
  assert.ok(Math.abs(camera.position.y - 38) < 1e-8)
  camera.position.set(0, 50, 90)
  camera.userData.input = { forward: 0.5, right: 0, rise: 0, sprint: false }
  fly(new Set(), 0.05)
  assert.ok(Math.abs(camera.position.z - (90 - 0.3)) < 1e-8)
  camera.userData.input = { forward: 1, right: 0, rise: -1, sprint: true }
  camera.position.set(0, 50, 90)
  fly(new Set(), 0.05)
  assert.ok(Math.abs(camera.position.z - (90 - 1.5)) < 1e-8)
  assert.ok(Math.abs(camera.position.y - 49.4) < 1e-8)
  camera.userData.input = { forward: -1, right: 0, rise: 0, sprint: true }
  camera.position.set(0, 50, 90)
  fly(new Set(), 0.05)
  assert.ok(Math.abs(camera.position.z - 90.6) < 1e-8)
})

test('long touch swipes follow the camera and stop below the deck', () => {
  const camera = new PerspectiveCamera()
  camera.position.set(47, 2, 131)
  camera.rotation.x = Math.PI / 3
  const { travel } = createFlight(camera, constrain)
  travel(23, 0)
  assert.ok(Math.abs(camera.position.y - 9.0765) < 0.001)
  assert.ok(camera.position.z < 120)
})

test('Space climbs straight up in the open and respects the bridge underside while looking down', () => {
  const camera = new PerspectiveCamera()
  camera.rotation.x = -1.2
  const keys = new Set([' '])
  const { fly } = createFlight(camera, constrain)
  for (const [x, ceiling] of [
    [0, 2 + 120 * 12 * 0.08],
    [47, 9.3118],
  ]) {
    camera.position.set(x, 2, 90)
    for (let i = 0; i < 120; i++) fly(keys, 0.08)
    assert.equal(camera.position.x, x)
    assert.equal(camera.position.z, 90)
    assert.ok(Math.abs(camera.position.y - ceiling) < 0.001)
  }
})

test('holding Space climbs 12 metres in one second', () => {
  const camera = new PerspectiveCamera()
  camera.position.set(0, 2, 90)
  const keys = new Set([' '])
  const { fly } = createFlight(camera, constrain)
  for (let i = 0; i < 60; i++) fly(keys, 1 / 60)
  assert.ok(Math.abs(camera.position.y - 14) < 1e-8)
})

test('keyboard and touch follow the supplied world even outside the river study', () => {
  const camera = new PerspectiveCamera()
  camera.position.set(200, 10, 200)
  const { fly, travel } = createFlight(camera, (position, previous) => {
    assert.ok(position.distanceTo(previous) <= 0.960001)
    position.x = Math.min(position.x, 200.5)
    position.z = Math.max(position.z, 95)
  })
  fly(new Set(['d']), 0.08)
  assert.deepEqual(camera.position.toArray(), [200.5, 10, 200])
  travel(140, 0)
  assert.deepEqual(camera.position.toArray(), [200.5, 10, 95])
  camera.position.set(60, 10, 100)
  travel(1, 0)
  assert.deepEqual(camera.position.toArray(), [60, 10, 99])
})

test('the river course is continuous across all pools and maps back to its stations', () => {
  const p = pointAt(0)
  assert.ok(length > 16000 && length < 17500)
  assert.ok(p.y > 1)
  assert.ok(pointAt(length).y < -30)
  for (let s = 0; s < length; s += 5) {
    pointAt(s, p)
    assert.ok(Math.abs(station(p.x, p.z) - s) < 0.3)
  }
})

test('fast free flight still uses swept steps, and precision takes priority', () => {
  const camera = new PerspectiveCamera()
  const { fly } = createFlight(camera, (p, prev) => assert.ok(p.distanceTo(prev) <= 0.96))
  fly(new Set(['f', 'w']), 0.05)
  assert.ok(Math.abs(camera.position.z + 5.5) < 1e-6)
  fly(new Set(['f', 'w', 'z']), 0.05)
  assert.ok(Math.abs(camera.position.z + 5.6) < 1e-6)
})

test('distance steps stay steady across junctions of long and short spline spans', () => {
  const p = pointAt(0)
  const q = p.clone()
  for (let s = 0; s < length - 3; s += 0.25) {
    pointAt(s, p)
    pointAt(s + 16 / 60, q)
    const speed = 60 * Math.hypot(p.x - q.x, p.z - q.z)
    assert.ok(Math.abs(speed - 16) < 0.1)
  }
})

test('the island end of Hennepin has solid shafts and two open arches', () => {
  for (const x of [39, 60.73, 82.46, 50, 71.5]) {
    const p = new Vector3(x, 4, -16.5)
    const old = p.clone()
    for (let i = 0; i < 10; i++) {
      old.copy(p)
      p.z -= 0.9
      constrain(p, old)
    }
    if (x === 50 || x === 71.5) assert.ok(p.z < -25)
    else assert.ok(p.z > -18)
  }
})
