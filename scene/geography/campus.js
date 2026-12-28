import { MathUtils } from 'three'
export const universityFrame = [2220.392, -877.564, -0.299, 0.954]
const [x, z, a, b] = universityFrame
const k = 1 / Math.hypot(a, b)
const dx = a * k,
  dz = b * k
export const bruininksBlock = (x, z) => Math.hypot(x - 2216.3125, z + 1063.75) < 8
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
export const transitEnd = -459
export const curvature = (t) => Math.max(0, Math.min(0.24, (-t - 189) * 0.004))
export const eastTrack = (t) => {
  const bend = Math.max(0, -t - 189)
  return bend > 60 ? 0.24 * (bend - 30) : 0.002 * bend * bend
}
export const transitLane = (d, t) => eastTrack(t) + d * Math.hypot(1, curvature(t))
const turnLength = (d) => 0.5 * (d * Math.hypot(1, d * 0.004) + 250 * Math.asinh(d * 0.004))
const arc = turnLength(60)
export const bendStart = -189 - arc
export function trainAt(s) {
  if (s >= -189) return s
  const d = -s - 189
  if (d >= arc) return -249 - (d - arc) / Math.hypot(1, 0.24)
  return -189 - (d - (turnLength(d) - d) / Math.hypot(1, 0.004 * d))
}
export function approachLevel(t) {
  if (t > westEnd) return roadway(westEnd) + (t - westEnd) * 0.0057
  if (t < eastEnd) {
    const r = Math.max(0, -t - 224),
      bend = Math.min(92, Math.max(0, r - 96))
    return (
      roadway(eastEnd) +
      (eastEnd - Math.max(t, -224)) * 0.0291 +
      0.0326 * Math.min(r, 96) +
      bend * (0.0326 - 0.000161 * bend) +
      0.003 * Math.max(0, r - 188)
    )
  }
  return roadway(t)
}
const { smoothstep: ramp, lerp } = MathUtils
export const crossGrade = (u, t) =>
  walk(westEnd) - 0.0118 * Math.min(26, t - westEnd) - 0.0093 * u * ramp(t, westEnd, 274)
export const terraceGrade = (u, t) => walk(eastEnd) + Math.max(0, eastEnd - t) * 0.0135
export function eastBranches(visit) {
  function lane(half, points) {
    let station = 0
    visit(
      0,
      half,
      points.map(([u, v, r], i) => {
        if (i) station += Math.hypot(u - points[i - 1][0], v - points[i - 1][1])
        const [x, z] = towardCampus(u, v)
        return { x, z, station, y: null, half: r }
      }),
      false,
      true,
    )
  }
  lane(3.36, [
    [8.3, -190.5, 3.633],
    [12.5, -202.5],
    [15.6, -207.6],
    [20.4, -212.1],
    [25.4, -215.5],
    [30.4, -217.3],
    [35.3, -217.5],
    [42.2, -217.2],
    [69.3, -216.4],
    [79.4, -215.6],
    [90, -213.3, 4.63],
  ])
  lane(3.23, [
    [69.3, -216.4, 3.9],
    [74.3, -212.2],
    [78.4, -206.3],
    [82.8, -200.7],
    [86.5, -190.5],
  ])
  lane(2.917, [
    [86.5, -190.5],
    [88.2, -204.1],
    [90, -213.3],
    [93.3, -217.6],
    [98.1, -222],
    [105.2, -225.2],
    [112.6, -225.9],
    [114.3, -226],
  ])
}
export const campusGrades = {
  bounds: [1990, -1347, 2470, -464],
  spacing(x, z) {
    const [u, t] = fromCampus(x, z)
    if (t > 240 && t < 341 && u > -68 && u < 62) return 2.873
    if (t < -144 && t > -257 && u > -114 && u < 122) return 2.471
    if (t < -245 && t > transitEnd - 12 && Math.abs(u - eastTrack(t)) < 22) return 3.17
    return Infinity
  },
  height(x, z, h) {
    const [u, t] = fromCampus(x, z)
    if (t < -144) {
      const d = t + 217.19 - 0.227 * (u + 34.43)
      const near = (1 - ramp(u, -32, -22)) * ramp(u, -111, -77)
      const y = 11.621 + Math.min(48, -34.43 - u) * 0.023
      const side = u - eastTrack(t)
      const junction =
        u > 0
          ? ramp(t, -221, -209) * (1 - ramp(t, -195, -180))
          : ramp(t, -203, -195) * (1 - ramp(t, -189, -177))
      const street =
        (1 - ramp(Math.abs(side), 12.49, 17.8)) *
        ramp(t, transitEnd - 4, transitEnd + 15) *
        (1 - ramp(t, -158, -152))
      const lane = approachLevel(t) - lerp(0.31, 0.061, junction)
      let ground = lerp(h, lane, street)
      const path =
        ramp(-side, 11.2, 12.1) *
        (1 - ramp(-side, 15.4, 18.3)) *
        ramp(t, -301, -278) *
        (1 - ramp(t, -221, -211))
      ground = lerp(ground, approachLevel(t) + 0.126, path)
      const tie = ramp(u, 9, 18) * (1 - ramp(u, 113, 122)) * ramp(t, -239, -223) * (1 - ramp(t, -202, -188))
      const slope = 6.187 - 0.036 * Math.min(30, Math.max(0, u - 24)) + 0.027 * Math.max(0, u - 68)
      const delta = Math.abs(t + 217.39 - 0.166 * Math.max(0, u - 69) - 0.018 * Math.max(0, u - 32))
      ground = lerp(ground, slope, tie * (1 - ramp(delta, 11, 22)))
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
