import { MathUtils } from 'three'

const x0 = 635.8,
  z0 = -542.3,
  b = 0.4895,
  a = Math.sqrt(1 - b * b)

export const mainFrame = [x0, z0, b, a]

export const mainPoint = (u, v) => ({ x: x0 + a * u + b * v, z: z0 - b * u + a * v })

export const theaterGrade = {
  bounds: [398, -526, 585, -390],
  spacing(x, z) {
    if (mainBlock(x, z, -156, -118, -47, 4)) return 1.96
    if (mainBlock(x, z, -112, -90, -37, 2)) return 2.27
    return mainBlock(x, z, -256, -72, -10, 15) ? 2.82 : Infinity
  },
  height(x, z, y) {
    const u = (x - x0) * a - (z - z0) * b,
      v = (x - x0) * b + (z - z0) * a
    const { smoothstep, lerp } = MathUtils
    const wt =
      smoothstep(u, -257, -249) *
      (1 - smoothstep(u, -96, -76)) *
      smoothstep(v, -9, -1) *
      (1 - smoothstep(v, 7, 14))
    const slope = 3.91 - (u + 188) * 0.00248 - 0.49 * smoothstep(u, -156, -86)
    const street = lerp(y, slope - 0.034 * v, wt)
    if (u < -161 || u > -88 || v > 0) return street
    const yard = smoothstep(u, -160, -151) * (1 - smoothstep(u, -126, -117)) * smoothstep(v, -49, -41)
    const stairwell = 1 - smoothstep(Math.abs(u + 138.54), 3.88, 6.91)
    const stair = smoothstep(v, -36.9, -23.21)
    const west =
      lerp(7.16, slope - 0.011 * v, stair) -
      0.38 * stairwell * smoothstep(v, -36, -32) * (1 - smoothstep(v, -23, -21))
    const lane = smoothstep(u, -115, -108) * (1 - smoothstep(u, -94, -88)) * smoothstep(v, -41, -32)
    const east = slope - 0.023 * v
    const plaza = lerp(lerp(street, west, yard), east, lane)
    return lerp(street, plaza, 1 - smoothstep(v, -2, 0))
  },
}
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
  apron(
    18,
    false,
    [-313.43, -0.39, 8.42],
    [-275, -0.64, 8.69],
    [-251, -0.94, 8.68],
    [-127, -0.97, 9.14],
    [-96, -1, 8.86],
    [-24.16, -0.54, 7.99],
  )
  apron(18, true, [-41.2, -150.9, -126], [0.21, -150.98, -125.59])
  apron(18, true, [-31, -108.44, -93.71], [0.22, -108.56, -93.72])
  apron(17, true, [-36.22, -61.43, -54.17], [0.12, -61.5, -54.15])
  apron(17, false, [-24.55, -1.2, 8.04], [-18, -2.6, 8.1])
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

export function cinemaBlock(id) {
  return id === 39707475 || id === 158980136
}

export function mainBlock(x, z, left, right, back, front) {
  const u = (x - x0) * a - (z - z0) * b,
    v = (x - x0) * b + (z - z0) * a
  return u > left && u < right && v > back && v < front
}

export const millBlock = (x, z) => mainBlock(x, z, 0, 124, -42, 2) || mainBlock(x, z, 60, 186, -100, -62)
export const shopsBlock = (x, z) => mainBlock(x, z, -130, -57, -38, 1) || mainBlock(x, z, -49, -43, -55, -49)
