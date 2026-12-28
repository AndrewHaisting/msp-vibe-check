import { MathUtils } from 'three'
import { project } from './alignment.js'

const { lerp, smoothstep } = MathUtils
export const riceEdge = [
  [-392, 146.8, 3.92],
  [-376, 149.6, 3.34],
  [-360.5, 155.1, 2.756],
  [-348.7, 158.3, 2.241],
  [-332.6, 160.2, 1.758],
  [-302.6, 165, 1.137],
  [-298.4, 165.7, 1.057],
  [-282.17, 168.61, 0.925],
  [-265.74, 171.56, 0.934],
  [-252.1, 174, 1.147],
  [-233.7, 177.8, 1.499],
  [-219.2, 178.2, 1.841],
  [-200.8, 178, 2.408],
  [-185.1, 176.6, 2.862],
  [-169.4, 174.3, 3.245],
]
export function reserveWharf(mark) {
  for (let i = 1; i < riceEdge.length; i++) {
    const [a, v] = riceEdge[i - 1], [b, w] = riceEdge[i]
    mark({ x: a, z: v + 1.5 }, { x: b, z: w + 1.5 }, 5.313)
    if (b < -190) mark({ x: a, z: v + 8.51 }, { x: b, z: w + 8.51 }, 5.813)
  }
}

export function riceProfile(x) {
  let i = 1
  while (i < riceEdge.length - 1 && riceEdge[i][0] < x) i++
  const [x0, a, b] = riceEdge[i - 1],
    [x1, c, d] = riceEdge[i]
  const t = (x - x0) / (x1 - x0)
  return [lerp(a, c, t), lerp(b, d, t)]
}
export const logFrame = [-470, 185, 0.287, 0.958]
const playGrid = project(logFrame)
const green = {
  bounds: [-501, 162, -439, 205],
  spacing(x, z) {
    const [u, v] = playGrid.inverse(x, z)
    return Math.abs(v) < 14 && Math.abs(u) < 26 ? 3.216 : Infinity
  },
  height(x, z, y) {
    const [u, v] = playGrid.inverse(x, z)
    const w = (1 - smoothstep(Math.abs(v), 10, 15)) * (1 - smoothstep(Math.abs(u), 23, 28))
    return lerp(y, 6.431 + 0.004 * v, w)
  },
}
const landing = {
  bounds: [-401, 137, -160, 227],
  spacing(x, z) {
    const d = z - riceProfile(x)[0]
    if (d < -3 || d > 46) return Infinity
    if (x > -269 && x < -169 && Math.abs(z - 199.5 - (x + 265.9) * 0.214) < 5.83) return 1.692
    return d < 2 ? 1.61 : d < 9 ? 2.28 : 4.81
  },
  height(x, z, y) {
    const [edge, grade] = riceProfile(x)
    const d = z - edge
    if (d < -3.043 || d > 47.22) return y
    const w = smoothstep(x, -400, -391) * (1 - smoothstep(x, -171, -161))
    const shelf = grade - 0.04 + 0.009 * Math.max(0, d) + 0.118 * smoothstep(d, 3.94, 6.83)
    const cap = lerp(-0.714, shelf, smoothstep(d, -1.048, 0.08))
    const road =
      184.7 + (x + 302.8) * 0.20685 + 6.3 * smoothstep(-x, 341, 365) + 17.91 * smoothstep(-x, 355, 393)
    const upper = road - edge + 6.41
    if (x > -267 && x < -169) {
      const dWall = z - 199.5 - (x + 265.9) * 0.214
      const j = (x + 266.23) / 2.48
      const terrace = Math.max(grade + 0.51, 5.116 - j * 0.0519 + Math.max(0, 6 - j) * 0.143)
      const rise = lerp(cap, terrace, smoothstep(dWall, 0.151, 1.785))
      const mix =
        smoothstep(x, -267, -265) * (1 - smoothstep(x, -211, -169)) * (1 - smoothstep(dWall, 4.329, 8.44))
      y = lerp(y, rise, mix * smoothstep(dWall, -3, 0))
      if (dWall > -1.741) return lerp(y, cap, w * (1 - smoothstep(dWall, -0.581, 0.031)))
    }
    return lerp(y, cap, w * smoothstep(d, -3.04, -1.502) * (1 - smoothstep(d, upper, upper + 6.13)))
  },
}
export const riceGrades = [green, landing]
export function westWalk(visit) {
  const line = []
  let station = 0
  for (const [x, z] of riceEdge.slice(3, 8)) {
    const a = line.at(-1)
    const walk = z + 1.843
    if (a) station += Math.hypot(x - a.x, walk - a.z)
    line.push({ x, z: walk, station, y: null })
  }
  line.unshift(
    { x: -363.42, z: 164.91, station: -15.791, y: null },
    { x: -358.664, z: 162.019, station: -10.139, y: null },
  )
  line.at(-1).z = 171.963
  line.at(-2).z = 168.115
  visit(5, 1.237, line, false, true)
}
