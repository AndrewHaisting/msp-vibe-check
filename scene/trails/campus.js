import { MathUtils } from 'three'
export const universityFrame = [2220.392, -877.564, -0.299, 0.954]
const [x, z, a, b] = universityFrame
const k = 1 / Math.hypot(a, b)
const dx = a * k,
  dz = b * k
export const eastEnd = -154.51,
  westEnd = 258.61
export const walk = (t) => 9.983 - 0.004976 * t
export const roadway = (t) => walk(t) - 6.24
export const towardCampus = (u, t) => [x + dz * u + dx * t, z - dx * u + dz * t]
export const fromCampus = (u, t) => [(u - x) * dz - (t - z) * dx, (u - x) * dx + (t - z) * dz]
export function onCampus(u, t, h = walk(t)) {
  const [x, z] = towardCampus(u, t)
  return [x, h, z]
}
export function underWashington(x, z) {
  if (x < 2085 || x > 2340 || z < -1120 || z > -539) return false
  const [u, t] = fromCampus(x, z)
  if (t > 258) return Math.abs(u) < 19.4 && t < 318
  if (t < -154) return (t > -166 && u > -23 && u < 23) || (t > -221 && u > -24 && u < 12)
  return u < 13 && u > -15
}
export function northEdge(t) {
  return (
    -11.22 - 2.51 * (1 - MathUtils.smoothstep(t, eastEnd, -98)) - 2.32 * MathUtils.smoothstep(t, 207, westEnd)
  )
}
export function approachLevel(t) {
  if (t > westEnd) return roadway(westEnd) + (t - westEnd) * 0.0057
  if (t < eastEnd) return roadway(eastEnd) + (eastEnd - t) * 0.0291
  return roadway(t)
}
const { smoothstep: ramp, lerp } = MathUtils
export const crossGrade = (u, t) =>
  walk(westEnd) - 0.0118 * Math.min(26, t - westEnd) - 0.0093 * u * ramp(t, westEnd, 274)
export const terraceGrade = (u, t) => walk(eastEnd) + Math.max(0, eastEnd - t) * 0.0135
export const campusGrades = {
  bounds: [1990, -1185, 2348, -464],
  spacing(x, z) {
    const [u, t] = fromCampus(x, z)
    if (t > 240 && t < 341 && u > -68 && u < 62) return 2.873
    if (t < -144 && t > -257 && u > -114 && u < 20) return 2.471
    return Infinity
  },
  height(x, z, h) {
    const [u, t] = fromCampus(x, z)
    if (t < -144) {
      const d = t + 217.19 - 0.227 * (u + 34.43)
      const near = (1 - ramp(u, -32, -22)) * ramp(u, -111, -77)
      const y = 11.621 + Math.min(48, -34.43 - u) * 0.023
      const street = (1 - ramp(Math.abs(u), 10.99, 14.1)) * ramp(t, -237, -221) * (1 - ramp(t, -158, -152))
      const ground = lerp(h, approachLevel(t) - 0.393, street)
      return lerp(ground, y, near * (1 - ramp(Math.abs(d), 5.1, 18)))
    }
    if (t > 239) {
      const north = ramp(u, -67, -44) * (1 - ramp(u, -23, -17)) * ramp(t, 244, 269)
      const south = ramp(u, 13, 20) * (1 - ramp(u, 31, 54)) * ramp(t, 250, 276)
      const west = ramp(t, 290, 308) * ramp(u, -29, -17) * (1 - ramp(u, 19, 38))
      const weight = Math.max(north, south, west) * (1 - ramp(t, 312, 335))
      const grade = crossGrade(u, t) - 0.071 - 0.031 * Math.max(0, Math.abs(u) - 25)
      const terrace = lerp(h, grade, weight)
      const street = (1 - ramp(Math.abs(u), 10.971, 14.4)) * ramp(t, 239, 250) * (1 - ramp(t, 311, 315))
      return lerp(terrace, Math.min(terrace, approachLevel(t) - 0.36), street)
    }
    return h
  },
}
