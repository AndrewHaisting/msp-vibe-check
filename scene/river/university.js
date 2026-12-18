import { letters } from './type.js'
import { sides, signals, approaches } from './spans.js'
import { web, shaft, sections, pavement, arcade } from './profiles.js'

const pearl = 0xd2d1ca,
  stone = 0xb3a994
function saintAnthony(site) {
  const { box, loft, shadow, finish, water, lamp } = site
  const y = 13.03,
    main = [-100, 53.62]
  for (const side of sides) {
    const mid = side * 14.31 - 1.14
    pavement(site, -228, 154, y, 27.53, {
      lanes: 5,
      walk: 0,
      curb: 1.13,
      lamps: 39,
      bulbs: 0xe0eeff,
      x: () => mid,
      border: pearl,
    })
    for (const t of [-228, 154]) {
      box(0x918a7b, mid, -4, t, 28, 34, 4.53, 0.77, 0, 0.53)
      box(pearl, mid, y - 1.28, t, 28.1, 1.62, 5.21)
    }
    for (const off of [-7.03, 7.03]) {
      const x = mid + off
      const depth = (t) =>
        3.42 + 4.27 * Math.max(0, 1 - Math.min(...main.map((c) => Math.abs(t - c))) / 76.82) ** 2
      const shape = (t) => {
        const h = depth(t)
        return web(t, x, y - h, y - 0.43, 7.65 - 0.39 * h, 8.46)
      }
      const wing = (q) => -(side * off > 0 ? 1 : 0.18) * (0.33 + 0.28 * Math.cos(q * 19.1) ** 4)
      loft(pearl, sections(-228, 154, 96, shape), 0.78, wing)
      for (const s of sides) {
        loft(
          0xb1b3b3,
          sections(-228, 154, 96, (t) =>
            web(t, x + s * (7.65 - 0.39 * depth(t)) * 0.49, y - depth(t) - 0.081, y - depth(t) + 0.1, 0.216),
          ),
          0.65,
          -0.36,
        )
        box(pearl, x + 4.54 * s, y - 0.68, -37, 0.61, 0.19, 382, 0.85, -0.61)
      }
      for (let t = -220; t < 154; t += 5.12) {
        const h = depth(t)
        box(0x747d86, x, y - h - 0.014, t, 7.65 - 0.39 * h, 0.057, 0.044, 0.43)
      }
      for (const t of main) {
        const base = water + 3.6
        box(0x8c8678, x, water + 1.65, t, 9.04, 6.3, 11.5, 0.78)
        box(pearl, x, base, t, 9.18, 1.08, 11.73, 0.92, -0.33)
        // Pier stem, eight-foot waist and cantilever shoulders.
        const neck = y - 17.01,
          head = y - 7.56
        loft(
          pearl,
          [
            ...sections(base, neck, 10, (h, k) => shaft(h, x, t, 4.9, 2.44 + (1 - k) ** 2 * 5.51)),
            ...sections(neck, head, 15, (h, k) =>
              shaft(h, x, t, 4.9 + k ** 4 * 1.74, 2.44 + 13.68 * (1 - Math.sqrt(1 - 0.999 * k * k))),
            ),
          ],
          0.89,
          (q) => -(side * off > 0 ? 1 : 0.39) * (0.14 + 1.34 * (1 - q) ** 3 + 0.32 * q ** 4),
        )
        for (const s of sides) {
          box(0x5a626c, x + s * 2.91, base + 0.65, t, 1.04, 0.44, 1.11)
          lamp(x + s * 2.94, base + 0.9, t, 0x4f95ff, 0.48, 11)
          loft(
            pearl,
            sections(-7.9, 7.9, 14, (v) =>
              web(t + v, x + s * 3.21, head - 0.62, head + 1.11 + 2.32 * (v / 7.9) ** 2, 0.73, 0.88),
            ),
            0.83,
            -1.34,
          )
        }
      }
      // Approach bents behind the main pair.
      for (const t of [-183, 141]) {
        box(pearl, x, -4.16, t, 3.75, 28.65, 2.34, 0.81, -0.14)
        box(pearl, x, y - 3.84, t, 7.49, 1.16, 2.8, 0.73)
      }
    }
  }
  for (const s of sides) {
    box(pearl, 28 * s - 1.14, y - 0.58, -37, 0.51, 0.82, 382, 0.96, -0.62)
    for (let t = -189; t < 115; t += 56)
      box(0x8ec5ff, 28.37 * s - 1.14, y - 0.68, t, 0.23, 0.15, 3.97, 0.67, 3.58)
  }
  approaches(site, -228, 154, y, 56, () => -1.14)
  signals(site, y - 3.15, 57, -23, 66)
  shadow(57.1, y)
  finish()
}

