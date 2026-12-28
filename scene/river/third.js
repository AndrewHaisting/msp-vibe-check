import { surfacing } from '../trails/deck.js'
import { castPanel, grilles } from '../trails/aluminum.js'
import { trim as finishTrim } from '../library/craft.js'
import { toSun } from '../environment/sky.js'
import { deckFloor } from '../geography/floors.js'
import { sides } from '../library/spans.js'
import { sections } from '../library/webs.js'

const cream = 0xe6decc,
  trim = 0xf6f0df,
  shadow = 0xb4ae9f,
  iron = 0x364044
const axes = [
  [-144.6, 429.7, -0.119, 13.21],
  [-114.43, 426.1, -0.085, 13.88],
  [-81, 424.11, -0.012, 14.28, 9.14],
  [-9.4, 428.3, 0.13, 14.89, 6.1],
  [60.4, 437.56, 0.132, 15.3, 6.1],
  [130.4, 446.82, 0.132, 15.66, 6.1],
  [200.3, 456.05, 0.132, 15.86, 6.1],
  [272.1, 460.24, -0.025, 15.82, 9.14],
  [317.9, 453.28, -0.29, 15.53, 4.24],
  [361.6, 434.4, -0.561, 15.06, 9.14],
  [388, 419.39, -0.572, 14.56],
  [414.9, 404, -0.575, 13.97],
]
const start = axes[0][0],
  end = axes.at(-1)[0]
function alignment(t) {
  let i = 1
  while (i < axes.length - 1 && axes[i][0] < t) i++
  const [a, x, m, y] = axes[i - 1],
    [b, X, M, Y] = axes[i]
  const d = b - a,
    v = (t - a) / d
  const B = (3 * (X - x)) / d - 2 * m - M,
    A = M - m - 2 * B
  const slope = m + v * (2 * B + A * v)
  const h = 1 / Math.hypot(1, slope)
  return [x + d * v * (m + v * (B + (v * A) / 3)) - 438, 100 - t, y + (Y - y) * v, h, slope * h]
}

function row(t) {
  const [x, z, y, c, s] = alignment(t)
  const at = (u, h, v = 0) => [x + c * u + s * v, h, z + s * u - c * v]
  function band(u, l, r, w, W = w) {
    return [at(u - w / 2, l), at(u + w / 2, l), at(u + W / 2, r), at(u - W / 2, r)]
  }
  return { at, band, y }
}

function arch({ loft, beam }, i) {
  const [a, , , , w] = axes[i],
    [b, , , , W] = axes[i + 1]
  const left = a + w / 2 - 0.23,
    right = b - W / 2 + 0.23
  const barrel = i > 6,
    endRib = i === 2 || i === 6
  const rise = barrel ? 11.58 : 10.97,
    thickness = barrel ? 0.94 : 1.43
  const ribs = barrel
    ? [[0, 21.47]]
    : [
        [-8.88, endRib ? 3.66 : 3.05],
        [0, 4.88],
        [8.88, endRib ? 3.66 : 3.05],
      ]
  const curve = (q) => {
    const l = (q * 2 - 1) ** 2
    return rise * l * (barrel ? 0.66 + 0.34 * l : 0.87 + 0.13 * l)
  }
  const crown = (y, q) => y - 1.58 - curve(q) + 0.47 * (2 * q - 1) ** 2
  for (const [u, width] of ribs) {
    const pieces = sections(left, right, 32, (t, q) => {
      const { y, band } = row(t)
      const top = crown(y, q)
      return band(u, top - thickness - 0.78 * (2 * q - 1) ** 2, top, width + 0.07, width)
    })
    loft(cream, pieces, u === 0 && !barrel ? 0.52 : 0.88, u === 0 && !barrel ? 0.002 : 0.009)
    const edge = barrel ? 0 : u === 0 ? null : Math.sign(u)
    if (edge === null) continue
    for (const s of edge ? [edge] : sides) {
      loft(
        trim,
        sections(left, right, 32, (t, q) => {
          const { y, band } = row(t),
            top = crown(y, q)
          return band(u + s * width * 0.5, top - 0.161, top + 0.018, 0.114)
        }),
        0.96,
        0.012,
      )
    }
  }
  const count = barrel ? 11 : 15
  for (let j = 1; j < count; j++) {
    const q = j / count,
      t = left + (right - left) * q
    const { y, at } = row(t),
      bottom = crown(y, q) - 0.21
    for (const [u, width] of ribs) {
      const w = barrel ? width : width - 0.41
      loft(
        cream,
        [-0.355, 0.355].map((d) => [
          at(u - w / 2, bottom, d),
          at(u + w / 2, bottom, d),
          at(u + w / 2, y - 1.09, d),
          at(u - w / 2, y - 1.09, d),
        ]),
        u === 0 ? 0.61 : 0.79,
        0.003,
      )
    }
    const cap = (u, l, r, half) => [at(u, l, -half), at(u, l, half), at(u, r, half), at(u, r, -half)]
    loft(
      cream,
      [-1, 1].map((s) => cap(s * 10.75, y - 1.52, y - 0.37, 0.51)),
      0.59,
    )
    for (const s of sides) {
      loft(
        cream,
        [
          cap(s * 10.32, y - 1.54, y - 0.355, 0.52),
          cap(s * 12.21, y - 1.08, y - 0.355, 0.5),
          cap(s * 12.47, y - 0.74, y - 0.72, 0.01),
        ],
        0.88,
        0.014,
      )
      beam(trim, at(10.72 * s, y - 1.38), at(12.19 * s, y - 0.968), 0.96, 0.125, 0.87)
    }
  }
}

