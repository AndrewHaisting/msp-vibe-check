import { toSun } from '../sky.js'
import { markStrip } from '../trails/lines.js'
import { surfacing } from '../trails/deck.js'
import { deckFloor } from '../trails/deck-floor.js'
import { trim } from '../trails/craft.js'
import { axes, atStone } from './stone-track.js'
import { stoneSigns } from '../trails/stone-signs.js'
import { sides } from './spans.js'

const oxide = 0x994931,
  lacquer = 0xa45540,
  iron = 0x73372c,
  edge = 0x572e2a
const lamps = [
  3.6, 16.5, 31, 45, 60.5, 71.4, 85.7, 99.3, 112.2, 125.6, 139.5, 153, 166, 179.5, 193.5, 206.5, 226.4, 237.9,
  250.2, 264.5, 278.6, 297.6, 312.7, 329.7, 345, 362.1, 378.4, 393.5, 406.3, 419.9, 432.7, 446.4, 459.1, 473,
  485.3, 499.5, 511.7, 526.2, 538.2, 552.1, 565.4, 578.8, 591.8, 605.4, 619, 635.8,
]

function rhythm(s) {
  let index = 1
  while (index < lamps.length - 1 && lamps[index] < s) index++
  return index - 1 + (s - lamps[index - 1]) / (lamps[index] - lamps[index - 1])
}

export function swan(rails, parts, { point, width }, sign, inset = 0.719, colors) {
  const u = (width - inset) * sign
  const [iron, oxide, lacquer, edge] = colors ?? [0x73372c, 0x994931, 0xa45540, 0x572e2a]
  const foot = point(u, 0)
  const post = (tint, r, a, b, gain = 1, glow = 0) =>
    rails.beam(tint, point(u, a), point(u, b), r, r, gain, glow)
  post(iron, 0.258, 0.004, 0.078, 1.21)
  post(0x958779, 0.19, 0.067, 0.212)
  post(oxide, 0.143, 0.18, 1.54, 1.1, 0.24)
  post(lacquer, 0.092, 1.51, 4.17, 1, 0.097)
  for (const h of [0.279, 1.48, 1.54, 4.058]) post(iron, h < 1.6 ? 0.176 : 0.125, h, h + 0.04)
  for (const i of sides)
    for (const j of sides)
      parts.box(0xb3ab9c, foot[0] + i * 0.093, foot[1] + 0.087, foot[2] + j * 0.093, 0.037, 0.025, 0.037)
  const crook = (a) => point(u - sign * 0.521 * (1 - Math.cos(a)), 4.124 + 0.608 * Math.sin(a))
  for (let i = 0; i < 12; i++)
    rails.beam(lacquer, crook((Math.PI * i) / 12), crook((Math.PI * (i + 1)) / 12), 0.056, 0.056, 1.08, 0.061)
  const lens = u - sign * 1.042
  const [x, y, z] = point(lens)
  const stages = [
    [0.321, 3.885],
    [0.321, 3.912],
    [0.202, 3.97],
    [0.135, 4.09],
    [0.089, 4.128],
    [0.052, 4.189],
  ]
  for (let i = 1; i <= 12; i++) {
    function profile(j, k) {
      const a = (2 * Math.PI * j) / 12
      const [r, h] = stages[k]
      return [x + r * Math.cos(a), y + h, z + r * Math.sin(a)]
    }
    for (let k = 1; k < stages.length; k++)
      rails.panel(
        k === 1 ? edge : oxide,
        [profile(i - 1, k - 1), profile(i - 1, k), profile(i, k), profile(i, k - 1)],
        1,
        0.12,
      )
    rails.panel(0xfbe8b0, [profile(i - 1, 0), profile(i, 0), [x, y + 3.828, z]], 0.86, 2.31)
  }
  rails.box(0xffdea8, x, y + 3.869, z, 0.307, 0.113, 0.307, 1, 7.25)
}

