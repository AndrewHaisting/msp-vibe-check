import { approaches, sides, signals } from './spans.js'
import { sections, shaft, web } from './profiles.js'

// Each of these bridges rises to a different crown. Deck sections, rails,
// lamps and haunches use the same height function as the floor beams.
const sand = 0xb7a489,
  pale = 0xd4c5aa,
  rail = 0x4b514d,
  slate = 0x637475
function lantern({ box, lamp, beam }, u, y, t, bulb, pair) {
  const h = y + (pair ? 5.15 : 6.49)
  box(rail, u, (y + h) / 2, t, 0.14, h - y, 0.14)
  box(rail, u, y + 0.72, t, 0.36, 1.46, 0.36)
  box(rail, u, h - 0.6, t, 0.22, 0.3, 0.22)
  if (!pair) {
    beam(rail, [u, h - 0.22, t], [u - Math.sign(u) * 1.43, h + 0.53, t], 0.14)
    box(rail, u - Math.sign(u) * 1.51, h + 0.56, t, 0.85, 0.17, 0.37)
    lamp(u - Math.sign(u) * 1.64, h + 0.39, t, bulb, 0.39, 9)
    return
  }
  for (const d of sides) {
    beam(rail, [u, h - 1.18, t], [u, h - 0.18, t + d * 0.66], 0.104)
    box(rail, u, h - 0.13, t + d * 0.66, 0.32, 0.29, 0.32)
    lamp(u, h + 0.19, t + d * 0.66, bulb, 0.43, 10.8)
    box(rail, u, h + 0.44, t + d * 0.66, 0.54, 0.15, 0.54)
    box(rail, u, h + 0.57, t + d * 0.66, 0.28, 0.16, 0.28)
  }
}
function roadway(
  site,
  a,
  b,
  height,
  width,
  {
    bulb = 0xffd49e,
    lamps = 22,
    walk = 3,
    pair = true,
    lanes = 4,
    offset = 0,
    crib = 4.84,
    flare = () => 0,
    ramp,
  } = {},
) {
  const { loft, box, beam } = site
  const length = b - a
  const count = Math.ceil(length / 7.8)
  const stripe = (color, u, y, w, d, shade = 1, f = () => 0) => {
    loft(
      color,
      sections(a, b, count, (t) => web(t, offset + u + f(t), height(t) + y - d, height(t) + y, w)),
      shade,
    )
  }
  loft(
    0x67645c,
    sections(a, b, count, (t) => web(t, offset, height(t) - 0.66, height(t), width + 2 * flare(t))),
    0.73,
  )
  const span = width - 2 * walk - 1.45
  for (let i = 1; i < lanes; i++) {
    const u = offset + span * (i / lanes - 0.5)
    if (i === lanes / 2) {
      if (!walk) stripe(0xb6ac98, u - offset, 0.88, 0.56, 1.22)
      else for (const s of sides) stripe(0xe9bf58, u - offset + 0.135 * s, 0.024, 0.107, 0.017)
    } else
      for (let t = a + 3; t < b - 3; t += 9.1)
        beam(0xf1e5d5, [u, height(t) + 0.018, t], [u, height(t + 3) + 0.018, t + 3], 0.116, 0.021)
  }
  for (const s of sides) {
    const u = s * (width / 2 - 0.25),
      adjust = (t) => s * flare(t)
    stripe(0xf0eee0, (s * span) / 2, 0.022, 0.105, 0.035, 0.92, adjust)
    stripe(pale, u, walk ? 0.22 : 1.08, 0.52, walk ? 0.77 : 1.68, 0.88, adjust)
    stripe(sand, u + 0.14 * s, -0.458, 0.35, 0.276, 0.68, adjust)
    if (walk) {
      stripe(0xb7ac98, u - s * walk * 0.5, 0.147, walk, 0.17, 0.97)
      stripe(pale, u - s * walk, 0.38, 0.226, 0.45)
      for (const k of [0.33, 0.82, 1.27]) stripe(rail, u, k, 0.125, 0.108, 0.88)
      const n = Math.ceil(length / crib)
      for (let j = 0; j <= n; j++) {
        const t = a + (j * length) / n,
          y = height(t)
        const post = j % 2 === 0
        box(post ? sand : rail, u + offset, y + 0.74, t, post ? 0.69 : 0.12, 1.47, post ? 0.55 : 0.102)
        if (post) box(pale, u + offset, y + 1.47, t, 0.74, 0.135, 0.71)
      }
    }
    const m = Math.round(length / lamps)
    for (let j = 0; j <= m; j++) {
      const t = a + ((j + 0.28) * length) / (m + 0.56)
      lantern(site, u + offset + adjust(t), height(t), t, bulb, pair)
    }
  }
  approaches(site, a, b, height, width, () => offset, ramp)
  site.shadow(width, height((a + b) / 2))
}

