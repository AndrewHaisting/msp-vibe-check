import { sides } from './spans.js'

export function web(t, x, bottom, top, w, W = w) {
  return [
    [x - w / 2, bottom, t],
    [x + w / 2, bottom, t],
    [x + W / 2, top, t],
    [x - W / 2, top, t],
  ]
}
export function shaft(y, x, t, w, d) {
  return [
    [x - w / 2, y, t - d / 2],
    [x + w / 2, y, t - d / 2],
    [x + w / 2, y, t + d / 2],
    [x - w / 2, y, t + d / 2],
  ]
}
export function sections(a, b, n, make) {
  return Array.from({ length: n + 1 }, (_, i) => make(a + ((b - a) * i) / n, i / n))
}

// Deck, sidewalks and lane lines measured along a horizontal alignment.
// Curve the outer approaches without bending individual lane markings.
export function pavement({ box, beam, loft, lamp }, start, end, y, width, options = {}) {
  const {
    lanes = 2,
    walk = 2.4,
    border = 0xaea28e,
    road = 0x656261,
    bulbs = 0xffc88c,
    lamps = 29,
    curb = 0.79,
    pole = 0x70706b,
    x = () => 0,
  } = options
  const length = end - start,
    n = Math.ceil(length / 12)
  const run = (u, h, t) => [x(t) + u, y + h, t]
  const strip = (color, u, h, w, d, light = 1, glow = 0) =>
    loft(
      color,
      sections(start, end, n, (t) => web(t, x(t) + u, y + h - d, y + h, w)),
      light,
      glow,
    )
  strip(road, 0, 0, width, 0.66, 0.71)
  const roadWidth = width - 2 * walk - 1.4
  for (let j = 1; j < lanes; j++) {
    const center = lanes % 2 === 0 && j === lanes / 2
    const u = roadWidth * (j / lanes - 0.5)
    for (let t = start + 1; t < end - 3; t += 9.14)
      beam(center && lanes < 5 ? 0xf7c46d : 0xe2d9c6, run(u, 0.016, t), run(u, 0.016, t + 3.04), 0.127, 0.021)
  }
  for (const s of sides) {
    const u = s * (width * 0.5 - 0.25)
    strip(border, u, curb, 0.45, curb + 0.51)
    strip(0xe3e0d2, (s * roadWidth) / 2, 0.024, 0.153, 0.032)
    if (walk > 0) {
      strip(0xb8b1a5, s * (width - walk - 0.64) * 0.5, 0.176, walk, 0.187)
      strip(pole, u, 1.21, 0.136, 0.113)
      strip(pole, u, curb + 0.037, 0.43, 0.083)
      for (let t = start + 0.64; t < end; t += 2.27)
        box(pole, ...run(u, (1.16 + curb) / 2, t), 0.088, 1.21 - curb, 0.086)
    }
    if (!lamps) continue
    for (let t = start + lamps * 0.5; t < end; t += lamps) {
      const arm = walk ? 1.48 : 2.36
      box(pole, ...run(u, 4.08, t), 0.161, 8.16, 0.177)
      box(pole, ...run(u, 1.03, t), 0.38, 2.11, 0.42)
      beam(pole, run(u, 7.39, t), run(u - s * arm, 8.69, t), 0.12)
      beam(pole, run(u, 8.13, t), run(u - s * arm, 8.69, t), 0.11)
      const tip = u - 1.2 * s * arm
      box(pole, ...run(tip, 8.71, t), 1.15, 0.18, 0.48)
      lamp(...run(tip, 8.55, t), bulbs, 0.43, 10)
    }
  }
}

