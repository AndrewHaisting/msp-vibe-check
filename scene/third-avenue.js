import * as T from 'three'
import { span } from './works.js'

// From Central Avenue SE toward the post office. Heights at the two ends
// and over the river follow the survey. The construction gaps are fitted.
const axis = [
  [404, -414.9, 13.96],
  [417.9, -390.6, 14.35],
  [434.9, -360.2, 14.92],
  [447.4, -335.1, 15.2],
  [453.5, -316.1, 15.4],
  [458.7, -290, 15.6],
  [460.2, -269.7, 15.77],
  [460.4, -251.4, 15.85],
  [458.6, -220.2, 15.91],
  [455.7, -197.9, 15.89],
  [446.5, -128.5, 15.64],
  [437.2, -58.2, 15.34],
  [428.1, 11.3, 15],
  [424.3, 51, 14.93],
  [424.2, 83.1, 14.87],
  [426.4, 116, 14.01],
  [429.7, 144.6, 13.34],
]
const concrete = 0xc4bda9,
  face = 0xd2cbb6,
  base = 0xa89c89,
  iron = 0x414645
const stations = [63.4, 110.95, 158.5, 230.45, 300.85, 371.27, 441.68, 513.6]
const widths = [9.14, 4.27, 9.14, 6.1, 6.1, 6.1, 6.1, 9.14]

function alignment() {
  const path = new T.CatmullRomCurve3(axis.map(([x, z, y]) => new T.Vector3(x, y, z)))
  const total = path.getLength()
  function sample(s) {
    const u = Math.max(0, Math.min(1, s / total))
    const p = path.getPointAt(u)
    const d = path.getTangentAt(u)
    return { p, d }
  }
  function section(s, t) {
    const { p: a, d: r } = sample(s),
      { p: b, d: q } = sample(t)
    const chord = span([a.x, a.z], [b.x, b.z], [-r.z, r.x], [-q.z, q.x])
    // On the road, y is relative to the crown at that station.
    return {
      length: t - s,
      at(x, y, w) {
        return chord.at(
          (chord.length * x) / (t - s),
          T.MathUtils.lerp(a.y, b.y, x / (t - s)) + y,
          w,
        )
      },
    }
  }
  function pier(s) {
    const { p, d } = sample(s)
    return {
      height: p.y,
      at(x, y, w) {
        return [p.x + x * d.x - w * d.z, y, p.z + x * d.z + w * d.x]
      },
    }
  }
  return { total, section, pier }
}

function pier(g, frame, width, overlook) {
  const { box, face: panel } = g
  const depth = overlook ? 12.5 : 11.2
  const h = frame.height - 1
  const w = width / 2
  box(frame, base, -w - 0.22, w + 0.22, -3.4, 2.19, -depth, depth)
  box(frame, concrete, -w, w, 2.19, h, -depth, depth)
  box(frame, face, -w - 0.1, w + 0.1, 2.02, 2.4, -depth - 0.22, depth + 0.22)
  for (const sign of [-1, 1]) {
    const cap = (x, y, d) => frame.at(x * sign, y, (depth + d) * sign)
    const r = overlook ? 2.45 : 1.55
    // Rounded nose of the pier. The long piers carry a lookout on top.
    for (let i = 0; i < 10; i++) {
      const end = (k, y, extent, wide = 0) =>
        cap((w + wide) * Math.cos((Math.PI * k) / 10), y, extent * Math.sin((Math.PI * k) / 10))
      function ring(y, z, a, b, color, extra = 0) {
        panel(
          color,
          end(i, y, a, extra),
          end(i, z, b, extra),
          end(i + 1, z, b, extra),
          end(i + 1, y, a, extra),
        )
      }
      ring(-3.4, 2.4, r + 0.22, r + 0.22, base, 0.22)
      if (overlook) {
        ring(2.4, h, r, r, concrete)
        ring(h, frame.height + 0.19, r + 0.1, r + 0.1, face, 0.1)
        ring(frame.height + 0.19, frame.height + 0.19, r + 0.1, 0, face, 0.1)
        ring(frame.height + 0.19, frame.height + 1.26, r, r, base)
      } else ring(2.4, 3.08, r + 0.22, 0, concrete, 0.22)
    }
    if (overlook) {
      for (const c of [-2, 0, 2]) {
        const q = sign * (depth + r * Math.sqrt(1 - (c / w) ** 2))
        box(frame, 0xb5ae9a, c - 0.53, c + 0.53, 3, h - 1, q - 0.18, q + 0.18)
        box(frame, face, c - 0.61, c + 0.61, h - 1, h - 0.75, q - 0.21, q + 0.21)
      }
    }
    for (const x of [-w + 0.18, w - 0.18]) {
      const z = sign * (depth - 0.2)
      box(frame, face, x - 0.17, x + 0.17, 2.4, h, z - 0.31, z + 0.31)
    }
  }
}