function dartmouth(site) {
  const { loft, box, water, beam, finish } = site
  const h = (t) => 4.18 + 0.0128 * t - 0.000008 * t * t
  const a = -112,
    b = 193,
    x = -2.8
  const flare = (t) => 4.41 * Math.max(0, (-t - 62) / 51) ** 2
  roadway(site, a, b, h, 42.17, {
    walk: 0,
    offset: x,
    pair: false,
    lamps: 44,
    lanes: 10,
    bulb: 0xdef3ff,
    flare,
  })
  const piers = [-57, 46.63, 116.5, 155]
  const depth = (t) =>
    2.25 + 2.05 * Math.max(0, 1 - Math.min(...piers.slice(0, 2).map((p) => Math.abs(p - t))) / 36) ** 2
  for (let j = 0; j < 14; j++) {
    const u = (t) => x + (j / 13 - 0.5) * (39.9 + flare(t) * 2)
    const edge = j === 0 || j === 13
    for (const flange of [false, true])
      loft(
        edge ? 0x7a9092 : slate,
        sections(a, b, 64, (t) =>
          web(
            t,
            u(t),
            h(t) - depth(t) - (flange ? 0.17 : 0),
            h(t) - (flange ? depth(t) : 0.51),
            flange ? 0.71 : 0.203,
          ),
        ),
        edge ? 0.96 : 0.59,
      )
    if (edge)
      for (let t = a + 1; t < b; t += 6.31)
        box(0x67797b, u(t), h(t) - 0.28 - depth(t) * 0.5, t, 0.36, depth(t) - 0.48, 0.106, 0.72)
  }
  for (let t = a + 3; t < b; t += 6.31) {
    const top = h(t) - 0.71,
      base = h(t) - depth(t) + 0.19,
      w = 40.33 + 2 * flare(t)
    box(slate, x, base, t, w, 0.22, 0.285, 0.4)
    for (let j = 0; j < 7; j++) {
      const u = x + (j / 7 - 0.5) * w
      beam(slate, [u, base, t], [u + w / 7, top, t], 0.155, 0.2, 0.38)
      beam(slate, [u, top, t], [u + w / 7, base, t], 0.155, 0.2, 0.38)
    }
  }
  for (const t of piers) {
    const top = h(t) - depth(t) - 0.49
    loft(
      0xc6beaa,
      [
        shaft(top - 3.61, x, t, 37.72, 3.09),
        shaft(top - 1.16, x, t, 43.51, 3.82),
        shaft(top, x, t, 43.42, 3.76),
      ],
      0.81,
    )
    for (let j = 0; j < 14; j++) box(0x393934, x + (j / 13 - 0.5) * 39.9, top + 0.28, t, 1.08, 0.56, 1.62)
    box(0x998c79, x, water + 1.42, t, 29.14, 5.49, 6.49, 0.73)
    for (const s of sides) {
      const u = x + s * 10.98
      loft(
        0xbab4a5,
        [
          shaft(water - 1.32, u, t, 10.5, 6.4),
          shaft(water + 3.82, u, t, 9.5, 5.9),
          shaft(water + 4.6, u, t, 6.65, 4.21),
          shaft(top - 4.08, u, t, 6.65, 4.08),
          shaft(top - 2.12, u, t, 13.24, 4.46),
        ],
        0.77,
      )
      box(0xd2c7b1, u + s * 3.21, (water + top) / 2, t, 0.67, top - water - 7.04, 2.91)
    }
  }
  // Bearings and access platforms at both haunches.
  for (const s of sides)
    for (const t of piers.slice(0, 2)) {
      const u = x + s * 21.43
      box(slate, u, h(t) - 2.34, t, 1.66, 5.42, 1.76)
      box(pale, u, h(t) - 5.04, t, 2.52, 0.18, 3.47)
      box(slate, u + s * 1.09, h(t) - 4.46, t, 0.113, 1.11, 3.41)
    }
  signals(site, (t) => h(t) - 1.61, 40.12, -5, 51.81, x)
  finish()
}

