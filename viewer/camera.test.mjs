import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { camera as river } from '../scene/navigation.js'
import { createCamera } from './camera.js'
import { createFlight } from './flight.js'

test('the river keeps its original framing on wide and portrait screens', () => {
  const view = createCamera({ camera: river, metersPerUnit: 1 })
  const original = new PerspectiveCamera()
  for (const aspect of [16 / 9, 9 / 16]) {
    const { yaw, pitch, fov } = view.resize(aspect)
    view.look(yaw, pitch, fov)
    const portrait = Math.max(0, 1 - aspect / 1.6)
    original.rotation.set(0.057, -(0.157 + portrait * 0.046), 0, 'YXZ')
    assert.ok(1 - Math.abs(original.quaternion.dot(view.camera.quaternion)) < 1e-12)
    assert.equal(view.camera.fov, 24 * (1 + portrait * 3.45))
    assert.deepEqual(view.camera.position.toArray(), [4, 2.8, 139])
  }
})

test('a translated Z-up world in centimeters keeps physical flight and clipping distances', () => {
  const opening = {
    position: new Vector3(100, 200, 300),
    up: new Vector3(0, 0, 1),
    frame: () => ({ target: new Vector3(100, 500, 300), fov: 50 }),
  }
  const view = createCamera({ camera: opening, metersPerUnit: 0.01 })
  const { camera } = view
  const { yaw, pitch, fov } = view.resize(1)
  view.look(yaw, pitch, fov)
  assert.equal(camera.near, 8)
  assert.equal(camera.far, 170000)
  const { fly, travel } = createFlight(camera, (position, previous) => {
    assert.ok(position.distanceTo(previous) <= 96.000001)
  }, 0.01)
  for (let i = 0; i < 60; i++) fly(new Set(['w', ' ']), 1 / 60)
  assert.ok(camera.position.distanceTo(new Vector3(100, 1400, 1500)) < 1e-8)
  view.look(yaw + Math.PI / 2, pitch, fov)
  travel(24, 0)
  view.resize(2)
  assert.ok(camera.position.distanceTo(new Vector3(2500, 1400, 1500)) < 1e-8)
  assert.deepEqual(opening.position.toArray(), [100, 200, 300])
})
