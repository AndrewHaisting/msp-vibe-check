import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { plans, district } from '../scene/district.js'

const data = readFileSync(new URL('../scene/assets/flight/city.bin', import.meta.url))

test('the IDS shaft and Capella rim retain their own plans and the pool datum', () => {
  const landmarks = {}
  let count = 0
  plans(data, (id, path, base, top, floors, color, style, raised) => {
    count++
    assert.ok(base < top && top < 290 && floors > 0)
    assert.ok(path.length >= 3 && path.every(([x,z]) => Math.hypot(x,z) < 4100))
    assert.ok(Number.isInteger(color))
    if (id) landmarks[id] = { path, base, top, raised }
  })
  assert.ok(count > 2500)
  const { ids, capella, crown } = landmarks
  assert.ok(ids.path.length >= 50)
  assert.ok(ids.path.every(([x,z]) => Math.hypot(x-601,z-1185) < 55))
  assert.equal(ids.top - ids.base, 241)
  assert.equal(capella.top, crown.base)
  assert.ok(crown.raised)
})

test('the four mapped post office floors share a roof with the fitted wings', () => {
  const parts = []
  district(data, (path, base, top, floors, color, style, raised) => {
    if (path.some(([x,z]) => Math.hypot(x-238,z-209) < 110)) {
      parts.push([base,top,floors,raised])
    }
  })
  assert.ok(parts.some(([,top,n,raised]) => top === 30.6 && n === 4 && !raised))
  assert.ok(parts.some(([base,top,,raised]) => base === 30.6 && top === 35.8 && raised))
})
