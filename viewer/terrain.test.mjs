import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { decodeTerrain } from '../scene/terrain-mesh.js'
import { bend, grade, end } from '../scene/alignment.js'
import { camera } from '../scene/navigation.js'

const file = new URL('../scene/assets/flight/terrain.bin', import.meta.url)
const { positions: p, land, pool, falls } = decodeTerrain(readFileSync(file))

// Intersect a vertical ray with a triangulated pool, including the
// sloping sheet below the lip. The positive side of each face points up.
function elevation(mesh, x, z) {
  const cross = (a, b) => (p[a] - x) * (p[b + 2] - z) - (p[b] - x) * (p[a + 2] - z)
  for (let i = 0; i < mesh.length; i += 3) {
    const a = 3 * mesh[i],
      b = 3 * mesh[i + 1],
      c = 3 * mesh[i + 2]
    const u = cross(b, c),
      v = cross(c, a),
      w = cross(a, b)
    if (u <= 0 && v <= 0 && w <= 0 && u + v + w < 0)
      return (u * p[a + 1] + v * p[b + 1] + w * p[c + 1]) / (u + v + w)
  }
}

test('the pool under the opening and the drop through both dams share a datum', () => {
  const { x, z } = camera.position
  assert.equal(elevation(pool, x, z), 0)
  assert.equal(elevation(land, x, z), undefined)
  assert.ok(elevation(land, 150, -200) > 1)
  assert.ok(Math.abs(elevation(falls, 489, -101) + 2.5) < 0.1)
  assert.ok(elevation(falls, 638, -166) < -10)
  assert.ok(Math.abs(elevation(falls, 900, -315) + 15.8) < 0.1)
  assert.ok(Math.abs(elevation(falls, 1800, -1028) + 21) < 0.1)
})

test('the Hennepin approach clears the parkway, bends into the street and seats on the abutment', () => {
  assert.equal(bend(end), 0)
  assert.ok(Math.abs(grade(end) - 11.555) < 0.005)
  for (const [s, y] of [
    [200, 10.53],
    [212, 10.45],
    [240, 10.32],
    [260, 10.23],
  ])
    assert.ok(Math.abs(grade(s) - 0.235 - y) < 0.05)
  assert.ok(Math.abs(bend(256) - 6.2) < 0.3)
  for (const x of [52, 64, 74, 85]) {
    assert.ok(elevation(land, x, 250) < 5)
    assert.ok(Math.abs(elevation(land, x, 264) - (grade(261) - 0.235)) < 0.05)
  }
})

test('both banks, the retaining faces and the water fit the shared vertex buffer', () => {
  assert.ok(p.every(Number.isFinite))
  for (const mesh of [land, pool, falls]) {
    assert.equal(mesh.length % 3, 0)
    assert.ok(mesh.every((i) => 3 * i + 2 < p.length))
  }
})
