import * as T from 'three'
import { V, UP, geometry, merge } from './kit.mjs'

const arc = (cx, cy, rx, ry, a, b, n = 18) => Array.from({ length: n + 1 }, (_, i) => {
  const t = (a + (b - a) * i / n) * Math.PI / 180
  return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]
})
const ring = (x0, x1, y0, y1, a = 0, b = 360, n = 32) => arc((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, a, b, n)
const bow = (x0, x1, y0, y1) => [[x0, y0], [x1 - (y1 - y0) / 2, y0], ...arc(x1 - (y1 - y0) / 2, (y0 + y1) / 2, (y1 - y0) / 2, (y1 - y0) / 2, -90, 90, 14), [x0, y1]]
const ess = (l, r, b, t) => {
  const c = (l + r) / 2, m = (b + t) / 2, rx = (r - l) / 2
  return [...arc(c, (m + t) / 2, rx, (t - m) / 2, 28, 270, 18), ...arc(c, (m + b) / 2, rx, (m - b) / 2, 90, -152, 18).slice(1)]
}

function lower(ch, w) {
  const h = w / 2, l = h, b = h, x = 1 - h, asc = 1.42, r = .86 - h
  const m = (l + r) / 2, rx = (r - l) / 2
  const arch = (a, c) => [[a, 0], [a, 1]].concat([]) && [[[a, 0], [a, 1]], [[a, .52], ...arc((a + c) / 2, .52 + .0, (c - a) / 2, x - .52, 180, 0, 16), [c, 0]]]
  switch (ch) {
    case 'u': return [.86, [[[l, 1], [l, .45], ...arc(m, .45, rx, .45 - b, 180, 360, 16)], [[r, 1], [r, 0]]]]
    case 's': return [.8, [ess(l, .8 - h, b, x)]]
    case 'b': return [.92, [[[l, 0], [l, asc]], ring(l, .92 - h, b, x)]]
    case 'd': return [.92, [[[.92 - h, 0], [.92 - h, asc]], ring(l, .92 - h, b, x)]]
    case 'a': return [.9, [[[.9 - h, 0], [.9 - h, 1]], ring(l, .9 - h, b, x)]]
    case 'n': return [.86, arch(l, r)]
    case 'm': return [1.36, [...arch(l, .68), arch(.68, 1.36 - h)[1]]]
    case 'k': return [.86, [[[l, 0], [l, asc]], [[.8, 1], [l + h * .6, .42]], [[l + .22, .58], [.82, 0]]]]
    case 'i': return [w, [[[l, 0], [l, 1]], [[l, 1.2], [l, asc]]]]
    case 't': return [.58, [[[.2, 1.32], [.2, .32], ...arc(.2 + .24, .32, .24, .32 - b, 180, 270, 8), [.58, b]], [[0, x], [.55, x]]]]
  }
}

function upper(ch, w) {
  const h = w / 2, l = h, H = 1.4, t = H - h, b = h, r = 1 - h, m = .7
  const L = {
    A: [1.08, [[[h * .6, 0], [.54, t + h * .4], [1.08 - h * .6, 0]], [[.24, .45], [.84, .45]]]],
    B: [.95, [bow(l, .88 - h, m, t), bow(l, .95 - h, b, m), [[l, 0], [l, H]]]],
    C: [1.02, [ring(l, 1.02 - h, b, t, 42, 318)]],
    D: [1, [[[l, 0], [l, H]], [[l, b], [.4, b], ...arc(.4, m, r - .4, m - h, -90, 90, 18), [l, t]]]],
    E: [.84, [[[.84, b], [l, b], [l, t], [.84, t]], [[l, m], [.76, m]]]],
    F: [.8, [[[l, 0], [l, t], [.8, t]], [[l, m], [.72, m]]]],
    G: [1.06, [[...ring(l, 1.06 - h, b, t, 42, 360 - 20), [1.06 - h, .62], [.58, .62]]]],
    H: [1, [[[l, 0], [l, H]], [[r, 0], [r, H]], [[l, m], [r, m]]]],
    I: [w, [[[l, 0], [l, H]]]],
    K: [.98, [[[l, 0], [l, H]], [[.92, H], [l + h * .6, .55]], [[l + .28, .78], [.94, 0]]]],
    L: [.8, [[[l, H], [l, b], [.8, b]]]],
    M: [1.24, [[[l, 0], [l, H - h * .4], [.62, .35], [1.24 - h, H - h * .4], [1.24 - h, 0]]]],
    N: [1.02, [[[l, 0], [l, H - h * .4], [1.02 - h, h * .4], [1.02 - h, H]]]],
    O: [1.1, [ring(l, 1.1 - h, b, t)]],
    P: [.92, [bow(l, .92 - h, .58, t), [[l, 0], [l, H]]]],
    R: [.97, [bow(l, .92 - h, .62, t), [[l, 0], [l, H]], [[.5, .62], [.9, 0]]]],
    S: [.92, [ess(l, .92 - h, b, t)]],
    T: [.92, [[[0, t], [.92, t]], [[.46, 0], [.46, t]]]],
    U: [1, [[[l, H], [l, .48], ...arc(.5, .48, r - .5, .48 - b, 180, 360, 18), [r, H]]]],
    V: [1.06, [[[h * .6, H], [.53, h * .4], [1.06 - h * .6, H]]]],
    W: [1.5, [[[h * .5, H], [.42, h * .4], [.75, 1.1], [1.08, h * .4], [1.5 - h * .5, H]]]],
    Y: [1.02, [[[h * .6, H], [.51, .62], [1.02 - h * .6, H]], [[.51, 0], [.51, .62]]]],
    J: [.8, [[[.8 - h, H], [.8 - h, .4], ...arc(.4, .4, .4 - h, .4 - b, 0, -170, 12)]]],
    Q: [1.1, [ring(l, 1.1 - h, b, t), [[.68, .42], [1.06, .02]]]],
    X: [1, [[[h * .6, 0], [1 - h * .6, H]], [[h * .6, H], [1 - h * .6, 0]]]],
    Z: [.94, [[[.02, t], [.94 - h, t], [h * 1.2, b], [.94, b]]]],
    0: [.96, [ring(l, .96 - h, b, t)]],
    1: [.5, [[[.05, 1.05], [.5 - h, t], [.5 - h, 0]]]],
    2: [.9, [[...arc(.45, 1, .45 - h, .4 - h, 160, -35, 14), [l, b], [.9, b]]]],
    3: [.9, [[...arc(.42, 1.03, .4 - h, .37 - h, 150, -90, 14), ...arc(.42, .38 , .46 - h, .38 - h, 90, -150, 14)]]],
    4: [.98, [[[.72, 0], [.72, H - h * .5], [h * .8, .42], [.98, .42]]]],
    5: [.92, [[[.84, t], [.18, t], [.14, .8], ...arc(.44, .46, .46 - h, .46 - h, 118, -140, 16)]]],
    6: [.92, [ring(l, .92 - h, b, .88), [[l, .46], ...arc(.5, .5, .5 - h, .9 - h, 178, 62, 12)]]],
    7: [.9, [[[0, t], [.9 - h, t], [.32, 0]]]],
    8: [.92, [ring(l + .04, .88 - h, m, t), ring(l, .92 - h, b, m)]],
    9: [.92, [ring(l, .92 - h, .52, t), [[.92 - l, .94], ...arc(.42, .9, .5 - h, .9 - h, -2, -118, 12)]]],
    '-': [.6, [[[0, m], [.6, m]]]],
    '.': [w, [[[l, 0], [l, w]]]],
    ':': [w, [[[l, .32], [l, .32 + w]], [[l, .86], [l, .86 + w]]]],
  }
  return L[ch]
}

export function layout(text, weight = .22, gap = .16) {
  const strokes = []
  let x = 0
  for (const ch of text) {
    if (ch === ' ') { x += .5; continue }
    const glyph = /[a-z]/.test(ch) ? lower(ch, weight) : upper(ch, weight)
    if (!glyph) throw Error('No glyph ' + ch)
    for (const s of glyph[1]) strokes.push(s.map(([a, b]) => [a + x, b]))
    x += glyph[0] + gap
  }
  return { strokes, width: x - gap }
}

function outline(raw, half) {
  const points = raw.filter((q, i) => !i || Math.hypot(q[0] - raw[i - 1][0], q[1] - raw[i - 1][1]) > 1e-4)
  const closed = Math.hypot(points[0][0] - points.at(-1)[0], points[0][1] - points.at(-1)[1]) < 1e-6
  const p = closed ? points.slice(0, -1) : points
  const N = p.length
  const dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }
  const sides = p.map((q, i) => {
    const before = i || closed ? dir(p[(i - 1 + N) % N], q) : null
    const after = i < N - 1 || closed ? dir(q, p[(i + 1) % N]) : null
    const d0 = before ?? after, d1 = after ?? before
    const n = [-(d0[1] + d1[1]), d0[0] + d1[0]]
    const l = Math.hypot(...n) || 1
    n[0] /= l; n[1] /= l
    const k = Math.min(half / Math.max(.25, n[0] * -d0[1] + n[1] * d0[0]), half * 2.4)
    return [[q[0] + n[0] * k, q[1] + n[1] * k], [q[0] - n[0] * k, q[1] - n[1] * k]]
  })
  if (closed) sides.push(sides[0])
  for (let i = 0; i + 1 < sides.length; i++) {
    const d = dir(p[i], p[(i + 1) % N])
    for (const k of [0, 1]) { const a = sides[i][k], b = sides[i + 1][k]; if ((b[0] - a[0]) * d[0] + (b[1] - a[1]) * d[1] <= 1e-6) sides[i + 1] = sides[i + 1].map((q, m) => m === k ? a : q) }
  }
  return { sides, closed }
}