function tenth(site) {
  const { box, loft, shadow, finish, water } = site
  const y = 11.36,
    w = 21.07
  const x = (t) =>
    -7.5 - 0.042 * t + 0.28 * Math.max(-130 - t, 0) ** 1.04 - 0.226 * Math.max(t - 103, 0) ** 1.04
  const axes = [-155.6, -124.8, -94, -9.3, 75.4, 106.2, 137, 167.8]
  pavement(site, -266, 350, y, w, { x, lamps: 27, curb: 0.62, walk: 3.75, border: 0xccc0ac })
  arcade(site, axes, y, {
    halfWidth: 9.72,
    ribs: [-7.64, -2.55, 2.55, 7.64],
    offset: x,
    paint: stone,
    cap: 0xd7c9ac,
    foot: 5.23,
    rise: 21.27,
  })
  for (const [a, b, n] of [
    [-266, axes[0], 5],
    [axes.at(-1), 350, 9],
  ]) {
    for (let j = 0; j <= n; j++) {
      const t = a + ((b - a) * j) / n
      for (const u of [-6.7, 0, 6.7]) {
        box(stone, x(t) + u, (water + y) / 2, t, 1.85, y - water, 2.35, 0.78)
        box(stone, x(t) + u, y - 3.75, t, 3.59, 1.79, 2.81, 0.71)
      }
      box(0xb5ac9a, x(t), y - 2.88, t, w, 1.84, 2.88)
    }
    for (let u = -9; u <= 9; u += 3)
      loft(
        0x5d665f,
        sections(a, b, n * 2, (t) => web(t, x(t) + u, y - 2.51, y - 0.56, 0.42)),
        0.7,
      )
  }
  for (const t of axes) {
    const u = x(t)
    for (const s of sides) {
      box(0xcabea5, u + 10.19 * s, y + 0.57, t, 0.77, 1.61, 2.44)
      box(0xab9d87, u + 10.19 * s, y + 1.39, t, 0.96, 0.26, 2.75)
    }
  }
  approaches(site, -266, 350, y, w, x)
  signals(site, y - 1.35, w, -51.6, 39.8)
  shadow(w, y)
  finish()
}

export function university(works) {
  const { site } = works
  nine(site('Bridge No. 9', 1716, -1010, 0.448, 0.894))
  washington(site('Washington Avenue', 2219, -878, -0.299, 0.954))
  greenLine(works)
  saintAnthony(site('I-35W · St. Anthony Falls', 1458, -810, 0.68, 0.733))
  tenth(site('Tenth Avenue', 1518, -884, 0.76, 0.65))
}

