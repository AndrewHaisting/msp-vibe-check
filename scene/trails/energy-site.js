import { MathUtils } from 'three'
const { lerp, smoothstep: fade } = MathUtils
export const plantFrame = [1634.546, -1081.032, 0.165452, 0.986376]
export const schoolFrame = [1667.118, -1163.346, -0.178, 0.984]
export const energyBlock = (x, z) =>
  Math.hypot(x - 1687.667, z + 1163.583) < 6 ||
  Math.hypot(x - 1629.42, z + 1115.042) < 6 ||
  Math.hypot(x - 1616.75, z + 1157) < 6
export function project([x, z, s, c]) {
  const k = 1 / Math.hypot(s, c)
  const dx = s * k,
    dz = c * k
  return {
    forward: (u, v) => [x + u * dz + v * dx, z - u * dx + v * dz],
    inverse: (u, v) => [(u - x) * dz - (v - z) * dx, (u - x) * dx + (v - z) * dz],
  }
}
export const cutLine = [
  [-31.8, -67.4],
  [-29.2, -44.6],
  [-27.7, -36.8],
  [-21.1, -18],
  [-13.3, -17.8],
]
export const cutLevel = (v) => 10.617 + 0.027 * (v + 25)
function marginAt(v) {
  let [a, b] = cutLine[0]
  for (let i = 1; i < cutLine.length - 1; i++) {
    const [u, t] = cutLine[i]
    if (v <= t) return lerp(a, u, (v - b) / (t - b))
    a = u
    b = t
  }
  return a
}
const ed = project(schoolFrame)
const plant = project(plantFrame)
export const energyGrade = {
  bounds: [1566, -1230, 1780, -1044],
  spacing(x, z) {
    const [u, v] = ed.inverse(x, z)
    if (u > -34 && u < -10 && v > -68 && v < -13 && (Math.abs(u - marginAt(v)) < 3 || Math.abs(v + 18) < 3))
      return 0.829
    if (u > -26 && u < 86 && v > -45 && v < 29) return 2.33
    const [a, b] = plant.inverse(x, z)
    if (a > -52 && a < 33 && b > -147 && b < 10) return 2.741
    return Infinity
  },
  height(x, z, h) {
    const [u, v] = ed.inverse(x, z)
    const top = 10.924 + 0.0204 * Math.max(0, u - 9) + 0.039 * Math.min(0, u + 4)
    const low = 4.033 + 0.087 * Math.max(0, u - 19) + 0.018 * Math.min(0, u + 2)
    const curb = lerp(low, top, 1 - fade(v, -20, -5.5))
    const margin = lerp(-15.4, -11.45, fade(v, 3, 17)) - 0.661 * Math.max(0, -v - 30)
    const edge = 21.31 - 0.335 * Math.max(0, u - 35)
    const bank =
      fade(u, margin - 6.33, margin) *
      (1 - fade(u, 76, 89)) *
      fade(v, -58, -41) *
      (1 - fade(v, edge, edge + 9.62))
    const apron = Math.max(u - marginAt(v), 0)
    const wallHeight = lerp(
      3.741 + 0.006 * v,
      cutLevel(v),
      fade(apron, 0.134, 1.91) * (1 - fade(v, -19.54, -17.871)),
    )
    const level = lerp(
      lerp(h, curb, bank),
      wallHeight,
      fade(u, marginAt(v) - 1.935, marginAt(v)) *
        (1 - fade(u, -13, -10)) *
        fade(v, -66, -57) *
        (1 - fade(v, -5, 1)),
    )
    const yard = lerp(
      level,
      3.74 + 0.006 * v,
      fade(u, -23.842, -20.8) *
        (1 - fade(u, -13.63, -12.23)) *
        fade(v, -17.57, -15.931) *
        (1 - fade(v, 0.136, 3.761)),
    )
    const [a, b] = plant.inverse(x, z)
    const wall = fade(a, -54, -31) * (1 - fade(a, 13, 21.5)) * fade(b, -149, -123) * (1 - fade(b, -57, -44))
    const slope = 1.297 + 0.012 * Math.max(0, b + 117) + 0.019 * Math.max(0, -a)
    return lerp(yard, slope, wall)
  },
}
