import { definePlace } from '../define.mjs'
import { islandRail, railHeight as grade } from '../../geography/rail-bed.js'
import { sides } from '../../library/spans.js'
import { axes, zinc, silver, steel, rust, soot, sand, seat, abutment, track, plate, walk } from '../../library/island-rail.mjs'

function guard(site, t, dir) {
  const { beam, box, lamp } = site
  const timber = 0x59483c,
    cap = 0x9c8b6e
  const edge = (u) => t + dir * (2.47 - 0.072 * Math.max(0, Math.abs(u) - 13))
  for (let u = -24; u <= 24; u += 2) {
    const v = edge(u)
    box(0x45362c, u, 0.73, v, 0.55, 4.19, 0.56)
    box(cap, u, 2.84, v, 0.58, 0.17, 0.58)
    if (u === 24) continue
    for (const y of [0.18, 1.55, 2.72])
      beam(timber, [u, y, v + dir * 0.313], [u + 2, y, edge(u + 2) + dir * 0.313], 0.18, 0.27, 1.21)
    if (!(u % 4)) beam(timber, [u, 0.4, v], [u + 2, 2.51, edge(u + 2)], 0.14, 0.22)
  }
  for (const u of [-22, -10, 10, 22]) {
    const v = edge(u) - dir * 1.53
    box(steel, u, 1.1, v, 2.29, 4.42, 2.44)
    for (let i = 0; i < 22; i++) {
      const a = (i * Math.PI) / 11
      box(i % 2 ? 0x979287 : 0xb8b5ad, u + 1.45 * Math.cos(a), 1.16, v + 1.45 * Math.sin(a), 0.48, 4.33, 0.48)
    }
    box(0x785541, u, 3.37, v, 2.54, 0.15, 2.38)
    if (Math.abs(u) > 15) {
      box(steel, u, 3.77, v, 0.31, 0.95, 0.31)
      lamp(u, 4.27, v, 0xf13b18, 0.287, 14)
    }
  }
  for (const s of sides) {
    const u = 7.38 * s
    for (const d of sides) {
      box(steel, 6.56 * s, 7.29, t + 0.742 * d, 3.13, 0.213, 0.11)
      beam(rust, [u, 7.28, t + 0.742 * d], [s * 5.42, 5.84, t + 0.755 * d], 0.153, 0.152)
      beam(steel, [u, 2.83, t + 0.42 * d], [u, 2.83, t + 2.74 * dir], 0.133, 0.141)
    }
    box(0x67523f, u, 2.67, t + dir * 1.36, 1.42, 0.22, 2.77)
    for (let i = 0; i < 4; i++) {
      const y = 3.46 + i * 1.19
      for (const d of sides) box(rust, u + 0.326 * s, y, t + 0.44 * d, 0.712, 0.068, 0.066)
      box(0xb09974, u + 0.68 * s, y, t, 0.067, 0.068, 0.934)
    }
    for (const d of sides) box(0x8e6e56, u + 0.68 * s, 5.17, t + 0.44 * d, 0.063, 4.21, 0.072)
    for (const d of sides) box(rust, u, 5.23, t + d * 0.42, 0.092, 5.76, 0.082)
    for (let i = 0; i < 16; i++) box(0xcab686, u, 2.81 + i * 0.332, t, 0.068, 0.062, 0.94)
    box(0x7c6045, u, 7.48, t, 1.44, 0.23, 1.86)
    for (const d of sides) {
      box(0xc1ac8f, u + 0.62 * s, 8.03, t + d * 0.75, 0.079, 1.19, 0.072)
      box(0xb79a7b, u, 8.58, t + d * 0.75, 1.32, 0.075, 0.072)
    }
    box(0xc1ac8f, u + 0.62 * s, 8.58, t, 0.078, 0.079, 1.55)
  }
}

function punch({ beam }, a, b, w, h, paint = zinc) {
  const length = Math.hypot(...b.map((v, i) => v - a[i]))
  const across = a[0] === b[0] ? 0 : 2
  function at(distance, shift = 0) {
    const p = a.map((v, i) => v + (b[i] - v) * (distance / length))
    p[across] += shift
    return p
  }
  for (const s of sides) {
    const dx = s * (w * 0.5 - 0.03)
    beam(paint, at(0, dx), at(length, dx), 0.066, h, 0.87, 0, -1)
  }
  beam(0x292b2b, a, b, w * 0.56, h * 0.55, 0.58)
  const n = Math.max(1, Math.round(length / 0.87))
  for (let i = 0; i < n; i++) {
    const step = length / n
    beam(silver, at((i + 0.23) * step), at((i + 0.77) * step), w - 0.074, h * 0.93, 0.86)
  }
}

