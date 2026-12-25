import { MathUtils, Vector3 } from 'three'
import { bend, grade, origin, skew, station } from '../alignment.js'

const { lerp } = MathUtils
// One row gives Z, X and Y toward downtown, then X and Y toward the island.
// The ribbons, pavement cuts and wheels all use the same cross sections.
export const island = [
  [-51.28, 51.51, 10.44, 69.47, 10.44],
  [-59.8, 51.29, 9.98, 69.39, 9.96],
  [-67, 51.22, 9.75, 69.32, 9.72],
  [-82.5, 51, 9.18, 69.2, 9.18],
  [-95.3, 50.84, 8.79, 69.1, 8.81],
  [-108, 50.6, 8.47, 69.84, 8.42],
  [-126.4, 50.27, 8.18, 70.9, 8.09],
  [-145, 49, 8.1, 72.54, 7.95],
  [-163, 46.8, 8.31, 74.12, 8.04],
  [-182, 42.58, 8.81, 75.78, 8.19],
  [-195.5, 39.9, 9.11, 77, 8.28],
  [-208, 35.19, 9.42, 78.19, 8.26],
  [-242, 22.46, 9.71, 81.36, 8.07],
  [-278, 8.99, 9.53, 84.71, 7.84],
  [-320, -6.76, 9.3, 88.64, 7.6],
  [-336, -13.21, 9.13, 90, 7.5],
  [-397, -38.4, 9.05, 95.8, 7.54],
]

const end = station(37)
export const downtown = [
  [end, 60.56, 10.04, 78.52, 10.04],
  [266.4, 61.96, 10.09, 79.91, 10.09],
  [286.5, 66.36, 10.1, 84.28, 10.1],
  [302, 70.03, 10.1, 87.95, 10.1],
  [318, 74.12, 10.16, 91.95, 10.16],
  [335, 78.6, 10.29, 95.66, 10.29],
  [344, 81.02, 10.34, 97.4, 10.34],
  [353, 83.24, 10.39, 98.92, 10.39],
  [364, 85.95, 10.47, 101.03, 10.47],
  [380, 89.72, 10.6, 104.46, 10.6],
  [402, 94.83, 10.71, 109.3, 10.71],
  [425, 100.47, 10.79, 114.94, 10.79],
  [450, 106.58, 10.87, 121.05, 10.87],
  [472, 112.34, 10.99, 126.81, 10.99],
  [510, 121.9, 11.21, 136.35, 11.21],
]

const cos = Math.cos(skew), sin = Math.sin(skew)
const column = side => side < 0 ? 1 : 3

function sample(rows, z, col) {
  const dir = rows === island ? -1 : 1
  let lo = 0, hi = rows.length - 1
  while (hi - lo > 1) {
    const mid = (hi + lo) >> 1
    if ((rows[mid][0] - z) * dir < 0) lo = mid
    else hi = mid
  }
  const a = rows[lo], b = rows[hi]
  return lerp(a[col], b[col], (z - a[0]) / (b[0] - a[0]))
}

// side = +1 runs toward the sign (-Z). The driver's right is outboard.
export const offsets = [-4.29, -0.62, 3.36]
export function roadway(side, z, out = new Vector3(), offset = 0) {
  if (z < island[0][0] || z > end) {
    const rows = z < 0 ? island : downtown
    const col = column(side)
    return out.set(sample(rows, z, col) + side * offset, sample(rows, z, col + 1), z)
  }
  // Invert the slight plan rotation at the desired world Z.
  const u = side * (8.98 + offset)
  const along = (z + (u + bend(z)) * sin) / cos
  return out.set(origin + (u + bend(along)) * cos + along * sin, grade(along) - 0.2355, z)
}

const at = new Vector3()
// Canopy peaks may overhang the street. Move their trunks onto the
// verge, or into the widening triangle between the east approaches.
export function avenueVerge(x, z) {
  if (x < -78 || x > 190 || z < -406 || z > 510 || (z > -51 && z < 255)) return x
  const left = roadway(-1, z, at).x
  const right = roadway(1, z, at).x
  if (x < left - 10 || x > right + 10) return x
  if (right - left > 20 && x > left && x < right)
    return MathUtils.clamp(x, left + 10, right - 10)
  return x < (left + right) / 2 ? left - 10 : right + 10
}

// Lower only the broader terrain. This margin also catches the outside
// vertices of triangles which span the street on the way down to the bank.
export function avenueCut(x, z, y) {
  if (x < -78 || x > 190 || z < -425 || z > 535 || (z > -42 && z < 244)) return y
  for (let side = -1; side <= 1; side += 2) {
    roadway(side, z, at)
    const setback = Math.max(0, Math.abs(x - at.x) - (z > 346 ? 19 : 13), z - 523, -397 - z)
    if (setback < 18) y = Math.min(y, at.y - (z > 346 ? .87 : .54) + .111 * setback)
  }
  return y
}

// Seat free flight on each landing, keeping the East Channel below the
// two smaller bridges open. The main span has its own two-sided limit.
export function avenueFloor(x, z) {
  if (x < -78 || x > 190 || z < -397 || z > 510 ||
      (z > -325 && z < -193) || (z > -50 && z < 255)) return -Infinity
  let floor = -Infinity
  for (let side = -1; side <= 1; side += 2) {
    roadway(side, z, at)
    const d = side * (x - at.x)
    const margin = Math.max(0, d - 11.4, -7 - d)
    floor = Math.max(floor, at.y + (d > 6.9 ? .19 : 0) - .75 * margin)
  }
  return floor
}
