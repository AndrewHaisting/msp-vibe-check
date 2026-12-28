import assert from 'node:assert/strict'
import { test } from 'node:test'
import { drapeTile } from '../scene/library/drape.mjs'

const lot = [[-3, -1], [7, -1], [7, 5], [-3, 5]]
const tile = [0, 0, 4, 2]
const rise = (x, z) => x * z

test('paving follows both triangles of a twisted tile at the crossing and edges', () => {
  for (const sign of [1, -1]) {
    const parts = []
    drapeTile(lot, tile, (x, z) => sign * rise(x, z), .1, piece => parts.push(piece))
    assert.equal(parts.length, 2)
    assert.equal(parts.flat().length, 6)
    let area = 0
    for (const piece of parts) {
      const [a, b, c] = piece
      area += Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2])) / 2
      for (let i = 0; i <= 20; i++) {
        const t = i / 20
        const [x, y, z] = a.map((v, axis) => v * t + (1 - t) * (b[axis] + c[axis]) / 2)
        const ground = sign * Math.max(0, x * 2 + z * 4 - 8)
        assert.ok(Math.abs(y - ground - .1) < 1e-6)
      }
    }
    assert.equal(area, 8)
  }
})

test('paving keeps a flat quad together and omits pieces outside the tile', () => {
  const parts = []
  drapeTile(lot, tile, (x, z) => x + z, .1, piece => parts.push(piece))
  drapeTile(lot, [8, 0, 10, 4], rise, .1, piece => parts.push(piece))
  assert.equal(parts.length, 1)
  assert.equal(parts[0].length, 4)
  for (const [x, y, z] of parts[0]) assert.equal(y, x + z + .1)
})
