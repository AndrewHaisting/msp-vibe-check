import { MathUtils } from 'three'
import { mainFrame } from './main-street.js'

const { smoothstep, lerp } = MathUtils
const [x0, z0, s, c] = mainFrame
const fromMain = (x, z) => [(x - x0) * c - (z - z0) * s, (x - x0) * s + (z - z0) * c]
export const westFrame = [429.7, 144.6, 0.119 / Math.hypot(1, 0.119), 1 / Math.hypot(1, 0.119)]
const [x1, z1, s1, c1] = westFrame
export const firstPoint = (u, v) => ({ x: x1 + u * c1 + v * s1, z: z1 + v * c1 - u * s1 })
const fromFirst = (x, z) => [(x - x1) * c1 - (z - z1) * s1, (x - x1) * s1 + (z - z1) * c1]
export const mainLanding = {
  bounds: [335, -488, 445, -361],
  spacing(x, z) {
    const [u, v] = fromMain(x, z)
    if (u < -323 || u > -243 || v > 19 || v < -59) return Infinity
    if (Math.abs(v + 1.6) < 2.69 && u > -289 && u < -247) return 0.592
    if (v > -10 || Math.abs(u + 264) < 16) return 1.64
    return 3.37
  },
  height(x, z, h) {
    const [u, v] = fromMain(x, z)
    const d = Math.abs(u + 264.5)
    const terrace = smoothstep(u, -327, -301) * (1 - smoothstep(u, -251, -244))
    const main = 4.13 - v * 0.014 - (u + 266) * 0.00127
    const central = 13.94 + (v + 2.36) * 0.019
    const wall = smoothstep(v, -11, -2.5)
    const side = lerp(11.9, 9.45, wall) + 0.22 * smoothstep(u, -288, -279)
    const upper = lerp(side, central, 1 - smoothstep(d, 12.18, 14.68))
    const rim = lerp(-1.138, -0.45, smoothstep(d, 11.42, 13.14))
    const top = 1 - smoothstep(v, rim - 0.75, rim + 0.08)
    const wt = terrace * smoothstep(v, -60, -39) * (1 - smoothstep(v, 10, 18))
    return lerp(h, lerp(main, upper, top), wt)
  },
}

export const firstLanding = {
  bounds: [299, 117, 520, 286],
  spacing(x, z) {
    const [u, v] = fromFirst(x, z)
    if (u < -146 || u > 65 || v < -8 || v > 131) return Infinity
    if (Math.abs(u) < 23 && Math.abs(v) < 5) return 0.694
    if (Math.abs(u) < 27 && v < 45) return 1.93
    return 5.89
  },
  height(x, z, h) {
    const [u, v] = fromFirst(x, z)
    const start = smoothstep(u, -144, -91) * (1 - smoothstep(u, 38, 61))
    const near = 1 - smoothstep(v, 1, 30)
    const cross = 12.06 - 0.017 * (v - 35) - 0.009 * Math.max(0, u) - 0.003 * Math.max(0, -u - 42)
    const road = lerp(cross, 13.189 - v * 0.0318, near)
    const side = Math.max(-u - 16, u - 14, 0)
    const approach = 1 - smoothstep(side, 0, 26)
    const shoulder = 1 - smoothstep(u, 22, 54)
    const back = lerp(11 + Math.min(41, side) * 0.25, -0.526, approach)
    const wt =
      smoothstep(v, back - lerp(6, 1.2, approach), back) * (1 - smoothstep(v, 75, 122)) * start * shoulder
    return lerp(h, road, wt)
  },
}

export function thirdWalks(visit) {
  const walk = (kind, half, points) => {
    let station = 0
    const path = points.map(([x, z, w], i) => {
      if (i) station += Math.hypot(x - points[i - 1][0], z - points[i - 1][1])
      return { x, z, station, half: w || half, y: null }
    })
    visit(kind, half, path, false, true)
  }
  walk(20, 7.431, [
    [429.7, 144.6],
    [431.56, 154.6],
    [433.9, 164.7],
  ])
  walk(20, 7.441, [
    [404, -414.9],
    [383.2, -450.63],
  ])
  walk(21, 8.22, [
    [429.87, 166.38],
    [438.58, 175.79],
    [443.86, 177.7],
  ])
  walk(21, 1.389, [
    [423.3, 163.7],
    [430.01, 186.61],
  ])
  walk(21, 1.37, [
    [443.48, 160.9],
    [451.64, 176.04],
  ])
  walk(19, 1.048, [
    [423.3, 163.7],
    [430.01, 186.61],
  ])
  walk(19, 1.048, [
    [443.48, 160.9],
    [451.64, 176.04],
  ])
  for (const d of [-1, 1]) {
    const entry = (i, t, w) => {
      const p = firstPoint(i * d, t)
      return [p.x, p.z, w]
    }
    walk(17, 2.561, [
      entry(10.07, -0.26),
      entry(d < 0 ? 10.09 : 10.51, 5.15, 2.81),
      entry(d < 0 ? 9.74 : 11.73, 18.1, 2.934),
    ])
    const u = -264.5 + d * 10.05
    const onto = (u, v) => [x0 + u * c + v * s, z0 + v * c - u * s]
    walk(17, 2.664, [onto(u, -2.18), onto(u, -9), onto(u, -37.13)])
  }
}
