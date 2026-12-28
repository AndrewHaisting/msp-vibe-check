import { drum, plane, rectangle } from '../../library/profiles.js'
import { orient } from '../../library/craft.js'
import { lettering, signFrame } from '../../library/ink.js'
import { dockLevel, flatsFrame } from '../../geography/bohemian-flats.js'
const white = 0xf5f3e7,
  trim = 0xe1d9c7,
  red = 0xbf2229,
  coal = 0x242933,
  wood = 0x98562e
const steel = 0xb4b6b2,
  glass = 0x343d43
const sides = [-1, 1]
const circle = Math.PI * 2
const water = dockLevel - 0.644
const deck = water + 0.926,
  upper = deck + 2.824,
  roof = upper + 2.637
const flare = (x, h, b, w, t = w) => [
  [x, h, -w],
  [x, h, w],
  [x, b, t],
  [x, b, -t],
]
const front = signFrame(...flatsFrame)

function rail(site, fine, a, b, h = 1.008, gap = 0.231, color = white, railTop = wood) {
  const point = (t, y) => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]) + y, a[2] + t * (b[2] - a[2])]
  const n = Math.ceil(Math.hypot(a[0] - b[0], a[2] - b[2]) / gap)
  for (let i = 0; i <= n; i++) {
    const thick = i % 7 === 0 || i === n
    const w = thick ? 0.052 : 0.023
    const bars = thick ? site : fine
    bars.beam(color, point(i / n, 0), point(i / n, h), w, w, 1, 0.079)
  }
  site.beam(railTop, point(0, h), point(1, h), 0.074, 0.062, 0.967, 0.127)
  fine.beam(color, point(0, 0.123), point(1, 0.123), 0.032)
}
function paddle(site, fine) {
  const axle = -11.204
  const p = (a, r, z) => [axle + Math.sin(a) * r, water + 0.97 + Math.cos(a) * r, z]
  site.box(coal, axle, water + 0.97, 0, 0.314, 0.306, 5.527)
  for (const z of [-2.356, -0.801, 0.801, 2.356]) {
    for (let i = 0; i < 24; i++) {
      const a = (circle * i) / 24,
        b = (circle * (i + 1)) / 24
      site.beam(white, p(a, 1.463, z), p(b, 1.463, z), 0.097, 0.126, 1.074, 0.11)
      if (i % 2 === 0) site.beam(trim, p(a, 0.085, z), p(a, 1.43, z), 0.084, 0.136, 0.82, 0.064)
    }
  }
  for (let j = 0; j < 16; j++) {
    const a = (j * circle) / 16
    const face = (z) => [
      p(a - 0.033, 1.225, z),
      p(a + 0.033, 1.225, z),
      p(a + 0.022, 1.655, z),
      p(a - 0.022, 1.655, z),
    ]
    site.loft(red, [face(-2.312), face(2.312)], 1.033, 0.24)
    for (const s of sides) fine.beam(0x721912, p(a, 1.51, 2.313 * s), p(a, 1.51, 2.381 * s), 0.058)
  }
  for (const s of sides) {
    const a = [axle, water + 0.97, s * 2.551]
    site.beam(coal, [-8.804, deck + 0.034, s * 2.551], a, 0.179, 0.232)
    site.beam(white, [-8.653, upper - 0.238, s * 2.6], a, 0.115, 0.107, 1, 0.088)
    site.box(red, ...a, 0.44, 0.449, 0.298)
    site.box(trim, axle, water + 0.97, s * 2.723, 0.223, 0.223, 0.065)
  }
}
function arch(site, fine, side, x, y, z, width, height) {
  const map = plane(x, z, 0, side)
  const r = width * 0.5
  const straight = y + height - r
  rectangle(site, map, glass, 0, y + height * 0.5, width, height, 0.013, 0.913, 0.97, -9.66)
  const edge = (j, out) =>
    map((r + out) * Math.cos((Math.PI * j) / 8), straight + (r + out) * Math.sin((Math.PI * j) / 8), 0.014)
  for (let i = 0; i < 8; i++) {
    site.panel(trim, [edge(i, 0), edge(i, 0.06), edge(i + 1, 0.06), edge(i + 1, 0)], 0.979, 0.112)
  }
  for (const s of sides) {
    const d = (r + 0.024) * s
    fine.beam(trim, map(d, y, 0.021), map(d, straight, 0.021), 0.061, 0.052, 1, 0.099)
  }
  fine.beam(trim, map(0, y, 0.037), map(0, y + height, 0.037), 0.029, 0.035)
  fine.beam(trim, map(-r, straight, 0.037), map(r, straight, 0.037), 0.044)
  fine.beam(trim, map(-r, y + 0.442, 0.034), map(r, y + 0.442, 0.034), 0.023)
  fine.beam(white, map(-r - 0.063, y, 0.02), map(r + 0.063, y, 0.02), 0.098, 0.074, 0.991, 0.147)
}
function lace(site, fine, s, x, z, n, pitch, y) {
  const start = x - pitch * n * 0.5
  site.box(red, x, y, z, pitch * n, 0.139, 0.083, 1, 0.241)
  for (let j = 0; j < n; j++) {
    const d = start + (j + 0.5) * pitch
    const p = (u, h) => [d + u * pitch, y + h, z + s * 0.023]
    site.beam(red, p(-0.497, -0.01), p(-0.128, -0.172), 0.057, 0.092, 1, 0.196)
    site.beam(red, p(-0.128, -0.172), p(0.128, -0.172), 0.057, 0.093, 1, 0.196)
    site.beam(red, p(0.128, -0.172), p(0.497, -0.01), 0.057, 0.092, 1, 0.196)
    fine.box(trim, ...p(-0.484, -0.066), 0.083, 0.096, 0.118, 1, 0.18)
    if (j % 2 === 1) site.box(0xffbc6f, ...p(0, -0.265), 0.099, 0.106, 0.115, 1, 3.997)
  }
}
function stacks(site, fine) {
  for (const s of sides) {
    const z = s * 2.169
    const x = 5.182
    drum(site, x, z, 0.294, upper, roof + 0.265, coal, 0.982, 13)
    drum(site, x, z, 0.302, roof - 0.059, roof + 0.116, red, 0.989, 13)
    drum(site, x, z, 0.337, roof + 0.116, roof + 0.452, white, 1, 13)
    drum(site, x, z, 0.391, roof + 0.442, roof + 0.587, 0xb88937, 1.061, 13, coal)
    for (let j = 0; j < 12; j++) {
      const at = (a, r, h) => [x + Math.cos(a) * r, roof + h, z + Math.sin(a) * r]
      const a = (j * circle) / 12
      const b = a + circle / 12
      site.panel(
        0xc69941,
        [at(a, 0.39, 0.56), at(b, 0.39, 0.56), at(b, 0.457, 0.799), at(a, 0.457, 0.799)],
        1.086,
        0.202,
      )
      fine.beam(0xe6b957, at(a, 0.436, 0.774), at(a, 0.501, 0.912), 0.075, 0.074, 1, 0.232)
    }
    for (const h of [0.82, 1.92, 2.217])
      drum(site, x, z, 0.314, upper + h, upper + h + 0.061, 0x474045, 1, 12)
  }
}
function gangway(site, fine) {
  for (const s of sides) {
    const x = 8.523,
      z = 1.702 * s
    const p = (u, h) => [x - u, deck + h, z]
    site.beam(white, p(0, 0.487), p(2.612, upper - deck + 0.488), 0.114, 0.955)
    rail(site, fine, p(0, 0), p(2.621, upper - deck), 0.962, 0.228, white, wood)
    for (let j = 0; j < 14; j++) {
      site.box(trim, x - j * 0.191 - 0.099, deck + 0.154 + j * 0.199, z - 0.446 * s, 0.227, 0.195, 0.895)
      fine.box(wood, x - j * 0.191 - 0.094, deck + 0.27 + j * 0.199, z - 0.446 * s, 0.223, 0.049, 0.892)
    }
    const tip = (h, d) => [10.98 + d, deck + h + 0.246 * d, s * 0.732]
    site.beam(trim, tip(0, 0), tip(0, 3.78), 0.106, 0.149)
    rail(site, fine, tip(0, 0), tip(0, 3.78), 0.974, 0.782, white, white)
    for (const h of [0.258, 0.5, 0.749]) fine.beam(white, tip(h, 0), tip(h, 3.78), 0.028)
    site.beam(white, [8.638, upper - 0.085, 0], [12.982, roof + 0.025, s * 0.161], 0.104)
    site.beam(coal, [12.954, roof + 0.028, s * 0.127], tip(0.972, 3.662), 0.026)
    site.beam(coal, [12.954, roof + 0.028, s * 0.127], [5.163, roof - 0.046, s * 1.443], 0.018)
    site.beam(white, tip(0.08, 2.189), tip(2.49, 2.189), 0.06)
  }
  site.box(coal, 12.95, roof + 0.011, 0, 0.164, 0.164, 0.485)
  site.beam(steel, [10.938, deck - 0.046, 0], [14.781, deck + 0.925, 0], 1.469, 0.127)
}
function lifeRing(site, side, x, y, z) {
  const p = (a) => [x + 0.322 * Math.cos(a), y + 0.322 * Math.sin(a), z]
  for (let j = 0; j < 16; j++) {
    const a = (j * circle) / 16,
      b = a + circle / 16
    site.beam(j % 4 === 0 ? white : 0xef5229, p(a), p(b), 0.104, 0.107, 1.179, 0.31)
  }
  site.box(0xfaf7df, x, y + 0.358, z - side * 0.01, 0.38, 0.036, 0.143)
}
function queen(site, fine, signs, cx, cz) {
  const boat = orient(site, cx, cz, 0, 1)
  const detail = orient(fine, cx, cz, 0, 1)
  const name = signs.stamp('sternwheel', 432, 82, (ctx, w, h) => {
    ctx.fillStyle = '#fff7dc'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#b28150'
    ctx.lineWidth = 3
    ctx.strokeRect(3, 3, w - 6, h - 6)
    lettering(ctx, 'MINNEAPOLIS QUEEN', w / 2, 33, w - 37, 36, '#ac202b', 900)
    lettering(ctx, 'M I N N E A P O L I S   •   M I N N E S O T A', w / 2, 65, w * 0.754, 9, '#493626')
  })
  const bowBadge = signs.stamp('boarding', 198, 92, (ctx, w, h) => {
    ctx.fillStyle = '#fff8e9'
    ctx.fillRect(0, 0, w, h)
    lettering(ctx, 'WELCOME', w / 2, 24, w * 0.91, 27, '#9e282b', 900)
    lettering(ctx, 'ABOARD', w / 2, 65, w * 0.841, 29, '#91242b', 900)
  })
  const ribs = [
    [-9.372, 2.676],
    [-8.592, 3.117],
    [8.728, 3.117],
    [10.112, 2.887],
    [10.991, 2.236],
    [11.36, 0.911],
  ]
  boat.loft(
    coal,
    ribs.map(([u, z]) => flare(u, water - 0.94, deck - 0.129, z * 0.774, z)),
    0.826,
  )
  boat.loft(
    white,
    ribs.map(([u, z]) => flare(u, deck - 0.158, deck, z, z + 0.042)),
    1,
    0.187,
  )
  boat.box(white, -0.783, (deck + upper) / 2, 0, 16.092, upper - deck, 5.781, 1.051, 0.143)
  boat.box(white, -0.975, upper - 0.119, 0, 16.974, 0.242, 6.366, 1.014, 0.149)
  boat.box(white, -0.06, (roof + upper) / 2, 0, 12.312, roof - upper, 3.351, 1.079, 0.187)
  boat.box(white, 0.065, roof - 0.069, 0, 12.943, 0.17, 3.836, 0.977, 0.079)
  boat.box(trim, 0, roof + 0.03, 0, 12.41, 0.041, 3.54, 0.858, 0.055)
  for (const s of sides) {
    for (let j = 0; j < 12; j++)
      arch(boat, detail, s, -7.922 + 1.28 * j, deck + 0.537, 2.891 * s, 0.966, 1.82)
    for (let j = 0; j < 8; j++)
      arch(boat, detail, s, -5.397 + 1.36 * j, upper + 0.511, 1.677 * s, 1.008, 1.747)
    lace(boat, detail, s, -0.944, 3.198 * s, 19, 0.89, upper - 0.088)
    lace(boat, detail, s, 0.064, 1.925 * s, 15, 0.858, roof - 0.088)
    boat.box(0x343336, -0.446, deck - 0.273, 3.126 * s, 18.537, 0.168, 0.143, 0.771)
    boat.box(white, -0.769, deck + 0.197, 2.92 * s, 16.167, 0.104, 0.071)
    rail(boat, detail, [-9.44, upper, 3.099 * s], [7.262, upper, 3.099 * s])
    rail(boat, detail, [-9.455, upper, 0], [-9.455, upper, 3.099 * s])
    for (let j = 1; j < ribs.length; j++) {
      const [a, b] = ribs[j - 1],
        [x, z] = ribs[j]
      rail(boat, detail, [a, deck, b * s], [x, deck, z * s], 0.986, 0.274)
    }
    lifeRing(detail, s, 6.261, upper + 0.52, 3.142 * s)
    lifeRing(detail, s, -6.32, upper + 0.526, 3.147 * s)
    lifeRing(detail, s, 8.241, deck + 0.512, 3.194 * s)
    const rear = plane(-6.216, 0, -1, 0)
    rectangle(boat, rear, glass, 0.748 * s, upper + 1.041, 1.25, 2.036, 0.026, 0.854, 0.843, -2)
    for (const d of [-1, 1]) {
      detail.box(white, -6.285, upper + 1.042, s * 0.748 + 0.646 * d, 0.061, 2.1, 0.06)
    }
    const frontWindow = plane(6.101, 0, 1, 0)
    rectangle(boat, frontWindow, glass, 0.73 * s, upper + 1.463, 1.343, 1.25, 0.014, 0.863, 0.566, -2)
    boat.box(0xcec6b1, 6.102, upper + 1.783, 1.293 * s, 0.336, 0.576, 0.436)
    boat.box(0xf8edcc, 6.285, upper + 1.792, 1.303 * s, 0.038, 0.435, 0.38, 1, 1.91)
    for (let j = 0; j < 4; j++) {
      const x = -6.613 + j * 3.561
      detail.box(0xd59644, x, roof + 0.126, 0.927 * s, 0.061, 0.129, 0.063, 1, 0.814)
      detail.box(0xefe9de, x, roof + 0.188, 0.927 * s, 0.117, 0.054, 0.118, 1, 0.281)
    }
    for (const u of [-4.271, -1.077, 1.876]) {
      boat.box(0x92918a, u, roof + 0.157, s * 0.549, 1.236, 0.254, 0.648)
      detail.box(trim, u, roof + 0.308, s * 0.549, 1.39, 0.071, 0.756)
    }
    boat.box(white, -0.916, upper + 0.653, s * 3.148, 4.5, 0.861, 0.081, 1, 0.171)
    front(name, [cx - 0.916, upper + 0.653, cz + s * 3.195], 4.455, 0.837, 0, s, 0.42)
  }
  boat.box(white, -9.48, upper + 0.637, 0, 0.112, 0.837, 4.494, 1, 0.153)
  front(name, [cx - 9.549, upper + 0.637, cz], 4.389, 0.813, -1, 0, 0.521)
  boat.box(white, 13.186, deck + 2.894, 0, 0.079, 0.773, 1.704, 1, 0.29)
  front(bowBadge, [cx + 13.229, deck + 2.894, cz], 1.663, 0.734, 1, 0, 0.528)
  boat.box(0x19252a, 7.287, deck + 1.09, 0, 0.041, 2.174, 1.196)
  boat.box(0x795d45, 7.354, deck + 1.113, 0, 0.09, 2.227, 0.533, 0.883, 0.412)
  boat.box(coal, 6.282, roof + 0.281, 0, 0.478, 0.464, 0.493)
  boat.box(0xffefd2, 6.549, roof + 0.292, 0, 0.043, 0.394, 0.413, 0.984, 3.127)
  boat.beam(white, [-6.064, roof, 0], [-6.447, roof + 1.947, 0], 0.056)
  for (let i = 0; i < 7; i++) {
    const flag = (t, h) => [
      -6.414 - t * 0.927,
      roof + 1.878 - 0.126 * t + 0.036 * Math.sin(t * 7) - h,
      0.091 * Math.sin(t * 6.8),
    ]
    detail.loft(
      i % 2 === 0 ? red : white,
      Array.from({ length: 7 }, (_, j) => {
        const a = flag(j / 6, i * 0.067),
          b = flag(j / 6, (i + 1) * 0.067)
        const shift = ([x, y, z]) => [x, y, z + 0.009]
        return [a, b, shift(b), shift(a)]
      }),
    )
  }
  detail.box(0x204275, -6.608, roof + 1.761, 0.086, 0.383, 0.255, 0.056)
  detail.box(0xdac985, -6.618, roof + 1.756, 0.086, 0.11, 0.094, 0.075)
  stacks(boat, detail)
  paddle(boat, detail)
  gangway(boat, detail)
}
function charter(site, fine, cx, cz) {
  const boat = orient(site, cx, cz, 0, 1),
    detail = orient(fine, cx, cz, 0, 1)
  const bridge = deck + 2.695,
    canopy = bridge + 2.639
  const plan = [
    [-12.234, 2.461],
    [-11.687, 3.027],
    [-10.096, 3.206],
    [7.67, 3.206],
    [9.88, 3.038],
    [11.358, 2.649],
    [12.58, 1.978],
    [13.362, 1.102],
    [13.597, 0.052],
  ]
  boat.loft(
    0xe6e7de,
    plan.map(([x, z]) => flare(x, water - 1.306, deck, Math.max(0.026, z - 0.55), z)),
    0.965,
    0.076,
  )
  for (const [h, l, col, light] of [
    [0.021, 0.164, coal, 0.747],
    [0.211, 0.307, white, 0.979],
  ])
    boat.loft(
      col,
      plan.map(([x, z]) => flare(x, water + h, water + l, z - 0.117, z - 0.122)),
      light,
    )
  const main = [
    [-11.767, 2.49],
    [-11.097, 2.922],
    [7.424, 2.922],
    [8.888, 2.727],
    [9.531, 2.051],
    [9.928, 0.878],
    [9.96, 0.049],
  ]
  const salon = [
    [-6.554, 2.745],
    [5.428, 2.745],
    [6.673, 2.341],
    [7.821, 1.672],
    [8.142, 0.923],
    [8.214, 0.034],
  ]
  const windows = (footprint, y, top, lean) => {
    const band = (height, scale) =>
      footprint.map(([x, z]) => [x + lean * (height - y), height, Math.max(0.012, z * scale)])
    const level = (a, b, tint, gain) =>
      boat.loft(
        tint,
        footprint.map(([x, z]) => {
          const [u, v] = [x + lean * (a - y), x + lean * (b - y)]
          return [
            [u, a, -z],
            [u, a, z],
            [v, b, z],
            [v, b, -z],
          ]
        }),
        1,
        gain,
      )
    level(y, y + 0.67, white, 0.122)
    level(y + 0.665, top - 0.309, 0x12222b, 0.119)
    level(top - 0.323, top, white, 0.121)
    const low = band(y + 0.814, 1.014),
      high = band(top - 0.445, 1.014)
    for (const s of sides)
      for (let j = 1; j < low.length; j++) {
        const a = low[j - 1],
          b = low[j],
          n = Math.ceil((b[0] - a[0]) / 1.475)
        const mix = ([x, y, z], [u, v, t], f) => [x + (u - x) * f, y + (v - y) * f, (z + (t - z) * f) * s]
        const l = (r) => mix(a, b, r),
          h = (r) => mix(high[j - 1], high[j], r)
        for (let k = 0; k < n; k++) {
          const w = k / n,
            q = (k + 1) / n
          const pane = [l(w), l(q), h(q), h(w)]
          boat.panel(0x1b303e, s === 1 ? pane : [pane[1], pane[0], pane[3], pane[2]], 0.741, 0.514, -9.33)
          detail.beam(0x252e31, l(w), h(w), 0.076, 0.071)
          if (k % 2 === 0) detail.beam(0xdeb788, h(w + 0.016), h(q - 0.023), 0.015, 0.021, 0.873, 1.343)
        }
      }
  }
  windows(main, deck, bridge, -0.071)
  windows(salon, bridge, canopy, -0.276)
  boat.box(white, -1.233, bridge - 0.121, 0, 20.82, 0.245, 6.157, 1, 0.143)
  boat.box(white, -3.876, canopy - 0.112, 0, 15.29, 0.201, 5.821, 1, 0.136)
  boat.box(0xb8b7ae, 0.496, canopy + 0.043, 0, 3.91, 0.372, 2.739)
  for (const x of [-0.873, 0.433, 1.733])
    for (const s of sides)
      drum(boat, x, 0.68 * s, 0.422, canopy + 0.211, canopy + 0.322, steel, 0.842, 12, 0x4a5352)
  for (const s of sides) {
    for (let j = 1; j < plan.length; j++) {
      const [x, z] = plan[j - 1],
        [a, b] = plan[j]
      if (x > 6.9 || a < -9)
        rail(boat, detail, [x, deck, z * s], [a, deck, b * s], 0.982, 0.975, steel, white)
      for (const h of [0.418, 0.722])
        if (x > 6.9) detail.beam(white, [x, deck + h, z * s], [a, deck + h, b * s], 0.038)
    }
    boat.box(white, -9.164, bridge + 0.301, 2.883 * s, 4.375, 0.598, 0.226)
    boat.beam(white, [-11.177, bridge, 2.818 * s], [-11.177, canopy, 2.818 * s], 0.119)
    boat.beam(white, [-7.423, bridge + 0.213, 2.836 * s], [-8.235, canopy, 2.836 * s], 0.281, 0.316)
    boat.beam(white, [-6.427, bridge + 0.499, 2.82 * s], [-7.363, canopy - 0.115, 2.82 * s], 0.291, 0.584)
    boat.beam(white, [7.329, deck + 0.218, 2.981 * s], [8.103, bridge - 0.112, 2.981 * s], 0.19, 0.437)
    for (const h of [0.837, 1.063])
      boat.beam(steel, [-11.231, bridge + h, 2.916 * s], [-6.437, bridge + h, 2.916 * s], 0.055)
    boat.box(white, -11.176, bridge + 1.22, 2.713 * s, 0.407, 2.347, 0.361)
    for (const x of [-9.5, -5.7, -2, 3.5, 7.8]) {
      boat.box(0x151d24, x, deck + 0.277, s * 3.092, 0.24, 0.825, 0.265)
      detail.box(0xe0d8bd, x, deck + 0.69, s * 3.09, 0.154, 0.042, 0.194)
    }
  }
  boat.box(0x313b3d, -11.784, deck + 1.12, 0, 0.166, 2.293, 4.319, 0.882, 0.198)
  boat.box(0x69797f, -6.997, bridge + 1.211, 0, 0.375, 2.442, 3.386, 0.917, 0.179)
  for (const h of [0.428, 0.843, 1.101]) boat.box(white, -11.248, bridge + h, 0, 0.063, 0.061, 5.648)
  boat.beam(white, [3.72, canopy, 0], [3.198, canopy + 1.663, 0], 0.068)
  boat.box(white, 3.33, canopy + 1.284, 0, 0.195, 0.148, 1.48)
  boat.box(0xff6845, 3.19, canopy + 1.712, 0, 0.119, 0.111, 0.118, 1, 5)
}
export function fleet(site, fine, signs) {
  queen(site, fine, signs, -20.16, -5.278)
  charter(site, fine, 17.124, -5.312)
  for (const [a, b] of [
    [-37.11, -28.831],
    [-4.74, -11.454],
    [0.418, 5.61],
    [36.11, 25.927],
  ]) {
    fine.beam(0xb7a789, [a, dockLevel + 0.154, -1.232], [b, deck + 0.251, -2.316], 0.054)
    site.box(0x514842, a, dockLevel + 0.132, -1.231, 0.454, 0.269, 0.214)
  }
}
