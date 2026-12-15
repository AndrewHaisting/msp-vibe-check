import * as T from 'three'
import { V, seedRandom } from './model.js'

// Leaf attachment points in the 3 by 2 atlas, starting at bottom left.
// Coordinates refer to the stem in each tile, including the transparent border.
const petioles = [
  [0.568, 0.078],
  [0.487, 0.071],
  [0.519, 0.061],
  [0.581, 0.064],
  [0.616, 0.06],
  [0.427, 0.068],
]

// Local Y runs from the graft at zero to the crown at roughly one.
// Four shared shapes, each with one leader and alternating side shoots.
export function sprig(id) {
  const random = seedRandom(74815 + id * 451)
  const range = (a, b) => a + random() * (b - a)
  const vertex = [],
    uvs = [],
    tone = [],
    indices = [],
    buds = []
  function add(p, u, v, t, anchor) {
    buds.push(anchor.x, anchor.y, anchor.z)
    vertex.push(p.x, p.y, p.z)
    uvs.push(u, v)
    tone.push(t)
  }
  const ring = (a) => V(Math.cos(a), 0, Math.sin(a))
  function shoot(a, b, r) {
    // A narrow triangular section tapers between nodes. Park the UV
    // inside an opaque leaf for the color and shadow passes. A negative
    // tone selects the woody tint and disables gloss.
    const axis = b.clone().sub(a).normalize()
    const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), axis)
    const n = tone.length
    for (let i = 0; i < 3; i++) {
      const out = ring(i * 2.094395).applyQuaternion(q)
      add(a.clone().addScaledVector(out, r), 0.5, 0.75, -1, a)
      add(b.clone().addScaledVector(out, r * 0.68), 0.5, 0.75, -1, b)
      const j = n + i * 2,
        k = n + ((i + 1) % 3) * 2
      indices.push(j, k, j + 1, j + 1, k, k + 1)
    }
  }
  function blade(p, dir) {
    const x = ring(range(0, 6.283)).cross(dir).normalize()
    const facing = dir.clone().cross(x)
    const h = range(0.073, 0.117)
    const w = h * range(0.236, 0.326)
    const bend = range(-0.4, 0.36)
    const tile = Math.floor(random() * petioles.length)
    const light = range(0.58, 1.33) * (0.76 + 0.5 * p.y)
    const start = tone.length
    const [uBase, vBase] = petioles[tile]
    // The first triangle spans the petiole. Its linear interpolation
    // misses the twist axis by -uBase * vBase. Offset all four vertices
    // so the visible base, including its wind pivot, lands on the shoot.
    for (const v of [0, 1]) {
      const dy = v - vBase
      const center = p.clone().addScaledVector(dir, h * dy)
      for (const side of [-1, 1]) {
        const pos = center
          .clone()
          .addScaledVector(x, w * (side + 1 - 2 * uBase))
          .addScaledVector(facing, bend * h * ((side + 0.25) * dy * 0.5 + uBase * vBase))
        add(pos, ((tile % 3) + (side + 1) / 2) / 3, (Math.floor(tile / 3) + v) / 2, light, p)
      }
    }
    indices.push(start, start + 1, start + 2, start + 2, start + 1, start + 3)
  }
  let leader = V(0, 0, 0)
  const twist = range(0, 6.283)
  const lean = ring(twist)
  const branchCount = 9
  for (let i = 0; i < branchCount; i++) {
    const t = (i + 1) / branchCount
    const q = V(0, 0.87 * t, 0)
      .addScaledVector(lean, 0.154 * t * t)
      .addScaledVector(ring(i * 1.43), range(0.007, 0.023))
    shoot(leader, q, 0.0074 - 0.0046 * t)
    leader = q
    const a = twist + i * 2.39 + range(-0.29, 0.29)
    const left = ring(a + 1.57)
    const direction = ring(a).multiplyScalar(range(0.61, 1.45))
    direction.y = range(0.37, 1.1)
    direction.normalize()
    const length = (0.56 - 0.29 * t) * range(0.77, 1.1)
    const turn = range(-0.31, 0.31)
    const count = 8 + Math.floor(random() * 4)
    let stem = leader
    // Each offset is measured along the same two segments as the stem.
    for (let j = 0; j < 2; j++) {
      const next = stem.clone().addScaledVector(direction, length / 2)
      shoot(stem, next, 0.0035 - 0.0012 * j)
      for (let m = 0; m < count; m++) {
        const s = (2 * (m + 0.45)) / count
        if (Math.floor(s) !== j) continue
        const joint = stem.clone().lerp(next, s - j)
        const axis = direction.clone().addScaledVector(left, (m % 2 === 0 ? 1 : -1) * range(0.56, 1.95))
        axis.y += range(-0.82, 0.45)
        blade(joint, axis.normalize())
      }
      direction.addScaledVector(left, turn).normalize()
      stem = next
    }
    blade(stem, direction)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(vertex, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  shape.setAttribute('tone', new T.Float32BufferAttribute(tone, 1))
  shape.setAttribute('bud', new T.Float32BufferAttribute(buds, 3))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  return shape
}
