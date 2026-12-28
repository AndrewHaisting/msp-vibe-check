import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { plans } from '../scene/geography/building-plans.mjs'
import { author } from '../scene/engine/author.mjs'
import { finishes } from '../scene/library/wall-finishes.js'
import { site as mail } from '../scene/places/main-post-office/recipe.mjs'
import { site as center } from '../scene/places/ids-center/recipe.mjs'
import { site as bank } from '../scene/places/wells-fargo-center/recipe.mjs'
import { site as halo } from '../scene/places/capella-tower/recipe.mjs'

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
  const { blocks } = author(mail.recipe, mail)
  assert.equal(blocks.length, 5)
  assert.ok(blocks.every(block => block.shadowOnly))
  const parts = blocks.map(({ base, top, floors, raised }) => [base, top, floors, raised])
  assert.ok(parts.some(([, top, n, raised]) => top === 30.6 && n === 4 && !raised))
  assert.ok(parts.some(([base, top, , raised]) => base === 30.6 && top === 35.8 && raised))
})

test('tower sections end at the surveyed setbacks and keep the halo open', () => {
  function sections(site) {
    return author(site.recipe, site).blocks.map(({ path: outline, base: bottom, top, floors, kind: style }) => {
      assert.ok(bottom < top && floors > 0 && outline.length >= 3)
      return { outline, bottom, top, style }
    })
  }
  const ids = sections(center), wells = sections(bank), capella = sections(halo)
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
    assert.ok(outline.every(([x, z]) => 0.47 * (x - 727.2) + 0.8826 * (z - 913.6) > -14))
  }
})
