import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { camera as river, nearPlane, farPlane } from '../scene/navigation.js'
import { createCamera } from './camera.js'
import { createFlight } from './flight.js'

test('the opening follows Astra’s river framing from wide screens to tall phones', () => {
  const view = createCamera({ camera: river, metersPerUnit: 1 })
  const reference = new PerspectiveCamera()
  for (const [aspect, bearing, elevation, angle] of [
    [16 / 9, 0.094, 0.052, 29.2],
    [4 / 3, 0.0732, 0.052, 29.2],
    [1, 0.058, 0.052, 31.424595],
    [9 / 16, 0.058, 0.028407407, 53.141335],
    [390 / 844, 0.058, 0.024, 62.666362],
  ]) {
    const { yaw, pitch, fov } = view.resize(aspect)
    view.look(yaw, pitch, fov)
    reference.rotation.set(elevation, -bearing, 0, 'YXZ')
    assert.ok(1 - Math.abs(reference.quaternion.dot(view.camera.quaternion)) < 1e-12)
    assert.ok(Math.abs(view.camera.fov - angle) < 1e-6)
    assert.deepEqual(view.camera.position.toArray(), [13.2, 1.85, 141])
  }
})

test('the guide keeps the sign in frame to 45 m and shows both towers from above', () => {
  const view = createCamera({ camera: river, metersPerUnit: 1 })
  function project(aspect, height) {
    view.camera.position.y = height
    const { yaw, pitch, fov } = view.resize(aspect)
    view.look(yaw, pitch, fov)
    view.camera.updateMatrixWorld()
    return (x, y, z) => {
      const point = new Vector3(x, y, z).project(view.camera)
      assert.ok(Math.max(Math.abs(point.x), Math.abs(point.y)) < 0.9,
        `outside safe area at ${height} m, aspect ${aspect}`)
      assert.ok(Math.abs(point.z) < 1)
    }
  }
  // Check the measured frame plane and the outside corners of the two
  // tower envelopes in scene/SURVEY.md, including phones and square windows.
  for (const aspect of [0.38, 390 / 844, 9 / 16, 0.8, 1, 1.08, 4 / 3, 16 / 9, 2.2]) {
    for (const h of [1.85, 5, 10, 17, 25, 35, 40, 45]) {
      const visible = project(aspect, h)
      for (const x of [-10.48, 10.48]) {
        for (const y of [17.54, 33.38])
          visible(0.36 + x * Math.cos(0.32), y, 2.78 - x * Math.sin(0.32))
      }
    }
    const visible = project(aspect, 520)
    for (const z of [-21, 169.5]) {
      for (const x of [-21.31, 21.31]) {
        for (const y of [12, 42])
          visible(60.73 + x + 0.00455 * z, y, z - 0.00455 * x)
      }
    }
  }
})

test('portrait lens changes ease into and out of the wide-angle limit', () => {
  const { height, seconds } = river.climb
  const dt = 1 / 60
  for (const aspect of [0.414, 390 / 844, 0.52]) {
    let last, speed
    for (let t = seconds(1.85) + dt; t < seconds(18e6); t += dt) {
      const { fov } = river.frame(aspect, { y: height(t) })
      assert.ok(fov <= 96)
      const size = Math.log(Math.tan(fov * Math.PI / 360))
      if (last !== undefined) {
        const rate = (size - last) / dt
        if (speed !== undefined) assert.ok(Math.abs(rate - speed) < 0.04)
        speed = rate
      }
      last = size
    }
  }
})

test('depth precision over water gives way to a short near plane beside the railing', () => {
  assert.equal(nearPlane(river.position), 0.64)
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
  assert.equal(camera.far, 1800000)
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

test('a single hold flies through orbit and reversing lands on the same ripple', () => {
  for (const rate of [20, 60, 120]) {
    const { camera } = createCamera({ camera: river, metersPerUnit: 1 })
    let checks = 0
    const { fly } = createFlight(camera, (p, previous) => {
      if (p.y <= 36 || previous.y <= 36)
        assert.ok(p.distanceTo(previous) <= 0.960001)
      checks++
    }, 1, river)
    camera.rotation.x = -Math.PI / 2
    camera.userData.input = { rise: rate === 60 ? 1 : 0 }
    const up = new Set(rate === 60 ? [] : [' '])
    for (let i = 0; i < 60 * rate; i++) fly(up, 1 / rate)
    const top = camera.position.clone()
    assert.ok(top.y > 100e6)
    assert.equal(top.x, river.position.x)
    assert.equal(top.z, river.position.z)
    assert.ok(checks < 61 * rate)
    camera.userData.input.rise = 0
    assert.equal(fly(new Set(), 1 / rate), false)
    assert.deepEqual(top, camera.position)
    const down = new Set(['shift'])
    for (let i = 0; i < 62 * rate; i++) fly(down, 1 / rate)
    assert.deepEqual(camera.position, river.position)
    fly(new Set(), 1 / rate)
    fly(down, 1 / rate)
    assert.ok(camera.position.y < river.position.y)
  }
})

test('no jump or reversal in the climb law, camera direction or clip planes', () => {
  const { height, seconds } = river.climb
  const view = createCamera({ camera: river, metersPerUnit: 1 })
  let last = view.resize(16 / 9)
  for (let n = 0; n < 5000; n++) {
    const t = seconds(river.position.y) + n / 100
    const y = height(t)
    assert.ok(Math.abs(t - seconds(y)) < 1e-10)
    assert.ok(height(t + 0.001) > y)
    assert.ok(farPlane(y) > Math.max(17999, y))
    view.camera.position.y = y
    assert.ok(nearPlane(view.camera.position) < y / 2)
    const frame = view.resize(16 / 9)
    assert.ok(Math.abs(frame.pitch - last.pitch) < 0.01)
    assert.ok(Math.abs(frame.yaw - last.yaw) < 0.01)
    assert.ok(Math.abs(frame.fov - last.fov) < 0.2)
    last = frame
  }
  assert.equal(last.pitch, -Math.PI / 2)
})
