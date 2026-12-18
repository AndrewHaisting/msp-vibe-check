import { ashlar } from './ashlar.js'
import { sides } from './spans.js'

// Distances along OSM 23115958 from the west bank, in metres. Trace
// width changes on 746175003, estimating the less legible western piers.
// A straight vault between successive pier axes carries each chord.
const axes = [
  0, 17.5, 39.8, 64.2, 90, 114.8, 139.8, 165.4, 192, 221.3, 281.7, 312.7, 346.5, 378.3, 408.4, 433.7, 460.1,
  487, 513.7, 540.1, 567.1, 593.2, 618.3,
]
const way = [
  [698.3, -12.1],
  [721.4, -24.2],
  [740.2, -35.2],
  [749.8, -41.1],
  [759.3, -47.9],
  [771.7, -58],
  [787.3, -71.5],
  [796.2, -80.2],
  [803.8, -88.2],
  [811.1, -97.2],
  [820, -108.7],
  [825.9, -116.6],
  [832, -125.7],
  [837.7, -135.2],
  [842.6, -143.9],
  [852.9, -163.8],
  [872.3, -221],
  [985.9, -560.2],
]
const y = 1.18,
  base = -17.5,
  crown = y - 3.75,
  half = 4.02
const iron = 0x85443a,
  rail = 0x783729,
  cream = 0xd7c4a1