const spans = [...axes.slice(0, 10), 222.62, 251.5, 280.38, ...axes.slice(10), 640]
const bays = [0]
for (let i = 1; i < spans.length; i++) {
  const a = spans[i - 1],
    b = spans[i]
  const n = b <= 312.7 ? Math.ceil((b - a) / 6.7) : 1
  for (let j = 1; j < n; j++) bays.push(a + ((b - a) * j) / n)
  bays.push(b)
}
function railing(fine, frame, a, b, count, sign) {
  const p = atStone(a),
    q = atStone(b)
  const middle = (a + b) * 0.5,
    steel = middle > 221.3 && middle < 281.7
  const gray = steel ? 0x837f74 : 0xc9bca5
  const base = steel ? 0.178 : 0.422
  const across = steel ? 0.274 : 0.474
  const h = steel ? 1.43 : 1.497
  function end(row, depth, rise) {
    return row.point(sign * (row.width - depth), rise)
  }
  function strip(color, inset, height, w, d, value = 1, glow = 0, style = 0) {
    frame.loft(
      color,
      [p, q].map((row) =>
        [-1, 1].flatMap((i) => [i, -i].map((j) => end(row, inset + j * w * 0.5, height + i * d * 0.5))),
      ),
      value,
      glow,
      style,
    )
  }
  const center = across * 0.52
  strip(gray, across * 0.5, (base - 0.49) * 0.5, across, base + 0.49, 1.09, 0.033, steel ? 3 : 2.462)
  strip(steel ? iron : 0xa08a6f, across * 0.447, -0.611, across + 0.125, 0.303, 0.96, 0.021, steel ? 0 : 2.29)
  strip(
    steel ? edge : 0xd9c8a9,
    across * 0.478,
    -0.453,
    across + 0.181,
    0.097,
    1.02,
    0.006,
    steel ? 0 : 2.325,
  )
  strip(steel ? edge : 0x927e64, across * 0.43, -0.783, across + 0.14, 0.087, 0.92)
  strip(iron, center, base + 0.13, 0.082, 0.071, 0.94, 0.035)
  strip(oxide, center, h - 0.077, 0.091, 0.114, 1, 0.077)
  strip(lacquer, center, h - 0.003, 0.119, 0.047, 1.08, 0.102)
  const mix = (u, v, j) => u.map((x, k) => x + (v[k] - x) * j)
  function at(j, y, offset = 0) {
    return mix(end(p, center + offset, y), end(q, center + offset, y), j)
  }
  function post(site, tint, j, bottom, top, r, glow = 0, offset = 0) {
    site.beam(tint, at(j, bottom, offset), at(j, top, offset), r, r, 1, glow)
  }
  for (let k = 0; k <= count; k++) {
    if (k === count && b !== 640) break
    const j = k / count
    const light = Math.exp(-9 * ((rhythm(a + (b - a) * j) % 1) - 0.5) ** 2)
    post(frame, oxide, j, base, h + 0.033, 0.121, 0.116 - 0.083 * light)
    post(fine, iron, j, base, base + 0.037, 0.224)
    post(fine, lacquer, j, h + 0.031, h + 0.061, 0.16, 0.1)
    for (const [dy, paint] of [
      [0.076, iron],
      [0.098, 0xb19c82],
    ])
      post(fine, paint, j, base + 0.019, base + 0.056, 0.032, 0.024, dy)
    if (k < count)
      for (let s = 1; s < 14; s++)
        post(
          fine,
          s % 5 === 0 ? iron : oxide,
          (k + s / 14) / count,
          base + 0.15,
          h - 0.116,
          0.028,
          0.091 - 0.061 * light,
        )
  }
}
function wingWalls(site) {
  const section = atStone(640)
  function arch(u, h, t) {
    return section.point(u, h - Math.max(0, t - 0.7) * 0.013, t)
  }
  for (const side of sides) {
    const end = side < 0 ? 12.95 : 4.37
    const corners = [
      [-0.15, 4.25],
      [2.36, 4.304],
      [end, side < 0 ? 3.271 : 4.568],
    ]
    const line = (offset, h) => corners.map(([s, x]) => arch((x + offset) * side, h, s))
    const wall = (tint, b, t, inset, r, style = 0, light = 1) =>
      site.loft(
        tint,
        corners.map(([s, x]) => [
          arch((x + inset - r) * side, b, s),
          arch((x + inset + r) * side, b, s),
          arch((x + inset + r) * side, t, s),
          arch((x + inset - r) * side, t, s),
        ]),
        light,
        0.023,
        style,
      )
    wall(0xb4a394, -5.47, 0.27, 0.112, 0.319, 2.462)
    wall(0xd3c1a9, 0.262, 0.396, 0.101, 0.396, 2.462)
    for (const [h, w, t] of [
      [0.58, 0.071, 0.069],
      [1.37, 0.11, 0.106],
      [1.427, 0.134, 0.042],
    ]) {
      const points = line(0.063, h)
      for (let k = 1; k < points.length; k++) site.beam(0x924834, points[k - 1], points[k], w, t)
    }
    let prev = corners[0]
    for (const [s, x] of corners.slice(1)) {
      const [start, left] = prev
      const n = Math.round((s - start) * 0.5) * 15
      for (let i = 1; i <= n; i++) {
        const d = (left + ((x - left) * i) / n + 0.063) * side,
          t = start + ((s - start) * i) / n
        const thick = i % 15 === 0
        const r = thick ? 0.128 : 0.027
        site.beam(0x8b462f, arch(d, thick ? 0.397 : 0.565, t), arch(d, thick ? 1.474 : 1.355, t), r)
        if (thick) site.beam(0x87402e, arch(d, 0.393, t), arch(d, 0.448, t), 0.189)
      }
      prev = [s, x]
    }
    const [s, x] = corners.at(-1)
    const pier = (c, b, t, w) =>
      site.beam(
        c,
        arch((x + 0.054) * side, b, s + 0.31),
        arch((x + 0.054) * side, t, s + 0.31),
        w,
        w,
        1,
        0,
        2.462,
      )
    pier(0xbfb19a, -0.94, 1.221, 0.729)
    pier(0xdacdb6, 1.218, 1.369, 0.885)
  }
}

