import { test } from 'node:test'
import assert from 'node:assert/strict'
import { refine } from '../river/refine.js'

test('narrow strips of terrain share edges with the unrefined ground', () => {
  const points = new Float64Array([0, 0, 0, 80, 0, 0, 80, 0, 80, 0, 0, 80])
  const soil = new Float32Array(16)
  const faces = new Uint16Array([0, 2, 1, 0, 3, 2])
  const { xyz, index } = refine(points, soil, faces, {
    bounds: [35, -5, 77, 72],
    spacing(x, z) {
      return x >= 38 && z < 4 ? 1.5 : Infinity
    },
    height(x, z) {
      return x * z * 0.001
    },
  })
  assert.ok(index.length > faces.length)
  const edges = new Map()
  let total = 0
  for (let i = 0; i < index.length; i += 3) {
    let area = 0
    for (let j = 0; j < 3; j++) {
      const u = index[i + j] * 3,
        v = index[i + ((j + 1) % 3)] * 3
      area += xyz[u + 2] * xyz[v] - xyz[u] * xyz[v + 2]
      const k = Math.min(u, v) + ':' + Math.max(u, v)
      edges.set(k, (edges.get(k) || 0) + 1)
    }
    assert.ok(area > 0)
    total += area * 0.5
  }
  assert.equal(total, 6400)
  for (const [edge, n] of edges) {
    const [a, b] = edge.split(':').map(Number)
    const border = [0, 2].some((k) => xyz[a + k] === xyz[b + k] && (xyz[a + k] === 0 || xyz[a + k] === 80))
    assert.equal(n, border ? 1 : 2)
  }
})