export function letters(text, { size = 1, weight = .22, gap = .16, depth = .1, align = 0 } = {}) {
  const { strokes, width } = layout(text, weight, gap)
  const pos = [], idx = []
  const area = (a, b, c) => V(...b).sub(V(...a)).cross(V(...c).sub(V(...a))).length() > 1e-9
  const quad = (a, b, c, d) => { const s = pos.length / 3; pos.push(...a, ...b, ...c, ...d); if (area(a, b, c)) idx.push(s, s + 1, s + 2); if (area(a, c, d)) idx.push(s, s + 2, s + 3) }
  const faces = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 1e-9
  const cap = (a, b, c, d) => { const s = pos.length / 3; pos.push(...a, ...b, ...c, ...d); if (faces(a, b, c)) idx.push(s, s + 1, s + 2); if (faces(a, c, d)) idx.push(s, s + 2, s + 3) }
  const P = ([x, y], z) => [(x - width * align) * size, y * size, z]
  for (const s of strokes) {
    const { sides, closed } = outline(s, weight / 2)
    for (let i = 0; i + 1 < sides.length; i++) {
      const [l0, r0] = sides[i], [l1, r1] = sides[i + 1]
      cap(P(r0, depth), P(r1, depth), P(l1, depth), P(l0, depth))
      if (depth) { quad(P(l0, depth), P(l1, depth), P(l1, 0), P(l0, 0)); quad(P(r1, depth), P(r0, depth), P(r0, 0), P(r1, 0)) }
    }
    if (depth && !closed) {
      const [a, b] = sides[0], [c, d] = sides.at(-1)
      quad(P(a, depth), P(a, 0), P(b, 0), P(b, depth)); quad(P(d, depth), P(d, 0), P(c, 0), P(c, depth))
    }
  }
  const g = geometry(pos, null, null, idx)
  g.userData.width = width * size
  return g
}

