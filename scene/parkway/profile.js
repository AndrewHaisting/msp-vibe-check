import { MathUtils } from 'three'

const { clamp, lerp, smoothstep } = MathUtils
export const first = -75.8
export const last = 618
export const start = 61
export const junction = 523.8
export const quayEnd = 466.84
export const eyeHeight = 1.64

// Shape-preserving cubic interpolation. A slope changes sign only at a
// control point. End values are held for meshes overlapping a boundary.
export function profile(rows, col = 1) {
  const slope = (a, b) => (b[col] - a[col]) / (b[0] - a[0])
  const end = rows.length - 1
  const tangents = rows.map((p, i) => {
    if (i === 0) return slope(p, rows[1])
    if (i === end) return slope(rows[i - 1], p)
    const l = slope(rows[i - 1], p)
    const r = slope(p, rows[i + 1])
    return l * r > 0 ? 2 * l * r / (l + r) : 0
  })
  return x => {
    if (x <= rows[0][0]) return rows[0][col]
    if (x >= rows[end][0]) return rows[end][col]
    let i = 0, j = end
    while (j - i > 1) {
      const k = (i + j) >> 1
      if (x < rows[k][0]) j = k
      else i = k
    }
    const dx = rows[j][0] - rows[i][0]
    const t = (x - rows[i][0]) / dx
    return lerp(rows[i][col], rows[j][col], t * t * (3 - 2 * t)) +
      dx * t * (1 - t) * ((1 - t) * tangents[i] - t * tangents[j])
  }
}

// Local metres. OSM 151368636, 1507996506 and 1539514895, adjusted
// within the paved surface using the hen18 orthophoto and 3DEP returns.
// X, riverside railing Z, path elevation, clear walking line Z.
const sections = [
  [first, 173.208, 3.1, 176.5], [-36, 177.7, 2.66, 179.7],
  [-4.5, 171.2, 2.52, 173.2], [14, 167.3, 2.45, 169.28],
  [32.3, 161.88, 2.37, 163.6], [41.2, 160.03, 2.39, 162],
  [61, 156.56, 2.58, 158.25], [82.7, 152.69, 2.66, 154.35],
  [100, 149.06, 2.83, 150.93], [122.7, 144.53, 3.09, 146.6],
  [139.8, 140.99, 3.23, 143.12], [156.7, 137.56, 3.27, 139.61],
  [176.4, 133.58, 3.14, 135.63], [195.4, 129.69, 3.06, 131.79],
  [220.9, 124.47, 2.92, 126.69], [265.3, 115.5, 2.72, 117.64],
  [284.1, 111.72, 2.64, 113.72], [303, 107.77, 2.53, 109.74],
  [311, 106.8, 2.48, 108.85], [339, 104.6, 2.36, 106.64],
  [352.1, 103.56, 2.29, 105.51], [378.1, 101.61, 2.13, 103.53],
  [393.6, 100.31, 2.08, 102.25], [408.2, 98.3, 2.04, 100.11],
  [439.3, 91.85, 1.98, 93.5], [462.7, 86.68, 1.9, 88.15],
  [470.8, 84.13, 1.84, 85.6], [508.9, 72.4, 1.81, 73.9],
  [518, 70.5, 1.8, 71.9], [junction, 70, 1.81, 72],
  [538.5, 62.45, 1.76, 64.5], [568, 46.308, 1.74, 48.95],
  [584.9, 39.66, 1.79, 41.7], [604.6, 35.55, 1.96, 37.6], [last, 36.31, 2.14, 38.4],
]
export const bankZ = profile(sections)
export const walkY = profile(sections, 2)
const footway = profile(sections, 3)

// Two paved overlooks project past the line of the wall. Their rails
// turn sharply. Ease the walking line into the extra width over 8 m.
export const overlooks = [[154.29, 180.65, 1.32], [261.56, 288.16, 1.42]]
export const corners = overlooks.flatMap(([a, b]) => [a - 0.12, a + 0.12, b - 0.12, b + 0.12])
const apron = x => smoothstep(x, 146, 159) * (1 - smoothstep(x, 178, 188)) +
  smoothstep(x, 254, 266) * (1 - smoothstep(x, 285, 296))

