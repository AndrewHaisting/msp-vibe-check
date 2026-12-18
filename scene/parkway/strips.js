import * as T from 'three'
import { mesh } from '../model.js'

// Sweep transverse profiles along a run. Keep a separate pair of vertices
// at hard corners. UVs are metres along and across the surface. The last
// pair holds the distances to both edges for wear and contact shadows.
export function strips(parent, material, reflect = false) {
  const positions = [], uv = [], margins = [], indices = []
  function add(rows) {
    let previous = -1
    for (const row of rows) {
      const start = positions.length / 3
      for (const [x, y, z, u, v, left = 1, right = 1] of row) {
        const i = positions.length / 3
        positions.push(x, y, z)
        uv.push(u, v)
        margins.push(left, right)
        if (previous < 0 || start === i) continue
        const k = previous + (i - start)
        indices.push(k - 1, k, i, k - 1, i, i - 1)
      }
      previous = start
    }
  }
  function finish() {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geometry.setAttribute('margin', new T.Float32BufferAttribute(margins, 2))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const part = mesh(parent, geometry, material)
    part.castShadow = false
    part.userData.skipReflection = !reflect
    return part
  }
  return { add, finish }
}

export function stations(a, b, step, line, breaks = []) {
  const count = Math.ceil((b - a) / step)
  let s = 0, px = a, pz = line(a)
  const xs = Array.from({ length: count + 1 }, (_, i) => T.MathUtils.lerp(a, b, i / count))
  xs.push(...breaks)
  return xs.sort((u, v) => u - v).map(x => {
    const z = line(x)
    s += Math.hypot(x - px, z - pz)
    px = x
    pz = z
    return { x, z, s }
  })
}
