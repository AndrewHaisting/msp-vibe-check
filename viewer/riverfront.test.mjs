import test from 'node:test'
import assert from 'node:assert/strict'
import { boom } from '../scene/trails/boom.js'
import { strips } from '../scene/trails/lines.js'
import crowns from '../scene/trails/crowns.json' with { type: 'json' }

test('park structures have finite profiles, including the lantern and pier', () => {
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
  boom(works, {
    dab(x, z, r) {
      point([x, 0, z])
      size([r])
    },
  })
  assert.ok(beams > 100 && boxes > 100 && profiles > 50)
  assert.ok(names.has('Hall’s Island · lighthouse') && names.has('Boom Island · landings'))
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