function pier({ beam, loft }, i) {
  const [t, , , , w] = axes[i]
  const { at, y } = row(t)
  const outlook = w > 8
  const edge = 10.78,
    foot = 2.28,
    half = w / 2
  const panel = (u, a, b, r, offset = 0) => [
    at(u, a, offset - r),
    at(u, a, offset + r),
    at(u, b, offset + r),
    at(u, b, offset - r),
  ]
  const solid = (color, x, X, b, h, r, l = 0.8, g = 0) =>
    loft(color, [panel(x, b, h, r), panel(X, b, h, r)], l, g)
  solid(0xbbb1a2, -edge, edge, -6.3, foot, half + 0.44, 0.76)
  solid(cream, -edge, edge, foot - 0.15, y - 0.35, half, 0.61)
  solid(trim, -edge, edge, foot - 0.05, foot + 0.24, half + 0.57)
  for (const s of sides) {
    const nose = (color, a, b, r, reach, l, g = 0, shape = 0.5) => {
      const boundary = sections(0, 1, 10, (q) =>
        panel(s * (edge - 0.04 + q * reach), a, b, Math.max(0.012, r * (1 - q * q) ** shape)),
      )
      loft(color, boundary, l, g)
    }
    if (outlook) {
      nose(0xa1927d, -6.3, foot, half + 0.44, 4.96, 0.76)
      nose(cream, foot, y - 0.27, half, 4.29, 0.85, 0.017)
      nose(trim, foot - 0.08, foot + 0.24, half + 0.57, 5.04, 0.92, 0.027)
      nose(shadow, y - 0.72, y - 0.36, half + 0.12, 4.58, 0.68)
      nose(trim, y - 0.38, y - 0.118, half + 0.16, 4.63, 0.98, 0.04)
      for (let n = 0; n < 4; n++) {
        const theta = (n - 1.5) * 0.68
        const p = (angle, h, d = 0.016) =>
          at(s * (edge + Math.cos(angle) * (4.29 + d)), h, (half + d) * Math.sin(angle))
        for (const k of sides) {
          const a = theta + 0.222 * k
          beam(shadow, p(a, foot + 1.45), p(a, y - 2.6), 0.107, 0.103, 0.79)
          beam(shadow, p(a, y - 2.6), p(theta, y - 2.1), 0.108, 0.12, 0.71)
        }
      }
    } else {
      const l = half + 0.44
      nose(0xb8aea2, -6.3, foot, l, 3.46, 0.74, 0, 0.78)
      nose(trim, foot - 0.05, foot + 0.25, l + 0.13, 3.61, 0.89, 0.009, 0.78)
      loft(
        cream,
        [
          panel(s * edge, foot + 0.22, foot + 1.18, l),
          panel(s * (edge + 3.55), foot + 0.22, foot + 0.23, 0.018),
        ],
        0.79,
      )
      solid(cream, edge * s, 11.07 * s, foot + 0.24, y - 0.38, half - 0.12, 0.9, 0.012)
      for (const k of sides) {
        const v = k * half * 0.43,
          r = half * 0.318
        loft(
          0xd4cbbb,
          [panel(s * 11.047, foot + 1.81, y - 2.31, r, v), panel(s * 11.101, foot + 1.81, y - 2.31, r, v)],
          0.89,
          0.009,
        )
        for (const side of sides) {
          const x = at(11.1 * s, y - 2.31, v + r * side)
          beam(cream, at(s * 11.1, foot + 1.83, v + r * side), x, 0.113, 0.126, 0.82)
          beam(cream, x, at(11.1 * s, y - 1.94, v), 0.122, 0.13, 0.92)
        }
      }
      solid(trim, 10.75 * s, 11.2 * s, y - 1.27, y - 0.42, half + 0.17, 0.85, 0.026)
    }
  }
}

