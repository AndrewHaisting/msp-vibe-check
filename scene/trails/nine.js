import { MathUtils } from 'three'
const { lerp, smoothstep } = MathUtils
export const nineFrame = [1716, -1010, 0.448, 0.894]
const [x, z, s, c] = nineFrame
const len = Math.hypot(s, c),
  dx = s / len,
  dz = c / len
export const nineEast = -133.4,
  nineWest = 154.4
export const nineLevel = 3.747
export const nineOffset = (t) => {
  if (t < 74) return 0.00565 * t + 0.062
  const d = t - 74
  return 0.4801 + 0.00565 * d - 0.002286 * d * d
}
export function nineAt(t) {
  const u = nineOffset(t)
  const tangent = 0.00565 - 0.004572 * Math.max(0, t - 74)
  const a = 1 / Math.hypot(1, tangent),
    b = tangent * a
  const point = (l, h = 0, d = 0) => [u + a * l + b * d, nineLevel + h, t - b * l + a * d]
  const world = (l, h = 0, d = 0) => {
    const [p, y, q] = point(l, h, d)
    return [x + dz * p + dx * q, y, z - dx * p + dz * q]
  }
  const [X, , Z] = world(0)
  return { u, t, point, world, x: X, z: Z, dx: dz * b + dx * a, dz: dz * a - dx * b }
}
function frame(X, Z) {
  const u = (X - x) * dz - (Z - z) * dx
  const t = (X - x) * dx + (Z - z) * dz
  if (t > 0) {
    const v = t - nineWest,
      w = u + 14
    return [0.914 * w + 0.405 * v, 0.914 * v - 0.405 * w, 1]
  }
  const d = nineEast - t
  const k = Math.max(0, d)
  const ax = k <= 21.4 ? k * 0.0841 : k <= 40.3 ? 1.8 + (k - 21.4) * 0.26984 : 6.9 + (k - 40.3) * 0.399
  return [u - ax, d, -1]
}
export const nineGrade = {
  bounds: [1566, -1292, 1834, -779],
  spacing(x, z) {
    const [u, d, side] = frame(x, z)
    if (d < -13 || d > (side > 0 ? 68 : 117) || Math.abs(u) > 25) return Infinity
    return d < 6 && Math.abs(u) < 10 ? 0.87 : 2.72
  },
  height(x, z, h) {
    const [u, d, side] = frame(x, z)
    const west = side > 0
    const top = west
      ? 3.719 - 0.0054 * Math.max(0, d - 12) - 0.021 * Math.max(0, d - 30)
      : 3.724 + 0.071 * smoothstep(d, 0, 20) - 0.0076 * Math.max(0, d - 25)
    const b = west ? 6.15 : 7.241
    const span = Math.abs(u)
    const weight =
      (1 - smoothstep(span, b, b + (west ? 17 : 10))) *
      smoothstep(d, west ? -9.1 : -7.32, -1.08) *
      (1 - smoothstep(d, west ? 34 : 68, west ? 67 : 117))
    const crown = top - Math.max(0, span - 4.82) * 0.343 - Math.max(0, -d - 0.47) * 1.21
    return lerp(h, crown, weight)
  },
}