export function edgeZ(x) {
  let z = bankZ(x)
  for (const [a, b, depth] of overlooks)
    z -= depth * clamp(Math.min(x - a, b - x) / 0.24 + 0.5, 0, 1)
  return z
}

// Follow a shallow version of the four bends in the low seat. Stay
// close to the river while leaving room on both sides at each crest.
const clearance = profile([
  [83, 1.69], [89.4, 1.62], [96.3, 1.34], [105.2, 1.62],
  [113.9, 1.33], [122.34, 1.6], [130.7, 1.32], [139.6, 1.59],
  [148.5, 1.34], [153.25, 1.43], [158.5, 1.19],
])
export function walkZ(x) {
  const mapped = footway(x) - .81 * apron(x)
  const t = smoothstep(x, 82, 90) * (1 - smoothstep(x, 153, 159))
  return lerp(mapped, bankZ(x) + clearance(x), t)
}
export const slopeAt = (line, x) => (line(x + 0.2) - line(x - 0.2)) / 0.4

// The stone seat runs in shallow waves against a nearly straight rail.
export const wallStart = 89.4
export const wallEnd = 154.35
const width = profile([
  [first, 4.16], [32, 4.3], [41, 5.33], [61, 5.08], [81.3, 5.72],
  [87.5, 4.96], [89.4, 4.04], [91, 3.53], [96.3, 2.72], [99, 2.96],
  [102, 3.63], [105.45, 3.93], [110, 3.2], [113.9, 2.69],
  [116, 2.82], [119, 3.46], [122.65, 3.9], [127, 3.19],
  [130.8, 2.66], [133, 2.73], [136, 3.34], [139.62, 3.9],
  [145, 3.21], [148.5, 2.72], [151, 2.89], [154.35, 3.26], [158.2, 3.25], [174, 3.1], [188, 4.23], [236, 4.17], [284.1, 4.11],
  [308, 4.19], [338, 4.28], [369, 3.7], [403, 3.9], [428, 3.56],
  [444, 3.15], [467, 2.93], [509, 2.87], [524, 4.65], [568, 4.41], [last, 4.23],
])
export const inlandZ = x => bankZ(x) + width(x) - (x > 230 ? 1.16 * apron(x) : 0)

// Shared trail, parkway centre and trail grade. These are distinct from
// the riverside path until the paved strips meet in front of the ramp.
const parkway = [
  [first, 198.2, 209.2, 3.68], [-28, 186.7, 198.6, 3.8],
  [-10.4, 184.4, 197.9, 3.78], [8.3, 188.6, 200, 3.81],
  [31.2, 195.1, 205.4, 3.93], [48.4, 198.6, 208.1, 3.89],
  [66.4, 197.6, 207.4, 3.75], [81.4, 194.68, 203.5, 3.7],
  [90.2, 189.8, 200.3, 3.68], [108.8, 174.8, 188.9, 3.55],
  [122.2, 164.1, 179.4, 3.57], [135.3, 156.7, 171.25, 3.5],
  [148.3, 152, 165.1, 3.48], [163.2, 147.2, 162, 3.38],
  [222, 135.8, 150.15, 2.96], [266.8, 126.4, 140.76, 2.79],
  [284.1, 122.7, 137.15, 2.69], [323.6, 114.9, 128.92, 2.49],
  [352.6, 109.7, 122.8, 2.36], [365.9, 106.2, 120, 2.24],
  [375.9, 105.83, 118.5, 2.18], [382.3, 105.5, 117.85, 2.14],
  [412.2, 103.95, 114.75, 1.99], [438.7, 102.95, 114.02, 1.81],
  [453.8, 102.12, 112.23, 1.72], [463.6, 100, 110, 1.7],
  [474.4, 97.7, 106.5, 1.72], [492.1, 88.8, 97.3, 1.77],
  [514.6, 76.7, 85.9, 1.8], [junction, 72, 81.16, 1.81],
  [544.1, 61.4, 70.8, 1.79], [568, 48.3, 58.8, 1.74],
  [584.9, 41.7, 51.1, 1.79], [594.2, 39.6, 47.7, 1.87],
  [604.6, 37.6, 46.2, 1.96], [last, 38.4, 46, 2.14],
]
export const trailZ = profile(parkway)
export const roadZ = profile(parkway, 2)
export const trailY = profile(parkway, 3)
export const trailWest = x => Math.max(inlandZ(x), trailZ(x) - 2.06)
export const trailEast = x => x >= junction ? inlandZ(x) : Math.max(trailWest(x), trailZ(x) + 2.06)
export const roadY = x => trailY(x) - 0.21
// The centre line follows the midpoint of the two one-way roads
// through the Third Avenue underpass (ways 1208333933 and 1208333935).
export const median = x => 1.78 * smoothstep(x, 376, 388) * (1 - smoothstep(x, 455, 469))
export const roadHalf = x => 3.76 + median(x) +
  1.49 * smoothstep(x, 109, 146) * (1 - smoothstep(x, 303, 351)) +
  0.82 * smoothstep(x, 473, 510) * (1 - smoothstep(x, 573, 590))

