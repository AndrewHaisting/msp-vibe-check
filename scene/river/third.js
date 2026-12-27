import { deckFloor } from '../trails/deck-floor.js'
import { sides } from './spans.js'
import { sections } from './profiles.js'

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
      nose(trim, y - 0.38, y + 0.05, half + 0.16, 4.63, 0.98, 0.04)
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
      const arc = (a, h) => at(s * (edge + 4.53 * Math.cos(a)), y + h, half * Math.sin(a))
      for (let j = -8; j < 8; j++) {
        const a = j * 0.158,
          b = a + 0.158
        beam(cream, arc(a, 0.12), arc(b, 0.12), 0.357, 0.37, 1, 0.07)
        for (const h of [0.4, 1.22]) beam(iron, arc(a, h), arc(b, h), 0.094, 0.093)
        beam(j % 4 ? iron : trim, arc(a, 0.25), arc(a, 1.27), j % 4 ? 0.059 : 0.27)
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

function deck({ loft, beam, lamp, box }) {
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
  strip(0xb5a58e, 0, 0, 24.84, 0.42, 0.92, pool)
  const bays = [2, 7, 9].map((i) => axes[i][0])
  for (const s of sides) {
    const railEnd = s === -1 ? end - 3.753 : end
    loft(
      trim,
      sections(start, railEnd, n, (t) => {
        const { band, y } = row(t)
        return band(12.14 * s, y - 0.56, y + 0.119, 0.67)
      }),
      0.95,
      0.097,
    )
    strip(cream, 10.01 * s, 0.014, 4.55, 0.12, 0.93, pool)
    strip(cream, 7.59 * s, 0.84, 0.46, 0.95, 0.91, pool)
    strip(trim, 7.59 * s, 0.87, 0.51, 0.096, 0.99, pool)
    strip(0xfbc055, 0.124 * s, 0.021, 0.127, 0.023, 0.97, pool)
    strip(trim, 7.18 * s, 0.021, 0.139, 0.023, 0.94, pool)
    const point = (t, u, h) => {
      const { at, y } = row(t)
      return at(s * u, y + h)
    }
    for (let j = 0; j < n; j++) {
      const a = start + j * ds,
        b = a + ds
      if (j % 3 === 0)
        beam(trim, point(a, 3.67, 0.018), point(b - 0.5, 3.67, 0.018), 0.144, 0.022, 0.95, 0.072)
      if (j % 8 === 0) {
        const p = (h, u = 7.59) => point(a, u, h)
        beam(iron, p(0.73), p(6.74), 0.14)
        beam(iron, p(0.72), p(1.64), 0.29)
        beam(iron, p(6.02, 6.26), p(6.02, 8.92), 0.129)
        for (const k of sides) {
          const u = 7.59 + k * 1.043
          beam(iron, p(6.19, u), p(5.51, u), 0.097)
          box(iron, ...p(5.52, u), 0.445, 0.26, 0.445)
          lamp(...p(5.245, u), 0xffe4ae, 0.409, 11)
          box(iron, ...p(5.049, u), 0.42, 0.087, 0.42)
        }
      }
    }
    let from = start
    for (const stop of [...bays, end]) {
      const half = stop === end ? 0 : 4.48 * alignment(stop)[3]
      const to = stop === end && s === -1 ? end - 3.753 : stop - half
      const m = Math.round((to - from) / 3.43)
      const step = (to - from) / m
      for (let j = 0; j < m; j++) {
        const at = (f, h) => point(from + (j + f) * step, 12.17, h)
        beam(trim, at(0, 0.155), at(1, 0.155), 0.455, 0.298, 0.83, 0.031)
        beam(shadow, at(0, 0.24), at(0, 1.31), 0.442, 0.437)
        beam(trim, at(0, 1.27), at(0, 1.42), 0.511, 0.509, 0.87, 0.037)
        for (const h of [0.42, 1.185]) beam(iron, at(0, h), at(1, h), 0.102, 0.073, 0.84)
        for (let k = 1; k <= 5; k++) beam(iron, at(k / 6, 0.41), at(k / 6, 1.19), 0.055)
        for (const k of [1, 3]) {
          beam(iron, at(k / 6, 0.52), at((k + 1) / 6, 1.08), 0.061)
          beam(iron, at((k + 1) / 6, 1.08), at((k + 2) / 6, 0.52), 0.061)
        }
      }
      from = stop + half
    }
  }
}

export function third(works) {
  const site = works.site('Third Avenue · Melan arches', 438, -100)
  for (let i = 0; i < axes.length - 1; i++) {
    if (i >= 2 && i <= 9) pier(site, i)
    if (i >= 2 && i < 9) arch(site, i)
    else approach(site, i)
  }
  deck(site)
  works.shadows.push({ x: 442.81, z: -100, dx: 0.131, dz: -0.991, width: 24.89, height: 15.6 })
  site.finish()
}
