import { MathUtils } from 'three'
import { shore, bed } from '../river/shore.js'
import { trackBed } from './rail-bed.js'
import { island as road } from './hennepin-approaches.js'
import island from '../island.json' with { type: 'json' }

const { clamp, lerp, smoothstep } = MathUtils
const {
  datum: [x0, z0, step],
  levels,
} = island
function bluff(x, z) {
  const a = clamp((x - x0) / step, 0, levels[0].length - 1)
  const b = clamp((z0 - z) / step, 0, levels.length - 1)
  const i = Math.min(Math.floor(a), levels[0].length - 2)
  const j = Math.min(Math.floor(b), levels.length - 2)
  const row = (j) => lerp(levels[j][i], levels[j][i + 1], a - i)
  let y = 0.1 * lerp(row(j), row(j + 1), b - j)
  if (z >= -49 && x >= 35 && x <= 85) y = Math.min(y, 3.74 + 0.302 * (-z - 44))
  if (z >= -195.5 && z <= -51.28) {
    const k = road.findIndex((c) => c[0] < z)
    const f = (z - road[k - 1][0]) / (road[k][0] - road[k - 1][0])
    for (const col of [1, 3]) {
      const lane = lerp(road[k - 1][col], road[k][col], f)
      const h = lerp(road[k - 1][col + 1], road[k][col + 1], f)
      y = Math.min(y, h - 0.235 + Math.max(0, Math.abs(x - lane) - 8.19) * 0.216)
    }
  }
  return y
}

const west = [
  [-389.8, 4.1, 9.57],
  [-360, 10.4, 9.06],
  [-332, 16.3, 8.51],
  [-302.3, 20.6, 8.03],
  [-281.6, 22.1, 7.74],
  [-251.2, 22.3, 7.76],
  [-240.1, 22.4, 7.76],
  [-226.9, 22.2, 7.59],
  [-217.6, 22, 7.38],
  [-185.1, 21, 7.14],
  [-147.8, 19.5, 7.03],
  [-131.2, 17.9, 6.83],
  [-95.9, 14, 6.55],
  [-70, 9.4, 6.4],
  [-40.7, 2.5, 6.2],
  [-26.1, -2.4, 6.15],
  [-13.8, -9.7, 5.67],
  [6, -22.4, 4.18],
  [20.5, -28.5, 3.21],
  [34.9, -32, 2.66],
  [37.6, -32, 2.59],
  [82.8, -31.5, 2.27],
  [93.2, -31.5, 2.2],
  [112.8, -34.9, 2.35],
  [126.8, -41.2, 2.77],
  [139.3, -49.3, 3.31],
  [146.5, -56.1, 3.68],
  [151.8, -63.1, 3.94],
]
export function westIsland(x) {
  const i = west.findIndex(([u]) => u > x)
  if (i < 1) return null
  const [a, b, c] = west[i - 1],
    [p, q, r] = west[i]
  const f = (x - a) / (p - a)
  return [lerp(b, q, f), lerp(c, r, f)]
}

function shelf(x, z, h) {
  const cut = Math.min(x - x0, 210 - x, z0 - z, z + 264)
  if (cut < 0) return h
  const level = bluff(x, z)
  const onRamp = x > 21 && x < 105 && z > -219
  return lerp(h, onRamp ? level : Math.max(h, level), smoothstep(cut, 0, 9))
}

export const islandGrade = {
  bounds: [-390, -268, 255, 58],
  spacing(x, z) {
    if (x > 22 && x < 100 && z < -39 && z > -208) return 3.74
    if (x > -180 && x < 210 && z < -49 && z > -264) return 6.66
    if (x < -350 && z < -48) return Infinity
    const d = shore(x) - z
    if (d < 1 || d > 82) return Infinity
    return d < 15 ? 2.85 : 5.28
  },
  height(x, z, y) {
    const ground = shelf(x, z, y)
    const d = shore(x) - z
    if (d <= 1 || d >= 85) return ground
    const weights = smoothstep(x, -383, -348) * (1 - smoothstep(x, 236, 254))
    if (weights === 0) return ground
    let h = bed(x, d)
    const street = westIsland(x)
    if (street) {
      const [lane, rise] = street
      const v = lane - z
      const high = x > -20 ? 0.007 : 0.015
      const level = rise + Math.max(-0.05, v - 2.28) * high
      const shoulder = 1 - smoothstep(v, 10, x > 25 ? 19 : 39)
      h = lerp(h, level, shoulder * smoothstep(d, 7.4, Math.min(14, Math.max(10, shore(x) - lane - 3.5))))
    }
    const inland = smoothstep(d, 43, 73)
    const flat = street ? (1 - smoothstep(x, 139, 151)) * (1 - smoothstep(Math.abs(z - street[0]), 6, 26)) : 0
    h = lerp(h, ground, inland * (1 - flat))
    const underpass =
      (1 - smoothstep(Math.abs(x - 60.73), 23, 33)) * (1 - smoothstep(Math.abs(z + 31.78), 6.6, 10))
    h = lerp(h, 2.36, underpass)
    h = trackBed(x, z, h)
    return lerp(ground, h, weights * smoothstep(d, 2.2, 8.8))
  },
}
