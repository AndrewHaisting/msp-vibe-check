// Local metres. Survey datum and pool fits are described in SURVEY.md.
import { CatmullRomCurve3, Vector3, MathUtils } from 'three'

const { clamp, smoothstep } = MathUtils

// Distances normal to each crest, positive downstream. Confine skew to
// the channel so that an oblique control line never cuts another bend.
export function falls(x, z) {
  return 0.849 * (x - 611.4) - 0.529 * clamp(z + 153.7, -211, 133)
}
export function lower(x, z) {
  return 0.625 * (x - 1300) - 0.781 * clamp(z + 666.6, -140, 140)
}
export function ford(x, z) {
  return 0.915 * (x - 9228.3) + 0.404 * clamp(z + 48, -370, 190)
}
export function level(x, z) {
  const approach = Math.max(0, -x - 210) * 0.000294
  if (x < 210) return approach
  const upper = falls(x, z)
  // Horseshoe impoundment, roll dam, apron and tailrace.
  return (
    -3.9 * smoothstep(upper, -182, -119) -
    12.03 * smoothstep(upper, -2, 36) -
    5.1 * smoothstep(lower(x, z), -2, 15) -
    1.0 * clamp((x - 1460) / 7550, 0, 1) -
    8.5 * smoothstep(ford(x, z), 0, 13)
  )
}

// In each lock, a full chamber behind the closed downstream miter gates.
// Origin, downstream axis, longitudinal and transverse bounds, headwater.
export const chambers = [
  [611.4, -153.7, 0.849, -0.529, -182, 137, 90, 113, -0.28],
  [1300, -666.6, 0.625, -0.781, -6, 46, 51, 71, -15.915],
  [9263, -126, 0.915, 0.404, -1, 138, 100, 147, -22.01],
]

export function surfaceLevel(x, z) {
  const h = level(x, z)
  for (const [cx, cz, a, b, from, to, left, right, y] of chambers) {
    const dx = x - cx,
      dz = z - cz
    if (Math.abs(dx) > 300 || Math.abs(dz) > 300) continue
    const u = a * dx + b * dz,
      t = -b * dx + a * dz
    if (u > from - 1 && u < to + 1 && t > left - 1 && t < right + 1) return Math.max(y, h)
  }
  return h
}

// Main channel, staying on the west side of Boom and Nicollet islands.
// Control points follow OSM river ways with offsets for the lock approaches,
// bridge openings and the downstream view of Ford's spillway.
export const channel = [
  [-5470, -1495],
  [-5310, -1408],
  [-5160, -1350],
  [-4920, -1284],
  [-4680, -1263],
  [-4340, -1215],
  [-4183, -1180],
  [-3790, -1059],
  [-3310, -913],
  [-3010, -812],
  [-2560, -579],
  [-2323, -429],
  [-2010, -240],
  [-1818, -36],
  [-1596, 99],
  [-1360, 210],
  [-1202, 254],
  [-977, 261],
  [-760, 178],
  [-552, 89],
  [-410, 80],
  [-245, 75],
  [-110, 96],
  [14, 90],
  [61, 83],
  [168, 53],
  [272, 0],
  [380, -66],
  [478, -112],
  [611, -154],
  [717, -216],
  [840, -263],
  [898, -297],
  [953, -347],
  [1050, -440],
  [1180, -528],
  [1234, -572],
  [1300, -667],
  [1410, -805],
  [1488, -903],
  [1576, -981],
  [1660, -1015],
  [1720, -1052],
  [1800, -1058],
  [1920, -1040],
  [2030, -1000],
  [2120, -935],
  [2240, -869],
  [2370, -818],
  [2480, -796],
  [2590, -817],
  [2730, -895],
  [2910, -1070],
  [3110, -1250],
  [3304, -1349],
  [3490, -1395],
  [3788, -1444],
  [4200, -1526],
  [4680, -1626],
  [5008, -1693],
  [5405, -1847],
  [5654, -1939],
  [5848, -1990],
  [5983, -2004],
  [6138, -1980],
  [6352, -1894],
  [6619, -1764],
  [6819, -1669],
  [7071, -1528],
  [7306, -1353],
  [7488, -1224],
  [7719, -1106],
  [7937, -999],
  [8176, -883],
  [8337, -753],
  [8514, -593],
  [8742, -403],
  [8915, -286],
  [9050, -208],
  [9190, -154],
  [9263, -126],
  [9330, -146],
  [9400, -164],
  [9530, -117],
]
const spline = new CatmullRomCurve3(channel.map(([x, z]) => new Vector3(x, 0, z)))
// Centripetal spans can have different speeds on either side of a
// control point. Never put the knot in the middle of a distance cell.
spline.arcLengthDivisions = (channel.length - 1) * 128
export const length = spline.getLength()
export function pointAt(distance, out = new Vector3()) {
  const p = spline.getPointAt(clamp(distance / length, 0, 1), out)
  p.y = level(p.x, p.z)
  return p
}
const samples = Array.from({ length: Math.ceil(length / 12) + 1 }, (_, i) => pointAt(i * 12))
export function station(x, z) {
  let best = Infinity,
    distance = 0
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1],
      b = samples[i]
    const dx = b.x - a.x,
      dz = b.z - a.z
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1)
    const d = (a.x + dx * t - x) ** 2 + (a.z + dz * t - z) ** 2
    if (d < best) {
      best = d
      distance = (i - 1) * 12 + t * (i === samples.length - 1 ? length - (i - 1) * 12 : 12)
    }
  }
  return distance
}