function trace(d) {
  for (let i = 1; i < way.length; i++) {
    const [x, z] = way[i - 1]
    const dx = way[i][0] - x,
      dz = way[i][1] - z
    const len = Math.hypot(dx, dz)
    if (d <= len || i === way.length - 1) return [x + (dx * d) / len, z + (dz * d) / len]
    d -= len
  }
}
function chord(a, b) {
  const [x, z] = trace(a),
    [X, Z] = trace(b)
  const length = Math.hypot(X - x, Z - z)
  const dx = (X - x) / length,
    dz = (Z - z) / length
  const point = (u, h, t) => [x + dx * t + dz * u, h, z + dz * t - dx * u]
  return { length, point, dx, dz }
}
function fitting(site, point) {
  function P(u, h, t) {
    const [x, , z] = point(u, h, t)
    return [x - 870, h, z + 200]
  }
  return {
    line: (color, a, b, ...args) => site.beam(color, P(...a), P(...b), ...args),
    post: (color, a, b, w, d = w, gain = 1) =>
      site.box(color, ...P(a[0], a[1] + b * 0.5, a[2]), w, b, d, gain),
    lamp: (u, h, t, ...args) => site.lamp(...P(u, h, t), ...args),
  }
}
function arch(quad, { length, point: P }, index) {
  const gap = index < 2 ? 3.56 : 4.3
  const span = length - gap
  const h = Math.min(11.66, 0.437 * span),
    r = (0.25 * span * span + h * h) / (2 * h)
  const angle = Math.asin((0.5 * span) / r),
    count = 2 * Math.floor((r * angle) / 0.62) + 1
  const center = length * 0.5,
    top = y - 0.54,
    mid = crown - r
  const low = mid + r * Math.cos(angle),
    dr = (2 * r * angle) / count
  for (let i = 0; i < count; i++) {
    const a = angle * ((2 * i) / count - 1),
      b = angle * ((2 * (i + 1)) / count - 1)
    const A = center + r * Math.sin(a),
      B = center + r * Math.sin(b)
    const ha = mid + r * Math.cos(a),
      hb = mid + r * Math.cos(b)
    // Vault lining, with joints staggered across the bridge.
    quad(
      P(-half, ha, A),
      P(-half, hb, B),
      P(half, hb, B),
      P(half, ha, A),
      [dr, 1.14, 0.68 + 0.34 * Math.cos(2.1 * a), 1],
      [i * dr, -half, (i + 1) * dr, -half, (i + 1) * dr, half, i * dr, half],
    )
    for (const s of sides) {
      const edge = s * half
      quad(
        P(edge, ha, A),
        P(edge, hb, B),
        P(edge, top, B),
        P(edge, top, A),
        [1.32, 0.46, 0.002, 0],
        [A, ha, B, hb, B, top, A, top],
      )
      // The radial ring projects beyond the wall. Its keystone reaches
      // slightly higher than its neighbours.
      const key = i === (count - 1) / 2
      const lip = edge + s * (key ? 0.196 : 0.095 + 0.027 * Math.cos(i * 23.43))
      const thickness = key ? 1.24 : 0.98
      const R = r + thickness
      const C = center + R * Math.sin(b),
        D = center + R * Math.sin(a)
      const hc = mid + R * Math.cos(b),
        hd = mid + R * Math.cos(a)
      const style = [dr, thickness, 0.022, 2]
      quad(P(lip, ha, A), P(lip, hb, B), P(lip, hc, C), P(lip, hd, D), style, [
        i * dr,
        0,
        (i + 1) * dr,
        0,
        (i + 1) * dr,
        thickness,
        i * dr,
        thickness,
      ])
      for (const [x1, y1, x2, y2] of [
        [A, ha, B, hb],
        [D, hd, C, hc],
        [A, ha, D, hd],
        [B, hb, C, hc],
      ]) {
        quad(P(edge, y1, x1), P(edge, y2, x2), P(lip, y2, x2), P(lip, y1, x1), style, [
          0,
          0.1,
          dr,
          0.1,
          dr,
          0.21,
          0,
          0.21,
        ])
      }
    }
  }
  for (const side of sides) {
    const t = center + side * span * 0.5,
      end = side < 0 ? -0.14 : length + 0.14
    quad(
      P(-half, base, t),
      P(half, base, t),
      P(half, low, t),
      P(-half, low, t),
      [1.27, 0.46, 0.47, 1],
      [-half, base, half, base, half, low, -half, low],
    )
    for (const s of sides) {
      const u = s * half
      quad(
        P(u, base, t),
        P(u, base, end),
        P(u, top, end),
        P(u, top, t),
        [1.32, 0.46, 0.006, 0],
        [t, base, end, base, end, top, t, top],
      )
    }
  }
}
function pier(quad, t, index) {
  const { point: P } = chord(t - 0.5, t + 0.5)
  // Integrate the corners into projecting granite cutwaters on the river.
  const width = t === 221.3 || t === 281.7 ? 3.42 : 2.19
  for (const s of sides) {
    const rim = (half - 0.68) * s
    const end = (half + (index > 8 ? 1.05 : 0.34)) * s
    const top = index === 9 || index === 10 ? -0.65 : -13.11
    const path = [
      [rim, -width],
      [end, -width * 0.71],
      [end, width * 0.71],
      [rim, width],
    ]
    for (let i = 0; i < 3; i++) {
      const [x, z] = path[i],
        [u, v] = path[i + 1]
      const len = Math.hypot(x - u, z - v)
      for (const [a, b, mul, light] of [
        [base, -13.77, 1.14, 0.017],
        [-13.77, -13.42, 1.22, 0.044],
        [-13.42, top, 1, 0.01],
      ]) {
        const corner = (k, v, h) => P(k * mul, h, 0.5 + v * mul)
        quad(
          corner(x, z, a),
          corner(u, v, a),
          corner(u, v, b),
          corner(x, z, b),
          [1.22, 0.47, light, 0],
          [0, a, len, a, len, b, 0, b],
        )
        if (a > base)
          quad(
            corner(x, z, b),
            corner(u, v, b),
            P(rim, b, 0.5 + v * 0.77),
            P(rim, b, 0.5 + z * 0.77),
            [0.77, 0.42, 0, 0],
            [0, 0, len, 0, len, 3, 0, 3],
          )
      }
    }
  }
}
function walk({ line, post, lamp }, len, truss, lights) {
  const w = truss ? 5.04 : 4.04
  const strip = (tint, u, h, width, depth, light = 1) =>
    line(tint, [u, h, -0.26], [u, h, len + 0.26], width, depth, light)
  strip(0x716657, 0, y - 0.34, 2 * w, 0.65, 0.68)
  strip(0x676562, 0.07, y - 0.04, 3.8, 0.08, 0.68)
  for (const s of sides) {
    const railX = s * (w - 0.13)
    if (!truss) {
      strip(0xac9574, s * 3.94, y - 0.81, 0.33, 0.29)
      strip(cream, s * 3.98, y - 0.26, 0.44, 0.46)
    }
    strip(0xbcb39d, s * (w + 1.87) * 0.5, y - 0.036, w - 1.87, 0.091)
    for (const h of [0.22, 1.21, 1.34]) strip(rail, railX, y + h, 0.103, 0.082)
    for (let i = 0, n = Math.ceil(len / 2.07); i < n; i++) {
      post(iron, [railX, y, (i * len) / n], 1.39, 0.122)
      for (let j = 1; j < 9; j++) post(rail, [railX, y + 0.17, ((i + j / 9) * len) / n], 1.09, 0.027)
    }
  }
  for (let t = 1; t < len; t += 6.2)
    line(0xe8d480, [0.07, y + 0.008, t], [0.07, y + 0.008, Math.min(t + 2.15, len)], 0.087, 0.012)
  if (!lights) return
  for (const t of truss ? [12, len - 12] : [len * 0.5]) {
    const u = w - 0.26
    post(rail, [u, y, t], 4.06, 0.107)
    post(iron, [u, y, t], 0.74, 0.21)
    for (let j = 0; j < 8; j++) {
      const p = (a) => [u - 0.57 + 0.57 * Math.cos(a), y + 4.03 + 0.66 * Math.sin(a), t]
      line(rail, p((j * Math.PI) / 8), p(((j + 1) * Math.PI) / 8), 0.063)
    }
    post(iron, [u - 1.14, y + 3.84, t], 0.25, 0.37)
    post(rail, [u - 1.14, y + 3.83, t], 0.084, 0.62)
    lamp(u - 1.14, y + 3.74, t, 0xffe7be, 0.46, 14)
  }
}
function truss({ line, lamp }, len) {
  const a = y - 1.11,
    b = y - 6.54,
    w = 4.82
  const beam = (tint, p, q, d, h = d) => line(tint, p, q, d, h, 0.84)
  for (const s of sides) {
    const u = w * s
    for (const h of [a, b]) beam(iron, [u, h, 0], [u, h, len], 0.59, h === a ? 1.23 : 0.57)
    for (let i = 0; i <= 10; i++) {
      const t = (i * len) / 10,
        mid = ((i + 0.5) * len) / 10,
        end = ((i + 1) * len) / 10
      beam(iron, [u, b, t], [u, a, t], 0.34, 0.42)
      for (const v of [a, b]) beam(iron, [u, v, t - 0.49], [u, v, t + 0.49], 0.67, 1.05)
      if (i === 10) continue
      for (const x of [t, end]) {
        beam(iron, [u, b, x], [u, a, mid], 0.51, 0.56)
        beam(0x642f29, [u + 0.253 * s, b, x], [u + 0.253 * s, a, mid], 0.029, 0.31)
        for (let j = 1; j < 10; j++) {
          const r = j * 0.1,
            z = x + (mid - x) * r,
            h = b + (a - b) * r
          beam(0x2f1e1c, [u + 0.278 * s, h, z - 0.055], [u + 0.278 * s, h + 0.17, z + 0.04], 0.036, 0.12)
        }
      }
      beam(iron, [u, b, t], [-u, b, end], 0.2, 0.19)
      beam(iron, [u, a, t], [-u, b, t], 0.176, 0.19)
    }
    lamp(u * 1.08, b - 0.3, len / 2, 0x00ff99, 0.37, 8)
  }
  for (let i = 0; i <= 20; i++) {
    const t = (i * len) / 20
    for (const h of [a, b]) beam(iron, [-w, h, t], [w, h, t], 0.31, 0.48)
  }
}
export function stone(scene, works) {
  const masonry = ashlar(scene, works.night)
  const site = works.site('Stone Arch · promenade and Warren span', 870, -200)
  const mid = trace(362)
  works.shadows.push({ x: mid[0], z: mid[1], dx: 0.317, dz: -0.948, width: 9.3, height: y })
  for (let i = 0; i < axes.length; i++) {
    const t = axes[i],
      section = chord(t, axes[i + 1] ?? 640)
    const make = fitting(site, section.point)
    const n = section.length
    if (i === 9) truss(make, n)
    else if (i === axes.length - 1)
      make.line(0xa99176, [0, -8, -0.3], [0, -8, n + 0.3], 7.94, 17.15, 0.87, 0, 0.43)
    else arch(masonry.bay(i), section, i)
    walk(make, n, i === 9, i > 0)
    if (i === 0 || i === 9 || i === 10 || i === 22) {
      const w = i === 9 || i === 10 ? 5 : 4
      make.line(0xa89476, [0, -8.5, -1.81], [0, -8.5, 1.85], w * 2, 17.62, 0.8, 0, 0.41)
      if (w === 5) make.line(0xa99e87, [0, -5.96, -2.5], [0, -5.96, 2.36], 11.4, 0.88)
    }
    if (i > 0) pier(masonry.bay(i), t, i)
  }
  site.finish()
  masonry.build()
}