// Pier 4. The timber fender extends some sixteen metres either side of
// the crossing axis. Close both noses with a fan of short board ends.
function fender(site, t) {
  const { box, beam, lamp, water } = site
  const timbers = [0x665341, 0x88715d, 0x957961, 0xa08a6f, 0x69584c]
  const top = water + 3.11
  box(0x4c4030, 0, water + 0.86, t, 22, 4.34, 12.36, 0.65)
  box(0x958578, 0, top, t, 22.16, 0.29, 12.44)
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      const h = water + 0.39 + i * 0.56
      for (let j = -10.5; j < 10; j += 4.2)
        box(timbers[(i + Math.round(j + 11)) % 5], j + 2.1, h, t + s * 6.34, 4.16, 0.438, 0.28)
      const end = (j) => [
        s * (10.5 + 6.33 * Math.sin((Math.PI * j) / 12)),
        h,
        t + 6.33 * Math.cos((Math.PI * j) / 12),
      ]
      for (let j = 0; j < 12; j++) {
        beam(timbers[(i + j) % 5], end(j), end(j + 1), 0.31, 0.441)
        if (!i) {
          const [u, , v] = end(j)
          box(0x524235, u, water + 1.47, v, 0.29, 3.9, 0.29)
          box(
            0x6d5d4c,
            s * (10.5 + 2.94 * Math.sin((Math.PI * j) / 12)),
            water + 1.04,
            t + 5.98 * Math.cos((Math.PI * j) / 12),
            0.2 + 5.91 * Math.sin((Math.PI * j) / 12),
            3.95,
            1.62,
            0.74,
          )
        }
      }
    }
    for (let j = -10; j < 11; j += 1.1) {
      box(0x654937, j, water + 1.18, t + s * 6.09, 0.29, 3.61, 0.32)
      box(0x8a7767, j, top + 0.26, t + s * 4.73, 0.36, 0.26, 2.86)
    }
    box(0xc3ae94, 0, top + 0.37, t + s * 3.57, 20.91, 0.24, 0.44)
    const u = s * 17.06
    box(0xe5dfcc, u, water + 1.77, t, 0.141, 1.85, 1.39)
    box(0x272724, u + s * 0.083, water + 1.321, t, 0.05, 0.83, 1.33)
    box(0xa32116, u, water + 2.27, t + s * 1.07, 0.18, 0.67, 0.67)
    for (const [label, h] of [
      ['SPEED', 2.454],
      ['LIMIT', 2.196],
      ['40 MPH', 1.915],
      ['NIGHT', 1.519],
      ['20 MPH', 1.187],
    ])
      letters(site, label, u + s * 0.13, water + h, t, 0.188, h > 1.8 ? 0x242621 : 0xf6f5dd, s, 0, 0.16)
    lamp(s * 5.02, water + 16.97, t, 0xff3821, 0.28, 12)
  }
}

