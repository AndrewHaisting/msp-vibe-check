import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { fly, travel } from './flight.js'

test('flight follows the lens, normalizes diagonals and respects precision speed', () => {
  const camera = new PerspectiveCamera()
  camera.position.set(0, 10, 80)
  camera.rotation.x = Math.PI / 4
  const start = camera.position.clone()
  const keys = new Set(['w', 'a'])
  const velocity = new Vector3()
  fly(camera, keys, 1, velocity)
  assert.ok(Math.abs(camera.position.distanceTo(start) - 0.96) < 1e-8)
  assert.ok(camera.position.y > 10 && camera.position.z < 80 && camera.position.x < 0)
  start.copy(camera.position)
  keys.add('z')
  fly(camera, keys, 0.05, velocity)
  assert.ok(Math.abs(camera.position.distanceTo(start) - 0.1) < 1e-8)
})

test('sustained movement stops at the scene limits and both sides of the deck', () => {
  const camera = new PerspectiveCamera()
  const velocity = new Vector3()
  const p = camera.position
  function hold(key) {
    const keys = new Set([key])
    for (let i = 0; i < 800; i++) fly(camera, keys, 0.08, velocity)
  }
  p.set(13.2, 1.85, 141)
  hold('w')
  hold('a')
  assert.ok(p.x < -238 && p.x > -240)
  assert.equal(p.z, 53)
  hold('e')
  hold('s')
  hold('d')
  assert.equal(p.y, 100)
  assert.equal(p.z, 84)
  assert.ok(p.x > 409 && p.x < 410)
  hold('q')
  assert.equal(p.y, 1)
  p.set(46.9, 1.55, 131)
  hold('e')
  assert.equal(p.y, 8)
  p.set(42.23, 14.4, 46.3)
  hold('q')
  assert.equal(p.y, 13.8)
  p.set(30, 12, 50)
  hold('d')
  assert.ok(p.x < 39)
})

test('Shift descends, the stick is analog, and sprint needs forward input', () => {
  const camera = new PerspectiveCamera()
  const velocity = new Vector3()
  camera.position.set(0, 50, 90)
  for (let i = 0; i < 60; i++) fly(camera, new Set(['shift']), 1 / 60, velocity)
  assert.ok(Math.abs(camera.position.y - 38) < 1e-8)
  camera.position.set(0, 50, 90)
  camera.userData.input = { forward: 0.5, right: 0, rise: 0, sprint: false }
  fly(camera, new Set(), 0.05, velocity)
  assert.ok(Math.abs(camera.position.z - (90 - 0.3)) < 1e-8)
  camera.userData.input = { forward: 1, right: 0, rise: -1, sprint: true }
  camera.position.set(0, 50, 90)
  fly(camera, new Set(), 0.05, velocity)
  assert.ok(Math.abs(camera.position.z - (90 - 1.5)) < 1e-8)
  assert.ok(Math.abs(camera.position.y - 49.4) < 1e-8)
  camera.userData.input = { forward: -1, right: 0, rise: 0, sprint: true }
  camera.position.set(0, 50, 90)
  fly(camera, new Set(), 0.05, velocity)
  assert.ok(Math.abs(camera.position.z - 90.6) < 1e-8)
})

test('both crossings bound the camera across the channel at any altitude', () => {
  const camera = new PerspectiveCamera()
  const p = camera.position
  const velocity = new Vector3()
  for (const y of [2, 100]) {
    for (const z of [55, 80, 140]) {
      p.set(0, y, z)
      travel(camera, velocity, 0, -600)
      assert.ok(Math.abs(p.x + 245.5 + Math.tan(0.207) * (z - 42) - 9) < 1e-6)
      assert.equal(p.z, z)
      travel(camera, velocity, 0, 900)
      assert.ok(p.x >= 409 && p.x < 410)
      assert.equal(p.z, Math.min(z, 84))
      assert.equal(p.y, y)
    }
  }
})

test('long touch swipes follow the camera and stop below the deck', () => {
  const camera = new PerspectiveCamera()
  camera.position.set(47, 2, 131)
  camera.rotation.x = Math.PI / 3
  travel(camera, new Vector3(), 23, 0)
  assert.equal(camera.position.y, 8)
  assert.ok(camera.position.z < 120)
})

test('Space climbs straight up to the ceiling or bridge underside, even while looking down', () => {
  const camera = new PerspectiveCamera()
  camera.rotation.x = -1.2
  const keys = new Set([' '])
  const velocity = new Vector3()
  for (const [x, ceiling] of [[0, 100], [47, 8]]) {
    camera.position.set(x, 2, 90)
    for (let i = 0; i < 120; i++) fly(camera, keys, 0.08, velocity)
    assert.deepEqual(camera.position.toArray(), [x, ceiling, 90])
  }
})

test('holding Space climbs 12 metres in one second', () => {
  const camera = new PerspectiveCamera()
  camera.position.set(0, 2, 90)
  const keys = new Set([' '])
  const velocity = new Vector3()
  for (let i = 0; i < 60; i++) fly(camera, keys, 1 / 60, velocity)
  assert.ok(Math.abs(camera.position.y - 14) < 1e-8)
})
