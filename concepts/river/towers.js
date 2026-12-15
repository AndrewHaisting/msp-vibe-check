import * as T from 'three'
import { batch, V, surface } from './model.js'
import { start, end, directions, cast, loft, outer, inner } from './alignment.js'
import { arch } from './supports.js'
import { towerFinish } from './tower-light.js'

const unit = V(1, 1, 1)
const up = V(0, 1, 0)

// Align the flutes with the four cable planes. The street faces of both
// outside shafts stay nearly vertical while the outer cheeks taper inward.
function shaft(side) {
  const cuts = []
  function level(y, edge = 0, groove = 0.254) {
    const t = T.MathUtils.clamp((y - 11.55) / 28.48, 0, 1)
    const r = 2.155 - 0.558 * t
    const left = (side === -1 ? -r : side ? -1.249 : -2.208) + edge
    const right = (side === 1 ? r : side ? 1.249 : 2.208) - edge
    const d = 2.044 - 0.661 * t - edge
    const b = 0.288
    const ring = []
    for (const face of directions) {
      const x = face === -1 ? right : left
      ring.push([face === -1 ? left + b : right - b, y, d * face])
      for (const cable of side ? [0] : [-inner, inner]) {
        const c = -face * cable
        ring.push(
          [c + face * 0.336, y, d * face],
          [c + face * 0.313, y, (d - groove) * face],
          [c - face * 0.313, y, (d - groove) * face],
          [c - face * 0.336, y, d * face],
        )
      }
      ring.push(
        [x + face * b, y, d * face],
        [x, y, (d - b) * face],
        [x, y, 0.37 * face],
        [x + groove * face, y, 0.351 * face],
        [x + groove * face, y, -0.351 * face],
        [x, y, -0.37 * face],
        [x, y, (b - d) * face],
      )
    }
    cuts.push(ring)
  }
  level(8.892)
  for (let j = 0; j < 5; j++) {
    const y = 11.55 + 5.62 * j
    level(y - 0.037)
    level(y - 0.016, 0.028)
    level(y + 0.016, 0.028)
    level(y + 0.037)
  }
  level(39.38)
  level(39.429, 0, 0.012)
  level(40.04, 0, 0.012)
  level(40.104, 0.048, 0.012)
  return loft(cuts)
}

// Slots in the upper strut have depth and a sloping sill. Leave a clear
// dark line at the lintel even at glancing angles along the walkway.
function strut(parts, stone, m) {
  const width = 18.18
  const slots = []
  for (let i = -5; i <= 5; i++) {
    const x = i * 1.546
    const base = 35.782 - 1.46 * ((2 * x) / width) ** 2
    const path = new T.Path()
    path.moveTo(x - 0.266, base)
    path.lineTo(x - 0.266, 37.96)
    path.lineTo(x + 0.266, 37.96)
    path.lineTo(x + 0.266, base)
    path.closePath()
    const fill = cast([
      [base - 0.024, 0.54, 1.947, 0.012],
      [base + 0.278, 0.54, 1.329, 0.012],
      [37.69, 0.54, 1.329, 0.012],
      [37.981, 0.54, 1.945, 0.012],
    ])
    slots.push({ path, fill, x })
  }
  const beam = arch(
    width,
    33.932,
    1.428,
    38.277,
    1.845,
    slots.map(({ path }) => path),
  )
  for (const station of [start + 0.24, end]) {
    for (const side of directions) {
      const center = side * 11.155
      parts.place(beam, stone, V(center, 0, station), unit)
      for (const { fill, x } of slots)
        parts.place(fill, stone, V(center + x, 0, station), unit, undefined, 0xd9d7cb)
      for (const h of [39.17, 39.338])
        parts.beam(m.dark, [side * 2.1, h, station], [side * 20.17, h, station], 0.019, true)
      for (const x of [6.74, 11.135, 15.53])
        for (const offset of [-0.243, 0.243]) {
          const a = side * (x + offset)
          parts.beam(m.rail, [a, 38.28, station], [a, 39.449, station], 0.046, true)
        }
    }
  }
}

