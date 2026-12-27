import { MathUtils } from 'three'

const x0 = 635.8,
  z0 = -542.3,
  b = 0.4895,
  a = Math.sqrt(1 - b * b)

export const mainFrame = [x0, z0, b, a]

export const mainPoint = (u, v) => ({ x: x0 + a * u + b * v, z: z0 - b * u + a * v })

export const millService = {
  bounds: [590, -648, 675, -545],
  spacing(x, z) {
    return mainBlock(x, z, -10, 59, -65, -32) ? 2.83 : Infinity
  },
  height(x, z, y) {
    const u = (x - x0) * a - (z - z0) * b,
      v = (x - x0) * b + (z - z0) * a
    const { smoothstep, lerp } = MathUtils
    const wt =
      smoothstep(u, -11, 0) *
      (1 - smoothstep(u, 49, 59)) *
      smoothstep(v, -63, -58) *
      (1 - smoothstep(v, -40, -34))
    const lane = 7.21 - Math.min(1.06, 0.029 * Math.max(0, u))
    const apron = smoothstep(u, -2, 7) * (1 - smoothstep(u, 37, 51)) * smoothstep(v, -47, -41)
    return lerp(y, lane - 2.12 * apron, wt)
  },
}

export function mainAprons(visit) {
  function apron(kind, side, ...crossSections) {
    let station = 0,
      previous
    const vertices = crossSections.map(([u, a, b]) => {
      const mid = (a + b) * 0.5
      const p = side ? mainPoint(mid, u) : mainPoint(u, mid)
      if (previous) station += Math.hypot(p.x - previous.x, p.z - previous.z)
      previous = p
      return { ...p, y: null, half: (b - a) * 0.5, station }
    })
    visit(kind, vertices[0].half, vertices, false, true)
  }
  apron(17, false, [-4.37, 1.65, 8.64], [31.51, 1.65, 11.91], [125.5, 1.65, 12.44])
  apron(17, true, [-37.72, -6.74, 0.66], [8.37, -6.3, 0.66])
  apron(16, false, [-8, -55, -48.76], [128, -54.42, -47.9])
  apron(17, false, [-5.84, -48.89, -35.23], [123.06, -48, -35.46])
  apron(17, false, [-4, -61, -55], [61.95, -61, -54.62])
  apron(17, false, [62, -65.63, -54.87], [181, -65.27, -54.27])
}

export function archLight(site, field, u, v, h) {
  const green = 0x242f2c
  const x = mainPoint(u, v)
  field.pool(x.x, x.z, 1.16)
  site.box(green, u, h + 3.3, v, 0.159, 6.94, 0.159)
  site.box(green, u, h + 0.44, v, 0.331, 1.13, 0.33)
  for (const y of [0.12, 0.88, 1.05, 6.51]) site.box(green, u, h + y, v, 0.37, 0.119, 0.352)
  let p = [u, h + 6.55, v]
  for (let j = 1; j <= 13; j++) {
    const a = (2.33 * j) / 13
    const q = [u, h + 6.55 + Math.sin(a) * 1.26, v + 1.26 * (1 - Math.cos(a))]
    site.beam(green, p, q, 0.121, 0.121)
    p = q
  }
  const y = p[1] - 0.31,
    t = p[2]
  site.box(green, u, y + 0.19, t, 0.135, 0.54, 0.139)
  site.box(green, u, y, t, 0.586, 0.141, 0.629)
  site.box(0xffdf99, u, y - 0.32, t, 0.327, 0.51, 0.34, 0.86, 4.32)
  site.box(green, u, y - 0.578, t, 0.426, 0.152, 0.42)
  for (const l of [-1, 1])
    for (const d of [-1, 1])
      site.beam(green, [u + 0.235 * l, y, t + 0.235 * d], [u + 0.147 * l, y - 0.56, t + 0.147 * d], 0.049)
}

export function mainBlock(x, z, left, right, back, front) {
  const u = (x - x0) * a - (z - z0) * b,
    v = (x - x0) * b + (z - z0) * a
  return u > left && u < right && v > back && v < front
}
