import { deckSurface } from '../../library/deck-surface.mjs'
import { sides } from '../../library/spans.js'
import { sections } from '../../library/webs.js'
import { axes, start, end, alignment, row } from './alignment.mjs'
import { cream, trim, shadow, iron } from './finish.mjs'

const screen = {
  surface: 'aluminum', drape: true, range: 789, cast: false, reflect: false,
  attributes: { position: 3, uv: 2 },
  shader: 'scene/library/aluminum.js', texture: 'scene/library/aluminum.js · castPanel',
}

const castings = new Map(sides.map(side => [side, { ...screen, order: -side }]))

function grille(make, side, at, pieces = 1) {
  const vertices = [], faces = []
  for (let k = 0; k <= pieces; k++) {
    const u = k / pieces
    const i = vertices.length / 5
    for (const v of [0.214, 1.301]) {
      const [x, y, z] = at(u, v)
      vertices.push(x, y, z, u, v / 1.6)
    }
    if (k) faces.push(i - 2, i, i - 1, i - 1, i, i + 1)
  }
  make.geometry(castings.get(side), new Float32Array(vertices), faces)
}

export function deck(context, { loft, beam, panel, box }) {
  const { make } = context
  const fine = make.sections({ range: 118 })
  const skin = deckSurface(context)
  const n = Math.ceil((end - start) / 3.55)
  const ds = (end - start) / n
  const coords = sections(start, end, n, (t) => {
    const { at, y } = row(t)
    return [-12.43, 12.43].map((u) => {
      const [x, h, z] = at(u, y + 0.029)
      return [x + 438, h, z - 100]
    })
  })
  make.deck(coords)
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
        const cross = [c, h]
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
        if (i % 6 === 0 && i < 24) grille(make, s, (u, v) => arc(f + u / 4, v), 6)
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
      make.deck(deck)
    }
    function along(a, b, j, shade = true) {
      let last
      const step = b - a
      const divs = Math.max(2, Math.ceil(step / 2.1))
      for (let k = 0; k <= divs; k++) {
        const f = k / divs
        const t = a + step * f
        const [, , , c, h] = alignment(t)
        const cross = [c, h]
        const speed = step / c
        const shadow = [h / speed, -c / speed]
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
        grille(make, s, at)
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
