import { MathUtils } from 'three'

const { lerp, smoothstep } = MathUtils
const x0 = -135.82,
  z0 = -160.44
const angle = Math.atan2(-0.1378, 0.9904)
const c = Math.cos(angle),
  s = Math.sin(angle)
export const fieldFrame = [x0, z0, s, c]
export function fieldPoint(u, v) {
  return { x: x0 + u * c + v * s, z: z0 - u * s + v * c }
}
export function fieldElevation(u, v) {
  return 8.173 + 0.00434 * u + 0.0089 * v
}
const local = (x, z) => [(x - x0) * c - (z - z0) * s, (x - x0) * s + (z - z0) * c]
function edge(u, v) {
  return Math.max(Math.abs(u) - 55.1, v - 31.86, -v - 30.34)
}
export const fieldGrade = {
  bounds: [-204, -211, -66, -108],
  spacing(x, z) {
    const [u, v] = local(x, z)
    const d = edge(u, v)
    if (d < -6 || d > 7) return Infinity
    return v > 29 || Math.abs(u) > 54 ? 1.62 : 2.44
  },
  height(x, z, y) {
    const [u, v] = local(x, z)
    const d = edge(u, v)
    const ramp = Math.max(0, v - 32) * 0.37
    return lerp(fieldElevation(u, v) + ramp, y, smoothstep(d, 0.4, v > 31 ? 5.48 : 6.93))
  },
}
export const fieldTurf = [
  [-54.96, -29.64],
  [54.96, -29.64],
  [54.96, 30.3],
  [-54.96, 30.3],
  [-54.96, -29.64],
].map(([u, v]) => {
  const { x, z } = fieldPoint(u, v)
  return [x, z]
})
