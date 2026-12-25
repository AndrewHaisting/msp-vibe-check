import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { station } from '../scene/river/course.js'
import { constrain } from '../scene/navigation.js'
import { passage, pilot } from './pilot.js'
import { column, solid } from './airspace.js'

test('the rail deck leaves a clear gap below it and another above the tracks', () => {
  const id = column(-251, 69)
  assert.equal(solid(id, 3.65), false)
  assert.equal(solid(id, 7.72), true)
  assert.equal(solid(id, 10.5), false)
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

test('launching from the walk goes over Hennepin and descends clear of the deck', () => {
  for (const dir of [1, -1]) {
    const a = new Vector3(42, 14.34, 40),
      b = a.clone(),
      p = a.clone()
    const join = passage(a, station(a.x, a.z), dir, 170, b)
    assert.ok(join.duration > 1)
    let peak = a.y
    for (let t = 0; t < join.duration; t += 1 / 60) {
      const view = pilot(join.s, dir, p)
      join.adjust(p, t, 1, view)
      peak = Math.max(peak, p.y)
      if (p.x > 39 && p.x < 82) assert.ok(p.y > 14)
    }
    assert.ok(peak > 19)
    assert.ok(b.x < 39 || b.x > 82)
    assert.ok(b.y < 4)
  }
})

test('a reversal over open water has no detour even in the shadow of a bridge', () => {
  const s = station(60, 83)
  const p = new Vector3()
  pilot(s, 1, p)
  const join = passage(p, s, -1, 170, p.clone())
  assert.equal(join.duration, 0)
  assert.equal(join.s, s)
})

test('rejoining the river from orbit takes a bounded descent through an open column', () => {
  const origin = new Vector3(13.2, 18_000_000, 141)
  for (const dir of [-1, 1]) {
    const anchor = new Vector3()
    const join = passage(origin, station(origin.x, origin.z), dir, 92, anchor)
    assert.ok(join.duration > 30 && join.duration < 42)
    const p = new Vector3()
    for (let t = 0; t < join.duration + 0.1; t += 1 / 60) {
      const view = pilot(join.s, dir, p)
      join.adjust(p, t, 1, view)
      assert.ok(!solid(column(p.x, p.z), p.y, 0.18), 'rejoin at ' + p.toArray())
      assert.ok(Number.isFinite(view.yaw + view.pitch))
    }
    assert.deepEqual(p, anchor)
  }
})
