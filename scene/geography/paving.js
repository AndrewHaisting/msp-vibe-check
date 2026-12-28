import { inPark } from './parkway-grade.js'
import { railPoint, islandCrossings } from './rail-bed.js'
import { strips, stripIndex } from './lines.js'
import { join } from './ribbon.js'

export function islandDeck(boom) {
  return boom
    ? { offset: -0.59, half: 1.85, startLift: 0.109, endLift: 0 }
    : { offset: 0.32, half: 4.46, startLift: 0, endLift: 0.182 }
}

export function shoulders(add, markStrip) {
  for (const { center, skew, low, high } of islandCrossings) {
    const point = (u, t) => railPoint(u, center + u * skew + t)
    const mid = (u) => {
      const [x, z] = point(u, (high + low) * 0.5)
      return { x, z }
    }
    markStrip(mid(-6.1), mid(6.1), (high - low) * 0.5 + 2.19)
    for (const s of [-1, 1]) {
      add([
        point(4.34 * s, low - 1.03),
        point(7.64 * s, low - 1.76),
        point(10.9 * s, low + 1.13),
        point(10.52 * s, high - 0.61),
        point(8.18 * s, high + 1.76),
        point(4.34 * s, high + 1.23),
      ])
    }
  }
}

export function pavement(visit) {
  strips((type, half, line, span) => {
    if (type === 5 && line[0].x === 1210.1 && line[0].z === -310.8) return
    let kind =
      type === 1 &&
      half === 3.6 &&
      line[0].x >= 197 &&
      line[0].x < 978 &&
      Math.abs(line[0].z + 317 + (line[0].x - 200) * 0.49) < 30
        ? 9
        : type
    const bridge = span ? { type, half, line: line.map(p => ({ ...p })) } : undefined
    if (span && (type === 8 || type === 0)) {
      const boom = type === 8
      const { offset: shift, half: width, startLift, endLift } = islandDeck(boom)
      const a = line[0],
        b = line.at(-1)
      const u = (shift * (b.x - a.x)) / b.station,
        v = (shift * (b.z - a.z)) / b.station
      for (const p of line) {
        p.x -= v
        p.z += u
      }
      a.y += startLift
      b.y += endLift
      half = width
      kind = boom ? 12 : 13
    }
    if (type === 8 && !span && line[0].x === 785.8) half = 2.39
    const surface = kind
    join(line, half)
    for (let j = 1; j < line.length; j++) {
      const a = line[j - 1],
        b = line[j]
      const x = (a.x + b.x) * 0.5,
        z = (a.z + b.z) * 0.5
      if (inPark(x, z, 0.5)) continue
      kind = a.surface ?? surface
      const radius = a.half ?? half
      const endRadius = b.half ?? half
      visit(a, b, kind, radius, endRadius, x, z, j === 1 ? bridge : undefined)
    }
  })
}

export function reservePavement(markStrip) {
  shoulders(() => {}, markStrip)
  pavement((a, b, kind, start, end) => markStrip(a, b, Math.max(start, end) + 0.94))
}

let streets
export function pavedGround(x, z, inset) {
  if (!streets) {
    streets = stripIndex()
    reservePavement(streets.markStrip)
  }
  return streets.onStrip(x, z, inset)
}