function baltimore(site) {
  const { beam, box, lamp } = site
  const length = axes[2],
    pitch = length / 7
  const low = (t) => grade(t) - 0.14,
    top = (t) => grade(t) + 8.97
  const mid = (t) => (low(t) + top(t)) * 0.5
  const side = 5.42
  track(site, 0, length, false)
  for (const k of sides) {
    const u = k * side
    beam(silver, [u, low(0), 0], [u, low(length), length], 0.632, 0.72, 0.79, 0, -1)
    beam(0x5b5352, [u, low(0) - 0.39, 0], [u, low(length) - 0.39, length], 0.716, 0.09)
    beam(zinc, [u, top(pitch), pitch], [u, top(6 * pitch), 6 * pitch], 0.68, 0.674, 0.89, 0, -1)
    beam(0x996f5a, [u, top(pitch) + 0.312, pitch], [u, top(6 * pitch) + 0.312, 6 * pitch], 0.69, 0.048)
    for (const dx of sides) {
      const x = k * 2.17 + dx * 0.97
      for (const [y, w, d] of [
        [0.74, 0.116, 0.89],
        [0.313, 0.43, 0.082],
        [1.17, 0.408, 0.091],
      ])
        beam(steel, [x, grade(0) - y, 0], [x, grade(length) - y, length], w, d, 0.69)
    }
    walk(site, 0.16, length - 0.16, k * 4.8)
    for (let j = 0; j <= 7; j++) {
      const t = j * pitch
      if (j > 0 && j < 7) {
        box(silver, u, mid(t), t, 0.46, 9.23, 0.413)
        for (const d of sides) box(zinc, u + d * 0.217, mid(t), t, 0.067, 8.63, 0.51, 0.81, 0, -1)
        box(silver, u, top(t) - 0.16, t, 0.784, 1.16, 0.951)
        box(zinc, u + k * 0.4, top(t) - 0.17, t, 0.068, 0.94, 0.797)
        box(0x83746a, u, mid(t) + 0.35, t, 0.536, 0.45, 0.512)
      }
      box(silver, u, low(t) + 0.323, t, 0.751, 1.63, 1.124, 0.9, 0, -1)
      box(zinc, u + 0.37 * k, low(t) + 0.48, t, 0.057, 1.14, 0.864, 0.9, 0, -1)
      for (const d of sides) {
        box(steel, u + 0.415 * k, low(t) + 0.42, t + 0.32 * d, 0.04, 0.982, 0.054)
        for (let r = 0; r < 6; r++)
          box(0x656462, u + 0.451 * k, low(t) + 0.012 + r * 0.161, t + 0.32 * d, 0.046, 0.056, 0.066)
      }
      if (j === 7) break
      const next = t + pitch,
        center = t + pitch / 2
      if (j === 0 || j === 6) {
        const a = j === 0 ? t : next,
          b = j === 0 ? next : t
        punch(site, [u, low(a), a], [u, top(b), b], 0.67, 0.674)
      } else {
        const a = j >= 4 ? next : t,
          b = j >= 4 ? t : next
        punch(site, [u, top(a), a], [u, low(b), b], 0.47, 0.454)
        beam(zinc, [u, low(a), a], [u, mid(center), center], 0.293, 0.275)
        box(silver, u, (low(center) + mid(center)) / 2, center, 0.295, 4.62, 0.265)
        box(zinc, u, mid(center), center, 0.514, 1.01, 0.925, 0.91, 0, -1)
        if (j === 3) beam(zinc, [u, low(t), t], [u, top(next), next], 0.331, 0.29)
        beam(steel, [u, top(t), t], [-u, top(next), next], 0.194, 0.126)
      }
      beam(0x56535a, [u, grade(t) - 1.35, t], [-u, grade(next) - 1.35, next], 0.194, 0.121, 0.69)
      box(0x837871, u, low(center), center, 0.715, 0.902, 0.44)
    }
  }
  for (let j = 0; j <= 7; j++) {
    const t = j * pitch
    for (const [drop, w, h] of [
      [0.837, 0.172, 1.21],
      [0.27, 0.52, 0.126],
      [1.45, 0.55, 0.131],
    ])
      box(silver, 0, grade(t) - drop, t, 11.63, h, w, 0.66)
    for (const u of [-4.61, -3.62, 0, 3.62, 4.61])
      box(steel, u, grade(t) - 0.91, t, 0.099, 0.976, 0.427, 0.72)
    if (j === 0 || j === 7) continue
    const h = top(t),
      portal = j === 1 || j === 6
    punch(site, [-side, h, t], [side, h, t], 0.48, 0.454)
    punch(site, [-4.61, h - 1.14, t], [4.61, h - 1.14, t], 0.412, 0.344)
    for (const s of sides) {
      beam(zinc, [s * 5.42, h - 2.56, t], [s * 3.11, h, t], 0.341, 0.37)
      beam(silver, [s * 3.14, h, t], [s * 1.68, h - 1.14, t], 0.212, 0.226)
      beam(zinc, [s * 1.68, h - 1.14, t], [0, h, t], 0.24, 0.22)
      if (portal) {
        box(0x86796e, s * 3.92, h - 0.07, t, 0.85, 0.38, 0.51)
        box(silver, s * 1.68, h - 1.14, t, 0.572, 0.36, 0.48)
      }
    }
  }
  for (const t of [0, length]) {
    const y = grade(t)
    for (const k of sides) {
      box(soot, 5.42 * k, y - 1.46, t, 1.08, 0.26, 1.11)
      box(steel, 5.42 * k, y - 0.926, t, 0.56, 0.91, 0.56)
      box(0x926f53, 5.42 * k, y - 1.65, t, 1.16, 0.24, 1.16)
    }
  }
  for (const k of sides) {
    box(steel, k * 5.61, grade(length / 2) - 0.72, length / 2, 0.447, 0.71, 0.61)
    lamp(k * 5.868, grade(length / 2) - 0.78, length / 2, 0x2effae, 0.311, 13)
  }
}

