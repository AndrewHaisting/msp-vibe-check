import { riceEdge, riceProfile, logFrame } from '../geography/rice.js'
import { trim } from '../library/craft.js'
import { markStrip } from '../geography/lines.js'
import { drum } from '../library/profiles.js'
import { signFrame, lettering } from './markers.js'
import features from '../geography/features.json' with { type: 'json' }
import { project } from '../geography/alignment.js'

function wharf(works, field) {
  const { box, beam, loft, finish } = works.site('James I Rice · river parapet', -280, 166)
  const fine = works.site('James I Rice · wrought rails', -280, 166)
  const iron = 0x394540
  const edge = riceEdge.map(([x, z, y]) => [x + 280, y, z - 166])
  const waterline = (s, h, z) =>
    edge.map(([x, y, t]) => [
      [x, y - h, t + s],
      [x, y - h, t + z],
      [x, y, t + z],
      [x, y, t + s],
    ])
  loft(
    0x8f8270,
    edge.map(([x, y, t]) => [
      [x, -0.84, t - 0.84],
      [x, -0.84, t + 0.85],
      [x, y - 0.14, t + 0.85],
      [x, y - 0.14, t - 0.84],
    ]),
    0.848,
    0.011,
    2.484,
  )
  loft(0xbfb196, waterline(-0.99, 0.22, 0.815), 0.96, 0.026, 3)
  loft(
    0x71675a,
    edge.map(([x, , t]) => [
      [x, -0.78, t - 1.056],
      [x, -0.78, t - 0.64],
      [x, 0.197, t - 0.64],
      [x, 0.197, t - 1.056],
    ]),
    0.812,
    0.016,
    3,
  )
  for (let i = 1; i < edge.length; i++) {
    const [a, y, v] = edge[i - 1],
      [b, h, w] = edge[i]
    const dist = Math.hypot(b - a, w - v)
    const p = (f, l, d) => [a + f * (b - a), y + f * (h - y) + l, v + f * (w - v) + d]
    const n = Math.ceil(dist / 1.89)
    markStrip({ x: a - 280, z: v + 167.5 }, { x: b - 280, z: w + 167.5 }, 5.313)
    if (b - 280 < -190) markStrip({ x: a - 280, z: v + 174.51 }, { x: b - 280, z: w + 174.51 }, 5.813)
    for (const l of [0.151, 0.819, 1.036])
      beam(iron, p(0, l, 0.244), p(1, l, 0.244), 0.069, l > 1 ? 0.08 : 0.048, 0.928, 0.06)
    for (let j = 0; j < n; j++) {
      box(iron, ...p(j / n, 0.476, 0.244), 0.092, 1.171, 0.098, 0.87, 0.051)
      fine.box(0x252f2f, ...p(j / n, 0.055, 0.244), 0.174, 0.089, 0.184)
      for (let k = 1; k < 11; k++) fine.box(iron, ...p((j + k / 11) / n, 0.591, 0.244), 0.025, 0.911, 0.025)
      if (j % 2 === 0) fine.box(0x726953, ...p(j / n, -0.046, -0.07), 0.023, 0.1, 1.784)
    }
  }
  for (const x of [-370, -345, -317, -293, -256, -232, -209, -185]) {
    const [z, y] = riceProfile(x)
    const u = x + 280,
      t = z - 166 + 0.344
    field.pool(x, z + 1.621)
    box(iron, u, y + 2.279, t, 0.113, 4.573, 0.116)
    box(iron, u, y + 0.34, t, 0.23, 0.83, 0.231)
    box(iron, u, y + 4.569, t, 0.364, 0.275, 0.386)
    box(0xffebbe, u, y + 4.946, t, 0.406, 0.593, 0.414, 1, 2.183)
    box(iron, u, y + 5.285, t, 0.477, 0.155, 0.47)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) fine.box(iron, u + 0.195 * a, y + 4.94, t + 0.195 * b, 0.029, 0.69, 0.028)
  }
  const escarpment = (x) => 199.5 + (x + 265.9) * 0.214
  const tops = []
  for (let j = 0; j <= 36; j++) {
    const x = -266.23 + j * 2.48
    const z = escarpment(x)
    const [edge, grade] = riceProfile(x)
    const top = Math.max(grade + 0.664, 5.312 - j * 0.0519 + Math.max(0, 6 - j) * 0.143)
    const local = x + 280,
      d = z - 166
    tops.push([
      [local, 0.765, d],
      [local, 0.765, d + 2.48],
      [local, top, d + 2.48],
      [local, top, d],
    ])
    if (j > 0) {
      const a = tops[j - 1][3],
        b = tops[j][3]
      beam(0xc6bca8, a, b, 0.635, 0.19, 0.912, 0.062, 3)
      for (const h of [0.428, 1.081]) beam(iron, [a[0], a[1] + h, a[2]], [local, top + h, d], 0.063)
      box(iron, local, top + 0.546, d, 0.089, 1.198, 0.095)
      if (j % 3 === 1 && j > 5) {
        field.gardens.push([x, z - 0.994, 1.394, 0.983])
        field.gardens.push([x + 1.472, z - 0.733, 0.916, 1.721])
      }
    }
    if (j % 5 === 2 && j >= 7 && j < 32) {
      field.plantings.push([x, grade + 0.132, z - 1.748, 6.582 + (j % 3), 1, false])
      field.dab(x, z - 1.849, 4.396, 0.485)
    }
  }
  loft(0x918571, tops, 0.907, 0.014, 2.513)
  for (let i = 0; i < 6; i++) {
    const x = -331.18 + i * 8.477,
      z = 184.7 + (x + 302.8) * 0.20685 + 5.654
    field.plantings.push([x, riceProfile(x)[1] + 0.242, z, 8.86 + 2.41 * Math.sin(i * 2), 1, false])
    field.dab(x, z, 5.471, 0.456)
  }
  for (const x of [-361, -354, -332, -312, -294, -252, -238, -214]) {
    const [z] = riceProfile(x)
    field.gardens.push([x, z + 10.312, 0.888, 1.047])
  }
  finish()
  trim(fine, 254)
}
const wood = 0xad7b52,
  log = 0x74513b,
  trunk = 0x755a47,
  cap = 0xd6aa7e,
  pine = 0x13584b,
  iron = 0x273731,
  posts = 0x926b4f
