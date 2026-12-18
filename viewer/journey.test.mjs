import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { camera as opening, constrain } from '../scene/navigation.js'
import { journey, elevation } from './journey.js'

function fixture() {
  const camera = new PerspectiveCamera()
  const p = camera.position.copy(opening.position)
  return { p, trip: journey(camera, { camera: opening, metersPerUnit: 1 }) }
}

test('each scenic stop is reversible at varying refresh rates, with a true pause', () => {
  for (const rate of [20, 60, 120]) {
    const { p, trip } = fixture()
    for (const [h] of [...opening.views, ...opening.views.slice().reverse()]) {
      const dir = Math.sign(h - p.y)
      trip.go(h)
      let i = 0
      while (trip.active && ++i < rate * 90) {
        const last = p.y
        trip.advance(1 / rate)
        assert.equal(p.x, opening.position.x)
        assert.equal(p.z, opening.position.z)
        assert.ok(dir * (p.y - last) >= -1e-7 && dir * (h - p.y) >= -1e-7)
        if (i === 20) {
          trip.pause()
          assert.ok(trip.paused)
          const paused = p.clone()
          assert.equal(trip.advance(120), false)
          assert.deepEqual(p, paused)
          trip.resume()
        }
      }
      assert.equal(p.y, h)
    }
    assert.deepEqual(p, opening.position)
  }
})

test('continue past the planet view, reverse midway, then take manual control', () => {
  const { p, trip } = fixture()
  trip.go(Infinity)
  for (let i = 0; i < 3600; i++) trip.advance(1 / 60)
  assert.ok(trip.active)
  assert.ok(p.y > opening.views.at(-1)[0])
  const last = p.y
  trip.go(trip.river)
  assert.equal(p.y, last)
  trip.advance(0.02)
  assert.ok(p.y < last)
  trip.cancel()
  const cancelled = p.y
  assert.ok(!trip.advance(1))
  assert.equal(p.y, cancelled)
})

test('the path back from either side of the deck stays inside the permitted volume', () => {
  for (const at of [
    [13, 1, -20],
    [40, 8.9, 108],
    [58, 2, 57],
    [51, 14.8, 92],
    [88, 12, 86],
    [88, 9, 47],
    [88, 49, 143],
    [-16, 5, 70],
    [75, 1.85, 111],
  ]) {
    const { p, trip } = fixture()
    p.set(...at)
    constrain(p, p.clone())
    trip.go(trip.river)
    const prev = p.clone()
    let i = 0
    while (trip.active && ++i < 1200) {
      trip.advance(1 / 60)
      const corrected = p.clone()
      constrain(corrected, prev)
      assert.deepEqual(corrected, p, 'unexpected collision from ' + at)
      assert.ok(p.distanceTo(prev) < 0.5)
      prev.copy(p)
    }
    assert.deepEqual(p, opening.position)
  }
})

test('altitudes carry the units on both sides of the metre to kilometre change', () => {
  assert.equal(elevation(opening.position.y), '1.85 m')
  assert.equal(elevation(45), '45 m')
  assert.equal(elevation(1400), '1.4 km')
  assert.equal(elevation(18_000_000), '18,000 km')
})
