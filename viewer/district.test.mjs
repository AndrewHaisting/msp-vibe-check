import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { plans, district } from '../scene/district.js'

import { finishes, towers } from '../scene/skyline.js'

const data = readFileSync(new URL('../scene/assets/flight/city.bin', import.meta.url))

test('the IDS shaft and Capella rim retain their own plans and the pool datum', () => {
  const landmarks = {}
  let count = 0
  plans(data, (id, path, base, top, floors, color, style, raised) => {
    count++
    assert.ok(base < top && top < 290 && floors > 0)
    assert.ok(path.length >= 3 && path.every(([x, z]) => Math.hypot(x, z) < 4100))
    assert.ok(Number.isInteger(color))
    if (id) landmarks[id] = { path, base, top, raised }
  })
  assert.ok(count > 2500)
  const { ids, capella, crown } = landmarks
  assert.ok(ids.path.length >= 50)
  assert.ok(ids.path.every(([x, z]) => Math.hypot(x - 601, z - 1185) < 55))
  assert.equal(ids.top - ids.base, 241)
  assert.equal(capella.top, crown.base)
  assert.ok(crown.raised)
})

test('the four mapped post office floors share a roof with the fitted wings', () => {
  const parts = []
  district(data, (path, base, top, floors, color, style, raised) => {
    if (path.some(([x, z]) => Math.hypot(x - 238, z - 209) < 110)) {
      parts.push([base, top, floors, raised])
    }
  })
  assert.ok(parts.some(([, top, n, raised]) => top === 30.6 && n === 4 && !raised))
  assert.ok(parts.some(([base, top, , raised]) => base === 30.6 && top === 35.8 && raised))
})

test('tower sections end at the surveyed setbacks and keep the halo open', () => {
  const skyline = {}
  plans(data, (id, path, base) => {
    if (!towers[id]) return
    const parts = (skyline[id] = [])
    towers[id](
      (outline, bottom, top, floors, color, style) => {
        assert.ok(bottom < top && floors > 0 && outline.length >= 3)
        parts.push({ outline, bottom, top, style })
      },
      path,
      base,
    )
  })
  const { ids, wells, capella } = skyline
  const peak = (pieces) => Math.max(...pieces.map((p) => p.top))
  assert.ok(peak(ids) > 292 && peak(ids) < 294)
  assert.ok(peak(ids.filter((p) => p.style === finishes.IDS)) < 238)
  const marble = wells.filter((p) => p.style === finishes.LIMESTONE)
  assert.ok([162, 214, 229, 238, 244, 251.5].every((y) => marble.some((p) => p.top === y)))
  const rim = capella.filter((p) => p.style === finishes.LIT)
  assert.ok(peak(rim) > 250 && peak(rim) < 251)
  assert.ok(peak(capella.filter((p) => p.style === finishes.CAPELLA)) < rim[0].bottom)
  for (const { outline } of rim) {
    const distances = outline.map(([x, z]) => Math.hypot(x - 727.2, z - 913.6))
    assert.ok(Math.min(...distances) > 16 && Math.max(...distances) > 20)
    // Both ends of the canopy stop short of the flat edge of the drum.
    assert.ok(outline.every(([x, z]) => 0.47 * (x - 727.2) + 0.8826 * (z - 913.6) > -14))
  }
})
