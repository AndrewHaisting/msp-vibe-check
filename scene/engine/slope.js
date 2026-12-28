import { BufferGeometry, Float32BufferAttribute, Mesh } from 'three'

const margin = 12
const bands = 3

export function* slope({ bounds, at }, frame, land, material) {
  const [left, top, right, bottom] = bounds
  const w = right - left, h = bottom - top
  const width = w + margin * 2, depth = h + margin * 2
  const x0 = left - margin, z0 = top - margin
  const m = frame.elements
  const height = (x, z) => land(m[0] * x + m[8] * z + m[12], m[2] * x + m[10] * z + m[14])
  const blend = (x, z, t) => {
    const u = (x - left + t * margin) / (w + t * margin * 2)
    const v = (z - top + t * margin) / (h + t * margin * 2)
    const y = at(Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v)))
    return y + (height(x, z) - y) * t
  }
  function level(u, v) {
    const x = x0 + width * u, z = z0 + depth * v
    const gap = Math.max(left - x, x - right, top - z, z - bottom)
    if (gap <= 0) return at((x - left) / w, (z - top) / h)
    return blend(x, z, gap / margin)
  }
  const vertices = [], indices = [], strata = []
  function* side(u, v, du, dv, steps) {
    const start = vertices.length / 3
    for (let i = 0; i <= steps; i++) {
      if (!(i % 32)) yield
      const a = u + du * i / steps, b = v + dv * i / steps
      for (let j = 0; j <= bands; j++) {
        const t = j / bands, extra = margin * t
        const x = left - extra + (w + extra * 2) * a
        const z = top - extra + (h + extra * 2) * b
        vertices.push(x, blend(x, z, t), z)
        strata.push(12, 140, -.999 * (1 - t) - .001, 0)
        if (j === bands || i === steps) continue
        const k = start + i * (bands + 1) + j, l = k + bands + 1
        indices.push(k, l, k + 1, l, l + 1, k + 1)
      }
    }
  }
  const nx = Math.ceil(w / 4), nz = Math.ceil(h / 4)
  yield* side(0, 0, 1, 0, nx)
  yield* side(1, 0, 0, 1, nz)
  yield* side(1, 1, -1, 0, nx)
  yield* side(0, 1, 0, -1, nz)
  yield
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('strata', new Float32BufferAttribute(strata, 4))
  geometry.setIndex(indices)
  geometry.applyMatrix4(frame)
  yield
  geometry.computeVertexNormals()
  const mesh = new Mesh(geometry, material)
  mesh.layers.set(1)
  mesh.receiveShadow = true
  mesh.updateMatrixWorld()
  return { bounds: [x0, z0, right + margin, bottom + margin], at: level, mesh }
}