// Open spandrel concrete arches. Distinct arch stations, rib counts,
// pier styles and side span grades belong to each bridge, in metres.
export function arcade(site, axes, y, options = {}) {
  const { box, loft, water, beam } = site
  const {
    paint = 0xb6a48b,
    cap = 0xcfc0a8,
    halfWidth = 9,
    ribs = [-6, 0, 6],
    offset = () => 0,
    rise = 18,
    glow = 0,
    spandrel = 6.1,
    foot = 4.22,
  } = options
  for (let i = 0; i < axes.length; i++) {
    const t = axes[i],
      origin = offset(t),
      h = y - water
    const wide = Math.max(t - (axes[i - 1] ?? t), (axes[i + 1] ?? t) - t) > 62
    const width = wide ? foot : 3.1
    const top = y - 1.1
    const low = water + (wide ? 4.1 : h * 0.47)
    const broad = halfWidth * 1.97
    box(0x786856, origin, water + 0.22, t, broad + 2.5, 3.7, width + 2.43, 0.68)
    box(0xa29480, origin, water + 2.18, t, broad + 1.9, 1.15, width + 1.6, 0.71)
    loft(
      paint,
      [
        shaft(water, origin, t, broad + 1, width + 1.1),
        shaft(low, origin, t, broad + 0.54, width + 0.44),
        shaft(top, origin, t, broad, width - 0.9),
      ],
      0.73,
    )
    for (const s of sides) {
      const edge = origin + s * (halfWidth + 0.05)
      box(cap, edge, top - h / 2 + 0.4, t, 0.65, h, width - 0.84, 0.86)
      box(paint, edge + s * 0.29, top - h * 0.41, t, 0.21, h * 0.788, width - 1.78, 0.66)
      box(cap, edge + s * 0.25, top - 0.53, t, 1.07, 1.51, width)
      box(cap, edge + s * 0.28, top - 1.59, t, 1.16, 0.31, width + 0.31, 0.79)
      box(0x867865, edge + s * 0.16, low - 0.94, t, 1.07, 0.78, width + 0.36, 0.67)
    }
    if (i === 0) continue
    const a = axes[i - 1],
      L = t - a
    const r = Math.min(rise, 0.236 * L),
      thickness = Math.max(1.13, Math.min(2.26, L * 0.016))
    const head = y - 4.68
    const arch = (q) => head - r * (q * 2 - 1) ** 2 * (0.85 + 0.15 * (q * 2 - 1) ** 2)
    const n = Math.max(18, Math.ceil(L / 2.4))
    for (const u of ribs) {
      const w = Math.min(2.38, L * 0.012 + 1.05)
      loft(
        paint,
        sections(a, t, n, (v, q) => {
          const h = arch(q)
          return web(v, u + offset(v), h - thickness * (1 + 0.76 * (q * 2 - 1) ** 2), h, w + 0.12, w)
        }),
        0.88,
        glow,
      )
      for (const s of sides)
        loft(
          cap,
          sections(a, t, n, (v, q) =>
            web(v, u + offset(v) + s * w * 0.47, arch(q) - 0.14, arch(q) + 0.065, 0.26),
          ),
          0.92,
          glow,
        )
    }
    const m = Math.max(6, Math.round(L / spandrel))
    for (let j = 1; j < m; j++) {
      const q = j / m,
        v = a + L * q,
        h = arch(q) - 0.14
      const x = offset(v)
      for (const u of ribs) {
        box(paint, u + x, (y - 0.93 + h) * 0.5, v, 1.03, y - 0.93 - h, 0.879, 0.78)
        box(cap, u + x, h + 0.42, v, 1.41, 0.88, 1.23)
        box(cap, u + x, y - 1.81, v, 1.39, 0.86, 1.18, 0.76)
        if (y - h > 5)
          for (const s of sides)
            beam(paint, [x + u, y - 2.95, v], [x + u + 1.17 * s, y - 1.52, v], 0.76, 0.56, 0.61)
      }
      box(paint, x, y - 1.05, v, halfWidth * 2.07, 1.13, 1.04, 0.6)
      if (j % 2 === 0) box(paint, x, h - 0.41, v, 2 * Math.max(...ribs), 1.01, 1.16, 0.59)
    }
    for (const u of [-0.94, -0.47, 0, 0.47, 0.94]) {
      loft(
        paint,
        sections(a, t, 6, (v) => web(v, offset(v) + u * halfWidth, y - 1.4, y - 0.4, 0.59)),
        0.63,
      )
    }
  }
}
