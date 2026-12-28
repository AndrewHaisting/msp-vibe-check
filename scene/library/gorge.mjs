import { approaches, sides } from './spans.js'
import { sections, shaft, web } from './webs.js'

export const sand = 0xb7a489,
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
export function roadway(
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

export function arches(site, axes, height, half, options) {
  const { loft, box, beam, water } = site
  const { color, width, spacing, depth, arcade, splitPier, offset = 0, pier, counts, rises } = options
  const a = axes[0],
    b = axes.at(-1)
  const H = height
  const col = splitPier ? 2.11 : arcade ? 0.97 : 1.31
  const face = arcade ? 0xc8baa7 : splitPier ? 0xd1bc97 : 0xc9c7bd
  const h0 = splitPier ? 3.38 : arcade ? 3.78 : 3.54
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
    const base = water + (splitPier ? 2.79 : 1.34)
    const radius = splitPier ? half - 0.3 : half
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
    if (splitPier) {
      loft(
        color,
        [shaft(base - 0.21, offset, t, 17.93, d), shaft(base + 2.21, offset, t, 19.14, d + 1.43)],
        0.87,
      )
      if (i === 1)
        for (const s of sides) {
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
        for (const v of arcade ? [-1, 0, 1] : [-0.5, 0.5]) {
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
    const D = (q) => depth * (long ? 1 : 0.71) * (1 + (splitPier ? 0.32 : 0.71) * (q * 2 - 1) ** 2)
    const Y = (q) => {
      const m = q * 2 - 1,
        e = m * m
      return H(A + L * q) - h0 - r * e * (1 - (1 - e) * (arcade ? 0.27 : splitPier ? 0.052 : 0.22))
    }
    const m = Math.ceil(Math.max(25, L / 2.53))
    for (const s of sides) {
      const u = offset + spacing * s
      const w = width
      loft(
        color,
        sections(A, t, m, (v, q) => web(v, u, Y(q) - D(q), Y(q), w, w + (splitPier ? 0.93 : 0.11))),
        0.87,
      )
      if (splitPier) {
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
        if (arcade) {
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

        const leg = arcade ? 0.695 : splitPier ? 1.46 : 1.16
        if (arcade) {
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
        box(face, u, bottom + 0.32, v, col + 0.32, 0.76, arcade ? 2.84 : leg + 0.26, 0.81)
        if (s < 0) {
          box(color, offset, top - 0.06, v, 2 * half - 0.32, 1.05, leg, 0.72)
          if (splitPier || j % 3 === 1) box(color, offset, bottom - 0.69, v, 2 * spacing, 1.08, leg, 0.56)
        }
      }
    }
  }
}

export function shoreGirders({ loft, box, water }, h, half, offset, a, b, n) {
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