function nine(site) {
  const { box, beam, loft, water, shadow, finish, lamp } = site
  const y = 3.74,
    iron = 0x463731,
    cap = 0x795744,
    dark = 0x281f1d
  const axes = [-133.4, -108.7, -81.8, -6.53, 68.76, 97.2, 125.4, 154.25]
  const off = (t) => -(Math.max(0, t - 81) ** 2) * 0.00267
  pavement(site, axes[0], axes.at(-1), y, 8.14, {
    x: off,
    walk: 0.52,
    lanes: 1,
    curb: 0.34,
    lamps: 0,
    pole: iron,
    border: cap,
  })
  for (let i = 0; i < axes.length; i++) {
    const t = axes[i],
      x = off(t)
    const top = i >= 2 && i <= 4 ? y - 8.58 : y - 2.91
    loft(
      i === 3 ? 0xb9b7a8 : 0x937968,
      [
        shaft(water - 1.6, x, t, 13.49, 5.83),
        shaft(water + 1.7, x, t, 12.81, 5.46),
        shaft(top, x, t, 9.98, 3.93),
      ],
      0.79,
      0,
      0.56,
    )
    box(0x9a9285, x, top - 0.33, t, 10.4, 1.08, 4.37)
    for (const s of sides) {
      box(0x887866, x + s * 4.94, top + 0.6, t, 1.32, 1.89, 3.48)
      box(0xb6a681, x + s * 4.94, top + 1.52, t, 1.41, 0.26, 3.51)
    }
    if (i === 3) fender(site, t)
    if (i === 2 || i === 4) {
      for (const u of [-3.5, 0, 3.5]) box(iron, x + u, y - 5.4, t, 1.21, 5.9, 2.12)
      box(iron, x, y - 3.39, t, 8.71, 1.17, 2.99)
    }
    if (i === 0) continue
    const a = axes[i - 1],
      n = t - a,
      main = i === 3 || i === 4
    if (main) {
      const h = y - 1.1,
        b = y - 8.24
      for (const u of [-3.54, 0, 3.54]) {
        for (const v of [h, b]) {
          box(iron, u, v, (a + t) / 2, 0.46, 0.62, n)
          box(cap, u, v - 0.26, (a + t) / 2, 0.61, 0.12, n)
        }
        for (let j = 0; j <= 12; j++) {
          const z = a + (n * j) / 12,
            v = z + n / 12
          box(iron, u, (h + b) / 2, z, 0.29, h - b, 0.39)
          for (const k of [h, b]) box(iron, u, k, z, 0.56, 0.88, 0.96)
          if (j === 12) continue
          const cross = u === 0 || j === 5 || j === 6
          if (j < 6 || cross) beam(iron, [u, h, z], [u, b, v], 0.305, 0.302)
          if (j >= 6 || cross) beam(iron, [u, b, z], [u, h, v], 0.267, 0.31)
          if (!u) continue
          beam(dark, [u, b, z], [-u, b, v], 0.19)
          beam(iron, [u, b, z], [-u, h, z], 0.16)
          box(iron, 0, b + 0.12, z, 7.18, 0.44, 0.31)
        }
      }
    } else {
      for (const u of [-3.51, -1.17, 1.17, 3.51]) {
        for (const [h, w, d] of [
          [y - 2.85, 0.138, 2.26],
          [y - 2.93, 0.55, 0.161],
          [y - 0.76, 0.57, 0.18],
        ])
          loft(
            iron,
            sections(a, t, 4, (v) => web(v, off(v) + u, h, h + d, w)),
            0.78,
          )
      }
    }
    for (let z = a + 1; z < t; z += 3.37) box(iron, off(z), y - 0.93, z, 8.17, 0.73, 0.26, 0.53)
    for (let j = 1, m = Math.ceil(n / 27); j <= m; j++) {
      const v = a + ((j - 0.5) * n) / m,
        u = off(v) + 3.65
      box(dark, u, y + 2.06, v, 0.14, 4.14, 0.14)
      box(iron, u, y + 4.51, v, 0.59, 0.16, 0.59)
      lamp(u, y + 4.3, v, 0xffac54, 0.46, 9)
    }
  }
  approaches(site, axes[0], axes.at(-1), y, 8.14, off)
  signals(site, y - 8.25, 7.81, -44.16, 34.9)
  shadow(8.46, y)
  finish()
}

const maroon = 0x932c3b,
  wine = 0x62202e,
  gold = 0xffbe38
