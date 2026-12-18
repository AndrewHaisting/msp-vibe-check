import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { camera } from '../scene/navigation.js'
import { walkY, edgeZ } from '../scene/parkway/profile.js'
import { path } from '../scene/parkway/walk.js'
import { transfer } from './transfer.js'
import { column, solid } from './airspace.js'

function landing(start, distance) {
  const target = start.clone()
  path.place(target, distance, 0)
  const trip = transfer(start, target)
  const p = new Vector3()
  const previous = start.clone()
  const steps = Math.ceil(trip.duration * 60)
  const bounds = { low: Infinity, high: -Infinity }
  for (let i = 0; i <= steps; i++) {
    trip.at(p, i / steps * trip.duration)
    if (i === 0) assert.ok(p.distanceTo(start) < 1e-10)
    assert.ok(p.distanceTo(previous) < 1.6, 'step ' + p.toArray())
    assert.ok(!solid(column(p.x, p.z), p.y, 0.18), 'crossing ' + p.toArray())
    if (Math.abs(edgeZ(p.x) - p.z) < 0.14)
      assert.ok(p.y > walkY(p.x) + 1.35, 'fence ' + p.toArray())
    bounds.low = Math.min(bounds.low, p.y)
    bounds.high = Math.max(bounds.high, p.y)
    previous.copy(p)
  }
  assert.ok(p.distanceTo(target) < 1e-8)
  return { ...bounds, duration: trip.duration }
}

test('the opening lands under the west deck without going over it', () => {
  const { low, high, duration } = landing(camera.position, 0)
  assert.ok(duration > 3 && duration < 4.1)
  assert.equal(low, camera.position.y)
  assert.ok(high > 4.5 && high < 7)
})

test('a landing clears the underside of a bridge on arrival from above or below', () => {
  for (const a of [
    [61, 82, 155], [61, 3.65, 83], [65, 14, 81], [428, 90, 98],
    [350, 4, 56], [137, 30, 146], [570, 3, 22], [121, 32, 230],
  ]) {
    const p = new Vector3(...a)
    landing(p, path.nearest(p))
  }
})

test('long flights to the path clear the skyline and fit on the ascent clock', () => {
  for (const a of [[13.2, 18_000_000, 141], [9444, -6, -106], [-5000, 35, -1380], [2120, 3300, -890]]) {
    const origin = new Vector3(...a)
    const dest = origin.clone()
    path.place(dest, path.nearest(origin), 0)
    const flight = transfer(origin, dest)
    // The fastest vertical leg takes .84 seconds per second of climb.
    const vertical = Math.abs(camera.climb.seconds(origin.y) - camera.climb.seconds(dest.y))
    assert.ok(flight.duration >= .84 * vertical && flight.duration < 53)
    const p = origin.clone(), prev = p.clone()
    const steps = Math.ceil(flight.duration * 60)
    for (let i = 0; i <= steps; i++) {
      flight.at(p, flight.duration * i / steps)
      assert.ok(p.distanceTo(prev) < Math.max(1.6, Math.abs(p.y) * .026), 'speed at ' + p.toArray())
      assert.ok(!solid(column(p.x, p.z), p.y, 0.18), 'crossing ' + p.toArray())
      prev.copy(p)
    }
    assert.ok(p.distanceTo(dest) < 1e-8)
  }
})
