import { overlays } from './ground.js'
import { railGround, islandRail, railHeight as grade, streetGrade as yRoad } from './rail-bed.js'
import { sides } from './spans.js'
import { shaft, web } from './profiles.js'

// GN A-1.3. The 1963 seven-panel span sits between a short precast
// island approach and a succession of older steel deck girders.
const axes = [-10.67, 0, 52.12, 82.6, 104.85, 129.84, 143.25, 156.66]
const zinc = 0xa5a7a8,
  silver = 0x888e95,
  steel = 0x555960,
  rust = 0x83492f,
  soot = 0x342f2d,
  stone = 0xa88d6b,
  sand = 0xb09a80

function seat({ loft, box }, t, top, width, ashlar = false, massive = false) {
  const pigment = ashlar ? stone : sand
  const thick = massive ? 3.88 : 2.62
  const joint = ashlar ? 0.59 : 0
  const foot = top * (ashlar ? 0.83 : 0.61)
  const courses = ashlar ? 6 : 2
  for (let j = 0; j < courses; j++) {
    const h = foot / courses
    const y = j * h
    const w = width + 1.6 * (1 - j / courses),
      breadth = thick + 0.97 * (1 - j / courses)
    loft(
      pigment,
      [shaft(y - (j ? 0.01 : 1.8), 0, t, w + 0.16, breadth + 0.1), shaft(y + h, 0, t, w, breadth)],
      0.74 + 0.075 * (j % 2),
      0,
      joint,
    )
  }
  loft(
    pigment,
    [shaft(foot, 0, t, width + 0.12, thick + 0.16), shaft(top, 0, t, width, thick)],
    0.71,
    0,
    joint,
  )
  box(0xc4ae8b, 0, top - 0.21, t, width + 0.42, 0.42, thick + 0.26, 0.75)
  // A battered cutwater on the upstream end.
  function end(u, base, cap, d) {
    return [
      [u, base, t - d],
      [u, base, t + d],
      [u, cap, t + d * 0.84],
      [u, cap, t - d * 0.84],
    ]
  }
  loft(
    pigment,
    [end(-width * 0.5 + 1, -1, foot + 0.11, thick * 0.64), end(-width * 0.5 - 1.98, -1, foot * 0.76, 0.19)],
    0.86,
    0,
    joint,
  )
  for (const s of sides) {
    for (const side of sides) {
      box(
        0x694a37,
        width * 0.46 * s,
        top * 0.46,
        t + (thick * 0.5 + 0.122) * side,
        0.131,
        top * 0.6,
        0.091,
        0.64,
      )
    }
  }
}
function abutment({ box, loft }, t, s, width) {
  const y = grade(t)
  box(sand, 0, (y - 2) * 0.5, t + 2 * s, width + 0.4, y + 1, 4, 0.69, 0, 0.62)
  box(0xd5c6ad, 0, y - 0.83, t + s * 2, width + 0.69, 0.64, 4.32)
  for (const k of sides) {
    const u = k * width * 0.5
    loft(
      stone,
      [web(t, u, -1, y - 0.28, 0.82), web(t + s * 14, u + k * 2.7, -1, grade(t + s * 14) - 0.5, 0.65)],
      0.86,
      0,
      0.62,
    )
  }
}