// After the last iron post the wall turns toward the river. A shelf
// of grass and loose rock follows the basin instead (OSM 95773171).
export const basinZ = profile([
  [quayEnd, 78.08], [479.2, 73.9], [495.9, 68.2], [513.1, 62.4], [525.4, 58.2],
  [544.3, 50.5], [555.6, 45.9], [576.5, 37.3], [586.6, 30.8], [595.9, 24.8],
  [607.9, 15], [613.4, 13.2], [last, 14.4],
])

export function shelfY(x, z) {
  const edge = edgeZ(x) - .308, d = Math.max(0, edge - z)
  const fall = Math.max(0, (d / (edge - basinZ(x)) - .18) / .82)
  const soil = Math.min(.19, d * .05)
  return (walkY(x) - soil) * (1 - fall * (.56 + .44 * fall))
}

// Metres above the river in the hollow between the bridge footings
// and the shared trail. Columns are distances inland from the walk.
// 3DEP has gaps under the spans, so blend to the adjacent cross sections.
const offsets = [2, 4, 8, 12, 16, 21, 26, 30]
const slopes = [
  [32, 2.3, 2.3, 2.3, 2.5, 3.0, 3.3, 3.7, 3.9],
  [46, 2.4, 2.4, 2.5, 2.7, 2.9, 3.1, 3.0, 3.7],
  [56, 2.4, 2.4, 2.4, 2.5, 2.6, 2.8, 2.8, 2.9],
  [66, 2.5, 2.5, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9],
  [78, 2.52, 2.5, 2.4, 2.46, 2.62, 2.8, 2.8, 2.8],
  [82, 2.6, 2.6, 2.4, 2.4, 2.55, 2.7, 2.8, 2.8],
  [85, 2.7, 2.7, 2.46, 2.4, 2.45, 2.7, 2.7, 2.83],
  [88, 2.8, 2.8, 2.68, 2.5, 2.5, 2.5, 2.76, 2.9],
  [92, 3.13, 3.1, 2.98, 2.7, 2.6, 2.6, 2.75, 3.2],
  [95, 3.24, 3.2, 3.2, 3.0, 2.75, 2.65, 2.83, 3.5],
  [98, 3.30, 3.3, 3.4, 3.3, 3.02, 2.8, 3.1, 3.5],
  [101, 3.39, 3.4, 3.47, 3.6, 3.28, 3.1, 3.45, 3.6],
  [104.5, 3.48, 3.5, 3.57, 3.66, 3.64, 3.5, 3.55, 3.6],
  [109, 3.51, 3.55, 3.69, 3.72, 3.64, 3.6, 3.6, 3.6],
  [115, 3.61, 3.62, 3.63, 3.62, 3.56, 3.6, 3.6, 3.6],
  [125, 3.6, 3.54, 3.55, 3.57, 3.6, 3.6, 3.6, 3.6],
  [149, 3.6, 3.52, 3.47, 3.47, 3.5, 3.5, 3.5, 3.5],
]
const depression = offsets.map((_, i) => profile(slopes, i + 1))

