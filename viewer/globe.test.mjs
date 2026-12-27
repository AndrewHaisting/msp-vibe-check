import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { constrain } from '../scene/navigation.js'
import { opening as river } from '../scene/opening.js'
import {
  address, basis, basisAt, coordinates, earthRadius, globeView, launch,
  project, range, setBasis, travelGlobe,
} from '../scene/globe.js'
import { createFlight } from './flight.js'

const Y = new Vector3(0, 1, 0)
const near = (a, b, tolerance = 1e-6) => assert.ok(Math.abs(a - b) <= tolerance, a + ' differs from ' + b)
const wrap = d => ((d + 540) % 360) - 180

function start(p = launch) {
  const c = new PerspectiveCamera()
  c.position.copy(p)
  const aim = {
    yaw: 0, pitch: 0,
    look(yaw, pitch) {
      this.yaw = yaw
      this.pitch = pitch
      c.rotation.set(pitch, -yaw, 0, 'YXZ')
    },
  }
  return { c, p: c.position, aim, ...createFlight(c, constrain, 1, river, aim) }
}

test('points on both sides of the date line project back to their original addresses', () => {
  for (const lat of [-89.999, -82, -45, 0, 10, 44.985378, 66, 89.999])
    for (const lon of [-180, -179.999, -100, -93.264884, 0, 44, 117, 179.999, 180]) {
      const p = address(lat, lon)
      const decoded = coordinates(p)
      near(decoded.lat, lat)
      near(wrap(decoded.lon - lon), 0)
      near(project(p.clone(), basisAt(p)).distanceTo(p), 0, 1e-5)
    }
  near(range(address(44.985378, -93.264884)), 0)
  near(range(address(-44.985378, 86.735116)), Math.PI * earthRadius, .01)
})

test('straight flight crosses both poles and the antipode without changing height or reversing', () => {
  const { c, p } = start()
  const north = new Vector3(-.8543, 0, -.5197).normalize()
  for (const heading of [north, new Vector3(1, 0, 0)]) {
    const step = 2 * Math.PI / 1200
    const distance = earthRadius * step
    const axis = Y.clone().cross(heading)
    for (let i = 1; i <= 1200; i++) {
      const prev = p.clone()
      travelGlobe(c, heading.x * distance, heading.z * distance)
      constrain(p, prev)
      near(p.y, launch.y)
      const frame = basis(c)
      const expected = new Quaternion().setFromAxisAngle(axis, step * i)
      near(1 - Math.abs(frame.dot(expected)), 0, 1e-9)
      assert.ok(range(p) <= Math.PI * earthRadius + 1e-5)
    }
    near(range(p), 0, .001)
  }
})

test('a level stick at orbital height covers a continent while facing straight down', () => {
  for (const touch of [true, false]) {
    const { c, p, aim, fly } = start()
    p.y = 18e6
    aim.look(.43, -Math.PI / 2)
    const keys = new Set(touch ? [] : ['w'])
    if (touch) c.userData.input = { forward: 1 }
    for (let i = 0; i < 120; i++) fly(keys, 1 / 60)
    assert.ok(range(p) > 3e6)
    assert.equal(p.y, 18e6)
    const matrix = new Matrix4()
    assert.equal(globeView(c, matrix), 0)
    near(Y.clone().applyMatrix4(matrix).distanceTo(Y.clone().applyQuaternion(basisAt(p))), 0)
    keys.delete('w')
    if (touch) c.userData.input.forward = -1
    else keys.add('s')
    for (let i = 0; i < 120; i++) fly(keys, 1 / 60)
    near(range(p), 0, 1e-4)
  }
})

test('the datum outside the survey does not follow the upstream gradient', () => {
  for (const p of [address(42, 100), address(-45, -30), address(0, 0)]) {
    p.y = -1
    const prev = p.clone()
    constrain(p, prev)
    assert.equal(p.x, prev.x)
    assert.equal(p.z, prev.z)
    assert.equal(p.y, 1.64)
  }
})

test('transported heading is preserved on returning to the local grid', () => {
  const { c, p } = start(new Vector3(launch.x + 21000, 250, launch.z))
  const q = basis(c).multiply(new Quaternion().setFromAxisAngle(Y, 1.3))
  setBasis(c, q)
  const bearing = new Vector3(-1500, 0, 0).applyAxisAngle(Y, -1.3)
  const turn = travelGlobe(c, bearing.x, bearing.z)
  assert.ok(range(p) < 20000)
  near(turn, -1.3)
})