export function svgText(text, x, y, size, color, { weight = .22, gap = .16, align = .5, sx = 1, rotate = 0 } = {}) {
  const { strokes, width } = layout(text, weight, gap)
  const d = strokes.map(s => 'M' + s.map(([a, b]) => ((a - width * align) * sx).toFixed(3) + ' ' + (-b).toFixed(3)).join('L')).join('')
  return `<path d="${d}" transform="translate(${x} ${y}) rotate(${rotate}) scale(${size})" fill="none" stroke="${color}" stroke-width="${weight}" stroke-linejoin="miter"/>`
}

export function mount(g, origin, right, up) {
  const n = right.clone().cross(up).normalize()
  return g.clone().applyMatrix4(new T.Matrix4().makeBasis(right.clone().normalize(), up.clone().normalize(), n).setPosition(origin))
}

const numerals = new Map()
const numeral = ch => numerals.get(ch) ?? numerals.set(ch, letters(ch, { size: 1, depth: .014, weight: .21, align: 0 })).get(ch)
export function number(s, material, value, size, origin, right) {
  const glyphs = [...String(value)].map(ch => [ch, numeral(ch)]), gap = .17, total = glyphs.reduce((w, [, g]) => w + g.userData.width + gap, -gap)
  const n = right.clone().cross(UP).normalize(), basis = new T.Matrix4().makeBasis(right.clone().multiplyScalar(size), UP.clone().multiplyScalar(size), n.multiplyScalar(size))
  let x = -total / 2
  for (const [ch, g] of glyphs) {
    s.place(`numeral ${ch} ${material.name}`, g, material, basis.clone().setPosition(origin.clone().addScaledVector(right, x * size)))
    x += g.userData.width + gap
  }
}
