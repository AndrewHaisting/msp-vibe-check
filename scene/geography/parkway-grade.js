import { MathUtils } from 'three'
import { first, last, edgeZ, walkY, landY, roadZ, roadY, roadHalf, quayEnd, shelfY } from './parkway.js'

const { lerp, smoothstep } = MathUtils
export const backZ = x => roadZ(x) + roadHalf(x) + 5.14

export function subgrade(x, z, base) {
  if (x < first - 12 || x > last + 12 || z < 10 || z > 286) return base
  if (x < first && z > 186) return x >= first - .25 ? walkY(first) + .58 : base
  if (x >= last && z > 35) return x === last ? walkY(last) : base
  const d = z - edgeZ(x)
  if (d < (x < quayEnd ? -18 : -31)) return base
  const back = z - backZ(x)
  const rim = smoothstep(back, 9, 34)
  const bed = Math.min(walkY(x), roadY(x)) - 0.68
  const fill = lerp(-1.2, bed, smoothstep(d, 3, 10))
  return Math.min(base, lerp(fill, base, rim))
}

export function parkFloor(x, z) {
  if (x < first || x > last || z < 10 || z > 247) return -Infinity
  const d = z - edgeZ(x)
  if (x > quayEnd - 4 && d < 0) {
    const shore = shelfY(x, z) - Math.max(0, quayEnd - x - .49) * .97
    if (x >= quayEnd) return shore
    return Math.max(shore, walkY(x) - Math.max(0, -d - .86) * 1.07)
  }
  if (d < -6) return -Infinity
  if (d < 0) return walkY(x) - Math.max(0, -d - 0.86) * 1.07
  const back = z - backZ(x)
  if (back > 5) return -Infinity
  if (back > 0) return roadY(x) + 0.22 - 0.4 * back
  return landY(x, z)
}

export function inPark(x, z, margin = 0) {
  return x >= first - margin && x <= last + margin &&
    z >= edgeZ(x) - margin && z <= backZ(x) + margin
}