// Four unequal girders past the stone ends. The main spans carry the
// two-level web subdivision and bottom laterals of the Baltimore truss.
function shortLine(site) {
  const { box, beam, loft, water, shadow, finish } = site
  const iron = 0x473229,
    rust = 0x92654b,
    webbing = 0x6d4835
  const deck = 11.97,
    y = 10.8,
    b = y - 12.59,
    x = 1.69
  const piers = [-181, -163, -148, -127.25, -55.98, 42.86, 130.56, 145.7]
  for (const t of piers.slice(1, -1)) {
    if (t < -130) continue
    loft(
      0xb8a180,
      [
        shaft(water - 2, x, t, 12.54, 5.56),
        shaft(water + 3.83, x, t, 12.32, 5.47),
        shaft(b - 0.52, x, t, 10.38, 3.97),
      ],
      0.89,
      0,
      0.51,
    )
    box(0x847258, x, water + 1.37, t, 12.57, 4.59, 5.68, 0.77, 0, 0.62)
    box(0x8d765c, x, water + 3.63, t, 12.66, 0.54, 5.81)
    box(0x847764, x, b - 0.91, t, 10.68, 0.64, 4.39, 0.77)
    for (const s of sides) {
      box(0x272420, x + s * 3.7, b - 0.39, t, 1.53, 0.66, 2.21)
      box(0x624538, x + s * 3.7, b, t, 1.41, 0.29, 2.32)
      box(0x9b7f5d, x + s * 5.37, b - 1.04, t, 0.16, 0.37, 1.86)
      site.lamp(x + s * 5.49, b - 0.98, t, 0xff320b, 0.31, 9)
    }
  }
  for (let i = 1; i < piers.length; i++) {
    const a = piers[i - 1],
      z = piers[i],
      m = (a + z) / 2,
      l = z - a
    const n = [0, 0, 0, 0, 6, 8, 7, 0][i]
    for (let t = a + 0.33; t < z; t += 0.655) box(0x573f2d, x, deck - 0.319, t, 8.17, 0.33, 0.345, 0.7)
    for (const side of sides) {
      for (const c of [-1.95, 1.95]) {
        const q = x + side * 0.76 + c
        box(iron, q, y + 0.5, m, 0.27, 0.68, l)
        if (c < 0) box(0x938779, q, deck - 0.046, m, 0.149, 0.19, l)
      }
      const u = x + side * 3.8
      if (!n) {
        box(iron, u, deck + 0.31, m, 0.247, 2.73, l)
        box(webbing, u, deck + 1.77, m, 0.57, 0.19, l)
        for (let t = a + 0.5; t < z; t += 1.49) box(rust, u, deck + 0.28, t, 0.391, 2.87, 0.097)
        for (let t = a + 0.49; t < z; t += 3.74) box(iron, x, deck - 0.66, t, 7.61, 0.79, 0.26)
        continue
      }
      const opposite = x - side * 3.8
      for (const h of [y, b]) {
        box(iron, u, h, m, 0.419, 0.57, l)
        for (const d of sides) box(webbing, u, h + 0.283 * d, m, 0.64, 0.101, l)
      }
      const P = (j, h, o = 0) => [u + side * o, h, a + (l * j) / n]
      for (let j = 0; j <= n; j++) {
        const t = a + (l * j) / n
        for (const v of [b, y]) box(iron, u, v, t, 0.84, 1.18, 1.37)
        box(iron, u, (b + y) / 2, t, 0.396, y - b, 0.457)
        for (const d of sides) {
          box(webbing, u + side * 0.146, (b + y) / 2, t + d * 0.18, 0.427, y - b, 0.096)
          for (let k = 0; k < 3; k++)
            box(rust, u + 0.445 * side, b - 0.31 + k * 0.28, t + 0.41 * d, 0.123, 0.092, 0.092)
        }
        if (side < 0) {
          box(iron, x, y, t, 7.73, 0.67, 0.42)
          box(webbing, x, b, t, 7.74, 0.496, 0.361)
        }
        if (j === n) continue
        const mid = (b + y) / 2
        const leaning = j < n / 2
        const near = leaning ? j : j + 1,
          far = leaning ? j + 1 : j
        for (const d of sides) beam(webbing, P(near, y, d * 0.112), P(far, b, d * 0.112), 0.119, 0.256)
        beam(iron, P(near, b), P(j + 0.5, mid), 0.255, 0.247)
        beam(webbing, P(j + 0.5, y), P(j + 0.5, mid), 0.236, 0.216)
        box(iron, ...P(j + 0.5, mid), 0.485, 0.86, 0.72)
        if (Math.abs(j + 0.5 - n * 0.5) < 1.2) beam(iron, P(far, y), P(near, b), 0.238, 0.188)
        beam(iron, P(j, b), [opposite, b, t + l / n], 0.21, 0.217, 0.74)
        beam(iron, P(j, y), [opposite, y, t + l / n], 0.185, 0.185, 0.5)
        if (j % 2 === 0) beam(webbing, P(j, y), [opposite, b, t], 0.255, 0.199, 0.83)
      }
    }
  }
  // End posts at girder bearings and the open braced trestle on the east.
  for (const s of sides) {
    for (const t of [-127.25, 130.56]) {
      const u = x + 3.8 * s
      box(iron, u, (y + b) / 2, t, 0.68, y - b, 1.01)
      beam(iron, [u, b, t], [x - 3.8 * s, y, t], 0.31)
    }
    for (const t of [-163, -148]) {
      box(iron, x + s * 3.76, (y + water) / 2, t, 0.655, y - water, 0.86)
      beam(iron, [x + s * 3.76, water + 3, t], [x - s * 3.76, y, t], 0.25)
      beam(iron, [x + s * 3.76, water + 4, t], [x + s * 3.76, y, t === -163 ? -148 : -163], 0.25)
    }
  }
  approaches(site, -181, 145.7, deck, 8.47, () => x)
  shadow(8.41, deck)
  for (const s of sides) site.lamp(x + s * 4.18, b, -6.56, 0x21ff8f, 0.37, 14)
  finish()
}