function underBridge(x, d, lip) {
  const i = offsets.findIndex(v => d < v)
  if (i < 0) return depression.at(-1)(x)
  const from = i ? offsets[i - 1] : 0.52
  const a = i ? depression[i - 1](x) : lip
  return lerp(a, depression[i](x), clamp((d - from) / (offsets[i] - from), 0, 1))
}

export function landY(x, z) {
  const left = inlandZ(x)
  const walk = walkY(x)
  if (z <= left) return walk
  const d = z - left
  const right = trailWest(x)
  const grade = trailY(x)
  // As the grass island narrows to a point, put the crossfall on the
  // asphalt. A fixed step on a vanishing strip makes an inverted face.
  const join = lerp(walk, grade, smoothstep(right - left, 0, 1.65))
  if (z >= right) {
    const edge = trailEast(x)
    const far = lerp(join, grade, smoothstep(edge - right, 0, 1.1))
    if (z <= edge) return lerp(join, far, (z - right) / Math.max(0.001, edge - right))
    const u = clamp((z - edge) / Math.max(0.2, roadZ(x) - roadHalf(x) - 0.14 - edge), 0, 1)
    return lerp(far, roadY(x) + 0.11, u)
  }
  const rise = smoothstep(x, wallStart - 1, wallStart + 0.4) * (1 - smoothstep(x, wallEnd - 0.4, wallEnd + 1))
  const lip = walk + 0.39 * rise
  const shoulder = lerp(walk, lip, smoothstep(d, 0, 0.45))
  let level = lerp(shoulder, join, smoothstep(d / (right - left), 0.16, 1))
  // The upstream flight turns inland onto a higher shelf.
  if (x > 1 && x < 31) {
    const shift = Math.max(0, x - 17)
    const start = Math.max(left, 171.75 + .59 * shift)
    const top = 176.15 + .9 * shift
    let shelf = lerp(walk, 3.71, smoothstep(z, start, top))
    // Cut the short bank stair into this shelf, keeping both edges of
    // each tread clear of turf on the steeper shoulder.
    const dx = x - 9.75, dz = z - 173.08
    const along = dx * .643 + dz * .766
    const across = Math.abs(dx * .766 - dz * .643)
    const bed = lerp(walk, 3.71, clamp((along - .62) / 3.65, 0, 1))
    shelf = lerp(shelf, bed, 1 - smoothstep(across, 1.7, 3.6))
    const weight = smoothstep(x, 1, 9) * (1 - smoothstep(x, 22, 31))
    level = lerp(level, lerp(shelf, join, smoothstep(z, top, right)), weight)
  }
  const weight = smoothstep(x, 22, 34) * (1 - smoothstep(x, 144, 153))
  if (!weight) return level
  const bed = d < 0.52 ? shoulder : underBridge(x, d, lip)
  const ramp = smoothstep(z, right - Math.min(4.6, (right - left) * 0.52), right)
  let slope = lerp(bed, join, ramp)
  // Level gravel around the excavated bridge remains. The actual rise
  // to the asphalt here is concentrated on a short apron of loose rock.
  if (x > 37 && x < 90 && z > 173) {
    const terrace = smoothstep(x, 37, 49) * (1 - smoothstep(x, 83, 90)) * smoothstep(z, 173, 180)
    const rim = 2.78 + .046 * smoothstep(z, 187, 192)
    slope = lerp(slope, lerp(rim, join, smoothstep(z, right - 2.35, right)), terrace)
  }
  return lerp(level, slope, weight)
}
