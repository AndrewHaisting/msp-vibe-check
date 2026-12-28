import { approaches, pier, signals, sides } from './spans.js'

export function railroad(site, through) {
  const { box, beam, water, shadow } = site
  const iron = through ? 0x493d36 : 0x623e2b
  const rail = through ? 9.18 : 9.69
  const width = through ? 6.4 : 6.94
  const main = through ? 29 : 18.9
  const spans = through
    ? [-117, -93, -69, -44, -19, 39, 71, 103, 127]
    : [-119.5, -86, -52.5, -19, 19, 52.5, 86, 119.5]
  const mid = through ? 10 : 0
  for (const t of spans) {
    const top = rail - (through ? 2.47 : 4.04)
    pier(site, t, top, width + 1.97, 2.31, through ? 0x92816c : 0x9e8468, through ? 0.6 : 0)
    box(0x706457, 0, water + 0.42, t, 15.6, 1.48, 5.36, 0.84)
    for (let i = -7; i <= 7; i += 0.49)
      for (const s of sides) box(0x504439, i, water + 0.12, t + s * 2.66, 0.31, 1.25, 0.23, 0.76)
    for (const s of sides) box(0x39312a, s * 2.48, top + 0.22, t, 0.86, 0.48, 1.16)
  }
  for (let j = 1; j < spans.length; j++) {
    const a = spans[j - 1],
      b = spans[j],
      length = b - a,
      t = (a + b) / 2
    const channel = Math.abs(t - mid) < 0.01
    const truss = through ? channel : !channel
    const top = rail + (through ? 10.74 : -0.61),
      low = rail - (through ? 1.92 : 3.77)
    for (const side of sides) {
      const x = side * (width / 2 - 0.48)
      if (!truss) {
        const d = through ? 1.96 : 1.38
        box(iron, x, rail - 0.5 - d / 2, t, 0.48, d, length, 0.84)
        for (let i = a; i < b; i += 2.5) box(0x412b24, x, rail - 0.5 - d / 2, i, 0.6, d, 0.12)
        if (!through)
          for (const s of sides)
            beam(iron, [x, low, t + s * main], [x, rail - 1.17, t + s * 9.16], 0.42, 0.45)
      } else {
        const n = through ? 8 : 10
        const pitch = length / n
        const inset = through ? pitch : 0
        box(iron, x, low, t, 0.51, 0.47, length)
        box(iron, x, top, t, 0.54, 0.57, length - 2 * inset)
        for (let i = 0; i < n; i++) {
          const p = a + i * pitch
          const h = i % 2 ? top : low
          const k = i % 2 ? low : top
          beam(iron, [x, h, p], [x, k, p + pitch], 0.36, through ? 0.48 : 0.27)
          if (i > 0) box(iron, x, (low + top) / 2, p, 0.32, top - low, 0.22)
          box(0x3c2e27, x, h, p, 0.62, 0.72, 0.69)
          if (i % 2 === 1 && through) {
            box(iron, 0, top, p, width, 0.5, 0.42)
            if (i < n - 2) beam(iron, [x, top, p], [-x, top, p + pitch * 2], 0.14)
          }
          if (i % 2 === 0) box(iron, 0, low, p, width - 0.62, 0.22, 0.29)
        }
      }
    }
    box(iron, 0, rail - 0.54, t, width - 0.7, 0.45, length)
    if (through && !channel) box(iron, 0, rail - 1.75, t, width - 1.28, 1.46, length, 0.42)
  }
  const a = spans[0] - (through ? 18 : 58)
  const b = spans.at(-1) + 18
  if (!through) {
    const length = spans[0] - a, t = a + length / 2
    for (const u of [-2.9, -1.1, 1.1, 2.9]) {
      box(iron, u, rail - .91, t, .16, 1.33, length, .66)
      box(iron, u, rail - 1.56, t, .42, .11, length, .73)
    }
    for (let v = a; v < spans[0]; v += 3.6)
      box(iron, 0, rail - .75, v, width - .9, .76, .16)
  }
  approaches(site, a, b, rail, width)
  for (let t = a; t < b; t += 0.68) box(0x4e3930, 0, rail - 0.19, t, width - 0.3, 0.22, 0.32)
  for (const side of sides) {
    box(0x7b736b, side * 0.73, rail, (a + b) / 2, 0.122, 0.16, b - a)
    box(iron, (side * width) / 2, rail - 0.34, (a + b) / 2, 0.41, 0.5, b - a)
    for (const h of [0.52, 1.13]) box(iron, (side * width) / 2, rail + h, (a + b) / 2, 0.067, 0.065, b - a)
    for (let t = a; t < b; t += 2.45) box(iron, (side * width) / 2, rail + 0.5, t, 0.061, 1.38, 0.07)
  }
  signals(site, rail - 0.6, width, mid, main)
  shadow(width, rail)
}