function approach({ loft, beam }, i) {
  const west = i < 2
  const a = axes[i][0],
    b = axes[i + 1][0]
  for (let u = -10; u <= 10; u += 2.5) {
    for (const [h, w, depth] of [
      [-0.55, 0.76, 0.23],
      [-1.17, 0.32, 1.21],
      [-1.8, 0.62, 0.19],
    ]) {
      loft(
        west ? 0x8a6350 : cream,
        sections(a, b, 4, (t) => {
          const { band, y } = row(t)
          return band(u, y + h - depth / 2, y + h + depth / 2, w)
        }),
        0.66,
      )
    }
  }
  if (i === 0 || i === 10) {
    const end = row(i ? b : a),
      pier = row(i ? a : b)
    for (const r of [end, pier]) {
      beam(cream, r.at(-12, r.y - 2.41), r.at(12, r.y - 2.41), 2.38, 1.28, 0.74)
    }
    if (west) {
      beam(cream, pier.at(-9.89, 2.37), pier.at(9.89, 2.37), 1.96, 3.33, 0.827, 0, 3)
      for (const u of [-9, -3, 3, 9])
        beam(cream, pier.at(u, 1.46), pier.at(u, pier.y - 2.7), 1.54, 1.67, 0.83, 0, 3)
    } else {
      const top = pier.y - 2.97
      const spring = top - 2.88
      for (let k = -2; k <= 2; k++) {
        const u = k * 5.31
        beam(cream, pier.at(u, -1), pier.at(u, spring), 1.32, 1.42, 0.847, 0, 3)
        if (k < 2) {
          const wedge = (q) => {
            const h = spring + Math.sqrt(Math.max(0, 1 - q * q)) * 2.24
            const a = u + 2.655 + 2.011 * q
            return [
              pier.at(a, h, -0.734),
              pier.at(a, h, 0.734),
              pier.at(a, top, 0.734),
              pier.at(a, top, -0.734),
            ]
          }
          loft(cream, sections(-1, 1, 20, wedge), 0.82, 0, 3)
        }
        const bar = (k) => [
          pier.at(u - 0.663, spring, k),
          pier.at(u + 0.663, spring, k),
          pier.at(u + 0.663, top, k),
          pier.at(u - 0.663, top, k),
        ]
        loft(cream, [bar(-0.734), bar(0.734)], 0.83, 0, 3)
      }
      beam(cream, pier.at(-11.28, top - 0.041), pier.at(11.28, top - 0.041), 1.63, 0.46)
    }
    beam(cream, end.at(-12, (end.y - 3) / 2), end.at(12, (end.y - 3) / 2), 2.14, end.y - 1.96, 0.76)
  }
}

