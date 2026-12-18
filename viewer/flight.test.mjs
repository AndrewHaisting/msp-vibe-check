import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { constrain } from '../scene/navigation.js'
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

test('sustained movement stops at the scene limits and both sides of the deck', () => {
  const camera = new PerspectiveCamera()
  const { fly } = createFlight(camera, constrain)
  const p = camera.position
  function hold(key) {
    const keys = new Set([key])
    for (let i = 0; i < 800; i++) fly(keys, 0.08)
  }
  p.set(4, 2.8, 139)
  hold('w')
  hold('a')
  assert.equal(p.x, -16)
  assert.equal(p.z, 53)
  hold('e')
  hold('s')
  hold('d')
  assert.equal(p.y, 100)
  assert.equal(p.z, 144)
  assert.equal(p.x, 88)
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
  assert.equal(camera.position.y, 8)
  assert.ok(camera.position.z < 120)
})

test('Space climbs straight up to the ceiling or bridge underside, even while looking down', () => {
  const camera = new PerspectiveCamera()
  camera.rotation.x = -1.2
  const keys = new Set([' '])
  const { fly } = createFlight(camera, constrain)
  for (const [x, ceiling] of [[0, 100], [47, 8]]) {
    camera.position.set(x, 2, 90)
    for (let i = 0; i < 120; i++) fly(keys, 0.08)
    assert.deepEqual(camera.position.toArray(), [x, ceiling, 90])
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