function blockM({ beam, box }, u, h, t) {
  const stroke = (a, b) =>
    beam(gold, [u, h + a[1], t + a[0]], [u, h + b[1], t + b[0]], 0.108, 0.387, 1.21, 0.49)
  for (const s of sides) {
    stroke([0, -0.43], [s * 0.65, 0.58])
    stroke([s * 0.65, 0.58], [s * 1.1, -0.72])
    for (const [v, w, y] of [
      [1.1, 0.78, -0.72],
      [0.65, 0.85, 0.72],
    ])
      box(gold, u, h + y, t + v * s, 0.109, 0.28, w, 1.21, 0.49)
  }
}
function washington(site) {
  const { box, loft, beam, lamp, finish, water, shadow } = site
  const road = 3.73,
    walk = 10,
    steel = 0x545b63
  const axes = [-154, -128, -54, 22, 97, 146, 190]
  for (const t of axes) {
    box(0x8b735d, 1, water + 0.61, t, 23.52, 4.02, 4.88, 0.87)
    const top = road - 6.43
    for (const u of [-9, -4, 1, 6, 11]) box(0xbcb7af, u, (water + top) * 0.5, t, 2.26, top - water, 3.4, 0.84)
    box(0xc3b7a8, 1, top - 0.72, t, 22.3, 2.14, 3.63, 0.78)
    for (let u = -9; u <= 11; u += 2.5) box(steel, u, top + 0.82, t, 0.78, 0.95, 1.33)
  }
  const a = axes[0],
    b = axes.at(-1),
    len = b - a,
    m = (b + a) * 0.5
  const bottom = (t) =>
    road - 2.98 - 2.43 * Math.max(0, 1 - Math.min(...axes.map((v) => Math.abs(t - v))) / 26) ** 2
  box(0x6d6860, 1, road - 0.29, m, 22.57, 0.58, len, 0.7)
  for (let u = -9; u <= 11; u += 2.5) {
    const outer = u === -9 || u === 11
    loft(
      outer ? maroon : wine,
      sections(a, b, 138, (t) => web(t, u, bottom(t), road - 0.36, outer ? 0.32 : 0.19)),
      outer ? 1.12 : 0.69,
    )
    loft(
      maroon,
      sections(a, b, 138, (t) => web(t, u, bottom(t) - 0.21, bottom(t), 0.78)),
      0.73,
    )
  }
  const panels = axes
    .slice(1)
    .flatMap((t, i) => {
      const span = t - axes[i],
        n = Math.round(span / 6.5)
      return Array.from({ length: n }, (_, j) => axes[i] + (span * j) / n)
    })
    .concat(b)
  for (let j = 0; j < panels.length; j++) {
    const t = panels[j]
    const low = bottom(t)
    box(wine, 1, road - 1.5, t, 20.26, 1.56, 0.19, 0.72)
    box(steel, 1, walk - 0.61, t, 22.8, 0.57, 0.28, 0.75)
    for (const s of sides) {
      const x = 1 + s * 11.02
      box(maroon, x, (walk + road) / 2, t, 0.29, walk - road, 0.41)
      box(maroon, x - 0.87 * s, road - 1.39, t, 2.33, 1.85, 0.29)
      beam(wine, [x - 0.08 * s, road - 1.98, t], [x - 1.14 * s, low + 0.22, t], 0.34, 0.4)
      box(wine, x - 1.02 * s, (road + low) / 2, t, 0.76, road - low, 0.24)
      if (!(j % 2)) {
        box(steel, x, walk + 1.37, t, 0.097, 2.74, 0.092)
        lamp(x, walk + 2.81, t, 0xffdda3, 0.416, 7.45)
      }
      const u = 1 + s * 2.4
      box(wine, u, road - 1.74, t, 0.25, 2.32, 0.21)
      if (j + 1 < panels.length) beam(wine, [u, road - 0.51, t], [u, road - 2.86, panels[j + 1]], 0.22, 0.22)
    }
  }
  for (const s of sides) {
    const x = 1 + s * 11
    box(0xccc3b7, x, road + 0.28, m, 0.59, 1.45, len)
    box(maroon, x, walk - 0.37, m, 0.55, 0.76, len)
    box(gold, x + s * 0.31, walk - 0.12, m, 0.12, 0.31, len, 1.01, 0.56)
    for (const t of [-54, 22]) for (const d of sides) blockM(site, 1 + s * 10.49, road - 1.81, t + d * 3.29)
    for (const h of [0.12, 0.52, 1.17]) box(steel, x, walk + h, m, 0.083, 0.074, len)
    for (let t = a; t <= b; t += 1.91) box(steel, x, walk + 0.6, t, 0.076, 1.2, 0.081)
    box(0xeddba4, 1 + s * 5.95, road + 0.019, m, 0.108, 0.02, len)
    for (const d of sides) box(steel, 1 + s * 2.55 + d * 0.725, road + 0.087, m, 0.12, 0.18, len)
    box(0x2d2826, 1 + s * 2.57, road + 4.33, m, 0.033, 0.052, len)
  }
  box(0x8b8681, 1, walk - 0.26, m, 22.21, 0.53, len, 0.79)
  // Glazed pedestrian gallery and alternating mullions.
  box(0x625a52, 1, walk + 0.58, m, 5.97, 1.16, len)
  box(0x59524a, 1, walk + 3.39, m, 6.62, 0.56, len)
  for (const s of sides) {
    const x = 1 + s * 2.99
    box(0x445362, x, walk + 2.05, m, 0.161, 2.27, len, 0.84, 0.44)
    for (let t = a; t < b; t += 3.12) {
      box(0x6f7673, x + s * 0.1, walk + 2.03, t, 0.22, 2.32, 0.115)
      if (Math.cos(t * 3) > -0.25)
        box(0xffd493, x + s * 0.088, walk + 2.79, t + 1.55, 0.085, 0.32, 2.87, 0.29, 0.92)
    }
  }
  for (const s of sides) {
    const t = s > 0 ? b : a
    box(0x8d8372, 1, (water + walk) / 2, t + s * 25.07, 26.2, walk - water, 50, 0.88, 0, 0.57)
    box(0x2d3035, 1, road + 2.23, t - s * 0.12, 17, 4.83, 0.47, 0.63)
    box(0xc9bfac, 1, walk - 0.32, t + s * 25, 27.4, 0.66, 50)
  }
  signals(site, road - 3.69, 21.5, -16, 35.2)
  shadow(22.6, road)
  finish()
}

