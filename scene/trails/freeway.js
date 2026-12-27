import { MathUtils } from 'three'
import { alignment, project, curve } from './alignment.js'
const { smoothstep, lerp } = MathUtils
export const fallsFrame = [1458, -810, 0.68, 0.733]
export const fallsGrid = project(fallsFrame)
export const northPier = -100.23,
  southPier = 53.499
export const freewayNorth = -219.425,
  freewaySouth = 157.42
export const roadNorth = -853.71,
  roadSouth = 834.17
export const freeway = alignment(
  fallsFrame,
  [
    [roadNorth, 140.09, -0.381],
    [-731, 92.13, -0.295],
    [-591, 48.05, -0.25],
    [-501.232, 26.052, -0.25],
    [-414, 6.851, -0.195],
    [-346, -1.935, -0.058],
    [-302, -3.27, -0.003],
    [-212, -2.63, 0.0092],
    [90, -0.61, 0.0061],
    [156, -1.287, -0.065],
    [215, -9.16, -0.204],
    [270, -23.19, -0.302],
    [311, -37.109, -0.39],
    [382, -70.235, -0.505],
    [433.12, -96.59, -0.523],
    [598.19, -184.28, -0.479],
    [726.67, -240.12, -0.342],
    [roadSouth, -268.21, -0.229],
  ],
  [
    [roadNorth, 5.427, -0.00347],
    [-780, 4.862, -0.01],
    [-665, 3.982, -0.014],
    [-559.803, 2.369, -0.017],
    [-501.232, 1.62, 0],
    [-452, 1.61, 0.001],
    [-414, 1.908, 0.011],
    [-362, 2.971, 0.026],
    [-308, 4.745, 0.033],
    [-239, 7.428, 0.0409],
    [-188, 9.457, 0.0384],
    [-113, 11.723, 0.0221],
    [-47, 12.874, 0.0113],
    [-6, 13.092, 0.0002],
    [54, 12.796, -0.011],
    [121, 11.939, -0.014],
    [161, 11.376, -0.013],
    [230, 10.594, -0.008],
    [311, 10.135, -0.002],
    [384, 9.93, -0.007],
    [433.12, 9.47, -0.017],
    [555, 6.46, -0.017],
    [727.4, 4.732, -0.009],
    [roadSouth, 3.088, -0.013],
  ],
)
export const northGate = -219.16,
  southGate = 166.71
export const halfDeck = 13.763
export const separator = (t) =>
  1.109 + 1.065 * (1 - smoothstep(t, -241, -170)) + 0.523 * smoothstep(t, 122, 169)
export function roadAt(t) {
  const row = freeway.at(t)
  const gap = separator(t)
  const span = halfDeck + gap
  const slope = 0.05 * smoothstep(t, 35, 133) * (1 - smoothstep(t, 395, 455))
  const lean = -0.021 * (1 - smoothstep(t, -248, -151))
  const base = slope * 0.492 + lean
  const crossfall = (s, u) => {
    const roll = base * s * span + u * (slope + lean)
    const crown = 0.113 - 0.01856 * Math.abs(u - s * 2.756)
    return roll + crown * (1 - smoothstep(Math.abs(lean) + slope, 0.004, 0.048))
  }
  const deck = (side, u, h = 0) => row.point(side * span + u, h + crossfall(side, u))
  const world = (side, u, h = 0) => row.world(side * span + u, h + crossfall(side, u))
  return { ...row, deck, top: world, gap, span, crossfall }
}

export const bluffWest = -45.481,
  bluffEast = 35.237
const bend = [
  [-160, 270.877, -0.207],
  [-82, 254.49, -0.223],
  [-71.886, 252.039, -0.326],
  [-56.445, 244.526, -0.365],
  [-50.314, 242.931, -0.095],
  [bluffWest, 242.694, -0.05329],
  [bluffEast, 238.391, -0.05329],
  [44.1, 238.128, 0],
  [70.67, 241.982, 0.03],
  [98.14, 238.923, -0.091],
  [112, 239.31, 0.167],
]
const pathGrade = [
  [-160, 4.546, 0.0003],
  [-115, 4.584, -0.0021],
  [-79, 4.203, -0.0193],
  [-57, 3.749, -0.0036],
  [bluffWest, 3.778, -0.00361],
  [bluffEast, 3.434, -0.00378],
  [54, 3.37, -0.0042],
  [76, 3.223, -0.0159],
  [102, 2.485, -0.045],
  [130, 1.193, -0.048],
]
export const bluffLane = (u) => curve(bend, u)[0]
export const bluffLevel = (u) => curve(pathGrade, u)[0]
export const bluffAt = (u, d = 0, h = 0) => [u, bluffLevel(u) + h, bluffLane(u) + d]
export function bluffPoint(u, d = 0, h = 0) {
  const [, y, v] = bluffAt(u, d, h)
  const [x, z] = fallsGrid.forward(u, v)
  return [x, y, z]
}
export const universityStart = -26.88,
  universityEnd = 42.546
const skew = 0.2424,
  length = Math.hypot(1, skew)
