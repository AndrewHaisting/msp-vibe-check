import { archPath } from './walks.mjs'
import { sides } from '../../library/spans.js'
import { axes, trace, chord } from '../../geography/stone-track.js'

const layout = {
  surface: 'ashlar', attributes: { position: 3, uv: 2, finish: 4, survey: 2 }, reflect: true, cast: true,
  shader: 'scene/library/ashlar.js', texture: 'scene/current.js · waveMap', distant: [181, 163, 137, 0],
}
const barrel = { ...layout, distant: [146, 102, 64, 15] }
const wedge = { ...layout, whole: true }
const triangles = [0, 1, 2, 0, 2, 3]

function bay({ make, local }, index) {
  function block(surface, style, faces) {
    const vertices = new Float32Array(faces.length * 44)
    const order = []
    for (const [face, [points, uv]] of faces.entries()) {
      for (const [i, corner] of points.entries()) {
        const u = uv[i * 2] + index * 31 * style[0]
        vertices.set([...local(corner), u, uv[i * 2 + 1], ...style, corner[0], corner[2]], (face * 4 + i) * 11)
      }
      for (const v of triangles) order.push(face * 4 + v)
    }
    make.geometry(surface, vertices, order)
  }
  function quad(a, b, c, d, style, coords) {
    block(style[3] === 1 ? barrel : layout, style, [[[a, b, c, d], coords]])
  }
  return { quad, voussoir: (style, faces) => block(wedge, style, faces) }
}

const y = 1.18,
  base = -17.5,
  crown = y - 3.75,
  half = 4.33
