import { MathUtils } from 'three'
import { alignment } from './alignment.js'

export const tenthFrame = [1518, -884, 0.76, 0.65]
export const tenthEast = -265.35,
  tenthWest = 382.11
export const tenthBents = [198.67, 215.8, 232.98, 257.47, 267.649, 286.716, 305.67, 324.789, 342.813]
const plan = [
  [tenthEast, 43.003, -0.354],
  [-187, 14.988, -0.354],
  [-114, -1.744, -0.098],
  [-89, -3.435, -0.04536],
  [74, -10.849, -0.04538],
  [134, -16.826, -0.1879],
  [181, -29.773, -0.346],
  [318, -77.36, -0.344],
  [345, -85.164, -0.221],
  [tenthWest, -90.45, -0.057],
]
const profile = [
  [tenthEast, 8.811, 0.0206],
  [-240, 9.315, 0.0186],
  [-207, 9.726, 0.0075],
  [0, 11.339, 0.00749],
  [166, 12.547, 0.0085],
  [279, 13.842, 0.0117],
  [313, 14.091, 0],
  [346, 13.75, -0.0164],
  [tenthWest, 12.885, -0.03283],
]
export const tenthPath = alignment(tenthFrame, plan, profile)
const { smoothstep, lerp } = MathUtils
export const walkUp = -6.448,
  median = 1.986,
  track = 2.599,
  walkDown = 6.563
export const trackCenter = (walkDown + track) / 2
const ties = [
  [1350.1, -1093.2, tenthEast, trackCenter, 1.977],
  [1344.3, -1089.4, tenthEast, -2.249, 4.244],
  [1352.5, -1094.6, tenthEast, 8.17, 1.579],
  [1338.3, -1085.6, tenthEast, -8.137, 1.644],
  [1754.8, -571, tenthWest, trackCenter, 1.977],
  [1755.4, -574.8, tenthWest, 8.17, 1.574],
  [1746.4, -559.3, tenthWest, -8.157, 1.634],
]
export function tieTenth(line, half) {
  for (let last = 0; last <= 1; last++) {
    const p = last ? line.at(-1) : line[0]
    if (p.x < 1338 || p.x > 1756 || p.z > -559 || p.z < -1095) continue
    const westRoad = p.x === 1749.5 && p.z === -565.1
    const tie = westRoad
      ? [0, 0, tenthWest, last ? -0.115 : -4.34, 2.143]
      : ties.find(([x, z]) => p.x === x && p.z === z)
    if (!tie) continue
    const [, , t, u, radius] = tie
    const { world } = tenthPath.at(t)
    const [x, , z] = world(u, 0, t > 0 ? -0.386 : 0.386)
    const b = last ? line.at(-2) : line[1]
    const d = Math.hypot(x - b.x, z - b.z)
    const k = Math.min(0.67, 9 / d)
    const a = { x, z, half: radius, y: null },
      q = { x: lerp(x, b.x, k), z: lerp(z, b.z, k), half: lerp(radius, half, 0.55), y: null }
    const [m, , n] = world(u, 0, t > 0 ? 1.212 : -1.212)
    const joint = { x: m, z: n, half: radius, y: null }
    if (last) line.splice(-1, 1, q, joint, a)
    else line.splice(0, 1, a, joint, q)
    line[0].station = 0
    for (let i = 1; i < line.length; i++) {
      const A = line[i - 1],
        B = line[i]
      B.station = A.station + Math.hypot(B.x - A.x, B.z - A.z)
    }
  }
}
export const tenthLandings = [tenthEast, tenthWest].map((t, i) => {
  const dir = i ? 1 : -1
  const { x, z, dx, dz, y } = tenthPath.at(t)
  const across = (X, Z) => (X - x) * dz - (Z - z) * dx
  const along = (X, Z) => dir * ((X - x) * dx + (Z - z) * dz)
  const bounds = [x - 82, z - 82, x + 82, z + 82]
  return {
    bounds,
    spacing(X, Z) {
      const l = along(X, Z),
        u = Math.abs(across(X, Z))
      if (l < -29 || l > 58 || u > 26) return Infinity
      return Math.abs(l) < 5 && u < 14 ? 0.882 : 2.963
    },
    height(X, Z, h) {
      const l = along(X, Z),
        u = across(X, Z)
      const width = Math.abs(u)
      if (l < -31 || l > 56 || width > 26) return h
      const slope = i ? 0.034 : 0.0217
      const top =
        y -
        0.044 -
        slope * Math.max(0, l) +
        0.149 * (1 - smoothstep(l, 0, 5)) * smoothstep(Math.max(walkUp - u, u - walkDown), -0.192, 0.223)
      const edge = 1 - smoothstep(width, 10.93, 19.3)
      const abut = top - 5.824 * smoothstep(-l, 0.06, 5.42)
      const shoulder = lerp(h, abut, edge * smoothstep(l, -7.9, -3.6) * (1 - smoothstep(l, 18, 55)))
      const gap = 1 - smoothstep(Math.abs(l + (i ? 23.14 : 24.07)), i ? 7.45 : 6.04, 14.351)
      const lower = i ? 6.546 - 0.009 * u : 3.177 + 0.012 * u
      return lerp(shoulder, lower, gap * (1 - smoothstep(width, 13, 25)))
    },
  }
})
