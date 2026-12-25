import packed from './paving.json' with { type: 'json' }
import { unpack } from '../river/encoding.js'

// A strip is a sequence of decimetre plan positions, in drawing order.
// A negative count marks a deck with independent heights in cm.
// Type bit 4 distinguishes small bank spans from approach paths.
export function strips(visit) {
  const words = unpack(packed, false)
  let x = 0, z = 0
  for (let i = 0; i < words.length;) {
    const type = words[i++], half = words[i++] / 20, count = words[i++]
    const line = []
    let station = 0
    for (let j = 0; j < Math.abs(count); j++) {
      const dx = words[i++], dz = words[i++]
      x += dx
      z += dz
      if (j) station += Math.hypot(dx, dz) / 10
      line.push({ x: x / 10, z: z / 10, y: count < 0 ? words[i++] / 100 : null, station })
    }
    visit(type & 15, half, line, type >= 16)
  }
}

// Restrict only the roots, allowing the crowns to extend over the trail.
const key = (i, j) => i * 1024 + j
const bin = x => Math.floor(x / 24)
const cells = new Map()
export function markStrip(a, b, radius) {
  const dx = b.x - a.x, dz = b.z - a.z
  const segment = { x: a.x, z: a.z, dx, dz, inv: 1 / (dx * dx + dz * dz), radius }
  for (let i = bin(Math.min(a.x, b.x) - radius); i <= bin(Math.max(a.x, b.x) + radius); i++)
    for (let j = bin(Math.min(a.z, b.z) - radius); j <= bin(Math.max(a.z, b.z) + radius); j++) {
      const k = key(i, j)
      if (!cells.has(k)) cells.set(k, [])
      cells.get(k).push(segment)
    }
}
export function onStrip(x, z) {
  const segments = cells.get(key(bin(x), bin(z)))
  if (!segments) return false
  for (const s of segments) {
    let u = x - s.x, v = z - s.z
    const t = Math.max(0, Math.min(1, (u * s.dx + v * s.dz) * s.inv))
    u -= s.dx * t
    v -= s.dz * t
    if (u * u + v * v < s.radius * s.radius) return true
  }
  return false
}

export function clearStrips() {
  cells.clear()
}