// A short train passing between the decks. Move one instanced batch along
// the track, hiding both ends inside the approach portals during the reset.
function greenLine(works) {
  const { box, beam, lamp, finish } = works.site('Green Line', 2219, -878, -0.299, 0.954)
  const x = -1.55,
    y = 4.08,
    blue = 0x165592,
    silver = 0xd7d9da,
    glass = 0x213446
  for (let car = -1; car <= 1; car++) {
    const mid = car * 28.84
    box(blue, x, y + 0.43, mid, 2.67, 0.89, 27.42)
    box(silver, x, y + 1.96, mid, 2.62, 2.21, 27.31)
    box(gold, x, y + 3.08, mid, 2.72, 0.33, 27.39)
    box(0x646a6b, x, y + 3.33, mid, 1.82, 0.34, 18.61)
    for (const s of sides) {
      const t = mid + s * 13.7
      box(glass, x, y + 1.98, t, 2.26, 1.71, 0.21)
      box(blue, x, y + 0.75, t, 2.54, 0.92, 0.49)
      for (const d of sides) lamp(x + 0.89 * d, y + 0.85, t + 0.26 * s, s < 0 ? 0xfe3329 : 0xffebbf, 0.238, 8)
      const u = x + s * 1.32
      for (let j = -12; j <= 12; j += 2) {
        box(glass, u, y + 1.93, mid + j, 0.09, 1.53, 1.88, 0.71)
        box(0xffdaa6, u + s * 0.049, y + 2.19, mid + j, 0.052, 0.78, 1.67, 0.055, 0.57)
        if (Math.abs(j) === 8) {
          box(blue, u + s * 0.071, y + 0.57, mid + j, 0.104, 1.12, 1.97)
          box(silver, u + s * 0.073, y + 1.62, mid + j, 0.096, 2.28, 0.115)
        }
      }
      for (const t of [-3.05, 3.05])
        for (let r = 0; r < 5; r++)
          box(0x52565b, u + s * 0.09, y + 1.69, mid + t + r * 0.091, 0.112, 2.84, 0.075, 0.73)
    }
    beam(0x343331, [x, y + 3.34, mid], [x, y + 3.74, mid + 1.27], 0.057)
    beam(0x343331, [x, y + 3.74, mid + 1.27], [x, y + 3.97, mid - 0.63], 0.057)
  }
  // Clip the protruding ends while the consist is entering the covered approach.
  const train = finish([-154, 190])
  train.userData.moving = train.userData.changingView = true
  works.animations.push((seconds) => {
    const t = ((seconds * 13.61 + 182) % 613) - 214
    train.visible = t < 234
    train.position.set(2219 - 0.299 * t, 0, -878 + 0.954 * t)
  })
}