const both = [-1, 1]
const h = 6.48
const { forward } = project(logFrame)
function tower(site, fine, x, z, y, sides, roof) {
  const top = y + 1.963
  for (const s of both)
    for (const k of both) {
      const u = x + 0.917 * s,
        v = z + 0.917 * k
      drum(site, u, v, 0.092, h - 0.19, roof ? top : y + 1.189, posts, 1, 7, wood)
      for (const cy of [y - 0.163, y + 0.863]) fine.box(iron, u, cy, v, 0.185, 0.077, 0.185)
    }
  site.box(trunk, x, y - 0.098, z, 1.97, 0.184, 1.971)
  if (roof) {
    for (const s of both) {
      const a = x + 1.322 * s
      site.beam(roof, [x, top + 0.768, z], [a, top - 0.091, z], 2.628, 0.086)
      for (const k of both)
        fine.beam(iron, [x, top + 0.718, z + 1.291 * k], [a, top - 0.149, z + 1.291 * k], 0.087, 0.125)
      for (let j = -6; j <= 6; j++)
        fine.beam(iron, [x, top + 0.818, z + j * 0.196], [a, top - 0.04, z + j * 0.196], 0.036, 0.027)
      site.box(iron, x, top, z + s * 0.956, 2.103, 0.127, 0.121)
    }
  }
  for (const [a, b] of sides) {
    const p = (v, k) => [x + 0.917 * a + b * v, y + k, z + 0.917 * b + a * v]
    for (const k of [0.084, 0.898]) site.beam(iron, p(-0.899, k), p(0.899, k), 0.102, 0.103)
    for (let j = -5; j <= 5; j++)
      fine.box(j % 3 === 0 ? cap : wood, ...p(j * 0.149, 0.484), a ? 0.068 : 0.137, 0.831, b ? 0.068 : 0.137)
  }
}
function slide(site, fine, x, z, y, len, width, rollers = false) {
  const point = (u, q) => {
    const k = Math.abs(len)
    const down = q - (0.82 * Math.sin(q * 2 * Math.PI)) / (2 * Math.PI)
    const high = y - (y - h - 0.241) * down
    return [x + u, high, z + Math.sign(len) * (q * k + 0.899)]
  }
  const strip = (u, l, r, dy, tint) => {
    const profile = Array.from({ length: 14 }, (_, i) => {
      const q = i / 13
      const [a, b, c] = point(u, q)
      return [
        [a + l, b - 0.066, c],
        [a + r, b - 0.066, c],
        [a + r, b + dy, c],
        [a + l, b + dy, c],
      ]
    })
    site.loft(tint, profile, 1.12, 0.017)
  }
  const w = width / 2
  for (const s of both) {
    site.box(pine, x + s * 0.622, y + 0.367, z + 0.868 * Math.sign(len), 0.184, 0.785, 0.196)
    site.beam(
      pine,
      [x + s * 0.622, y + 0.74, z + 0.868 * Math.sign(len)],
      [x + s * 0.309, y + 1.039, z + 0.868 * Math.sign(len)],
      0.144,
    )
  }
  site.box(pine, x, y + 1.047, z + 0.868 * Math.sign(len), 0.759, 0.148, 0.179)
  strip(0, -w, w, 0.016, rollers ? iron : pine)
  for (const u of [-w, w, ...(rollers ? [] : [0])]) {
    strip(u, -0.053, 0.053, 0.153, pine)
    const [a, b, c] = point(u, 1)
    if (u) fine.box(iron, a, b - 0.167, c, 0.082, 0.349, 0.083)
    fine.box(pine, x + u, y + 0.386, z + Math.sign(len) * 0.88, 0.108, 0.817, 0.169)
  }
  if (rollers)
    for (let j = 1; j < 44; j++) {
      fine.beam(0x726e66, point(-w, j / 44), point(w, j / 44), 0.071, 0.084)
    }
}
function tunnel(site, x, z, y) {
  const front = [],
    back = []
  const count = 13
  for (let i = 0; i <= count; i++) {
    const a = (i * 2 * Math.PI) / count
    const cy = Math.cos(a),
      sx = Math.sin(a)
    const rings = [front, back]
    for (const [j, q] of rings.entries()) {
      const d = j ? 4.247 : 0
      const at = (r) => [
        x + sx * r,
        y + 0.603 - j * (y - h + 0.014) + r * cy * 0.932,
        z - 0.884 - d + cy * r * 0.361,
      ]
      q.push([at(0.64), at(0.513)])
    }
    if (!i) continue
    const [a0, b0] = front[i - 1],
      [a1, b1] = front[i]
    const [a2, b2] = back[i - 1],
      [a3, b3] = back[i]
    site.panel(i % 2 ? trunk : 0x876b55, [a0, a1, a3, a2], 1, 0.011, 3)
    site.panel(0x593f31, [b0, b2, b3, b1], 0.58, 0.019)
    site.panel(cap, [a2, a3, b3, b2])
    site.panel(log, [a0, b0, b1, a1])
  }
  site.box(iron, x, h + 0.207, z - 3.989, 0.176, 0.695, 0.179)
}
function bridge(site, fine, x, end, z, y) {
  const len = end - x
  site.box(log, x + len * 0.5, y - 0.11, z, len, 0.18, 1.616)
  for (const k of both) {
    site.box(wood, x + len * 0.5, y + 0.216, z + 0.747 * k, len, 0.33, 0.081)
    site.box(iron, x + len * 0.5, y + 0.936, z + 0.747 * k, len, 0.078, 0.086)
    for (let j = 0.19; j < len; j += 0.139)
      fine.box(trunk, x + j, y + 0.634, z + 0.747 * k, 0.046, 0.68, 0.057)
  }
  for (let j = 0.095; j < len; j += 0.185) fine.box(wood, x + j, y - 0.037, z, 0.163, 0.066, 1.537)
}
function swing(site, fine, x, z, low) {
  const height = h + 2.997
  for (const s of both) {
    const u = x + 2.011 * s
    for (const k of both) {
      let a = [u, h - 0.346, z + 0.957 * k]
      for (let j = 0; j <= 6; j++) {
        const angle = (j * Math.PI) / 12
        const v = 0.957 * k * Math.cos(angle)
        const b = [u, height - 0.957 + 0.957 * Math.sin(angle), z + v]
        site.beam(pine, a, b, 0.099)
        a = b
      }
    }
    const seat = x + 0.867 * s
    const y = low ? h + 0.687 : h + 0.471
    site.box(pine, seat, y, z, 0.57, 0.069, 0.273)
    for (const j of both) {
      site.box(iron, seat + 0.32 * j, height, z, 0.091, 0.152, 0.156)
      fine.beam(iron, [seat + 0.32 * j, height, z], [seat + 0.27 * j, y, z], 0.016)
      if (low) site.box(pine, seat + 0.23 * j, y + 0.119, z, 0.061, 0.196, 0.336)
    }
    if (low) site.box(pine, seat, y + 0.22, z - 0.143, 0.514, s === 1 ? 0.641 : 0.278, 0.109)
  }
  site.box(pine, x, height, z, 4.169, 0.103, 0.108)
}
function logLadder(site, fine, x, z, y, s) {
  const reach = 3.24
  for (let i = 0; i < 8; i++) {
    const a = h + ((y - h) * (i + 0.487)) / 8
    const b = z + s * (reach - i * 0.3)
    site.beam(trunk, [x - 0.621, a, b], [x + 0.621, a, b], 0.304, 0.232, 0.941, 0.012, 3)
    for (const k of both) fine.box(cap, x + k * 0.626, a, b, 0.017, 0.197, 0.238)
  }
  for (const k of both) {
    const u = x + 0.588 * k
    site.beam(pine, [u, y + 0.691, z + 0.835 * s], [u, h + 0.739, z + s * 3.24], 0.075)
    site.box(pine, u, h + 0.321, z + s * 3.24, 0.071, 0.937, 0.071)
  }
}
function roundLog(site, u, y, v, length, radius) {
  const p = (j, s) => {
    const t = (j * Math.PI) / 5
    return [u + s * length * 0.5, y + Math.cos(t) * radius, v + Math.sin(t) * radius]
  }
  for (let j = 0; j < 10; j++) {
    const a = p(j, -1),
      b = p(j + 1, -1),
      c = p(j + 1, 1),
      d = p(j, 1)
    site.panel(j % 2 === 0 ? 0x866a4e : trunk, [a, b, c, d], 0.911, 0.017, 3)
    site.panel(cap, [a, [u - length * 0.5, y, v], b], 0.929)
    site.panel(cap, [d, c, [u + length * 0.5, y, v]], 0.956)
  }
}
function ropes(site, fine) {
  for (const s of both) {
    const p0 = [9 + 0.924 * s, h + 2.661, -1.134]
    const p1 = [9 + 1.41 * s, h + 0.092, 1.855]
    site.beam(iron, p0, p1, 0.073)
  }
  const peg = (k, j) => [9 + k * (0.306 + j * 0.016), h + 1.688 - j * 0.239, -1.126 + j * 0.427]
  for (let k = -3; k <= 3; k++)
    for (let j = 0; j <= 7; j++) {
      if (k < 3) fine.beam(0x9c5639, peg(k, j), peg(k + 1, j), 0.036)
      if (j < 7) fine.beam(0x9c5639, peg(k, j), peg(k, j + 1), 0.036)
      fine.box(iron, ...peg(k, j), 0.067, 0.079, 0.073)
    }
}
function clearing(site, fine, field, signs) {
  const plan = features.sand.find((p) => p[0][0] === -491 && p[0][1] === 186.4)
  const { inverse } = project(logFrame)
  const edge = (p) => {
    const [x, v] = inverse(...p)
    return [x, h + 0.004 * v, v]
  }
  for (let i = 1; i < plan.length; i++)
    site.beam(0xa89f91, edge(plan[i - 1]), edge(plan[i]), 0.167, 0.15, 0.878, 0.022, 3)
  const dark = 0x58524c
  tower(site, fine, 3, -2, h + 1.735, [[-1, 0]], dark)
  tower(
    site,
    fine,
    9,
    -2,
    h + 1.735,
    [
      [1, 0],
      [0, 1],
    ],
    0,
  )
  tower(
    site,
    fine,
    14.653,
    1.848,
    h + 1.246,
    [
      [1, 0],
      [-1, 0],
    ],
    0x94694a,
  )
  tower(
    site,
    fine,
    -11,
    -4.279,
    h + 1.086,
    [
      [0, 1],
      [-1, 0],
    ],
    0,
  )
  tower(site, fine, -6.922, -4.279, h + 1.086, [[1, 0]], 0x98968c)
  bridge(site, fine, 3.871, 8.121, -2, h + 1.735)
  bridge(site, fine, -10.147, -7.719, -4.279, h + 1.086)
  ropes(site, fine)
  tunnel(site, 9, -2, h + 1.735)
  slide(site, fine, 3, -2, h + 1.735, 4.251, 1.034, true)
  slide(site, fine, 14.653, 1.848, h + 1.246, 3.302, 1.274)
  slide(site, fine, -11, -4.279, h + 1.086, -2.518, 1.259)
  logLadder(site, fine, 3, -2, h + 1.735, -1)
  logLadder(site, fine, -6.922, -4.279, h + 1.086, -1)
  logLadder(site, fine, 14.653, 1.848, h + 1.246, -1)
  for (let j = 0; j < 6; j++) site.box(trunk, -6.922, h + 0.177 * j, -1.396 - j * 0.341, 1.034, 0.22, 0.366)
  swing(site, fine, -18.26, 0.138, true)
  swing(site, fine, 18.956, -1.487, false)
  for (let i = 0; i < 14; i++) {
    const u = -11 + i * 0.732
    const v = 3.407 + Math.cos(i * 0.757)
    drum(site, u, v, 0.316, h - 0.198, h + 0.201 + 0.177 * Math.sin(i * 0.733), trunk, 0.927, 8, cap, 3)
  }
  for (const [u, v, len] of [
    [1, 5.333, 1.877],
    [4.66, 5.325, 2.642],
    [7.656, 5.315, 2.289],
    [19, 3, 2.99],
  ]) {
    roundLog(site, u, h + 0.352, v, len, 0.252)
    for (const s of both) {
      drum(site, u + s * len * 0.34, v, 0.172, h - 0.249, h + 0.377, log, 0.912, 6)
      field.dab(...forward(u + s * len * 0.35, v), 1.881, 0.774)
    }
  }
  for (const [u, v] of [
    [-16.81, 5.843],
    [-7, -3],
    [3, -2],
    [9, -2],
    [14.65, 2],
    [-20, -0.5],
    [19, -2],
    [4, 1],
    [9, -5],
  ]) {
    field.dab(...forward(u, v), 3.86, 0.467)
  }
  for (const [x, z] of [
    [-12.113, 7.054],
    [8.44, 11.152],
    [19.625, 8.892],
  ]) {
    for (let j = 0; j < 5; j++)
      site.box(
        wood,
        x,
        h + 0.434 + Math.max(0, j - 2) * 0.172,
        z - 0.119 * Math.min(j, 2),
        1.97,
        j > 2 ? 0.151 : 0.062,
        j > 2 ? 0.066 : 0.113,
      )
    for (const s of both) {
      const u = x + s * 0.801
      site.box(iron, u, h + 0.193, z - 0.131, 0.072, 0.649, 0.396)
      site.box(iron, u, h + 0.663, z - 0.311, 0.076, 0.547, 0.063)
      fine.box(iron, u, h + 0.664, z - 0.098, 0.071, 0.052, 0.486)
    }
  }
  for (const [x, z] of [
    [-20.813, 10.291],
    [-10.5, 10.211],
    [5.761, 10.984],
    [20.484, 7.718],
    [-7.67, 6.983],
    [3.716, 9.746],
    [-16.969, -7.609],
    [-8.94, 5.519],
  ]) {
    field.gardens.push([...forward(x, z), 0.785, 1.664])
    field.dab(...forward(x, z), 2.271, 0.513)
  }
  if (signs) {
    const face = signFrame(...logFrame)
    const x = -13.961,
      v = 7.968
    const tile = signs.stamp('Tracks', 211, 178, (ctx, w, h) => {
      ctx.fillStyle = '#245348'
      ctx.fillRect(0, 0, w, h)
      lettering(ctx, 'ANIMAL TRACKS', w / 2, 25, 178, 18, '#ffe6bc')
      for (let j = 0; j < 6; j++) {
        ctx.fillStyle = '#e6cca0'
        const a = 39 + (j % 3) * 67,
          b = j < 3 ? 75 : 138
        if (j % 3 === 0) {
          for (const s of both) {
            ctx.beginPath()
            ctx.ellipse(a + s * 7, b - 6, 5, 13, s * 0.232, 0, Math.PI * 2)
            ctx.fill()
          }
        } else {
          for (const s of [-1, 0, 1]) {
            ctx.beginPath()
            ctx.ellipse(
              a + s * 10,
              b - 19 + Math.abs(s) * 4,
              3,
              j % 3 === 1 ? 6 : 8,
              s * 0.41,
              0,
              Math.PI * 2,
            )
            ctx.fill()
          }
          ctx.beginPath()
          ctx.ellipse(a, b, 10, 8, 0, 0, Math.PI * 2)
          ctx.fill()
        }
        lettering(ctx, ['DEER', 'FOX', 'RACCOON', 'MOOSE', 'OTTER', 'BADGER'][j], a, b + 19, 51, 9, '#f6d9b1')
      }
    })
    for (const s of both) site.box(pine, x + s * 0.433, h + 0.514, v, 0.063, 1.296, 0.073)
    site.box(pine, x, h + 0.849, v, 0.823, 0.72, 0.088)
    face(tile, [x, h + 0.849, v + 0.047], 0.81, 0.686, 0, 1, 0.037)
  }
}
export function northLoop(works, field, signs) {
  wharf(works, field)
  const site = works.site('North Loop · log towers', ...logFrame)
  const fine = works.site('North Loop · roller slide', ...logFrame)
  clearing(site, fine, field, signs)
  site.finish()
  trim(fine, 188)
}
