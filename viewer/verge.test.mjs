import { test } from 'node:test'
import assert from 'node:assert/strict'
import { verge } from '../scene/library/verge.js'

test('defer work until the path is near, then regenerate the same roots after release', () => {
  let checks = 0
  const plants = verge((x, z) => {
    checks++
    return x > -8 && x < 7 ? undefined : .1 * z
  })
  const path = (z, a, b) => plants.edge({ x: a, z, station: 0 }, { x: b, z, station: b - a }, 1.45, true)
  path(-17, -400, 400)
  path(410, -300, 100)
  assert.equal(checks, 0)
  const data = new Float32Array(6 * 2000)
  assert.equal(plants.collect(0, -16, data, -1).pending, true)
  assert.equal(checks, 0)
  const { count, pending } = plants.collect(0, -16, data)
  assert.ok(count > 100 && !pending)
  const snapshot = data.slice(0, count * 6)
  for (let i = 0; i < snapshot.length; i += 6) {
    const [x, y, z, h] = snapshot.subarray(i, i + 4)
    assert.ok(x <= -8 || x >= 7)
    assert.ok(Math.abs(z + 17) > 1.45 && Math.abs(z + 17) < 4)
    assert.ok(Math.abs(y - z * .1) < 1e-5 && h > 0)
  }
  const first = checks
  plants.collect(0, -16, data)
  assert.equal(checks, first)
  plants.collect(0, 4000, data)
  assert.equal(plants.resident, 0)
  data.fill(0)
  assert.equal(plants.collect(0, -16, data).count, count)
  assert.equal(checks, 2 * first)
  assert.deepEqual(data.subarray(0, count * 6), snapshot)
})

test('bounded planting around a widening path preserves authored tufts', () => {
  const plants = verge(() => 0)
  plants.plant(-1, 3, -5, .75, 0)
  for (let z = -130; z < 130; z += 16)
    plants.edge({ x: -500, z, station: 0, half: .3 }, { x: 500, z, station: 1000, half: 5 }, 2, false)
  const data = new Float32Array(6 * 128)
  for (let x = -400; x <= 400; x += 10) {
    const { count } = plants.collect(x, 0, data)
    assert.ok(count <= 128)
    assert.ok(plants.resident <= 81)
  }
  plants.collect(-1, -5, data)
  assert.deepEqual([...data.slice(0, 6)], [-1, 3, -5, -.75, 1, 0])
})
