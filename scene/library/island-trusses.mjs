import { islandDeck } from '../geography/paving.js'

const sides = [-1, 1]

export function islandSpan(context, { line: [start, end], type }) {
  const boom = type === 8
  const site = context.make.sections()
  const fine = context.make.sections({ range: 145 })
  const len = end.station,
    dx = (end.x - start.x) / len,
    dz = (end.z - start.z) / len
  const steel = boom ? 0x847360 : 0x8b4b36
  const lit = boom ? 0xad9781 : 0xb66245
  const deep = boom ? 0x534a41 : 0x532f28
  const { offset, startLift, endLift } = islandDeck(boom)
  const panels = boom ? 8 : 7,
    run = boom ? 52.47 : 55.1
  const H = boom ? 9.24 : 9.57,
    W = boom ? 2.755 : 5.49
  const step = run / panels
  const at = (i) => (len - run) / 2 + i * step
  const p = (t, u, h) => [
    dx * t - dz * (u + offset),
    start.y + startLift + (t * (end.y + endLift - start.y - startLift)) / len + h,
    dz * t + dx * (u + offset),
  ]
  function edge(t, u, h, w) {
    return sides.map(side => {
      const [x, y, z] = p(t, u + side * w / 2, h)
      return [x + start.x, y, z + start.z]
    })
  }
  function support(a, u, h, b, v, k, width) {
    context.make.deck([edge(a, u, h, width), edge(b, v, k, width)], { walkOnly: true })
  }
  const strokes = []
  const cast = (t, u, h, d, v, k, w) => {
    if (Math.max(h, k) >= .1) strokes.push(t, u, h, d, v, k, w)
  }
  const line = (t, u, h, d, v, k, color, w, b = w, shade = 1, plate = 0) => {
    cast(t, u, h, d, v, k, w)
    site.beam(color, p(t, u, h), p(d, v, k), w, b, shade, 0, plate)
  }
  const wire = (t, u, h, d, v, k, color, w, b = w, shade = 1) => {
    cast(t, u, h, d, v, k, w)
    fine.beam(color, p(t, u, h), p(d, v, k), w, b, shade)
  }
  const lengthwise = (u, h, w, b, color, shade = 1) => line(0, u, h, len, u, h, color, w, b, shade)
  const width = boom ? 2.36 : 7.49
  lengthwise(0, -0.19, 2 * width, 0.346, boom ? 0x77604a : 0xb2ab9c, 0.87)
  for (const side of sides) {
    const a = side === -1 ? 0 : len
    const b = a + side * (boom ? (side < 0 ? 2.2 : 5.7) : 4.28)
    const rise = side === -1 ? (boom ? 0 : 0.037) : boom ? 0.105 : -0.184
    const breadth = boom ? 3.52 : 8.92
    const shift = boom ? 0.24 : 0
    support(a - side * .26, 0, .03, b, shift, rise + .012, breadth)
    line(a - side * 0.26, 0, -0.112, b, shift, rise - 0.13, 0xa79885, breadth, 0.284, 0.91)
    line(a - side * 0.32, -breadth * 0.5, 0.03, a - side * 0.32, breadth * 0.5, 0.03, deep, 0.19, 0.064, 0.81)
    for (const k of sides) {
      if (boom) {
        line(a, k * 1.69, -0.31, b, k * 1.69 + shift, rise - 0.32, 0x796956, 0.27, 0.83, 0.8, 0.27)
        continue
      }
      support(a, k * 5.98, .1615, b, k * 5.68, rise + .0355, 3.04)
      line(a, k * 5.98, 0.056, b, k * 5.68, rise - 0.07, 0xb7a896, 3.04, 0.211)
      line(a, k * 4.473, 0.074, b, k * 4.2, rise + 0.03, 0xcac2b4, 0.2, 0.224)
      line(a, k * 7.36, -0.41, b, k * 7.12, rise - 0.55, 0x92826d, 0.31, 1.21, 0.87, 0.32)
    }
  }
  for (let i = -2; i <= 2; i++) {
    const u = width * i * 0.445
    lengthwise(u, -0.695, 0.17, 0.87, deep, 0.69)
    lengthwise(u, -1.14, 0.447, 0.066, steel, 0.84)
  }
  for (let i = 0; i <= panels; i++) {
    const t = at(i)
    line(t, -width, -0.54, t, width, -0.54, steel, 0.31, 0.77, 0.71)
    if (!boom && (i === 0 || i === panels)) {
      const y = p(t, 0, 0)[1]
      line(t, -7.41, -1.61, t, 7.41, -1.61, 0xa4917e, 2, 1.17)
      for (const u of [-5.4, 0, 5.4])
        site.box(0xa89785, ...p(t, u, -y * 0.5 - 1.38), 1.68, y + 1.53, 1.84, 0.79, 0, 0.43)
    }
  }
  for (const t of [0.21, len - 0.21]) {
    const y = p(t, 0, 0)[1]
    line(
      t,
      -width - 0.47,
      -y * 0.5 - 0.7,
      t,
      width + 0.47,
      -y * 0.5 - 0.7,
      0x958975,
      1.41,
      y + 0.96,
      0.78,
      0,
      0.4,
    )
  }
  function post(t, u, h, d, k, across, depth) {
    for (const sign of sides) {
      const v = u + sign * across * 0.5
      line(t, v, h, d, v, k, steel, 0.099, depth, 1, -0.24)
      wire(t, v, h, d, v, k, lit, 0.114, 0.068)
    }
    const n = Math.ceil(Math.hypot(d - t, k - h) / 0.47)
    for (let i = 0; i < n; i++) {
      const s = i / n,
        e = (i + 1) / n
      const v = (i % 2 ? 1 : -1) * across * 0.5
      wire(
        t + (d - t) * s,
        u - v,
        h + (k - h) * s,
        t + (d - t) * e,
        u + v,
        h + (k - h) * e,
        lit,
        0.067,
        0.043,
      )
    }
  }
  for (const sign of sides) {
    const u = sign * W
    line(at(0), u, -0.23, at(panels), u, -0.23, deep, 0.426, 0.41, 0.92, -0.16)
    line(at(1), u, H, at(panels - 1), u, H, steel, 0.473, 0.36, 1, -0.16)
    for (let j = 0; j < panels; j++) {
      const a = at(j),
        b = at(j + 1)
      if (!j || j === panels - 1) {
        const lo = !j ? a : b,
          hi = !j ? b : a
        post(lo, u, 0, hi, H, 0.446, 0.458)
        if (!boom) line(lo, u, 0, hi, u, H, steel, 0.484, 0.419, 1, -0.13)
      }
      if (j) {
        post(a, u, 0, a, H, 0.253, 0.251)
        site.box(deep, ...p(a, u, 0.44), 0.47, 1.12, 0.52, 1, 0, -0.17)
        site.box(steel, ...p(a, u, H - 0.28), 0.52, 0.81, 0.52, 1, 0, -0.2)
      }
      if (j && j < panels - 1) {
        for (const v of [-0.09, 0.09]) {
          const down = j < panels * 0.5
          line(a, u + v, down ? H : 0.14, b, u + v, down ? 0.14 : H, deep, 0.069, 0.132)
        }
        if (Math.abs(j + 0.5 - panels * 0.5) < 1.1)
          line(a, u, j < panels * 0.5 ? 0.14 : H, b, u, j < panels * 0.5 ? H : 0.14, steel, 0.071)
      }
    }
    if (boom) {
      const r = sign * 1.81
      lengthwise(r, 1.29, 0.121, 0.091, 0xaf9068)
      lengthwise(r, 0.09, 0.138, 0.143, steel)
      for (let j = 0; j <= 26; j++) {
        const t = (j * len) / 26
        line(t, r, 0.06, t, r, 1.31, steel, 0.078)
      }
      for (let h = 0.2; h < 1.27; h += 0.109) wire(0, r, h, len, r, h, 0x807e72, 0.015)
      for (let t = 0.2; t < len; t += 0.32) wire(t, r, -0.14, t, u, -0.14, 0x846445, 0.253, 0.138)
    } else {
      const r = sign * 4.38,
        outside = sign * 7.36
      support(0, sign * 5.98, .159, len, sign * 5.98, .159, 3.03)
      lengthwise(sign * 5.98, 0.064, 3.03, 0.19, 0xb9aa96)
      for (const h of [0.35, 0.67, 0.98]) lengthwise(r, h, 0.092, 0.084, steel)
      for (const h of [0.22, 1.21]) lengthwise(outside, h, 0.096, 0.091, steel)
      for (let j = 0; j <= 38; j++) {
        const t = (len * j) / 38
        line(t, r, 0.13, t, r, 1.01, steel, 0.093)
        line(t, outside, 0.12, t, outside, 1.21, steel, 0.085)
      }
      for (let i = 0; i < 115; i++) {
        const t = (i * len) / 115,
          d = ((i + 1) * len) / 115
        wire(t, outside, 0.22, d, outside, 1.21, lit, 0.046)
        wire(t, outside, 1.21, d, outside, 0.22, steel, 0.046)
      }
    }
  }
  for (let j = 1; j < panels; j++) {
    const t = at(j),
      d = at(j + 1)
    const portal = j === 1 || j === panels - 1
    const rail = H - (portal ? 1.32 : 0.68)
    line(t, -W, H, t, W, H, steel, 0.219, 0.24)
    line(t, -W, rail, t, W, rail, steel, 0.123, 0.14)
    const n = boom ? 6 : 11
    for (let i = 0; i < n; i++) {
      const u = W * ((2 * i) / n - 1),
        v = W * ((2 * (i + 1)) / n - 1)
      wire(t, u, rail, t, v, H, steel, 0.081, 0.071)
      if (portal) wire(t, u, H, t, v, rail, steel, 0.074, 0.063)
    }
    for (const s of sides) {
      if (j < panels - 1) line(t, s * W, H - 0.11, d, -s * W, H - 0.11, deep, 0.084, 0.081)
      if (!portal) continue
      line(t, s * W, rail - 1.09, t, s * (W - 1.5), rail, steel, 0.153, 0.168)
      if (!boom) {
        line(t, s * W, H, t, s * W, H + 1.12, lit, 0.175)
        site.box(steel, ...p(t, s * W, H + 0.68), 0.417, 0.271, 0.398)
      }
    }
    if (portal && !boom) {
      line(t, -W, H + 0.48, t, W, H + 0.48, steel, 0.101, 0.074)
      for (let i = -22; i <= 22; i++) wire(t, i * 0.24, H, t, i * 0.24, H + 0.64, deep, 0.038)
      line(t, -0.69, H - 0.57, t, 0.69, H - 0.57, deep, 0.184, 1.04)
      for (const h of [-0.85, -0.63, -0.41])
        wire(t - 0.107, -0.45, H + h, t - 0.107, 0.45, H + h, 0xb9a17e, 0.036, 0.039)
    }
  }
  return { row: boom ? 0 : 1, data: JSON.stringify([dx, dz, strokes]) }
}
