import { MathUtils } from 'three'
import { backZ } from '../parkway/grade.js'
import { roadY, last } from '../parkway/profile.js'
import { project } from './alignment.js'

export const millFrame = [591.6, 71.5, 0.4896, 0.872]
export const { forward: plazaPoint, inverse: plazaLocal } = project(millFrame)
const { lerp, smoothstep } = MathUtils
const stepProfile = [
  [-5.4, 2.34],
  [-1.8, 2.34],
  [1.4, 3.76],
  [3.9, 3.76],
  [7.35, 5.48],
  [8.35, 5.48],
  [11.6, 7.24],
  [15.8, 7.24],
]

function landing(v) {
  for (let i = 1; i < stepProfile.length; i++) {
    const [a, y] = stepProfile[i - 1],
      [b, h] = stepProfile[i]
    if (v <= b) return lerp(y, h, Math.max(0, (v - a) / (b - a)))
  }
  return 7.24
}

export const plazaGrade = {
  bounds: [505, 46, 643, 141],
  spacing(x, z) {
    const [u, v] = plazaLocal(x, z)
    if (u < -75 || u > 39 || v < -16 || v > 20) return Infinity
    if (u >= -64 && u < -25 && v > -3 && v < 15.8) return 1.08
    return v < 3.5 ? 1.67 : 2.55
  },
  height(x, z, y) {
    const [u, v] = plazaLocal(x, z)
    if (u < -80 || u > 41 || v < -16 || v > 22) return y
    const d = z - backZ(Math.min(last, x))
    const width = smoothstep(u, -80, -57) * (1 - smoothstep(u, 24, 41))
    const curb = smoothstep(d, -1.35, 0.17)
    const front = lerp(
      roadY(Math.min(x, last)) + 0.15,
      2.319,
      smoothstep(d, -0.66, Math.max(1.9, -backZ(x) + z - v - 3.9)),
    )
    const top = 6.96 - 0.018 * Math.max(0, u - 6)
    const wall = lerp(front, top, smoothstep(v, 1.8, 12.4))
    const steps = landing(v) - 0.175 * smoothstep(v, -1.82, -1.4) * (1 - smoothstep(v, 11.2, 11.62))
    const seat = 3.19 + Math.max(0, v - 1.3) * 0.329
    const back = lerp(Math.min(seat, 7.21), steps, smoothstep(u, -43, -37.45))
    const lower = lerp(front, back, smoothstep(v, -3.87, -1.89))
    const park = lerp(lower, wall, smoothstep(u, -31.8, -25.4))
    const blend = width * curb * (1 - smoothstep(v, 15.975, 20.25))
    return lerp(y, park, blend)
  },
}

export function generalMillsPlaza(visit) {
  function apron(a, b, l, r) {
    const line = [a, b].map((u, i) => {
      const [x, z] = plazaPoint(u, (l + r) / 2)
      return { x, z, station: i * (b - a), y: null }
    })
    visit(17, (r - l) * 0.5, line, false, true)
  }
  apron(-34.2, 4.88, -6.27, 0.14)
  apron(4.58, 25, -3.97, 0.11)
  apron(-31.04, -27.48, -16.85, -5.77)
  apron(3.71, 5.57, -15.23, -5.79)
  apron(-6.8, -2.236, 11.46, 15.78)
  apron(-38.37, -33.76, -6.28, -1.58)
  apron(-31.3, -25.45, -0.37, 8.42)
}
