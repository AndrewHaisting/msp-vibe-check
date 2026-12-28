import { generalMillsPlaza } from './columbia.js'
import { islandStoops } from './island-yards.js'
import { westWalk } from './rice.js'
import { lowerPassage } from './plymouth.js'
import { tieTenth } from './tenth.js'
import { eastBranches } from './campus.js'
import { garageDrive } from './museum-site.js'
import { stoneWalks } from './stone-landing.js'
import { thirdWalks } from './third-grades.js'
import { mainAprons } from './main-street.js'
import { streetBridge } from './nicollet-street.js'
import features from './features.json' with { type: 'json' }
import paths from './paths.json' with { type: 'json' }
import packed from './paving.json' with { type: 'json' }
import { unpack } from './encoding.js'

export function strips(visit) {
  for (const [kind, width, points] of paths) {
    let station = 0
    const line = points.map(([x, z, span, surface], i) => {
      if (i) station += Math.hypot(x - points[i - 1][0], z - points[i - 1][1])
      return { x, z, station, y: null, half: span && span / 20, surface }
    })
    visit(kind, width / 20, line, false, true)
  }
  generalMillsPlaza(visit)
  islandStoops(visit)
  westWalk(visit)
  lowerPassage(visit)
  eastBranches(visit)
  garageDrive(visit)
  streetBridge(visit)
  mainAprons(visit)
  thirdWalks(visit)
  stoneWalks(visit)
  const words = unpack(packed, false)
  let x = 0,
    z = 0
  for (let i = 0; i < words.length;) {
    const type = words[i++],
      half = words[i++] / 20,
      count = words[i++]
    const line = []
    let station = 0
    for (let j = 0; j < Math.abs(count); j++) {
      const dx = words[i++],
        dz = words[i++]
      x += dx
      z += dz
      if (j) station += Math.hypot(dx, dz) / 10
      line.push({ x: x / 10, z: z / 10, y: count < 0 ? words[i++] / 100 : null, station })
    }
    if (type === 4 && line[0].x === 698.3 && line[0].z === -12.1) continue
    if (type===6 && (line[0].x===423.3 && line[0].z===163.7 || line[0].x===437.7 && line[0].z===174)) continue
    if (type === 5 && line.at(-1).x === -1014.8 && line.at(-1).z === 92.5) line.pop()
    if (type === 1 && line[0].x === -1065.9 && line[0].z === 368) continue
    if (type === 6 && line[0].x === -1071.9 && line[0].z === 356.9) continue
    if (type === 0 && line[0].x === 1000.1 && line[0].z === -653.9) {
      const surface = line[1].z < line[0].z ? 23 : 22
      for (const point of line) point.surface = surface
    }
    if (type < 6) tieTenth(line, half)
    visit(type & 15, half, line, type >= 16)
  }
}

const key = (i, j) => i * 1024 + j
const bin = (x) => Math.floor(x / 24)
function record(cells, a, b, radius) {
  const dx = b.x - a.x,
    dz = b.z - a.z
  const segment = { x: a.x, z: a.z, dx, dz, inv: 1 / (dx * dx + dz * dz), radius }
  for (let i = bin(Math.min(a.x, b.x) - radius); i <= bin(Math.max(a.x, b.x) + radius); i++)
    for (let j = bin(Math.min(a.z, b.z) - radius); j <= bin(Math.max(a.z, b.z) + radius); j++) {
      const k = key(i, j)
      if (!cells.has(k)) cells.set(k, [])
      cells.get(k).push(segment)
    }
}
const lots = new Map()
for (const polygon of [...features.parking, ...features.sand]) {
  const u = polygon.map((p) => bin(p[0])),
    v = polygon.map((p) => bin(p[1]))
  for (let i = Math.min(...u); i <= Math.max(...u); i++)
    for (let j = Math.min(...v); j <= Math.max(...v); j++) {
      const k = key(i, j)
      if (!lots.has(k)) lots.set(k, [])
      lots.get(k).push(polygon)
    }
}

function touches(cells, x, z, inset = 0) {
  const k = key(bin(x), bin(z))
  const areas = lots.get(k)
  if (areas)
    for (const poly of areas) {
      let inside = false
      for (let j = 1; j < poly.length; j++) {
        const [a, b] = poly[j - 1],
          [c, d] = poly[j]
        if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) inside = !inside
      }
      if (inside) return true
    }
  const segments = cells.get(k)
  if (!segments) return false
  for (const s of segments) {
    let u = x - s.x,
      v = z - s.z
    const t = Math.max(0, Math.min(1, (u * s.dx + v * s.dz) * s.inv))
    u -= s.dx * t
    v -= s.dz * t
    if (u * u + v * v < (s.radius - inset) ** 2) return true
  }
  return false
}

export function stripIndex() {
  const cells = new Map()
  return { markStrip: record.bind(null, cells), onStrip: touches.bind(null, cells), clearStrips: () => cells.clear() }
}

export const { markStrip, onStrip, clearStrips } = stripIndex()
