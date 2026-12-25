import { deck, approaches, pier, signals, sides } from './spans.js'
import { landing, lowryWalk } from '../trails/landings.js'

// The western decks descend to the surveyed path rather than ending
// above the bluff on the short generic approach.
const eastOnly = sign => sign > 0 ? [0, 0] : undefined

function camden(site) {
  const { box, beam, shadow, finish } = site
  const y = 13.23,
    width = 21.34
  deck(site, -171, 227, y, width, { paint: 0x98afba, depth: 2.3, lamps: 36, lampInset: 0, ramp: eastOnly })
  landing(site, true, y, width, 2.2)
  for (const t of [-153, -94, -35, 39, 99, 160, 220]) {
    for (const x of [-6, 0, 6]) {
      box(0xaea08b, x, 6.29, t, 1.87, 9.6, 2.1)
      for (const s of sides) beam(0xb5a995, [x, 7.6, t], [x + 2 * s, 10, t], 1.82, 1.35, 0.71)
    }
    box(0x948b76, 0, 1.82, t, 16.8, 1.72, 3.4)
    box(0xc6bca1, 0, 9.83, t, 20.4, 1.32, 2.62, 0.64)
    box(0x7f7767, 0, 10.38, t, 20.8, 0.19, 2.78)
  }
  for (const x of sides) {
    box(0x66858c, x * 9.64, y - 1.02, 28, 0.27, 0.38, 398)
    for (let t = -170; t < 225; t += 3.46) box(0x92a8ad, x * 9.72, y - 1.59, t, 0.28, 2.21, 0.102, 0.6)
  }
  signals(site, y - 1.55, width, 2, 36)
  shadow(width, y)
  finish()
}

function rail(site, through) {
  const { box, beam, finish, water, shadow } = site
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
  // At Camden Place a separate rail span carries the tracks over
  // St Anthony Parkway and its path before the fill begins.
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
  finish()
}

function lowry(site) {
  const { box, beam, lamp, finish, water, shadow } = site
  const y = 12.87,
    w = 31.6,
    r = 68.58
  const blue = 0x2869ab
  deck(site, -162, 168, y, w, {
    count: 8, depth: 2.36, paint: 0x96a4ae, walk: 4.3, promenade: lowryWalk, ramp: eastOnly,
  })
  landing(site, false, y, w, 4.3)
  for (const side of sides) {
    const t = r * side
    box(0x998776, 0, water + 0.41, t, 35, 2.09, 6.3)
    for (const x of [-11.86, 11.86]) {
      for (const k of sides)
        beam(0xccbfb1, [x, water + 1.22, t], [x, y - 2.4, t + 7.7 * k], 5.54, 3.01, 0.92, 0, 0.67)
      box(0xb3a391, x, water + 1.59, t, 6.56, 1.14, 6.2)
      box(0xbab4a9, x, y - 2.9, t, 6.26, 1.13, 17.9, 0.83)
      lamp(x, y - 3.4, t, 0x7ab3ff, 0.47, 6)
    }
    pier(site, side * 134, y - 2.84, 28, 2.94)
  }
  const arch = (side, t) => {
    const f = 1 - (t / r) ** 2
    return [side * (12.5 - 9.6 * f), y + 0.57 + 32.6 * f, t]
  }
  for (const s of sides) {
    box(0x677885, s * 12.5, y - 0.58, 0, 2.15, 2.12, 2 * r)
    for (let i = 0; i < 52; i++) {
      const t = -r + (i * 2 * r) / 52
      const a = arch(s, t),
        b = arch(s, t + (2 * r) / 52)
      beam(blue, a, b, 1.48, 1.76, 1, 1.22)
      beam(0x559ae6, [a[0] + s * 0.7, a[1], a[2]], [b[0] + s * 0.7, b[1], b[2]], 0.13, 0.36, 0.86, 2.24)
    }
    for (let i = 1; i < 18; i++) {
      const t = r * (i / 9 - 1)
      for (const k of sides) beam(0x58616e, [s * 12.5, y + 0.15, t + k * 3.46], arch(s, t - k * 3.46), 0.097)
    }
    for (const t of [-r, r]) box(blue, s * 12.5, y + 0.44, t, 2.93, 1.61, 5.24)
  }
  for (const t of [-46, -24, 0, 24, 46]) beam(blue, arch(-1, t), arch(1, t), 1.45, 0.92, 1, 0.82)
  signals(site, y - 1.38, w, 0, r - 9)
  shadow(w, y)
  finish()
}

function avenues(site, plymouth) {
  const { box, beam, finish, shadow, water } = site
  const w = plymouth ? 23 : 25,
    y = plymouth ? 11.26 : 10.75
  const spans = plymouth ? [-146, -100, -39.62, 39.62, 92, 139] : [-155, -95, -32, 32, 94, 148]
  const a = spans[0],
    b = spans.at(-1)
  deck(site, a, b, y, w, {
    count: plymouth ? 0 : 7,
    depth: 2.19,
    paint: 0x648481,
    lamps: plymouth ? 23 : 34,
    bulb: plymouth ? 0xffda98 : 0xffa554,
  })
  for (const t of spans) {
    for (const side of sides) {
      const u = (side * w) / 4
      const high = y - (plymouth ? 3.96 : 2.7)
      box(0xb4a58d, u, (high + water) / 2, t, 4.57, high - water + 1.28, 2.87, 0.66, 0, plymouth ? 0 : 0.5)
      box(0x897c69, u, water + 0.28, t, 6.33, 1.98, 4)
      box(0xc2b6a3, u, high - 0.33, t, 7.34, 0.76, 3.22, 0.6)
    }
    if (!plymouth) box(0x938374, 0, y - 3.3, t, w - 2, 1.24, 3.39)
  }
  if (plymouth)
    for (let i = 1; i < spans.length; i++) {
      const a = spans[i - 1],
        b = spans[i]
      for (const side of sides) {
        const u = (side * w) / 4
        box(0xcebea7, u, y - 0.96, (a + b) / 2, 7.82, 1.17, b - a, 0.75)
        const p = (f) => [u, y - 1.75 - 0.91 * (2 * f - 1) ** 2, a + f * (b - a)]
        for (let j = 0; j < 16; j++) beam(0xd6c5ad, p(j / 16), p((j + 1) / 16), 7.8, 2.63, 0.84)
      }
    }
  signals(site, y - 1.7, w, 0, spans[3] - 2)
  shadow(w, y)
  finish()
}
export function north({ site }) {
  camden(site('Camden', -5185, -1358, -0.211, 0.978))
  rail(site('Camden Place', -4850, -1273, -0.522, 0.853), false)
  lowry(site('Lowry', -3013.5, -808.7, -0.497, 0.868))
  rail(site('BNSF North', -2169, -342, -0.52, 0.854), true)
  avenues(site('Broadway', -1694, 45, -0.59, 0.807), false)
  avenues(site('Plymouth', -1053, 263, -0.121, 0.993), true)
}