export function archPath(scene, works, signs) {
  const decks = surfacing(scene, works.night, 'Stone Arch')
  const frame = works.site('Stone Arch · carved cornice, parapets and lights', 0, 0)
  const detail = [0, 1, 2, 3].map((i) => works.site('Stone Arch · iron bars ' + (i + 1), 0, 0))
  const section = (s) => detail[Math.min(3, Math.floor(s / 160))]
  const levels = []
  const blocks = []
  function slab({ point, width }) {
    return sides.flatMap((i) => [i, -i].map((j) => point((width - 0.165) * j, -0.396 + i * 0.371)))
  }
  let last,
    phase = 0
  for (let i = 1; i < bays.length; i++) {
    const a = bays[i - 1],
      b = bays[i]
    const n = Math.max(1, Math.round((b - a) / 2.047))
    const p = atStone(a),
      q = atStone(b)
    if (i === 1) blocks.push(slab(p))
    blocks.push(slab(q))
    markStrip(p, q, Math.max(p.width, q.width) + 0.45)
    for (const sign of sides) railing(section((a + b) / 2), frame, a, b, n, sign)
    const rows = [...lamps.filter((s) => s > a && s < b), b]
    if (i === 1) rows.unshift(a)
    for (const s of rows) {
      const { point, width, dx, dz } = atStone(s)
      const r = width - 0.16
      const surface = (u) => point(u)
      const panel = phase + ((s - a) / (b - a)) * n
      const across = dz * toSun.x - dx * toSun.z
      const along = dx * toSun.x + dz * toSun.z
      const next = decks.row(surface, -r, r, s, 4, rhythm(s), across, along, panel)
      levels.push([surface(-r), surface(r)])
      if (last != null) decks.connect(last, next)
      last = next
    }
    phase += n
  }
  for (const [i, t] of lamps.entries()) swan(frame, section(t), atStone(t), i % 2 === 0 ? 1 : -1)
  frame.loft(0x948874, blocks, 0.96, 0, 2.39)
  wingWalls(frame)
  if (signs) stoneSigns(frame, signs)
  deckFloor(levels)
  decks.finish()
  frame.finish()
  for (const batch of detail) trim(batch, 183)
}