function mainChannel({ make }) {
  const site = make.sections({ riveted: true })
  const { box, beam, shadow } = site
  baltimore(site)
  for (const [i, t] of axes.entries()) {
    const y = grade(t)
    if (i === 0 || i === 7) {
      abutment(site, t, i === 0 ? -1 : 1, 12)
    } else if (i === 6) {
      for (const u of [-4, 0, 4]) box(0xbcae98, u, 1.87, t, 1.32, 6.74, 1.32, 0.78)
      box(sand, 0, y - 1.79, t, 13.1, 0.98, 1.72)
    } else if (i < 3) {
      seat(site, t, y - 2.79, 13.8, false, true)
      box(sand, 0, y - 2.25, t - (i === 1 ? -1 : 1) * 0.16, 13.66, 1.27, 2.1, 0.87)
      guard(site, t, i === 1 ? 1 : -1)
    } else seat(site, t, y - 2.71, 12.37, i > 3)
    if (i === 7 || i === 1) continue
    const end = axes[i + 1],
      size = end - t,
      mid = t + size / 2
    track(site, t, end)
    for (const k of sides) walk(site, t, end, k * 5.16)
    beam(0x676560, [0, grade(t) - 0.44, t], [0, grade(end) - 0.44, end], 10.98, 0.24, 0.66)
    for (const d of sides) {
      beam(steel, [d * 5.17, grade(t) - 0.31, t], [d * 5.17, grade(end) - 0.31, end], 0.22, 0.33, 0.81)
      for (let z = t + 0.4; z < end; z += 2.37)
        beam(steel, [d * 5.43, grade(z) - 0.48, z], [d * 3.62, grade(z) - 1.13, z], 0.112, 0.14, 0.86)
    }
    if (i === 0 || i > 4) {
      for (let j = 0; j < 12; j++)
        box(i === 0 ? sand : steel, (j - 5.5) * 0.85, grade(mid) - 0.882, mid, 0.712, 0.949, size, 0.76)
      continue
    }
    for (const k of sides) {
      const group = i === 4 && k === 1 ? [-1.42, -0.92, 0.92, 1.42] : [-1.21, 1.21]
      for (const d of group)
        plate(site, t + 0.12, end - 0.12, k * 2.52 + d, 2.13, 0.622, i === 4 ? 0x766053 : 0x8c8987)
      for (let z = t + 1.41; z < end; z += 4.1) {
        box(rust, 2.52 * k, grade(z) - 0.93, z, 2.41, 0.123, 0.12)
        for (const s of sides)
          beam(
            steel,
            [k * 2.52 + s * 1.22, grade(z) - 2.46, z],
            [k * 2.52 - s * 1.22, grade(z) - 0.72, z],
            0.12,
            0.12,
            0.69,
          )
      }
    }
  }
  shadow(11.5, 6.72)
}

export const site = definePlace({
  id: 'nicollet-railroad-bridge', origin: islandRail.slice(0, 2),
  heading: Math.atan2(islandRail[2], islandRail[3]), floor: grade(0),
}, { skin: mainChannel })
