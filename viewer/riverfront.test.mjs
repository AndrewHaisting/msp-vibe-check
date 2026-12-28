import { islandDeck } from '../scene/geography/paving.js'
import { islandSpan } from '../scene/trails/island-trusses.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { author } from '../scene/engine/author.mjs'
import { strips } from '../scene/geography/lines.js'
import crowns from '../scene/trails/crowns.json' with { type: 'json' }

function recordStructures(build) {
  const names = new Set()
  let beams = 0,
    boxes = 0,
    profiles = 0
  const point = (p) => assert.ok(p.length === 3 && p.every(Number.isFinite))
  const size = (dimensions) => assert.ok(dimensions.every((v) => Number.isFinite(v) && v > 0))
  const works = {
    site(name, x, z) {
      names.add(name)
      point([x, 0, z])
      return {
        beam(color, a, b, w, h = w) {
          point(a)
          point(b)
          size([w, h])
          beams++
        },
        box(color, x, y, z, w, h, d) {
          point([x, y, z])
          size([w, h, d])
          boxes++
        },
        loft(color, sections) {
          for (const row of sections) {
            assert.equal(row.length, 4)
            row.forEach(point)
          }
          profiles++
        },
        finish() {
          return { geometry: {} }
        },
      }
    },
  }
  build(works, {
    dab(x, z, r) {
      point([x, 0, z])
      size([r])
    },
  })
  return { names, beams, boxes, profiles }
}

test('park structures have finite profiles, including the lantern and pier', async () => {
  for (const id of ['halls-lighthouse', 'boom-marina', 'boom-playground', 'boom-shelters']) {
    const { site } = await import('../scene/places/' + id + '/recipe.mjs')
    const { primitives } = author(site.recipe, site)
    assert.ok(primitives.length > 0)
    for (const { data, bounds, source } of primitives) {
      assert.ok(data.every(Number.isFinite) && bounds.every(Number.isFinite))
      assert.ok(source.startsWith('scene/places/' + id + '/recipe.mjs:'))
    }
    if (id === 'halls-lighthouse') assert.ok(primitives.filter(p => p.layout.surface === 'profile').length > 50)
    if (id === 'boom-marina') assert.ok(primitives.filter(p => p.layout.range === 151).length > 100)
  }
})

test('additional centerlines are finite at both ends and the canopy preserves survey heights', () => {
  let count = 0
  strips((kind, half, line, bridge, extra) => {
    if (!extra) return
    assert.ok(line.length > 1 && !bridge && half > 0)
    for (const { x, z, station } of line) assert.ok([x, z, station].every(Number.isFinite))
    count++
  })
  assert.ok(count > 500)
  assert.ok(crowns.length > 500)
  for (const [x, z, h] of crowns) assert.ok([x, z, h].every(Number.isFinite) && h > 0 && h < 32)
})

test('both island decks stay inside the bridge shadow atlas', () => {
  const trusses = []
  strips((kind, half, line, span) => {
    if (!span || (kind !== 0 && kind !== 8)) return
    const boom = kind === 8
    const { half: width } = islandDeck(boom)
    assert.ok(width > half && width < 8)
    assert.equal(line.length, 2)
    const [a, b] = line
    assert.ok(b.station < 80 && b.station > 50)
    let top = 0
    const { beams } = recordStructures((works) =>
      islandSpan(works, a, b, boom, (timber, dx, dz) => {
        assert.equal(timber, boom)
        assert.ok(Math.abs(Math.hypot(dx, dz) - 1) < 1e-6)
        return (t, u, h, d, v, k, w) => {
          assert.ok([t, u, h, d, v, k, w].every(Number.isFinite))
          top = Math.max(top, h, k)
          assert.ok(Math.abs(u) < 8 && Math.abs(v) < 8 && Math.max(h, k) < 12)
        }
      }),
    )
    assert.ok(top >= 9 && beams > 500)
    trusses.push(boom)
  })
  assert.deepEqual(trusses.sort(), [false, true])
})
