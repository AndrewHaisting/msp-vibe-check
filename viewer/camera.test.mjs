import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { camera as river, nearPlane } from '../scene/navigation.js'
import { createCamera } from './camera.js'
import { createFlight } from './flight.js'

test('the opening frames the riverside promenade on wide screens and tall phones', () => {
  const view = createCamera({ camera: river, metersPerUnit: 1 })
  const reference = new PerspectiveCamera()
  for (const [aspect, bearing, elevation, angle] of [
    [16 / 9, 1.30899694, -0.06981317, 57],
    [4 / 3, 1.31352187, -0.07175242, 58.481481],
    [1, 1.33954020, -0.08290314, 67],
    [9 / 16, 1.36939743, -0.09569910, 76.775391],
    [390 / 844, 1.37008346, -0.09599311, 77],
  ]) {
    const { yaw, pitch, fov } = view.resize(aspect)
    view.look(yaw, pitch, fov)
    reference.rotation.set(elevation, -bearing, 0, 'YXZ')
    assert.ok(1 - Math.abs(reference.quaternion.dot(view.camera.quaternion)) < 1e-12)
    assert.ok(Math.abs(view.camera.fov - angle) < 1e-6)
    assert.deepEqual(view.camera.position.toArray(), [61, 4.22, 158.25])
  }
})

test('depth precision over water gives way to a short near plane beside the railing', () => {
  assert.equal(nearPlane(river.position), 0.085)
  assert.equal(nearPlane(new Vector3(13.2, 1.85, 141)), 0.64)
  assert.equal(nearPlane(new Vector3(46.9, 1.55, 131)), 0.64)
  assert.equal(nearPlane(new Vector3(42.23, 14.4, 46.3)), 0.18)
  const middle = nearPlane(new Vector3(47, 8, 75))
  assert.ok(middle > 0.18 && middle < 0.64)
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