// Oak rubbing timbers and clusters of corrugated sheet piling mark
// the old navigation opening, long past the edges of the truss.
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
    // Ladder hoop and pipe rails.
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
function track({ box, beam }, a, b, ballast = true) {
  const size = b - a,
    count = Math.round(size / 0.672)
  for (const s of sides) {
    const u = s * 2.17
    if (ballast) beam(0x645b51, [u, grade(a) - 0.38, a], [u, grade(b) - 0.38, b], 4.44, 0.37, 0.88)
    for (let j = 0; j < count; j++) {
      const t = a + ((j + 0.5) * size) / count
      box(j % 3 ? 0x655244 : soot, u, grade(t) - 0.179, t, 3.11, 0.195, 0.248, 0.82)
    }
    for (const k of sides) {
      const x = u + k * 0.724
      beam(rust, [x, grade(a), a], [x, grade(b), b], 0.119, 0.16, 0.87)
      beam(zinc, [x, grade(a) + 0.078, a], [x, grade(b) + 0.078, b], 0.084, 0.026, 1.21)
      if (!ballast)
        beam(soot, [x - k * 0.23, grade(a) - 0.023, a], [x - k * 0.23, grade(b) - 0.023, b], 0.11, 0.104)
    }
  }
}
function plate(site, a, b, u, depth, width, paint) {
  const { beam, box } = site
  const line = (t, y) => [u, grade(t) - 0.53 - y, t]
  beam(paint, line(a, depth / 2), line(b, depth / 2), 0.151, depth, 0.84, 0, -1)
  for (const h of [0.05, depth]) beam(steel, line(a, h), line(b, h), width, 0.104, 0.8)
  beam(rust, line(a, depth - 0.112), line(b, depth - 0.112), 0.168, 0.126, 0.86)
  const n = Math.round((b - a) / 1.5)
  for (let j = 0; j <= n; j++) {
    const t = a + ((b - a) * j) / n
    box(steel, ...line(t, depth / 2), 0.313, depth, 0.077, 0.71)
  }
}
function walk({ box, beam }, a, b, u) {
  const point = (t, h) => [u, grade(t) + h, t]
  beam(silver, point(a, -0.112), point(b, -0.112), 0.89, 0.178, 0.86)
  for (const h of [0.51, 1.01]) beam(0x88827a, point(a, h), point(b, h), 0.059, 0.071)
  const n = Math.ceil((b - a) / 2.38)
  for (let j = 0; j <= n; j++)
    box(j % 4 ? steel : rust, ...point(a + (j * (b - a)) / n, 0.39), 0.088, 1.27, 0.082)
}

// Pair the flanges with short webs. Looking up or through a portal
// reveals real slots between the plates, including in silhouette.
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
  // The main span is open between its stringers. Daylight gets
  // through the ties and illuminates the inner edges of the chords.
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
function mainChannel(site) {
  const { box, beam, shadow, finish } = site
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
    // Concrete trough under each ballasted approach, including
    // the edge brackets below the narrow maintenance walk.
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
  finish()
}