function brackets(parts, stone, m) {
  // Splayed concrete cheeks on each side of the terminal shoe.
  const cheek = cast([
    [34.125, 0.26, 0.3, 0.012, 0, 1.653],
    [34.264, 0.351, 0.682, 0.027, 0, 1.709],
    [35.625, 0.363, 0.754, 0.044, 0, 1.677],
    [38.384, 0.513, 1.919, 0.041, 0, 2.171],
    [38.523, 0.525, 1.915, 0.044, 0, 2.208],
    [38.918, 0.524, 0.232, 0.034, 0, 1.45],
  ])
  const hood = cast([
    [37.831, 1.468, 1.603, 0.055, 0, 2.082],
    [38.52, 1.664, 1.841, 0.061, 0, 2.198],
    [38.92, 1.618, 0.235, 0.061, 0, 1.412],
  ])
  const zinc = surface(0x666c6a, { metalness: 0.72, roughness: 0.41 })
  for (const station of [start + 0.24, end])
    for (const x of [-outer, -inner, inner, outer]) {
      for (const d of directions) {
        const q = new T.Quaternion().setFromAxisAngle(up, d === 1 ? 0 : Math.PI)
        for (const s of directions) parts.place(cheek, stone, V(x + 0.558 * s, 0, station), unit, q)
        parts.place(hood, stone, V(x, 0, station), unit, q)
        parts.box(m.dark, x, 37.372, station + 2.185 * d, 0.77, 1.166, 1.015)
        parts.box(zinc, x, 36.91, station + 2.26 * d, 0.812, 0.118, 1.126)
      }
    }
}
// Faceted caps, mullions and the four thin finials visible in silhouette.
function crown(parts, stone, glass, m, bulbs, side) {
  const width = side ? 2.68 : 4.24
  const top = side ? 0.88 : 2.42
  const shoulder = cast([
    [40.05, width, 2.69, 0.28],
    [40.446, width, 2.69, 0.28],
    [41.583, top + 0.58, 1.477, 0.19],
    [41.976, top, 1.034, 0.17],
  ])
  const metal = m.dark
  const strips = side ? [0] : [-1, 1]
  const a = side * 0.137
  const panel = new T.BoxGeometry()
  // Follow the slope of the hip. Both the window and its frame are solid,
  // stepped pieces, wide enough to read from across the water.
  function ribbon(x, z, dir, offset, u, v, span) {
    const [y0, h0, t0] = u,
      [y1, h1, t1] = v
    const length = Math.hypot(y1 - y0, h1 - h0, t1 - t0)
    const yaw = new T.Quaternion().setFromAxisAngle(up, dir)
    const p = V(offset + (t0 + t1) * 0.5, (y0 + y1) * 0.5, (h0 + h1) * 0.5)
      .applyQuaternion(yaw)
      .add(V(x, 0, z))
    const q = yaw.multiply(
      new T.Quaternion().setFromUnitVectors(up, V(t1 - t0, y1 - y0, h1 - h0).normalize()),
    )
    parts.place(panel, metal, p, V(span + 0.106, length + 0.03, 0.052), q)
    const h = p.clone().addScaledVector(V(0, 0, 1).applyQuaternion(q), 0.034)
    parts.place(panel, glass, h, V(span, length - 0.061, 0.035), q)
  }
  for (const station of [start + 0.24, end]) {
    const x = side * outer + a
    parts.place(shoulder, stone, V(x, 0, station), unit)
    for (const d of directions) {
      const yaw = d === 1 ? 0 : Math.PI
      for (const wing of strips) {
        const front = [
          [40.061, 1.35, wing * 0.68],
          [40.444, 1.35, wing * 0.68],
          [41.032, 1.043, wing * 0.677],
          [41.579, 0.75, wing * 0.666],
          [41.995, 0.53, wing * 0.666],
        ]
        const profile = front.map(([y], j) => [
          y,
          [width / 2, width / 2, (width + top + 0.58) * 0.25, (top + 0.58) / 2, top / 2][j] + 0.006,
          0,
        ])
        for (let j = 1; j < front.length; j++) {
          ribbon(x, station, yaw, 0, front[j - 1], front[j], side ? 0.323 : 0.486)
          if (wing !== 1) ribbon(x, station, yaw + Math.PI / 2, 0, profile[j - 1], profile[j], 0.344)
        }
        bulbs.flare(x + wing * 0.656, 41.59, station + d * 0.982, 2.93, 0x0cf4d9, 0.58)
      }
      for (const s of directions) {
        const p = x + s * (top * 0.5 + 0.18)
        parts.beam(
          m.girder,
          [p, 41.29, station + d * 0.71],
          [p, 42.718, station + d * 0.71],
          0.024,
          true,
        )
      }
    }
    parts.box(metal, x, 41.98, station, top + 0.045, 0.075, 1.073)
    parts.box(glass, x, 42.03, station, top - 0.17, 0.044, 0.939)
  }
}
function plates(parts, stone, bronze, brass, side, z) {
  const x = side * (outer - 1.04)
  parts.box(stone, x, 12.81, z, 0.51, 1.29, 1.296, 0xe8e2da)
  parts.box(bronze, x - 0.27 * side, 12.74, z, 0.054, 0.694, 0.986)
  parts.box(bronze, x - 0.271 * side, 13.12, z, 0.056, 0.209, 0.647)
  for (let i = 0; i < 7; i++)
    parts.box(
      brass,
      x - side * 0.304,
      13.04 - i * 0.083,
      z,
      0.014,
      0.018,
      i === 0 || i === 6 ? 0.493 : 0.793,
    )
}

export function towers(parent, m, bulbs, night) {
  const stone = towerFinish(m, night)
  const bronze = surface(0x5a4130, { metalness: 0.57, roughness: 0.47 })
  const brass = surface(0xb49264, { metalness: 0.69, roughness: 0.39 })
  const glass = surface(0x83eee1, { roughness: 0.16, metalness: 0.18, emissive: 0x10ffde })
  const parts = batch(parent)
  for (const side of [-1, 0, 1]) {
    const shape = shaft(side)
    for (const z of [start + 0.24, end]) {
      parts.place(shape, stone, V(side * outer, 0, z), unit)
      if (side) plates(parts, stone, bronze, brass, side, z)
    }
    crown(parts, stone, glass, m, bulbs, side)
  }
  strut(parts, stone, m)
  brackets(parts, stone, m)
  parts.finish()
  return (dark) => {
    glass.emissiveIntensity = dark ? 5.85 : 0.069
  }
}