// The three concrete bridges have different rhythms. At Lake the arms
// part at the water. At Ford each row of columns carries a second arcade.
function arches(site, axes, height, half, options) {
  const { loft, box, beam, water } = site
  const { color, width, spacing, depth, ford, lake, offset = 0, pier, counts, rises } = options
  const a = axes[0],
    b = axes.at(-1)
  const H = height
  const col = lake ? 2.11 : ford ? 0.97 : 1.31
  const face = ford ? 0xc8baa7 : lake ? 0xd1bc97 : 0xc9c7bd
  const h0 = lake ? 3.38 : ford ? 3.78 : 3.54
  const girder = (f) =>
    loft(
      f === 0 ? 0x8b8776 : color,
      sections(a, b, Math.ceil((b - a) / 8), (t) => web(t, offset + f, H(t) - 1.34, H(t) - 0.61, 0.46)),
      0.59,
    )
  for (let j = -3; j <= 3; j++) girder(j * half * 0.281)
  for (let i = 0; i < axes.length; i++) {
    const t = axes[i]
    const y = H(t) - 0.63
    const d = i === 0 || i === axes.length - 1 ? 4.41 : pier
    const base = water + (lake ? 2.79 : 1.34)
    const radius = lake ? half - 0.3 : half
    loft(
      0xa3957e,
      [
        shaft(water - 3, offset, t, radius * 2 + 1.42, d + 2.84),
        shaft(water + 0.96, offset, t, radius * 2 + 1.12, d + 2.33),
        shaft(base, offset, t, radius * 2, d),
      ],
      0.83,
    )
    box(face, offset, base - 0.21, t, radius * 2 + 0.27, 0.53, d + 0.24, 0.79)
    if (lake) {
      loft(
        color,
        [shaft(base - 0.21, offset, t, 17.93, d), shaft(base + 2.21, offset, t, 19.14, d + 1.43)],
        0.87,
      )
      if (i === 1)
        for (const s of sides) {
          // Offset refuge at the centre of the deck.
          box(sand, offset + s * (half + 0.62), y + 0.45, t, 4.75, 0.58, 10.77)
          for (const v of sides) {
            beam(
              sand,
              [offset + s * 7.41, y - 1.48, t + v * 4.23],
              [offset + s * 14.34, y + 0.45, t + v * 4.23],
              0.66,
              0.71,
            )
            box(pale, offset + s * 13.78, y + 1.12, t + v * 5.11, 0.84, 1.6, 0.81)
          }
          for (const h of [0.99, 1.46, 1.91]) box(rail, offset + s * 14.31, y + h, t, 0.16, 0.13, 10.61)
          for (let j = -5; j <= 5; j += 1) box(rail, offset + s * 14.31, y + 1.3, t + j, 0.12, 1.29, 0.12)
        }
    } else {
      // Leave the centre of the bent open, as seen from the parkways.
      for (const s of sides) {
        const u = offset + s * spacing
        loft(
          color,
          [
            shaft(base - 0.26, u, t, width + 3.51, d + 0.164),
            shaft(base + 1.33, u, t, width + 2.44, d),
            shaft(y - 1.15, u, t, width + 1.56, d - 0.46),
            shaft(y, u, t, width + 1.93, d),
          ],
          0.77,
        )
        const edge = offset + s * (half - 0.52)
        const h = y - base
        const w = d * 0.86
        box(color, (u + edge) * 0.5, (base + y) * 0.5, t, half - spacing + 0.13, h, d - 0.21, 0.75)
        box(face, edge, (base + y) * 0.5, t, 1.48, h, w, 0.89)
        for (const v of ford ? [-1, 0, 1] : [-0.5, 0.5]) {
          box(0x817766, edge + s * 0.748, base + h * 0.53, t + v * w * 0.25, 0.055, h * 0.78, 0.457, 0.68)
          box(color, edge + s * 0.801, base + h * 0.52, t + v * w * 0.25, 0.065, h * 0.752, 0.316, 0.76)
        }
        for (const z of [base + 0.47, y - 1.09]) {
          box(face, edge, z, t, 1.71, 0.466, w + 0.57)
          box(color, edge, z - 0.381, t, 1.53, 0.347, w + 0.143, 0.71)
        }
        box(face, edge, y + 1.02, t, 3.76, 0.94, w + 0.45)
        for (const v of sides) box(pale, edge + s * 1.44, y + 1.34, t + v * w * 0.444, 0.63, 1.341, 0.69)
        for (const v of [1.489, 1.91]) box(rail, edge + s * 1.42, y + v, t, 0.126, 0.11, w)
      }
      box(color, offset, y - 1.53, t, half * 2, 3.32, d, 0.76)
    }
    if (!i) continue
    const A = axes[i - 1],
      L = t - A,
      r = rises[i - 1],
      n = counts[i - 1]
    const long = L > 89
    const D = (q) => depth * (long ? 1 : 0.71) * (1 + (lake ? 0.32 : 0.71) * (q * 2 - 1) ** 2)
    const Y = (q) => {
      const m = q * 2 - 1,
        e = m * m
      // Slightly steeper haunches than a simple parabola.
      return H(A + L * q) - h0 - r * e * (1 - (1 - e) * (ford ? 0.27 : lake ? 0.052 : 0.22))
    }
    const m = Math.ceil(Math.max(25, L / 2.53))
    for (const s of sides) {
      const u = offset + spacing * s
      const w = width
      loft(
        color,
        sections(A, t, m, (v, q) => web(v, u, Y(q) - D(q), Y(q), w, w + (lake ? 0.93 : 0.11))),
        0.87,
      )
      if (lake) {
        // Sloped shoulders on the hollow rib.
        for (const d of sides)
          loft(
            face,
            sections(A, t, m, (v, q) =>
              web(v, u + d * (w * 0.5 + 0.142), Y(q) - 1.39, Y(q) + 0.06, 0.66, 0.86),
            ),
            0.91,
          )
      } else {
        loft(
          face,
          sections(A, t, m, (v, q) => web(v, u + s * w * 0.49, Y(q) - D(q) + 0.06, Y(q) - D(q) + 0.28, 0.19)),
          0.895,
        )
      }
      for (let j = 0; j < n; j++) {
        const v = A + (L * j) / n,
          k = A + (L * (j + 1)) / n,
          q = j / n
        const top = H(v) - 1.01,
          bottom = Y(q) - 0.199
        if (ford) {
          const arch = (v, q) =>
            web(
              v,
              u,
              H(v) - 1.69 - 1.56 * (1 - Math.sqrt(Math.max(0, 1 - (2 * q - 1) ** 2))),
              H(v) - 0.77,
              1.41,
            )
          loft(color, sections(v, k, 10, arch), 0.83)
        }
        if (!j) continue
        const tall = top - bottom

        const leg = ford ? 0.695 : lake ? 1.46 : 1.16
        if (ford) {
          for (const d of sides) box(color, u, (top + bottom) * 0.5, v + 1.05 * d, col, tall, leg, 0.81)
          box(face, u, top - 2.37, v, 1.48, 0.49, 2.8, 0.83)
          box(face, u, top - 2.1, v, 1.72, 0.19, 3.04, 0.89)
          beam(color, [u, top - 1.88, v], [offset + s * (half - 0.27), top - 0.06, v], 0.73, 0.79, 0.73)
          box(pale, offset + s * (half - 0.39), top + 0.132, v, 1.12, 0.69, 1.13, 0.87)
        } else {
          box(color, u, (top + bottom) / 2, v, col, tall, leg, 0.81)
          box(face, u, top - 0.78, v, col + 0.43, 1.13, leg + 0.39, 0.8)
          if (tall > 4.8)
            for (const d of sides)
              beam(color, [u, top - 2.42, v], [u + 2.54 * d, top - 0.52, v], leg - 0.26, 0.65, 0.7)
        }
        box(face, u, bottom + 0.32, v, col + 0.32, 0.76, ford ? 2.84 : leg + 0.26, 0.81)
        if (s < 0) {
          box(color, offset, top - 0.06, v, 2 * half - 0.32, 1.05, leg, 0.72)
          if (lake || j % 3 === 1) box(color, offset, bottom - 0.69, v, 2 * spacing, 1.08, leg, 0.56)
        }
      }
    }
  }
}