const iron = 0x85443a
function fitting(site, point) {
  function P(u, h, t) {
    const [x, , z] = point(u, h, t)
    return [x - 870, h, z + 200]
  }
  return {
    line: (color, a, b, ...args) => site.beam(color, P(...a), P(...b), ...args),
    post: (color, a, b, w, d = w, gain = 1) =>
      site.box(color, ...P(a[0], a[1] + b * 0.5, a[2]), w, b, d, gain),
    lamp: (u, h, t, ...args) => site.lamp(...P(u, h, t), ...args),
  }
}
function arch({ quad, voussoir }, { length, point: P }, index) {
  const gap = index < 2 ? 3.56 : 4.3
  const span = length - gap
  const h = Math.min(11.66, 0.437 * span),
    r = (0.25 * span * span + h * h) / (2 * h)
  const angle = Math.asin((0.5 * span) / r),
    count = 2 * Math.floor((r * angle) / 0.62) + 1
  const center = length * 0.5,
    top = y - 0.54,
    mid = crown - r
  const low = mid + r * Math.cos(angle),
    dr = (2 * r * angle) / count
  for (let i = 0; i < count; i++) {
    const a = angle * ((2 * i) / count - 1),
      b = angle * ((2 * (i + 1)) / count - 1)
    const A = center + r * Math.sin(a),
      B = center + r * Math.sin(b)
    const ha = mid + r * Math.cos(a),
      hb = mid + r * Math.cos(b)
    quad(
      P(-half, ha, A),
      P(-half, hb, B),
      P(half, hb, B),
      P(half, ha, A),
      [dr, 1.14, 0.68 + 0.34 * Math.cos(2.1 * a), 1],
      [i * dr, -half, (i + 1) * dr, -half, (i + 1) * dr, half, i * dr, half],
    )
    for (const s of sides) {
      const edge = s * half
      quad(
        P(edge, ha, A),
        P(edge, hb, B),
        P(edge, top, B),
        P(edge, top, A),
        [1.32, 0.46, 0.002, 0],
        [A, ha, B, hb, B, top, A, top],
      )
      const key = i === (count - 1) / 2
      const lip = edge + s * (key ? 0.196 : 0.095 + 0.027 * Math.cos(i * 23.43))
      const thickness = key ? 1.24 : 0.98
      const R = r + thickness
      const C = center + R * Math.sin(b),
        D = center + R * Math.sin(a)
      const hc = mid + R * Math.cos(b),
        hd = mid + R * Math.cos(a)
      const face = [P(lip, ha, A), P(lip, hb, B), P(lip, hc, C), P(lip, hd, D)]
      const u = i * dr, v = (i + 1) * dr
      const stone = [[face, [u, 0, v, 0, v, thickness, u, thickness]]]
      for (const [x1, y1, x2, y2] of [
        [A, ha, B, hb],
        [D, hd, C, hc],
        [A, ha, D, hd],
        [B, hb, C, hc],
      ]) {
        stone.push([
          [P(edge, y1, x1), P(edge, y2, x2), P(lip, y2, x2), P(lip, y1, x1)],
          [0, 0.1, dr, 0.1, dr, 0.21, 0, 0.21],
        ])
      }
      voussoir([dr, thickness, 0.022, 2], stone)
    }
  }
  for (const side of sides) {
    const t = center + side * span * 0.5,
      end = side < 0 ? -0.14 : length + 0.14
    quad(
      P(-half, base, t),
      P(half, base, t),
      P(half, low, t),
      P(-half, low, t),
      [1.27, 0.46, 0.47, 1],
      [-half, base, half, base, half, low, -half, low],
    )
    for (const s of sides) {
      const u = s * half
      quad(
        P(u, base, t),
        P(u, base, end),
        P(u, top, end),
        P(u, top, t),
        [1.32, 0.46, 0.006, 0],
        [t, base, end, base, end, top, t, top],
      )
    }
  }
}
function pier({ quad }, t, index) {
  const { point: P } = chord(t - 0.5, t + 0.5)
  const width = t === 221.3 || t === 281.7 ? 3.42 : 2.19
  for (const s of sides) {
    const rim = (half - 0.68) * s
    const end = (half + (index > 8 ? 1.05 : 0.34)) * s
    const top = index === 9 || index === 10 ? -0.65 : -13.11
    const path = [
      [rim, -width],
      [end, -width * 0.71],
      [end, width * 0.71],
      [rim, width],
    ]
    for (let i = 0; i < 3; i++) {
      const [x, z] = path[i],
        [u, v] = path[i + 1]
      const len = Math.hypot(x - u, z - v)
      for (const [a, b, mul, light] of [
        [base, -13.77, 1.14, 0.017],
        [-13.77, -13.42, 1.22, 0.044],
        [-13.42, top, 1, 0.01],
      ]) {
        const corner = (k, v, h) => P(k * mul, h, 0.5 + v * mul)
        quad(
          corner(x, z, a),
          corner(u, v, a),
          corner(u, v, b),
          corner(x, z, b),
          [1.22, 0.47, light, 0],
          [0, a, len, a, len, b, 0, b],
        )
        if (a > base)
          quad(
            corner(x, z, b),
            corner(u, v, b),
            P(rim, b, 0.5 + v * 0.77),
            P(rim, b, 0.5 + z * 0.77),
            [0.77, 0.42, 0, 0],
            [0, 0, len, 0, len, 3, 0, 3],
          )
      }
    }
  }
}
function truss({ line, lamp }, len) {
  const a = y - 1.11,
    b = y - 6.54,
    w = 5.68
  const beam = (tint, p, q, d, h = d) => line(tint, p, q, d, h, 0.84)
  for (const s of sides) {
    const u = w * s
    for (const h of [a, b]) beam(iron, [u, h, 0], [u, h, len], 0.59, h === a ? 1.23 : 0.57)
    for (let i = 0; i <= 10; i++) {
      const t = (i * len) / 10,
        mid = ((i + 0.5) * len) / 10,
        end = ((i + 1) * len) / 10
      beam(iron, [u, b, t], [u, a, t], 0.34, 0.42)
      for (const v of [a, b]) beam(iron, [u, v, t - 0.49], [u, v, t + 0.49], 0.67, 1.05)
      if (i === 10) continue
      for (const x of [t, end]) {
        beam(iron, [u, b, x], [u, a, mid], 0.51, 0.56)
        beam(0x642f29, [u + 0.253 * s, b, x], [u + 0.253 * s, a, mid], 0.029, 0.31)
        for (let j = 1; j < 10; j++) {
          const r = j * 0.1,
            z = x + (mid - x) * r,
            h = b + (a - b) * r
          beam(0x2f1e1c, [u + 0.278 * s, h, z - 0.055], [u + 0.278 * s, h + 0.17, z + 0.04], 0.036, 0.12)
        }
      }
      beam(iron, [u, b, t], [-u, b, end], 0.2, 0.19)
      beam(iron, [u, a, t], [-u, b, t], 0.176, 0.19)
    }
    lamp(u * 1.08, b - 0.3, len / 2, 0x00ff99, 0.37, 8)
  }
  for (let i = 0; i <= 20; i++) {
    const t = (i * len) / 20
    for (const h of [a, b]) beam(iron, [-w, h, t], [w, h, t], 0.31, 0.48)
  }
}
export function stone(context) {
  const site = context.make.sections({ survey: [870, -200] })
  const mid = trace(362)
  context.landscape.span(mid[0], mid[1], 0.317, -0.948, 9.3, y)
  for (let i = 0; i < axes.length; i++) {
    const t = axes[i],
      section = chord(t, axes[i + 1] ?? 640)
    const make = fitting(site, section.point)
    const n = section.length
    if (i === 9) truss(make, n)
    else if (i === axes.length - 1)
      make.line(0xa99176, [0, -8, -0.3], [0, -8, n + 0.3], 8.69, 17.15, 0.87, 0, 0.43)
    else arch(bay(context, i), section, i)
    if (i === 0 || i === 9 || i === 10 || i === 22) {
      const w = i === 9 || i === 10 ? 5.67 : 4.33
      make.line(0xa89476, [0, -8.5, -1.81], [0, -8.5, 1.85], w * 2, 17.62, 0.8, 0, 0.41)
      if (w > 5) make.line(0xa99e87, [0, -5.96, -2.5], [0, -5.96, 2.36], 11.94, 0.88)
    }
    if (i > 0) pier(bay(context, i), t, i)
  }
  archPath(context)
}