// The east channel has an open iron north track and a newer concrete
// south track on the same sandstone supports.
function eastChannel(site) {
  const { box, beam, shadow, finish } = site
  const start = -365.7,
    end = start + 3 * 22.86
  abutment(site, start, -1, 11.4)
  abutment(site, end, 1, 11.4)
  track(site, start, end, false)
  walk(site, start, end, 4.71)
  for (let j = 0; j < 3; j++) {
    const t = start + j * 22.86,
      b = t + 22.86
    if (j) seat(site, t, grade(t) - 2.32, 11.43, true)
    for (const u of [-3.67, -3.23, -1.18, -0.74]) plate(site, t + 0.09, b - 0.09, u, 1.758, 0.328, 0x523e35)
    const line = (u, y) => (z) => [u, grade(z) + y, z]
    for (const u of [0.51, 1.62, 2.73, 3.84]) {
      const g = line(u, -1.34)
      beam(0xb1a18c, g(t), g(b), 1.04, 1.79, 0.73)
    }
    box(0x86796f, 2.17, grade(t + 11.43) - 0.31, t + 11.43, 4.54, 0.27, 22.86)
  }
  tags(site, start)
  shadow(10, 5.63)
  finish()
}
// Old paint on the north plate girder. Broad layered strokes are
// shallow enough for the stiffeners to stand proud of the paint.
function tags({ beam }, start) {
  const hands = [
    [0, 1, 6, 9, 4, 6, 4, 3, 9, 8, 7, 1, 2, 3, 10, 0],
    [0, 0, 4, 8, 2, 8, 8, 9, 9, 5, 5, 6, 2, 3, 8, 1, 10, 4],
    [0, 2, 8, 8, 4, 9, 1, 7, 6, 6, 9, 3, 3, 0, 2, 4, 8, 1],
    [0, 1, 5, 8, 1, 6, 9, 8, 6, 1, 5, 6, 2, 2, 9, 3],
    [0, 1, 4, 9, 1, 5, 9, 7, 4, 0, 7, 4, 10, 0],
    [0, 4, 7, 8, 4, 9, 2, 6, 5, 1, 8, 6, 9, 2, 3, 3, 9, 0],
  ]
  for (const [d, n, wide, ink, wash, slant] of [
    [1, 5, 1.52, 0x20202c, 0x70929c, 0.26],
    [9, 6, 1.92, 0x28232b, 0xbabcc2, 0.076],
    [21, 4, 1.36, 0x92b2b6, 0x291f2c, 0.27],
    [27, 4, 2.35, 0x1c2e3d, 0xaad0d9, -0.07],
    [37, 3, 1.56, 0x7b3536, 0xbbb4a7, 0.45],
    [46.7, 6, 1.69, 0x24323c, 0x8a867e, 0.18],
    [57.2, 5, 1.79, 0x2e2c37, 0xbfcad2, -0.17],
  ]) {
    for (let i = 0; i < n; i++) {
      const line = hands[(Math.floor(d) + i * 5) % hands.length]
      const phase = d + i * 2.3
      const scale = 0.114 + 0.011 * Math.cos(phase)
      const thick = 0.326 + 0.104 * Math.sin(phase * 5)
      const point = (j, offset, layer) => {
        const h = line[j + 1] * scale - 0.52
        const t = start + d + (i + line[j] * 0.113 + slant * h) * wide + offset + 0.071 * Math.sin(j + phase)
        return [-3.754 - layer * 0.016, grade(t) - 1.39 + h + 0.061 * Math.cos(phase + j * 0.5) + offset, t]
      }
      for (const [layer, tint, shift, w] of [
        [0, ink, 0, thick + 0.215],
        [1, wash, 0.061, thick],
        [2, 0xdbd9ca, 0.152, 0.046],
      ]) {
        for (let j = 0; j + 2 < line.length; j += 2) {
          if (layer === 2 && (i + j) % 3) continue
          beam(tint, point(j, shift, layer), point(j + 2, shift, layer), 0.014, w, 1.16)
        }
      }
    }
  }
}
function crossing({ box, beam }, at, skew) {
  const y = grade(at)
  // Rubber infill below the joints between panels. The panels and
  // flangeways stand proud of it at both crossing angles.
  for (let i = -2; i <= 2; i++) {
    const u = i * 1.85
    box(0x443d35, u, y - .066, at + u * skew, 1.86, .134, 11.89)
  }
  // Separate concrete panels between the rails, with flangeways.
  const point = (u, h, t = 0) => [u, y + h, at + u * skew + t]
  for (const s of sides) {
    for (const [u, w] of [
      [0.657, 1.254],
      [2.17, 1.19],
      [3.78, 1.548],
    ]) {
      for (let i = -2; i <= 2; i++) {
        const t = i * 2.39
        box(0xbbb7ae, ...point(u * s, -0.011, t), w, 0.167, 2.372)
        for (const k of sides)
          box(steel, ...point(u * s + k * w * 0.328, 0.078, t), 0.071, 0.016, 0.087, 0.61)
      }
    }
    const p = (u, h, t) => point(u * s, h, t * s)
    beam(0x474342, p(4.53, -0.092, 0), p(26, -0.39, 0), 9.38, 0.323)
    for (const k of sides) beam(0xc1b5a3, p(4.56, -0.038, k * 5.5), p(26, -0.331, k * 5.5), 1.68, 0.461)
    const u = 7.11
    box(0x837f73, ...p(u, 0.82, 5.28), 0.61, 1.53, 0.52)
    box(silver, ...p(u, 2.56, 5.28), 0.163, 5.18, 0.157)
    for (const k of sides) {
      const v = 5.28 + k * 0.448
      box(soot, ...p(u, 3.18, v), 0.37, 0.506, 0.514)
      box(0x781b16, ...p(u + 0.202, 3.18, v), 0.057, 0.257, 0.288)
      box(0x222025, ...p(u + 0.29, 3.38, v), 0.411, 0.098, 0.47)
      beam(
        0xe0dfd6,
        p(u + k * 0.031, 3.88, 5.28 + k * 0.772),
        p(u + k * 0.031, 4.84, 5.28 - k * 0.772),
        0.048,
        0.241,
      )
    }
    for (let i = 0; i < 10; i++) {
      box(i % 2 ? 0xe7e4ce : 0xb73524, ...p(u + 0.358, 1.37 + i * 0.482, 5.28), 0.102, 0.48, 0.135)
    }
  }
}