function arch(g, road, index) {
  const { box, profile } = g
  const start = stations[index] + widths[index] * 0.5,
    end = stations[index + 1] - widths[index + 1] * 0.5
  const rib = index >= 2,
    rise = rib ? 10.97 : 11.58
  const pieces = rib ? 24 : 18
  const outer = index === 2 || index === 6 ? 3.66 : 3.05
  const arches = rib
    ? [
        [-10.12, outer],
        [0, 4.88],
        [10.12, outer],
      ]
    : [[0, 22.52]]
  // Curvature is continuous through the crown. Thicken the springing
  // at each pier, exposing more of the openings toward midspan.
  const bottom = (t) => -2.48 - rise * (2 * t - 1) ** 2
  const top = (t) => bottom(t) + 1.21 + 1.14 * (2 * t - 1) ** 2
  for (let j = 0; j < pieces; j++) {
    const a = j / pieces,
      b = (j + 1) / pieces
    const sec = road.section(start + a * (end - start), start + b * (end - start))
    const l = sec.length
    for (const [w, thickness] of arches) {
      profile(sec, concrete, w - thickness / 2, w + thickness / 2, [
        [0, bottom(a)],
        [l, bottom(b)],
        [l, top(b)],
        [0, top(a)],
      ])
    }
    if (j % 2 === 1 || top(a) > -1.37) continue
    for (const w of [-10.05, 0, 10.05]) {
      box(sec, concrete, -0.42, 0.42, top(a) - 0.37, -0.91, w - 1.15, w + 1.15)
    }
    box(sec, concrete, -0.63, 0.63, -1.6, -0.9, -12.13, 12.13)
    box(sec, face, -0.45, 0.45, -1.34, -0.94, -12.29, 12.29)
  }
}

function abutment({ box, road }, line, east) {
  const start = east ? 0 : line.total,
    end = line.pier(start)
  const length = east ? 45 : 24
  const top = east ? 13.67 : 12.35
  // Give the street a continuous grade across the abutment. The aerial
  // survey has no road surface where the deck masked the ground.
  const part = {
    length,
    at(s, y, w) {
      const x = east ? s - length : s
      const grade = T.MathUtils.lerp(end.height, top, Math.abs(x) / length)
      return end.at(x, grade + y, w)
    },
  }
  box(part, base, 0, length, -8.75, -0.055, -12.42, 12.42)
  road(part, 0x8e877e, -12.44, 12.44, east ? -length : start)
  for (const sign of [-1, 1]) {
    const w = sign * 12.18
    box(part, concrete, 0, length, -0.55, 0.53, w - 0.26, w + 0.26)
    const curb = sign * 7.57
    box(part, face, 0, length, -0.03, 0.25, curb - 0.19, curb + 0.19)
  }
  const x = east ? 2 : length - 5
  for (let i = -7; i <= 7; i++) box(part, 0xe9e2d4, x, x + 3, 0.003, 0.023, i - 0.24, i + 0.24)
}

function approach({ box }, road, s, t, east) {
  const support = road.pier((s + t) / 2)
  const span = road.section(s, t)
  for (const w of [-9, -3, 3, 9])
    box(support, concrete, -1, 1, -1, support.height - 2.3, w - 1.14, w + 1.14)
  box(support, concrete, -1.18, 1.18, support.height - 3.63, support.height - 2.18, -11.86, 11.86)
  for (let w = -10.5; w <= 10.5; w += 3)
    box(span, east ? concrete : 0x663d30, 0, t - s, -2.4, -0.71, w - 0.37, w + 0.37)
  const end = road.pier(east ? s : t)
  box(end, concrete, -1.18, 1.18, 1, end.height - 0.32, -12.42, 12.42)
}

export function thirdAvenue(g) {
  const { box, road, beam } = g
  const line = alignment()
  for (let i = 0; i < stations.length; i++) {
    pier(g, line.pier(stations[i]), widths[i], widths[i] > 9)
    if (i > 0) arch(g, line, i - 1)
  }
  approach(g, line, 0, stations[0], true)
  approach(g, line, stations[7], line.total, false)
  abutment(g, line, true)
  abutment(g, line, false)
  const n = 50
  for (let i = 0; i < n; i++) {
    const start = (i * line.total) / n,
      end = ((i + 1) * line.total) / n
    const section = line.section(start, end),
      l = end - start
    box(section, concrete, 0, l, -1, -0.05, -12.39, 12.39)
    road(section, 0x8e877e, -12.44, 12.44, start)
    for (const sign of [-1, 1]) {
      const strip = (mat, w, thick, lo, hi) =>
        box(section, mat, 0, l, lo, hi, sign * w - thick / 2, sign * w + thick / 2)
      strip(face, 12.29, 0.49, -0.58, 0.26)
      strip(face, 7.57, 0.43, -0.05, 0.96)
      strip(0x655f56, 9.72, 0.12, 0.005, 0.05)
      strip(iron, 12.28, 0.12, 0.91, 1.17)
      strip(iron, 12.28, 0.1, 0.42, 0.56)
      for (let j = 0; j < 3; j++) {
        const s = (l * j) / 3
        box(
          section,
          concrete,
          s - 0.23,
          s + 0.23,
          0.23,
          1.27,
          sign * 12.28 - 0.24,
          sign * 12.28 + 0.24,
        )
        beam(section, iron, s + l / 6, 0.45, s + l / 6, 1, sign * 12.28, 0.088)
      }
    }
  }
  for (let s = 12; s < line.total; s += 24) {
    const f = line.pier(s),
      y = f.height
    for (const side of [-7.57, 7.57]) {
      box(f, iron, -0.115, 0.115, y + 0.78, y + 6.9, side - 0.115, side + 0.115)
      box(f, iron, -0.105, 0.105, y + 6.16, y + 6.33, side - 1.27, side + 1.27)
      for (const w of [side - 1.08, side + 1.08]) {
        box(f, iron, -0.24, 0.24, y + 5.89, y + 6.21, w - 0.24, w + 0.24)
        box(f, 0xc8bfad, -0.21, 0.21, y + 5.5, y + 5.9, w - 0.21, w + 0.21, 6.1)
      }
    }
  }
}
