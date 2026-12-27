import { ShapeUtils, Vector2 } from 'three'
import opentype from 'opentype.js'
import { GLOW, PLAIN } from '../library/finishes.js'
import { tone } from './soup.js'

export const access = '\u267f'

function flatten(commands, scale, steps = 4) {
  const loops = []
  let loop, x = 0, y = 0
  const point = (u, v) => loop.push([x = u, y = v])
  const bend = (at, count) => { for (let i = 1; i <= count; i++) loop.push(at(i / count)) }
  for (const c of commands) {
    if (c.type === 'M') { loops.push(loop = []); point(c.x, c.y) }
    else if (c.type === 'L') point(c.x, c.y)
    else if (c.type === 'Q') {
      const a = x, b = y
      bend(t => [(1 - t) ** 2 * a + 2 * t * (1 - t) * c.x1 + t * t * c.x, (1 - t) ** 2 * b + 2 * t * (1 - t) * c.y1 + t * t * c.y], steps)
      x = c.x; y = c.y
    } else if (c.type === 'C') {
      const a = x, b = y
      const mix = (t, p, q, r, s) => (1 - t) ** 3 * p + 3 * t * (1 - t) ** 2 * q + 3 * t * t * (1 - t) * r + t ** 3 * s
      bend(t => [mix(t, a, c.x1, c.x2, c.x), mix(t, b, c.y1, c.y2, c.y)], steps)
      x = c.x; y = c.y
    }
  }
  return loops.filter(l => l.length > 2).map(l => l.map(([u, v]) => new Vector2(u * scale, -v * scale)))
}

const inside = (p, loop) => {
  let hit = false
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const a = loop[i], b = loop[j]
    if (a.y > p.y !== b.y > p.y && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) hit = !hit
  }
  return hit
}

export function fillLoops(loops) {
  const clean = loops.map(l => l[0].distanceTo(l.at(-1)) < 1e-6 ? l.slice(0, -1) : l).filter(l => l.length > 2)
  const depth = clean.map((l, i) => clean.filter((other, j) => i !== j && inside(l[0], other)).length)
  const triangles = []
  clean.forEach((outer, i) => {
    if (depth[i] % 2) return
    const holes = clean.filter((l, j) => depth[j] === depth[i] + 1 && inside(l[0], outer))
    const contour = ShapeUtils.isClockWise(outer) ? outer.slice().reverse() : outer
    const cut = holes.map(l => ShapeUtils.isClockWise(l) ? l : l.slice().reverse())
    const points = [...contour, ...cut.flat()]
    for (const [a, b, c] of ShapeUtils.triangulateShape(contour, cut)) triangles.push(points[a], points[b], points[c])
  })
  return triangles
}

const circle = (x, y, r, n = 12, from = 0, to = Math.PI * 2) =>
  Array.from({ length: n + 1 }, (_, i) => new Vector2(x + r * Math.cos(from + (to - from) * i / n), y + r * Math.sin(from + (to - from) * i / n)))
const strip = (points, width) => points.slice(1).map((b, i) => {
  const a = points[i], l = a.distanceTo(b) || 1, u = (b.y - a.y) / l * width / 2, v = (a.x - b.x) / l * width / 2
  return [new Vector2(a.x + u, a.y + v), new Vector2(b.x + u, b.y + v), new Vector2(b.x - u, b.y - v), new Vector2(a.x - u, a.y - v)]
})
const accessMark = () => [
  circle(42, -11, 8), ...strip(circle(46, -66, 25, 12, 2.3, -2.5).slice(0, 13), 8),
  ...strip([[43, -24], [46, -56], [70, -56], [82, -86], [93, -82]].map(p => new Vector2(...p)), 9), ...strip([new Vector2(45, -39), new Vector2(65, -39)], 9),
].flatMap(loop => fillLoops([loop]))

export function typeface(files) {
  const fonts = Object.fromEntries(Object.entries(files).map(([weight, bytes]) => [weight, opentype.parse(bytes)]))
  const known = new Map()
  function outline(text, weight) {
    const font = fonts[weight >= 600 ? 700 : 400]
    const key = weight >= 600 ? 'b' + text : text
    if (!known.has(key)) {
      const triangles = text === access ? accessMark() : [...font.stringToGlyphs(text)].reduce((all, glyph, i, glyphs) => {
        const at = all.at
        for (const p of fillLoops(flatten(glyph.getPath(0, 0, 100).commands, 1))) all.push(new Vector2(p.x + at, p.y))
        all.at = at + glyph.advanceWidth * 100 / font.unitsPerEm + (glyphs[i + 1] ? font.getKerningValue(glyph, glyphs[i + 1]) * 100 / font.unitsPerEm : 0)
        return all
      }, Object.assign([], { at: 0 }))
      let left = Infinity, right = -Infinity, low = Infinity, high = -Infinity
      for (const { x, y } of triangles) {
        left = Math.min(left, x); right = Math.max(right, x)
        low = Math.min(low, y); high = Math.max(high, y)
      }
      known.set(key, { triangles, left, right, low, high })
    }
    return known.get(key)
  }
  return { outline }
}

export function writer(soup, type) {
  return function write(text, center, right, up, wide, tall, tint, { depth = 0, glow = 0, wear = 0, weight = 700 } = {}) {
    const { triangles, left, right: end, low, high } = type.outline(text, weight)
    if (!triangles.length) return
    const n = [right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2], right[0] * up[1] - right[1] * up[0]]
    const lift = Math.max(depth, .004)
    const color = tone(tint)
    const at = ({ x, y }, z) => {
      const a = ((x - left) / (end - left) - .5) * wide, b = ((y - low) / (high - low) - .5) * tall
      return center.map((c, k) => c + right[k] * a + up[k] * b + n[k] * z)
    }
    for (let i = 0; i < triangles.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map(k => soup.vertex(at(triangles[i + k], lift), n, color, glow ? GLOW : PLAIN, 3, glow ? 95 : wear, glow))
      soup.join(a, b, c)
    }
    if (depth < .015) return
    const edges = new Map()
    const key = p => p.x.toFixed(3) + ',' + p.y.toFixed(3)
    for (let i = 0; i < triangles.length; i += 3) for (let k = 0; k < 3; k++) {
      const p = triangles[i + k], q = triangles[i + (k + 1) % 3]
      if (!edges.delete(key(q) + '|' + key(p))) edges.set(key(p) + '|' + key(q), [p, q])
    }
    const side = tone(0x3b3c3c)
    for (const [p, q] of edges.values()) {
      const l = p.distanceTo(q) || 1, u = (q.y - p.y) / l, v = (p.x - q.x) / l
      const facing = right.map((r, k) => r * u + up[k] * v)
      const [a, b, c, d] = [at(p, 0), at(q, 0), at(q, lift), at(p, lift)].map(point => soup.vertex(point, facing, side, PLAIN, 3))
      soup.join(a, c, b)
      soup.join(a, d, c)
    }
  }
}