function streets(works) {
  const rails = works.site('Island Avenue · level crossings', ...islandRail)
  crossing(rails, -20.22, -0.193)
  crossing(rails, -268.95, -0.105)
  // Retaining walls follow the rail rather than the skew street.
  for (const k of sides) {
    const u = k * 6.88
    const wall = (t, h) => web(t, u, 5, grade(t) + h, 0.631)
    rails.loft(
      0x898174,
      [
        wall(-238, 0.64),
        wall(-180, 2.53),
        wall(-159, 4.42),
        wall(-156, 7.18),
        wall(-140, 7.14),
        wall(-136, 4.31),
        wall(-113, 2.87),
        wall(-49, 0.74),
      ],
      0.76,
      0,
      0.41,
    )
  }
  rails.finish()
  const { box, beam, loft, lamp, finish } = works.site('Nicollet Street', -216, -102.56, 1, 0.006)
  const y = yRoad
  const road = (u, h, t) => [u, y(t) + h, t]
  for (const [a, b] of [
    [-88, -38],
    [-38, -16],
    [-16, 21],
    [21, 74],
  ]) {
    beam(0x655e59, road(0, -0.23, a), road(0, -0.23, b), 13.36, 0.456, 0.72)
    for (const k of sides) beam(0xcac4b6, road(k * 5.45, -0.046, a), road(k * 5.45, -0.046, b), 2.29, 0.4)
  }
  for (let i = -3; i <= 3; i++)
    beam(0x938677, road(i * 1.98, -0.572, -11), road(i * 1.98, -0.572, 14), 0.49, 0.648, 0.749)
  for (const k of sides) {
    const u = k * 6.42
    const t = k === -1 ? -9.98 : 12.46
    const end = k === -1 ? -88 : 74
    const edge = k === -1 ? -16 : 21
    const section = (t) => web(t, 0, 5, y(t) - 0.4, 13.15)
    loft(0x857563, [section(t), section(edge)], 0.87, 0, 0.515)
    const fill = (t) => web(t, 0, 5, y(t) - 0.37, 24, 13.32)
    loft(0x777949, k === -1 ? [fill(edge), fill(-38), fill(end)] : [fill(edge), fill(end)], 0.86)
    box(0xbdb4a3, 0, y(t) - 1.22, t, 13.73, 1.21, 1.77)
    beam(0xb9ae99, road(u, 0.134, -16), road(u, 0.134, 21), 0.437, 0.984)
    for (const h of [0.731, 1.186]) beam(steel, road(u, h, -16), road(u, h, 21), 0.094, 0.095)
    for (let j = 0; j <= 70; j++)
      box(steel, ...road(u, 0.92, -16 + (37 * j) / 70), j % 5 ? 0.049 : 0.139, 0.61, j % 5 ? 0.05 : 0.138)
    for (const t of [-11.1, 15.4]) {
      box(0x373635, ...road(u - 0.53 * k, 2.64, t), 0.152, 5.02, 0.153)
      box(0x383737, ...road(u - 0.53 * k, 0.72, t), 0.325, 1.33, 0.325)
      lamp(...road(u - 0.53 * k, 5.24, t), 0xffbb6e, 0.428, 8)
      box(0x36342e, ...road(u - 0.53 * k, 5.462, t), 0.56, 0.142, 0.56)
    }
  }
  finish()
}
function alignment(site, a, b) {
  const { loft, finish } = site
  track(site, a, b)
  const len = b - a,
    n = Math.ceil(len / 27)
  for (let i = 0; i < n; i++) {
    const x = a + (i * len) / n,
      z = a + ((i + 1) * len) / n
    loft(
      0x675d55,
      [web(x, 0, -0.48, grade(x) - 0.36, 13.4, 9.46), web(z, 0, -0.48, grade(z) - 0.36, 13.4, 9.46)],
      0.84,
    )
  }
  finish()
}
export function nicollet(works) {
  overlays.push(railGround)
  const make = (name) => works.site(name, ...islandRail)
  mainChannel(make('Nicollet Island · Baltimore truss'))
  streets(works)
  eastChannel(make('Nicollet Island · East Channel'))
  alignment(make('Nicollet Island · ballast'), -297.12, axes[0])
  alignment(make('West River Parkway · rail approach'), axes[7], 251)
  alignment(make('Main Street · rail approach'), -440, -365.7)
}