const universityT = (u) => -416 + skew * u
const universityZ = (u) => 8.208 - 0.00338 * u - 0.000017 * u * u
export function universityAt(u) {
  const point = (d, h = 0) => [u - (skew * d) / length, universityZ(u) + h, universityT(u) + d / length]
  const world = (d, h = 0) => {
    const [a, y, b] = point(d, h)
    const [x, z] = fallsGrid.forward(a, b)
    return [x, y, z]
  }
  const [x, , z] = world(0)
  return { x, z, point, world }
}
function universityGrade(u, v, h) {
  const d = (v - universityT(u)) / length
  const a = u + (skew * d) / length
  const end = Math.max(universityStart - a, a - universityEnd)
  const ramp =
    smoothstep(end, -2.236, -0.553) *
    (1 - smoothstep(end, 12.4, 21.34)) *
    (1 - smoothstep(Math.abs(d), 11.959, 21.359))
  return lerp(h, universityZ(a) - 0.047, ramp)
}
const bore = (u, v, h) => {
  if (u < -154 || u > 121 || v < 207 || v > 285) return h
  const d = Math.abs(v - bluffLane(u))
  const face = Math.max(bluffWest - u, u - bluffEast)
  const curb = smoothstep(face, -1, 10)
  const flare = Math.min(5.734, Math.max(0, face) * 0.848) * (1 - smoothstep(face, 8, 16))
  const floor = bluffLevel(u) - 0.059
  const apron =
    (1 - smoothstep(d, 3.437 + flare + 1.51 * curb, 5.168 + flare + 8.235 * curb)) *
    smoothstep(u, -153, -101) *
    (1 - smoothstep(u, 88, 120))
  const cut = lerp(h, floor, apron)
  if (face < -12 || face > 10.8) return cut
  const bank =
    smoothstep(d, 3.589 + flare, 4.813 + flare) *
    (1 - smoothstep(d, 9.158 + flare, 15.382 + flare)) *
    smoothstep(face, -12, -4) *
    (1 - smoothstep(face, 6, 10.8))
  const cap = floor + Math.max(0.043, 3.682 - 0.436 * face) + 0.047 * (d - 5 - flare)
  return lerp(cut, cap, bank)
}
export const freewayGrade = {
  bounds: [902, -1625, 1904, 59],
  spacing(x, z) {
    const [u, v] = fallsGrid.inverse(x, z)
    if (u > -106 && u < 91 && v > 224 && v < 265) {
      const d = Math.abs(v - bluffLane(u))
      const face = Math.max(bluffWest - u, u - bluffEast)
      if (d < 7.481 && Math.abs(face) < 5.652) return 0.699
      if (face < 0 && d < 6.649) return d > 1.823 ? 1.186 : 3.641
      if (d < 10.1 && face < 13) return 1.702
      if (d < 18) return 3.712
    }
    if (v < -379 && v > -454 && u > -53 && u < 65) {
      const d = (v - universityT(u)) / length
      const a = u + (skew * d) / length
      const edge = Math.min(Math.abs(a - universityStart), Math.abs(a - universityEnd))
      if (Math.abs(d) < 13.3 && edge < 3.383) return 1.058
      if (Math.abs(d) < 21.2 && edge < 13) return 3.415
    }
    if (v < -896 || v > 878 || (v > -138 && v < 69)) return Infinity
    const r = freeway.distance(u, v)
    if (r > 56) return Infinity
    if ((v > 109 && v < 163) || (v < -258 && v > -314)) return 4.364
    if (r > 22.7 && r < 39.7) return v > 570 ? 4.926 : 6.821
    return 14.42
  },
  height(x, z, h) {
    const [u, v] = fallsGrid.inverse(x, z)
    if (v < -907 || v > 883 || (v > -138 && v < 69)) return h
    if (freeway.distance(u, v) > 56) return v < -358 ? universityGrade(u, v, h) : bore(u, v, h)
    const [w, t] = freeway.local(x, z)
    if (Math.abs(w) > 52) return v < -358 ? universityGrade(u, v, h) : bore(u, v, h)
    const { y, span, crossfall } = roadAt(t)
    const r = Math.abs(w)
    const s = w < 0 ? -1 : 1
    const side = y + crossfall(s, w - s * span) - 0.857
    const weight =
      (1 - smoothstep(r, 32.374, 43.291)) *
      smoothstep(t, freewaySouth - 7.72, freewaySouth + 1.77) *
      (1 - smoothstep(t, roadSouth + 6, roadSouth + 29.01))
    const north =
      (1 - smoothstep(r, 32.945, 46.55)) *
      (1 - smoothstep(t, -311, -279)) *
      smoothstep(t, roadNorth - 29, roadNorth - 5)
    let yard = lerp(h, side, Math.max(weight, north))
    if (t < -191 && t > -327) {
      const under =
        smoothstep(t, -313, -293) * (1 - smoothstep(t, -221, -193)) * (1 - smoothstep(r, 27.564, 36.5))
      yard = lerp(yard, Math.min(yard, 0.312), under)
    }
    if (t > 74 && t < 159) {
      const route = -3.971 - 0.012 * u
      const park =
        (1 - smoothstep(Math.abs(v - 122.43), 9.1, 15.017)) * (1 - smoothstep(Math.abs(u), 33.729, 49.125))
      yard = lerp(yard, route, park)
    }
    if (v < -368) return universityGrade(u, v, yard)
    if (t < -248 && t > -325) {
      const d = v + 287.057 - u * 0.243
      const street = (1 - smoothstep(Math.abs(d), 10.942, 15.91)) * (1 - smoothstep(Math.abs(u), 32, 47))
      yard = lerp(yard, 0.014 + 0.000344 * u * u, street)
    }
    const profile = bore(u, v, yard)
    return t > 207 && t < 276 && r < 30.5 ? Math.min(profile, side) : profile
  },
}
