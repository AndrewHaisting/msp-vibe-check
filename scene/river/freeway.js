import { MathUtils } from 'three'
import { sides } from '../library/spans.js'
import { web, shaft, sections } from '../library/webs.js'
import { surfacing } from '../trails/deck.js'
import { deckFloor } from '../geography/floors.js'
import { markStrip } from '../geography/lines.js'
import { trim } from '../library/craft.js'
import {
  bluffLevel,
  northPier,
  southPier,
  northGate,
  southGate,
  fallsFrame,
  freewayNorth,
  freewaySouth,
  roadNorth,
  roadSouth,
  roadAt,
  halfDeck,
  universityAt,
  universityStart,
  universityEnd,
} from '../geography/interstate-35w.js'

const pearl = 0xd9d9d2,
  metal = 0xb7b9b7,
  baseStone = 0xab9e8b
const crossing = [northPier, southPier]
const approach = -312.1
const lamps = [
  -773, -724, -675, -626, -576, -527, -478, -382, -337, -291, -246, -196.9, -153.1, -107.4, -61.9, -12.8,
  31.5, 77.1, 123.9, 196.5, 243.8, 291, 337.1, 383, 428, 474, 521, 569, 618, 668, 718, 768,
]
const cast = (row, side, u, bottom, top, width, cap = width) =>
  web(0, u, bottom, top, width, cap).map(([d, h]) => row.deck(side, d, h))