function franklin(site) {
  const { beam, box, lamp, finish } = site
  const height = (t) => 9.18 - 0.0307 * (Math.sqrt((t - 12) ** 2 + 27 ** 2) - 27) + 0.0043 * (t - 12)
  const axes = [-143, -110.52, -49, 83.56, 144.58, 179]
  roadway(site, -143, 179, height, 20.26, {
    // Meet the east trail at the marked crossing. Keeping a long
    // parapet on the ramp here would run it directly across the path.
    ramp: side => side < 0 ? [15.5, 1.12] : undefined,
    walk: 4.4,
    bulb: 0xffdc9b,
    crib: 3.55,
    pair: false,
    lamps: 24,
    lanes: 2,
  })
  arches(site, axes, height, 10.09, {
    color: 0xb8b8ac,
    spacing: 6.45,
    width: 3.29,
    depth: 1.95,
    pier: 10.61,
    rises: [5.26, 17.87, 24.52, 17.25, 6.15],
    counts: [5, 8, 16, 8, 5],
  })
  // Utilities suspended in a narrow inspection gallery under the deck.
  for (const s of sides) {
    for (let t = -143; t < 178; t += 7) {
      const v = Math.min(t + 7, 179)
      beam(slate, [1.38 * s, height(t) - 2.35, t], [1.38 * s, height(v) - 2.35, v], 0.48, 0.46, 0.66)
      box(rail, s * 1.322, height(t) - 1.63, t, 0.12, 2.21, 0.155)
      if (s === 1) box(rail, 0, height(t) - 2.58, t, 3.62, 0.141, 0.12, 0.69)
    }
    for (const t of [-49, 83.56]) {
      box(pale, s * 10.49, height(t) + 1.25, t, 0.78, 2.12, 1.05)
      lamp(s * 10.49, height(t) + 2.33, t, 0xffbe6a, 0.64, 9)
    }
  }
  signals(site, (t) => height(t) - 0.74, 20.1, 17.28, 65.1)
  finish()
}
function shoreGirders({ loft, box, water }, h, half, offset, a, b, n) {
  const len = b - a
  for (let j = -4; j <= 4; j++)
    loft(
      slate,
      sections(a, b, Math.ceil(len / 6), (t) =>
        web(t, offset + j * half * 0.21, h(t) - 2.28, h(t) - 0.53, 0.379),
      ),
      0.69,
    )
  for (let i = 0; i <= n; i++) {
    const t = a + (len * i) / n,
      top = h(t) - 2.18
    for (const d of sides)
      box(sand, offset + d * half * 0.62, (water + top) / 2, t, 2.94, top - water, 1.98, 0.72)
    box(pale, offset, top - 0.64, t, 2 * half, 1.48, 2.22, 0.76)
  }
}
function lake(site) {
  const { box, water, finish } = site
  const height = (t) => 8.38 - 0.023 * (Math.sqrt((t - 36) ** 2 + 48 ** 2) - 48)
  const axes = [-133.1, 36.2, 205.5]
  roadway(site, -188.4, 266.5, height, 23.76, { walk: 3.27, offset: 0.33, crib: 8.32, lamps: 22.17 })
  arches(site, axes, height, 11.87, {
    offset: 0.33,
    color: 0xbca688,
    spacing: 7.24,
    width: 4.11,
    depth: 2.62,
    lake: true,
    pier: 7.72,
    rises: [20.53, 20.53],
    counts: [12, 12],
  })
  for (const t of axes)
    for (const s of sides) {
      const x = 0.33 + s * 7.24,
        top = height(t) - 0.57
      box(sand, x, (top + water) / 2, t, 2.5, top - water, 1.82, 0.81)
      box(pale, x, top - 1.58, t, 3.16, 2.31, 2.05)
      if (s < 0) box(sand, 0.33, top - 0.87, t, 22.76, 1.62, 2, 0.74)
    }
  // Step each springing down to a footing keyed into the bank.
  for (const d of sides)
    for (const s of sides) {
      const t = d < 0 ? axes[0] : axes[2]
      const x = 0.33 + s * 7.24
      box(0xa69781, x, water + 1.65, t - d * 2.4, 7.15, 7.87, 9.97, 0.78)
      box(0xc0af94, x, water + 5.55, t - d * 2.46, 7.54, 0.57, 10.27, 0.86)
      box(sand, x, water + 6.5, t - d * 1.72, 5.38, 1.98, 7.14, 0.82)
    }
  shoreGirders(site, height, 11.87, 0.33, -188.4, axes[0], 2)
  shoreGirders(site, height, 11.87, 0.33, axes[2], 266.5, 2)
  for (const t of [-48.45, 120.85]) signals(site, (v) => height(v) - 0.88, 23.35, t, 80.37, 0.33)
  finish()
}
function intercity(site) {
  const { box, beam, finish, lamp } = site
  const height = (t) => 6.76 + 0.00268 * t - 0.000056 * t * t
  const axes = [-200.73, -152.57, -52.91, 46.75, 146.41, 194.57]
  const x = 1.37
  roadway(site, -253.61, 209.46, height, 21.84, {
    walk: 3.25,
    offset: x,
    crib: 2.756,
    bulb: 0xffba6b,
    lamps: 14.161,
  })
  arches(site, axes, height, 10.78, {
    offset: x,
    color: 0xb9aa90,
    spacing: 4.88,
    width: 3.12,
    depth: 1.71,
    ford: true,
    pier: 8.21,
    rises: [12.7, 22.42, 22.42, 22.42, 12.3],
    counts: [10, 18, 18, 18, 10],
  })
  shoreGirders(site, height, 10.81, x, -253.61, axes[0], 4)
  shoreGirders(site, height, 10.81, x, axes.at(-1), 209.46, 1)
  for (const t of axes.slice(1, -1)) {
    const y = height(t)
    for (const s of sides) {
      const u = x + s * 11.44
      box(pale, u, y - 0.165, t, 2.17, 0.93, 6.51)
      for (const c of [-2.81, 2.81]) {
        box(sand, u, y + 0.76, t + c, 0.84, 2.42, 0.769)
        box(pale, u, y + 1.95, t + c, 1.061, 0.35, 1.01)
      }
      lamp(u + s * 0.62, y - 0.52, t, 0xffd499, 0.447, 7)
    }
  }
  // Slightly stagger the two cans and the footing rings.
  for (const d of sides) {
    const t = -3.08 + d * 39.23,
      u = -44 + d * 6.31,
      y = site.water
    const paint = d > 0 ? 0x15784c : 0xc92f1b
    site.loft(paint, [
      shaft(y - 0.96, u, t, 0.81, 0.81),
      shaft(y + 0.63, u - 0.105, t, 0.74, 0.74),
      shaft(y + 1.27, u - 0.19, t, d > 0 ? 0.67 : 0.29, d > 0 ? 0.67 : 0.29),
    ])
    box(0x411f17, u, y + 0.19, t, 0.89, 0.14, 0.89)
    box(0xe8dab9, u - 0.11, y + 0.71, t, 0.72, 0.16, 0.72)
  }
  // Suspended channel markers visible beneath the centre span.
  for (const s of sides) {
    const u = x + s * 9.77
    for (const d of sides) beam(rail, [u, 5.93, -3.08 + d * 1.26], [u, 1.14, -3.08], 0.079)
    site.lamp(u, 1.14, -3.08, 0x3aff93, 0.376, 14)
  }
  finish()
}

export function gorge({ site }) {
  dartmouth(site('Dartmouth', 3438, -1384, 0.032, 0.999))
  shortLine(site('Short Line', 4931, -1685, 0.146, 0.989))
  franklin(site('Franklin Avenue', 3788, -1444, 0.151, 0.989))
  lake(site('Lake Street · Marshall Avenue', 6105, -1964, -0.521, 0.854))
  intercity(site('Intercity · Ford Parkway', 9018, -230, -0.515, 0.857))
}
