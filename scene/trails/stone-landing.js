import { MathUtils } from 'three'

const { smoothstep: ramp, lerp } = MathUtils
const frames = [
  [698.3, -12.1, 0.8858, 0.464, 0.0],
  [985.9, -560.2, 0.3176, 0.94822, 0.55],
]

export function stoneApron(index, u, v) {
  const [x, z, c, s, offset] = frames[index]
  u += offset
  v += 1.482
  return { x: x + c * u + s * v, z: z - s * u + c * v }
}

export const stoneLandings = frames.map(([x, z, c, s, offset], i) => {
  function local(a, b) {
    const u = (a - x) * c - (b - z) * s - offset
    const v = (a - x) * s + (b - z) * c - 1.482
    return [i ? u : -u, v]
  }
  const edge = (u, v) => Math.max(-u - 1.28, u - (i ? 41 : 24), Math.abs(v) - 12)
  return {
    bounds: i ? [970, -611, 1021, -549] : [665, -32, 716, 17],
    spacing(x, z) {
      const [u, v] = local(x, z)
      if (edge(u, v) > 4) return Infinity
      if (u < 3 && Math.abs(v) < 6.61) return 0.52
      if (u < 12) return 0.94
      return 2.18
    },
    height(x, z, h) {
      const [u, v] = local(x, z)
      const near = ramp(u, -1.61, -0.46)
      if (i) {
        const path = Math.abs(v + 1.5 - 0.05 * u)
        const border = lerp(Math.abs(v) - 4.42, path - 3.53, ramp(u, 2.4, 13))
        const down = ramp(u, 18, 42)
        const beyond = 1 - ramp(border, 0, 1.37 + 4 * ramp(u, 0, 12))
        const grade = 1.131 - Math.max(0, u - 0.8) * 0.0128
        return lerp(h, grade, near * (1 - down) * beyond)
      }
      const path = 1 - ramp(u, 10, 24)
      const shoulders = ramp(v, -9.18, -4.63) * (1 - ramp(v, 5.32, 13))
      return lerp(
        h,
        1.462 + 0.013 * Math.max(0, u - 1) + 0.009 * Math.max(0, v - 2) * ramp(u, 0, 1.4),
        path * near * shoulders,
      )
    },
  }
})

export function stoneWalks(visit) {
  for (const i of [0, 1]) {
    const points = i
      ? [
          [-0.18, 0, 4.24],
          [2.2, 0, 4.31],
          [8, -0.72, 3.65],
          [13.2, -0.86, 2.5],
        ]
      : [
          [0.17, 0, 4.32],
          [-3.69, 0.65, 4.87],
          [-9, 2.812, 2.1],
          [-12, 2.86, 1.66],
        ]
    const line = []
    let station = 0
    for (const [u, v, half] of points) {
      const p = stoneApron(i, u, v)
      const prev = line.at(-1)
      if (prev) station += Math.hypot(prev.x - p.x, prev.z - p.z)
      line.push({ ...p, half, station, y: null })
    }
    visit(16, 4.32, line, false, true)
  }
}