function deck(scene, works, site, fine) {
  const paving = surfacing(scene, works.night, 'I-35W')
  const cuts = [
    roadNorth,
    -501.232,
    approach,
    freewayNorth,
    northPier,
    southPier,
    freewaySouth,
    433.12,
    roadSouth,
  ]
  const rows = cuts.slice(1).flatMap((end, i) => {
    const start = cuts[i]
    const section = sections(
      start,
      end,
      Math.ceil(
        (end - start) /
          (start >= 433 || end < -500 ? 18.413 : start >= 156 ? 7.128 : start >= -220 ? 12.411 : 9.108),
      ),
      roadAt,
    )
    return i ? section.slice(1) : section
  })
  for (let i = 1; i < rows.length; i++) markStrip(rows[i - 1], rows[i], 31.025)
  for (const side of sides) {
    const retaining = sections(205, 276, 21, roadAt).map((row) => {
      const h = 3.626 * (1 - MathUtils.smoothstep(Math.abs(row.t - 244), 10, 29))
      return cast(row, side, side * 10.07, -0.634 - h, -0.516, 1.114).map(([u, y, t]) => [
        u,
        Math.max(bluffLevel(u) + 3.817, y),
        t,
      ])
    })
    site.loft(baseStone, retaining, 0.741, 0, 0.445)
    const wall = side * (halfDeck - 0.245)
    const inner = -wall
    const crown = side * 2.756
    const bridge = rows.filter((row) => row.t >= approach && row.t <= freewaySouth + 0.002)
    const edge = (tint, u, h, top, w, c = w, light = 1, glow = 0) =>
      site.loft(
        tint,
        rows.map((row) => cast(row, side, u, h, top, w, c)),
        light,
        glow,
        3.25,
      )
    for (const [a, b] of [
      [-halfDeck, crown],
      [crown, halfDeck],
    ]) {
      const floors = []
      let last
      for (const row of rows) {
        const place = (u) => row.top(side, u)
        const distance = Math.min(...lamps.map((t) => Math.abs(row.t - t)))
        const at = paving.row(place, a, b, row.t, 11, side, distance, 0, 0)
        if (last != null) paving.connect(last, at)
        last = at
        floors.push([place(a), place(b)])
      }
      deckFloor(floors)
      site.loft(
        0xadada8,
        rows.map((row) => cast(row, side, (a + b) * 0.5, -0.69, -0.029, b - a)),
        0.844,
        -0.109,
        3.25,
      )
    }
    edge(pearl, inner, -0.26, 0.227, 0.59, 0.445)
    edge(pearl, inner, 0.224, 1.371, 0.446, 0.266, 0.977)
    edge(0xbbbdb8, inner, 1.358, 1.407, 0.294, 0.294, 0.944)
    edge(pearl, wall, -0.563, 0.518, 0.662, 0.429, 0.961, -0.096)
    edge(metal, wall, 0.724, 0.853, 0.151, 0.142, 0.93)
    edge(metal, wall, 1.037, 1.169, 0.147, 0.137, 0.953)
    for (let t = -508; t < 458; t += 3.025) {
      const row = roadAt(t)
      const p = (h) => row.deck(side, wall, h)
      fine.beam(0x949a9e, p(0.49), p(1.124), 0.118, 0.121, 0.83)
      fine.box(metal, ...p(0.546), 0.264, 0.08, 0.269)
    }
    site.loft(
      pearl,
      bridge.map((row) => cast(row, side, wall + 0.104 * side, -0.871, -0.437, 0.533)),
      0.98,
      -0.564,
    )
    for (let t = freewayNorth + 14; t < freewaySouth; t += 8.8) {
      const row = roadAt(t)
      const [x, y, z] = row.deck(side, wall + 0.38 * side, -0.672)
      site.box(0x87bcff, x, y, z, 0.097, 0.086, 1.271, 0.868, 1.933)
    }
    for (const t of [northPier + 10.82, (northPier + southPier) * 0.5, southPier - 10.82]) {
      const row = roadAt(t)
      const p = (d, h) => row.deck(side, wall + d * side, h)
      site.box(0x343437, ...p(0.338, -1.03), 0.237, 0.622, 0.635)
      site.lamp(...p(0.508, -0.978), t < -60 || t > 10 ? 0xff3216 : 0x18fb92, 0.338, 13)
    }
  }
  paving.finish()
}
function pier(site, row, side, offset) {
  const { box, loft, lamp, water } = site
  const [x, y, t] = row.deck(side, offset)
  const base = water + 3.57
  box(0x8b867b, x, water + 1.53, t, 9.059, 6.325, 11.614, 0.784, 0, 3.25)
  box(pearl, x, base, t, 9.237, 1.039, 11.837, 0.914, -0.316)
  const head = y - 7.527
  const neck = MathUtils.lerp(base, head, 0.455)
  const bowl = (h, k) =>
    shaft(h, x, t, 4.877 + k ** 4 * 1.717, 2.438 + 13.68 * (1 - Math.sqrt(1 - 0.999 * k * k)))
  loft(
    pearl,
    [
      ...sections(base, neck, 9, (h, k) => shaft(h, x, t, 4.877, 2.438 + (1 - k) ** 2 * 5.485)),
      ...sections(neck, head, 17, bowl).slice(1),
    ],
    0.921,
    (q) => -(side * offset > 0 ? 1 : 0.428) * (0.164 + 1.298 * (1 - q) ** 3 + 0.308 * q ** 4),
    3.25,
  )
  for (const s of sides) {
    box(0x5a626c, x + s * 2.913, base + 0.644, t, 1.038, 0.439, 1.11)
    lamp(x + s * 2.934, base + 0.885, t, 0x4f95ff, 0.472, 10)
    const haunch = sections(-7.86, 7.86, 15, (v) =>
      web(
        t + v,
        x + s * 3.18,
        head - 0.588 + 0.39 * (v / 7.86) ** 2,
        head + 1.147 + 2.23 * (v / 7.86) ** 2,
        0.623,
        0.884,
      ),
    )
    loft(pearl, haunch, 0.873, -1.054)
  }
}
function concrete(site, fine) {
  const rows = sections(freewayNorth, freewaySouth, 73, roadAt)
  const depth = (t) =>
    3.417 + 4.274 * Math.max(0, 1 - Math.min(...crossing.map((c) => Math.abs(t - c))) / 76.831) ** 2
  for (const side of sides)
    for (const u of [-7.026, 7.026]) {
      const wing = (q) => -(side * u > 0 ? 1 : 0.23) * (0.345 + 0.289 * Math.cos(q * 19.1) ** 4)
      site.loft(
        pearl,
        rows.map((row) => {
          const h = depth(row.t)
          return cast(row, side, u, -h, -0.47, 7.654 - 0.39 * h, 8.46)
        }),
        0.837,
        wing,
        3.25,
      )
      for (const s of sides) {
        site.loft(
          0xbfc1be,
          rows.map((row) => {
            const h = depth(row.t)
            return cast(row, side, u + s * (7.654 - 0.39 * h) * 0.49, -h - 0.077, -h + 0.112, 0.21)
          }),
          0.659,
          -0.362,
        )
        site.loft(
          pearl,
          rows.map((row) => cast(row, side, u + 4.57 * s, -0.833, -0.598, 0.584)),
          0.867,
          -0.571,
        )
      }
      for (let t = freewayNorth + 3; t < freewaySouth; t += 5.122) {
        const row = roadAt(t)
        const h = depth(t),
          a = (7.654 - 0.39 * h) * 0.49
        fine.beam(
          0x777d86,
          row.deck(side, u - a, -h - 0.014),
          row.deck(side, u + a, -h - 0.014),
          0.048,
          0.057,
          0.448,
        )
      }
      for (const t of crossing) pier(site, roadAt(t), side, u)
      for (const t of [-172.09, 141.36]) {
        const row = roadAt(t)
        const [x, y, z] = row.deck(side, u)
        const h = y - site.water - 3.01
        site.box(pearl, x, y - h * 0.5 - 3.266, z, 3.741, h, 2.347, 0.849, -0.177, 3.25)
        site.box(pearl, x, y - 3.858, z, 7.479, 1.163, 2.849, 0.781, -0.061, 3.25)
        for (const s of sides)
          site.beam(
            pearl,
            row.deck(side, u + 1.616 * s, -6.216),
            row.deck(side, u + 3.165 * s, -4.033),
            2.127,
            0.436,
            0.773,
            -0.163,
          )
      }
    }
}
function abutments(site) {
  const rows = sections(approach, freewayNorth, 14, roadAt)
  for (const side of sides) {
    for (let j = -3; j <= 3; j++) {
      const u = j * 3.93
      site.loft(
        0x848e8f,
        rows.map((row) => cast(row, side, u, -1.973, -0.578, 0.227)),
        0.787,
      )
      site.loft(
        0x798587,
        rows.map((row) => cast(row, side, u, -2.022, -1.916, 0.56)),
        0.842,
      )
    }
    for (const t of [freewayNorth, -258.35]) {
      const { deck: p } = roadAt(t)
      for (const d of [-10.236, -3.453, 3.453, 10.236])
        site.beam(pearl, p(side, d, -18.083), p(side, d, -2.35), 1.572, 1.646, 0.893, -0.124, 3.25)
      site.beam(pearl, p(side, -13.512, -2.351), p(side, 13.512, -2.351), 2.382, 0.887, 0.932, -0.281, 3.25)
      if (t === freewayNorth)
        site.beam(pearl, p(side, -12.462, -3.439), p(side, 12.462, -3.439), 2.425, 1.124, 0.842, -0.242, 3.25)
    }
    for (const [t, s, h] of [
      [approach, -1, 10.411],
      [freewaySouth, 1, 22.641],
    ]) {
      const row = roadAt(t)
      const extent = row.span + halfDeck + 0.237
      const p = (d, y, v = 0) => row.point(side * d, y, v * s)
      site.beam(baseStone, p(-0.018, -h * 0.5), p(extent, -h * 0.5), 3.73, h - 1.224, 0.798, -0.06, 0.63)
      site.beam(pearl, p(-0.012, -2.616), p(extent, -2.616), 4.321, 1.923, 0.908, -0.362, 3.25)
      site.beam(pearl, p(-0.016, -1.16), p(extent, -1.16), 4.285, 1.19, 0.911, -0.103, 3.25)
      site.beam(
        baseStone,
        p(extent - 0.24, -4.169),
        p(extent - 0.24, -4.169, 11.89),
        0.759,
        7.016,
        0.867,
        0,
        0.68,
      )
    }
  }
}
function fixtures(site, fine) {
  for (const t of lamps) {
    const { point: p, gap } = roadAt(t)
    site.beam(pearl, p(-gap - 0.176, -0.346), p(gap + 0.176, -0.346), 1.341, 0.554, 0.858, -0.21)
    site.beam(pearl, p(0, -0.579), p(0, 1.135), 0.72, 0.754)
    site.beam(0x94989b, p(0, 0.366), p(0, 12.436), 0.197, 0.193, 0.969)
    site.beam(0x62676b, p(0, 0.733), p(0, 1.487), 0.348, 0.323)
    for (const side of sides) {
      site.beam(metal, p(0, 12.26), p(4.397 * side, 12.586), 0.098, 0.122)
      fine.beam(0x8d9295, p(0, 11.128), p(2.735 * side, 12.451), 0.087)
      site.box(0x5a5f61, ...p(4.64 * side, 12.54), 0.926, 0.181, 0.416)
      site.box(0xe8f4ff, ...p(4.727 * side, 12.429), 0.733, 0.076, 0.363, 1.279, 10)
    }
  }
  for (const t of [northGate, southGate]) {
    const row = roadAt(t)
    const p = row.point
    site.loft(
      0xd0cdc3,
      [shaft(row.y - 0.78, row.u, t, 2.864, 3.24), shaft(row.y + 1.437, row.u, t, 2.48, 3.141)],
      0.911,
      -0.426,
      3.25,
    )
    for (let j = -1; j <= 1; j++) {
      const wave = sections(0, 1, 23, (q) => {
        const v = j * 0.719 + 0.193 * Math.sin(q * 2 * Math.PI - 0.146)
        const y = 1.31 + q * 9.147
        return [
          [-0.881, y, v - 0.182],
          [0.881, y, v - 0.182],
          [0.881, y, v + 0.182],
          [-0.881, y, v + 0.182],
        ].map((a) => p(...a))
      })
      site.loft(
        0xfafbf8,
        wave,
        j === 0 ? 0.934 : 1.048,
        (q) => -(0.274 + 1.797 * (1 - q) ** 2 + 0.322 * q ** 5),
      )
    }
    for (const s of sides) {
      site.box(0x62656b, ...p(0, 1.463, s * 1.263), 1.48, 0.123, 0.211)
      site.box(0xb3d4ff, ...p(0, 1.529, s * 1.26), 1.37, 0.064, 0.161, 1, 4.956)
    }
  }
}
function universityAvenue(site, fine) {
  const a = universityAt(universityStart),
    b = universityAt(universityEnd)
  const p = (u, h = 0) => a.point(u, h)
  const q = (u, h = 0) => b.point(u, h)
  const floors = (left, right, h = 0) =>
    deckFloor([a, b].map(({ world }) => [world(left, h), world(right, h)]))
  floors(-7.678, 7.678)
  markStrip(a, b, 11.592)
  site.beam(0x6a6561, p(0, -0.271), q(0, -0.271), 20.94, 0.537, 0.951)
  for (let j = -4; j <= 4; j++) {
    const u = j * 2.277
    site.beam(0x737d7c, p(u, -1.061), q(u, -1.061), 0.268, 1.064, 0.721)
    site.beam(0x727777, p(u, -1.598), q(u, -1.598), 0.61, 0.117, 0.732)
  }
  for (const side of sides) {
    const wall = side * 10.218
    floors(7.678 * side, 10.431 * side, 0.146)
    site.beam(0xb9ae9e, p(9.052 * side, 0.057), q(9.052 * side, 0.057), 2.761, 0.18, 0.964)
    site.beam(0xc2b6a4, p(wall, -0.117), q(wall, -0.117), 0.512, 1.426, 0.981, 0, 3.25)
    for (const h of [0.732, 1.078]) site.beam(metal, p(wall, h), q(wall, h), 0.091, 0.103)
    for (let u = universityStart; u <= universityEnd; u += 2.403) {
      const { point } = universityAt(u)
      fine.beam(metal, point(wall, 0.526), point(wall, 1.088), 0.071)
    }
    site.beam(0xd8d4c6, p(side * 5.972, 0.006), q(side * 5.972, 0.006), 0.139, 0.012)
  }
  for (let u = universityStart + 1; u < universityEnd - 3; u += 10.18)
    site.beam(0xe4d9cd, universityAt(u).point(0, 0.006), universityAt(u + 3.04).point(0, 0.006), 0.13, 0.015)
  for (const { point } of [a, b]) {
    site.beam(baseStone, point(-10.664, -5.127), point(10.664, -5.127), 1.095, 9.627, 0.794, 0, 0.482)
    site.beam(pearl, point(-10.683, -1.815), point(10.683, -1.815), 1.372, 0.765, 0.897)
  }
  const { point } = universityAt(7.04)
  for (const d of [-7.67, 0, 7.67])
    site.beam(0xb0aa9f, point(d, -8.6), point(d, -1.963), 1.332, 1.476, 0.781, 0, 3.25)
  site.beam(pearl, point(-10.382, -1.893), point(10.382, -1.893), 1.564, 0.731, 0.822, 0, 3.25)
}
export function saintAnthony(scene, works) {
  const site = works.site('I-35W · St. Anthony Falls', ...fallsFrame)
  const fine = works.site('I-35W · cast segments and rail fittings', ...fallsFrame)
  deck(scene, works, site, fine)
  concrete(site, fine)
  abutments(site)
  fixtures(site, fine)
  universityAvenue(site, fine)
  site.shadow(57.1, 13.04)
  site.finish()
  trim(fine, 323)
}
