const road = 0x605e59,
  stone = 0xbba991,
  curb = 0xc9bca8,
  rail = 0x6a716e
export const sides = [-1, 1]

// Pairs of flanges, cross frames and drip edges keep a readable silhouette
// from below. The skinny top rail separates the footway from the parapet.
export function deck(
  site,
  a,
  b,
  y,
  width,
  {
    paint = 0x798788, depth = 1.8, count = 6, walk = 2.2, lamps = 30,
    bulb = 0xffcc87, barrier = 0.64, ramp, promenade, lampInset = .5,
  } = {},
) {
  const { box, beam, lamp } = site
  approaches(site, a, b, y, width, () => 0, ramp, walk)
  const mid = (a + b) / 2,
    len = b - a
  box(road, 0, y - 0.27, mid, width, 0.54, len, 0.73)
  for (let i = 0; i < count; i++) {
    const u = (width - 2) * (i / (count - 1) - 0.5)
    box(paint, u, y - 0.48 - depth / 2, mid, 0.15, depth, len, i === 0 || i === count - 1 ? 0.77 : 0.32)
    for (const off of [0, depth]) box(paint, u, y - 0.49 - off, mid, 0.62, 0.14, len, 0.65)
  }
  if (count)
    for (let t = a + 3; t < b; t += 7.4) {
      box(paint, 0, y - 0.53 - depth * 0.48, t, width - 2.1, depth * 0.76, 0.12, 0.34)
      box(paint, 0, y - 0.53 - depth * 0.86, t, width - 2.1, 0.1, 0.46, 0.42)
    }
  for (const side of sides) {
    if (promenade) {
      promenade(site, a, b, side, y, width, walk)
      continue
    }
    const edge = side * (width * 0.5 - 0.21)
    box(curb, edge, y - 0.22, mid, 0.49, 0.76, len)
    box(stone, edge, y + barrier / 2, mid, 0.31, barrier, len)
    box(rail, edge, y + 1.11, mid, 0.12, 0.094, len)
    box(paint, edge, y + barrier, mid, 0.36, 0.074, len)
    box(stone, side * (width - walk) * 0.5, y + 0.08, mid, walk, 0.16, len)
    box(0xede2bc, side * (width * 0.5 - walk - 0.42), y + 0.012, mid, 0.12, 0.017, len)
    const n = Math.ceil(len / 2.18)
    for (let j = 0; j < n; j++) box(rail, edge, y + 0.76, a + (j * len) / n, 0.083, 0.76, 0.085)
    if (lamps)
      for (let t = a + lamps / 2; t < b; t += lamps) {
        const u = edge - side * lampInset
        box(rail, u, y + 3.9, t, 0.153, 7.8, 0.153)
        box(rail, u, y + 0.56, t, 0.34, 1.12, 0.34)
        beam(rail, [u, y + 7.3, t], [u - side * 0.92, y + 8.14, t], 0.13)
        box(rail, u - side * 1.4, y + 8.15, t, 1.17, 0.16, 0.39)
        lamp(u - side * 1.6, y + 8.015, t, bulb, 0.45)
      }
  }
  for (let t = a + 4; t < b; t += 9) box(0xf3d391, 0, y + 0.012, t, 0.135, 0.018, 3.4)
}
export function pier(site, t, y, width, w = 3.3, tint = stone, block = 0) {
  const { box, water } = site
  const h = y - water
  box(0x645548, 0, water - 0.14, t, width + 2.8, 1.78, w + 2.38)
  box(tint, 0, water + 0.93, t, width + 2.19, 0.44, w + 1.76, 0.81)
  box(tint, 0, water + h / 2, t, width, h, w, 0.78, 0, block)
  box(tint, 0, y - 0.45, t, width + 1.44, 1.1, w + 0.86, 0.65)
  for (const s of sides) {
    box(tint, s * (width / 2 + 0.08), water + h / 2, t, 0.28, h - 0.3, w - 0.62, 0.75, 0, block)
    box(tint, s * (width / 2 + 0.08), y - 1.2, t, 0.57, 0.26, w + 0.36, 0.62)
  }
}
export function signals({ lamp, box }, level, width, center = 0, radius = 30, offset = 0) {
  for (const side of sides) {
    const x = offset + side * (width / 2 + 0.05)
    for (const k of [-1, 0, 1]) {
      const t = center + k * radius,
        y = typeof level === 'function' ? level(t) : level
      box(0x272823, x, y, t, 0.33, 0.86, 0.65)
      lamp(x + 0.17 * side, y, t, k ? 0xff3019 : 0x18ff94, 0.33, 14)
    }
  }
}

export function approaches({ box, beam, water }, a, b, height, w, offset = () => 0, ramp, walk = 0) {
  for (const s of sides) {
    const [run, drop] = ramp?.(s) ?? [86, 3.55]
    if (!run) continue
    const t = s < 0 ? a : b,
      end = t + s * run,
      center = offset(t),
      y = typeof height === 'function' ? height(t) : height
    const rise = Math.max(1, y - water - 3)
    box(0xaa9d8a, center, water + rise * 0.5 - 1, t + s * 2.5, w + 1.8, rise + 5, 5.15, 0.68, 0, 0.74)
    box(0xb8b1a0, center, y - 0.82, t + s * 2, w + 2.2, 1.03, 4.87)
    beam(0x69675b, [center, y - 0.34, t], [center, y - drop - .34, end], w, 0.66)
    for (const side of sides) {
      const x = center + side * (w * 0.5 - 0.16)
      if (walk) {
        const u = center + side * (w - walk) * .5
        beam(stone, [u, y + .074, t], [u, y - drop + .074, end], walk, .17)
        beam(rail, [x, y + 1.11, t], [x, y - drop + 1.11, end], .12, .094)
        for (let i = 0; i < run; i += 2.18)
          box(rail, x, y - drop*i/run + .83, t + s*i, .083, .59, .085)
      }
      beam(0xb4a892, [x, y + 0.25, t], [x, y - drop + .25, end], 0.37, 0.86)
      beam(0x938272, [x, y - 2.15, t], [x, y - drop - 2.15, end], 0.73, 3.72, 0.78, 0, 0.62)
    }
    const count = Math.ceil(run / 7.2)
    for (let i = 0; i < count; i++) {
      const top = y - .56 - i * (run === 86 ? .3 : drop / count)
      box(0x6a6943, center, (top + water) / 2 - 2, t + s * (run === 86 ? 4 + i * 7.2 : (i + .5) * run / count),
        w - 1, top - water + 3.8, run === 86 ? 7.33 : run / count + .09)
    }
  }
}
