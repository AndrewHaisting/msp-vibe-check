import { nineFrame, nineAt, nineWest, nineEast } from '../geography/nine.js'
import { markStrip } from '../geography/lines.js'
import { surfacing } from '../trails/deck.js'
import { deckFloor } from '../geography/floors.js'
import { stencil, trackMark } from '../library/lanes.js'
import { lettering } from '../trails/markers.js'
import { swan } from './stone-path.js'
import { toSun } from '../environment/sky.js'
import { trim } from '../library/craft.js'

const rose = 0xb9879d,
  milk = 0xd6b0bf,
  dark = 0x8c4a65,
  plum = 0xa65c79
const stations = [
  -132.861, -108.1, -83.3, -59.1, -34.92, -10.9, 13.17, 37.23, 61.38, 86.43, 110.53, 132.62, 153.9,
]
const pitch = 2.408
const sides = [-1, 1]
function bollards(site, row, end) {
  for (const side of sides) {
    const edge = side * 3.812
    const a = row.point
    site.beam(0xa9a395, a(edge, 0.475, end * 0.018), a(edge, 0.475, end * 2.192), 0.51, 2.138, 1.13, 0.065, 3)
    for (let j = -1; j <= 1; j++) {
      const cap = a(edge + j * 0.105, 0.079, end * 2.219)
      site.box(0x858580, cap[0], cap[1] + 0.575, cap[2], 0.055, 1.59, 0.054)
    }
    site.beam(0xd2c4b7, a(edge, 1.564, 0), a(edge, 1.564, end * 2.219), 0.555, 0.089)
    const next = (i, h) => a((3.94 + 0.49 * Math.sin(0.49 * i)) * side, h, 2.216 * end + i * end * 2.29)
    for (let i = 0; i < (end < 0 && side > 0 ? 3 : 5); i++) {
      if (!i) site.beam(0x3b3434, next(i, -0.496), next(i, 1.426), 0.109)
      for (const h of [0.457, 1.042, 1.375]) site.beam(0x4f4843, next(i, h), next(i + 1, h), 0.066, 0.067)
      site.beam(0x3b3434, next(i + 1, -0.496), next(i + 1, 1.426), 0.109)
      for (let j = 0; j < 12; j++) {
        const k = i + j / 12
        site.beam(0x554a43, next(k, 0.085), next(k, 1.373), 0.026)
      }
    }
  }
}
function painted(signs) {
  const bike = stencil(signs)
  const walk = signs.stamp('no9-walk', 108, 206, (ctx, w, h) => {
    ctx.fillStyle = '#e7dccc'
    ctx.strokeStyle = ctx.fillStyle
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.arc(54, 103, 10, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 10
    for (const path of [
      [
        [31, 148],
        [38, 131],
        [57, 121],
        [65, 142],
        [81, 151],
      ],
      [
        [57, 121],
        [48, 157],
        [25, 188],
      ],
      [
        [48, 157],
        [68, 169],
        [73, 191],
      ],
      [
        [27, 46],
        [54, 12],
        [81, 46],
      ],
      [
        [54, 12],
        [54, 75],
      ],
    ]) {
      ctx.beginPath()
      for (const p of path) ctx.lineTo(...p)
      ctx.stroke()
    }
  })
  const label = signs.stamp('no9-slow', 236, 112, (ctx, w, h) =>
    lettering(ctx, 'SLOW', 118, 56, 216, 91, '#f1e5c6', 800),
  )
  for (const t of [-128.1, -2.62, 147.78]) {
    const { world } = nineAt(t)
    for (const dir of sides) {
      const mark = (tile, u, v, w, d) =>
        trackMark(tile, (x, z) => world(x - dir * u, 0.012, z + dir * v), -dir, dir, w, d, 0.052)
      mark(bike, 0.958, 0, 1.023, 2.051)
      mark(walk, 2.852, 0, 0.921, 1.858)
      if ((t < -110 && dir < 0) || (t > 120 && dir > 0)) mark(label, 0.958, -3.432, 1.36, 1.32)
    }
  }
}
export function greenway(scene, works, site, signs) {
  const fine = works.site('Number 9 · pickets', ...nineFrame)
  const skin = surfacing(scene, works.night, 'Dinkytown Greenway')
  const beds = [],
    foundation = []
  const outer = 3.984,
    width = 3.797
  let last,
    phase = 0,
    prev
  for (let i = 0; i <= stations.length; i++) {
    const a = i > 0 ? stations[i - 1] : nineEast,
      b = i < stations.length ? stations[i] : nineWest
    const m = Math.max(1, Math.round((b - a) / pitch))
    for (let j = i ? 1 : 0; j <= m; j++) {
      const t = a + ((b - a) * j) / m
      const row = nineAt(t),
        p = row.point
      const { world, dx, dz } = row
      const across = dz * toSun.x - dx * toSun.z,
        along = dx * toSun.x + dz * toSun.z
      const next = skin.row((u) => world(u), -outer, outer, t, 9, i - 1 + j / m, across, along, phase)
      if (last != null) skin.connect(last, next)
      last = next
      beds.push([world(-outer), world(outer)])
      foundation.push([p(-outer, -0.547), p(outer, -0.547), p(outer, -0.018), p(-outer, -0.018)])
      if (prev) {
        markStrip(prev, row, 5.92)
        for (const side of sides) {
          const u = width * side
          function bar(site, tint, h, w, d, g = 1, l = 0.085) {
            site.beam(tint, prev.point(u, h), p(u, h), w, d, g, l)
          }
          bar(site, 0xa59b8f, -0.103, 0.457, 0.219, 1.07, 0.035)
          bar(site, rose, 0.163, 0.106, 0.079)
          bar(site, rose, 0.298, 0.105, 0.074)
          bar(site, rose, 1.18, 0.103, 0.108)
          bar(site, milk, 1.386, 0.105, 0.081, 1, 0.146)
          if (i && i < stations.length) {
            const count = Math.round((t - prev.t) / 0.1265)
            for (let k = 1; k < count; k++) {
              const { point } = nineAt(prev.t + ((t - prev.t) * k) / count)
              fine.beam(k % 3 ? rose : 0xc4849f, point(u, 0.294), point(u, 1.169), 0.033, 0.038, 1.17, 0.127)
            }
            for (const h of [0.324, 1.219]) bar(fine, milk, h, 0.117, 0.032, 1, 0.116)
          }
          site.beam(rose, p(u, 0.035), p(u, 1.427), 0.136, 0.131, 1, 0.132)
          fine.beam(dark, p(u, 0.033), p(u, 0.077), 0.238, 0.212, 1, 0.093)
          fine.beam(milk, p(u, 1.412), p(u, 1.447), 0.167, 0.173, 1, 0.179)
          for (const s of sides) {
            const q = p(u - side * 0.077, 0.065, s * 0.058)
            fine.box(0x746560, ...q, 0.034, 0.047, 0.034)
          }
        }
      }
      prev = row
      phase++
    }
  }
  for (const [i, t] of stations.entries())
    for (const side of sides)
      if (i === 0 || i === stations.length - 1 || side === (i % 2 ? 1 : -1))
        swan(site, fine, { point: nineAt(t).point, width: outer }, side, { inset: .265, colors: [
          dark,
          plum,
          0x9f556c,
          0x68364b,
        ] })
  for (const side of sides) bollards(site, nineAt(side > 0 ? nineWest : nineEast), side)
  site.loft(0xada599, foundation, 0.883, 0.037, 3)
  deckFloor(beds)
  if (signs) painted(signs)
  trim(fine, 176)
  skin.finish()
}