function deck({ loft, beam, panel, box }, fine, fence, skin) {
  const n = Math.ceil((end - start) / 3.55)
  const ds = (end - start) / n
  const coords = sections(start, end, n, (t) => {
    const { at, y } = row(t)
    return [-12.43, 12.43].map((u) => {
      const [x, h, z] = at(u, y + 0.029)
      return [x + 438, h, z - 100]
    })
  })
  deckFloor(coords)
  const spacing = ds * 8
  const pool = (q) => 0.032 + 0.492 * (0.5 + 0.5 * Math.cos((q * (end - start) * 2 * Math.PI) / spacing)) ** 2
  const strip = (c, u, h, w, d, k, g = 0) =>
    loft(
      c,
      sections(start, end, n, (t) => {
        const { y, band } = row(t)
        return band(u, y + h - d, y + h, w)
      }),
      k,
      g,
    )
  strip(0x90837b, 0, 0, 24.84, 0.42, 0.92, pool)
  let previous
  for (let i = 0; i <= n; i++) {
    const t = start + i * ds
    const { at, y } = row(t)
    const line = skin.row(
      (u) => {
        const [x, h, z] = at(u, y + 0.014)
        return [x + 438, h, z - 100]
      },
      -7.492,
      7.492,
      t - start,
      0,
      0,
      0,
      0,
      pool(i / n),
    )
    if (i) skin.connect(previous, line)
    previous = line
  }
  const bays = [2, 7, 9].map((i) => axes[i][0])
  for (const s of sides) {
    const railEnd = s === -1 ? end - 3.753 : end
    loft(
      trim,
      sections(start, railEnd, n, (t) => {
        const { band, y } = row(t)
        return band(12.14 * s, y - 0.56, y - 0.016, 0.67)
      }),
      0.95,
      0.097,
    )
    strip(cream, 10.01 * s, 0.014, 4.55, 0.12, 0.93, pool)
    strip(cream, 7.59 * s, 0.84, 0.46, 0.95, 0.91, pool)
    strip(trim, 7.59 * s, 0.87, 0.51, 0.096, 0.99, pool)
    const point = (t, u, h) => {
      const { at, y } = row(t)
      return at(s * u, y + h)
    }
    for (let j = 0; j < n; j++) {
      const a = start + j * ds
      if (j % 8 === 0) {
        const p = (h, u = 7.59) => point(a, u, h)
        beam(iron, p(0.73), p(6.74), 0.14)
        beam(iron, p(0.72), p(1.64), 0.29)
        beam(iron, p(6.02, 6.26), p(6.02, 8.92), 0.129)
        for (const k of sides) {
          const u = 7.59 + k * 1.043
          beam(iron, p(6.19, u), p(5.51, u), 0.097)
          box(iron, ...p(5.52, u), 0.445, 0.26, 0.445)
          const glass = (t, z, r) => {
            const q = p(z, u)
            return [q[0] + Math.cos(t) * r, q[1], q[2] + Math.sin(t) * r]
          }
          const shell = [
            [5.396, 0.193],
            [5.222, 0.202],
            [5.082, 0.158],
            [4.994, 0.078],
            [4.967, 0.01],
          ]
          for (let j = 1; j < shell.length; j++) {
            for (let i = 0; i < 8; i++) {
              const a = (i * Math.PI) / 4,
                b = a + Math.PI / 4
              panel(
                0xffe4b2,
                [
                  glass(a, ...shell[j]),
                  glass(a, ...shell[j - 1]),
                  glass(b, ...shell[j - 1]),
                  glass(b, ...shell[j]),
                ],
                0.815,
                6.38,
              )
            }
          }
        }
      }
    }
    function overlook(a, b) {
      const width = (f) =>
        Math.max(12.17, 10.78 + 4.49 * Math.sqrt(Math.max(0, 1 - ((2 * f - 1) * 0.952) ** 2)))
      const arc = (f, h) => point(a + (b - a) * f, width(f), h)
      let last
      const deck = []
      const skirt = []
      for (let i = 0; i <= 24; i++) {
        const f = i / 24,
          t = a + (b - a) * f,
          outer = width(f)
        const world = (d) => {
          const [x, y, z] = point(t, d * s, 0.031)
          return [x + 438, y, z - 100]
        }
        const [, , , c, h] = alignment(t)
        const cross = c * toSun.x + h * toSun.z
        const lit = pool((t - start) / (end - start))
        const p = skin.row(world, 7.71 * s, outer * s, t - start, 2, (f - 0.5) * 8.96, cross, 0, lit)
        if (i) skin.connect(last, p)
        last = p
        deck.push([world(11.96 * s), world(outer * s)])
        skirt.push([
          point(t, 11.4, -0.235),
          point(t, outer + 0.102, -0.235),
          point(t, outer + 0.102, 0.008),
          point(t, 11.4, 0.008),
        ])
        if (i % 6 === 0 && i < 24) fence.add((u, v) => arc(f + u / 4, v), 6)
        if (i % 3 === 0 && i < 24) {
          const y = i % 6 === 0 ? 1.37 : 1.119,
            w = i % 6 === 0 ? 0.327 : 0.153
          beam(cream, arc(f, 0.15), arc(f, y), w, w, 0.972, 0.063)
          beam(trim, arc(f, y - 0.038), arc(f, y + 0.047), w + 0.047, w + 0.057, 1, 0.083)
        }
        if (i)
          for (const [y, w, h, tint] of [
            [0.158, 0.361, 0.282, trim],
            [0.379, 0.063, 0.058, iron],
            [1.206, 0.088, 0.082, iron],
          ])
            beam(tint, arc(f - 1 / 24, y), arc(f, y), w, h, 0.944, 0.048)
      }
      loft(trim, skirt, 0.876, 0.031)
      deckFloor(deck)
    }
    function along(a, b, j, shade = true) {
      let last
      const step = b - a
      const divs = Math.max(2, Math.ceil(step / 2.1))
      for (let k = 0; k <= divs; k++) {
        const f = k / divs
        const t = a + step * f
        const [, , , c, h] = alignment(t)
        const cross = c * toSun.x + h * toSun.z
        const speed = step / c
        const shadow = (h * toSun.x - c * toSun.z) / speed
        const street = (d) => {
          const [x, y, z] = point(t, d * s, 0.031)
          return [x + 438, y, z - 100]
        }
        const lit = pool((t - start) / (end - start))
        const p = skin.row(street, 7.71 * s, 12.208 * s, t - start, shade ? 1 : 3, j + f, cross, shadow, lit)
        if (k) skin.connect(last, p)
        last = p
      }
    }
    let from = start
    for (const stop of [...bays, end]) {
      const half = stop === end ? 0 : 4.48 * alignment(stop)[3]
      const to = stop === end && s === -1 ? railEnd : stop - half
      const m = Math.round((to - from) / (3.69 * alignment((from + to) * 0.5)[3]))
      const step = (to - from) / m
      for (let j = 0; j < m; j++) {
        const a = from + j * step
        const at = (f, h, d = 0) => point(a + f * step, 12.17 + d, h)
        fence.add(at)
        along(a, a + step, j)
        beam(trim, at(0, 0.155), at(1, 0.155), 0.411, 0.278, 0.871, 0.038)
        for (const f of [0, 0.5]) {
          const w = f === 0 ? 0.411 : 0.182
          const y = f === 0 ? 1.339 : 1.1
          const panel = (t) => {
            const u = w * 0.5
            const g = f + (t / step) * alignment(a + f * step)[3]
            return [at(g, 0.213, -u), at(g, 0.213, u), at(g, y, u), at(g, y, -u)]
          }
          loft(cream, [panel(-w * 0.5), panel(w * 0.5)], 0.939, 0.063)
          const coping = (y, w, h, tint, light) => {
            const d = ((w * 0.5) / step) * alignment(a + f * step)[3]
            beam(tint, at(f - d, y), at(f + d, y), w, h, light, 0.055)
          }
          coping(y + 0.021, w + 0.048, 0.077, trim, 0.915)
          if (f === 0) {
            coping(0.314, w + 0.054, 0.197, trim, 0.888)
            coping(1.298, w + 0.099, 0.077, trim, 0.871)
            for (const side of [-1, 1]) {
              for (const i of [-1, 0, 1]) {
                const g = f + 0.026 * i
                fine.beam(
                  0xb3a997,
                  at(g, 0.572, side * 0.212),
                  at(g, 1.169, side * 0.212),
                  0.046,
                  0.039,
                  0.791,
                  0.03,
                )
              }
              for (const h of [0.49, 0.553])
                fine.beam(
                  shadow,
                  at(f - 0.053, h, side * 0.207),
                  at(f + 0.053, h, side * 0.207),
                  0.026,
                  0.032,
                  0.786,
                )
            }
          }
        }
        beam(iron, at(0, 1.207), at(1, 1.207), 0.089, 0.079, 0.931, 0.022)
        beam(iron, at(0, 0.372), at(1, 0.372), 0.056, 0.04, 0.878)
        for (const f of [0.072, 0.928]) {
          fine.beam(iron, at(f, 1.147), at(f, 1.274), 0.14, 0.112)
          fine.beam(iron, at(f, 0.313), at(f, 0.436), 0.107, 0.071)
        }
      }
      const until = stop + half
      if (half > 0) overlook(to, until)
      else if (until > to) along(to, until, 0, false)
      from = until
    }
    for (let j = 0; j < n; j++) {
      const t = start + j * ds
      const pt = (u, h, q = 0) => point(t + q, u, h)
      const delta = ds * 0.98
      fine.beam(0x766c5e, pt(9.64, 0.047), pt(9.64, 0.047, delta), 0.171, 0.021, 0.868, 0.054)
      for (const d of [-0.065, 0, 0.065])
        fine.beam(0xb7af9e, pt(9.64 + d, 0.062), pt(9.64 + d, 0.062, delta), 0.031, 0.018, 0.945, 0.106)
      fine.beam(0x887e6e, pt(7.838, 0.084), pt(7.838, 0.817), 0.016, 0.032, 0.92, 0.071)
      if (!(j % 8)) {
        for (const [h, w, d] of [
          [1.14, 0.428, 0.43],
          [1.426, 0.375, 0.095],
          [1.725, 0.287, 0.116],
          [5.82, 0.249, 0.171],
          [6.195, 0.311, 0.194],
          [6.79, 0.133, 0.18],
        ]) {
          fine.beam(iron, pt(7.59, h - d * 0.5), pt(7.59, h + d * 0.5), w)
        }
        for (const k of sides) {
          const u = 7.59 + k * 1.043
          fine.beam(iron, pt(u, 6.174), pt(u, 6.298), 0.139)
          for (const [h, rad] of [
            [5.588, 0.338],
            [5.722, 0.234],
          ])
            fine.beam(iron, pt(u, h - 0.073), pt(u, h + 0.073), rad)
          fine.beam(iron, pt(u, 5.4), pt(u, 5.51), 0.537)
          fine.beam(iron, pt(u, 4.87), pt(u, 5.001), 0.11)
          for (const side of sides)
            fine.beam(iron, pt(u + side * 0.191, 5.42), pt(u + side * 0.103, 4.991), 0.031)
        }
      }
    }
    for (const i of [1, 2, 3, 5, 7, 8, 9, 10]) {
      const t = axes[i][0]
      const edge = [2, 7, 9].includes(i) ? 15.13 : 11.917
      for (const dir of sides) {
        const end = point(t + dir * 0.07, edge, 0.057)
        fine.beam(0x70675f, point(t + dir * 0.07, 7.821, 0.057), end, 0.044, 0.024)
      }
      fine.beam(iron, point(t, 7.811, 0.042), point(t, edge, 0.042), 0.099, 0.022)
    }
  }
}

export function third(works, scene) {
  const site = works.site('Third Avenue · Melan arches', 438, -100)
  for (let i = 0; i < axes.length - 1; i++) {
    if (i >= 2 && i <= 9) pier(site, i)
    if (i >= 2 && i < 9) arch(site, i)
    else approach(site, i)
  }
  const fine = works.site('Third Avenue · small castings', 438, -100)
  const texture = castPanel()
  const skin = surfacing(scene, works.night, 'Third Avenue', texture)
  const fence = grilles(scene, works.night, texture)
  deck(site, fine, fence, skin)
  finishTrim(fine, 118)
  fence.finish()
  skin.finish()
  works.shadows.push({ x: 442.81, z: -100, dx: 0.131, dz: -0.991, width: 24.89, height: 15.6 })
  site.finish()
}
