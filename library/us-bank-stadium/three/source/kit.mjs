import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const V = (x, y, z) => new T.Vector3(x, y, z)
export const mix = (a, b, t) => a.clone().lerp(b, t)
export const UP = V(0, 1, 0)

export function random(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function planeFrame(points, outward) {
  const n = V(0, 0, 0)
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length]
    n.x += (p.y - q.y) * (p.z + q.z)
    n.y += (p.z - q.z) * (p.x + q.x)
    n.z += (p.x - q.x) * (p.y + q.y)
  })
  n.normalize()
  if (outward && n.dot(outward) < 0) n.negate()
  const u = Math.abs(n.y) > .97 ? V(1, 0, 0).addScaledVector(n, -n.x).normalize() : UP.clone().cross(n).normalize()
  const v = n.clone().cross(u)
  const origin = points[0].clone()
  return {
    n, u, v, origin,
    to2: p => new T.Vector2(p.clone().sub(origin).dot(u), p.clone().sub(origin).dot(v)),
    to3: (x, y, d = 0) => origin.clone().addScaledVector(u, x).addScaledVector(v, y).addScaledVector(n, d),
  }
}

export function geometry(positions, normals, uvs, index) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  if (normals) g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uvs ?? new Array(positions.length / 3 * 2).fill(0), 2))
  if (index) g.setIndex(index)
  if (!normals) g.computeVertexNormals()
  return g
}

export function face(points, outward, { tile = 1, holes = [], offset = 0, flip = false } = {}) {
  const f = planeFrame(points, outward)
  let contour = points.map(f.to2)
  if (T.ShapeUtils.isClockWise(contour)) contour = contour.reverse()
  const inner = holes.map(h => {
    const c = h.map(f.to2)
    return T.ShapeUtils.isClockWise(c) ? c : c.reverse()
  })
  const all = [contour, ...inner].flat()
  const tris = T.ShapeUtils.triangulateShape(contour, inner)
  const pos = [], nor = [], uv = [], idx = []
  const n = flip ? f.n.clone().negate() : f.n
  for (const p of all) {
    const w = f.to3(p.x, p.y, offset)
    pos.push(w.x, w.y, w.z)
    nor.push(n.x, n.y, n.z)
    uv.push(w.dot(f.u) / tile, (Math.abs(f.v.y) > .2 ? w.y / f.v.y : w.dot(f.v)) / tile)
  }
  for (const [a, b, c] of tris) flip ? idx.push(a, c, b) : idx.push(a, b, c)
  return geometry(pos, nor, uv, idx)
}

export function quad(a, b, c, d, tile = 1) {
  const n = b.clone().sub(a).cross(d.clone().sub(a)).add(c.clone().sub(b).cross(c.clone().sub(d)).negate().multiplyScalar(0)).normalize()
  const w = a.distanceTo(b) / tile, h = a.distanceTo(d) / tile
  const p = [a, b, c, d]
  return geometry(p.flatMap(v => [v.x, v.y, v.z]), p.flatMap(() => [n.x, n.y, n.z]), [0, 0, w, 0, w, h, 0, h], [0, 1, 2, 0, 2, 3])
}

export function facing(a, b, c, d, outward, tile = 1) {
  const n = b.clone().sub(a).cross(d.clone().sub(a))
  return n.dot(outward) >= 0 ? quad(a, b, c, d, tile) : quad(b, a, d, c, tile)
}

export function slab(points, outward, thickness, { tile = 1, holes = [], back = true } = {}) {
  const f = planeFrame(points, outward)
  const parts = [face(points, outward, { tile, holes })]
  if (back) parts.push(face(points, outward, { tile, holes, offset: -thickness, flip: true }))
  const rim = (loop, isHole) => {
    const c = loop.reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(loop.length)
    loop.forEach((p, i) => {
      const q = loop[(i + 1) % loop.length]
      const out = q.clone().sub(p).cross(f.n)
      if (out.dot(p.clone().add(q).multiplyScalar(.5).sub(c)) < 0) out.negate()
      if (isHole) out.negate()
      const s = f.n.clone().multiplyScalar(-thickness)
      parts.push(facing(p, q, q.clone().add(s), p.clone().add(s), out, tile))
    })
  }
  rim(points, false)
  holes.forEach(h => rim(h, true))
  return merge(parts)
}

export function merge(list) {
  const second = list.every(g => g.attributes.uv1)
  return mergeGeometries(list.map(g => {
    const c = new T.BufferGeometry()
    if (second) c.setAttribute('uv1', g.attributes.uv1)
    for (const k of ['position', 'normal', 'uv']) c.setAttribute(k, g.attributes[k] ?? new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
    c.setIndex(g.index ?? [...Array(g.attributes.position.count).keys()])
    return c
  }))
}

export function box(w, h, d, x = 0, y = 0, z = 0) {
  return new T.BoxGeometry(w, h, d).translate(x, y, z)
}

export function chamfer(w, h, d, c = .006, x = 0, y = 0, z = 0) {
  const half = [w / 2, h / 2, d / 2], pos = [], nor = [], idx = []
  const corner = (s, axis) => s.map((k, i) => k * (half[i] - (i === axis ? 0 : c)))
  const add = pts => {
    const [a, b, e] = pts, u = b.map((k, i) => k - a[i]), v = e.map((k, i) => k - a[i])
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const l = Math.hypot(...n) || 1, m = pts.reduce((q, p) => q.map((k, i) => k + p[i]), [0, 0, 0])
    if (n[0] * m[0] / half[0] + n[1] * m[1] / half[1] + n[2] * m[2] / half[2] < 0) { pts.reverse(); n = n.map(k => -k) }
    const t = pos.length / 3
    for (const p of pts) { pos.push(p[0] + x, p[1] + y, p[2] + z); nor.push(...n.map(k => k / l)) }
    for (let k = 1; k + 1 < pts.length; k++) idx.push(t, t + k, t + k + 1)
  }
  for (let axis = 0; axis < 3; axis++) {
    const [p, q] = [(axis + 1) % 3, (axis + 2) % 3]
    for (const s of [-1, 1]) add([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const k = [0, 0, 0]; k[axis] = s; k[p] = i; k[q] = j; return corner(k, axis) }))
    for (const i of [-1, 1]) for (const j of [-1, 1]) add([[-1, p], [1, p], [1, q], [-1, q]].map(([e, f]) => { const k = [0, 0, 0]; k[axis] = e; k[p] = i; k[q] = j; return corner(k, f) }))
  }
  for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) add([0, 1, 2].map(a => corner([i, j, k], a)))
  return geometry(pos, nor, null, idx)
}

export function cushion(w, h, d, x = 0, y = 0, z = 0, crisp = .42) {
  const g = new T.SphereGeometry(1, 18, 12), p = g.attributes.position, n = g.attributes.normal, half = [w / 2, h / 2, d / 2]
  for (let i = 0; i < p.count; i++) {
    const c = [p.getX(i), p.getY(i), p.getZ(i)], bulge = e => c.map(v => Math.sign(v) * Math.abs(v) ** e), q = bulge(crisp), m = bulge(2 - crisp).map((v, k) => v / half[k]), l = Math.hypot(...m)
    p.setXYZ(i, ...q.map((v, k) => v * half[k])); n.setXYZ(i, ...m.map(v => v / l))
  }
  return g.translate(x, y, z)
}

const UNIT_BOX = new T.BoxGeometry(1, 1, 1)
const UNIT_TUBE = new T.CylinderGeometry(.5, .5, 1, 12, 1).rotateX(Math.PI / 2)
UNIT_TUBE.name = 'tube'

export function along(a, b, w, h, up = UP) {
  const z = b.clone().sub(a)
  if (!Number.isFinite(z.lengthSq() + w + h)) throw Error('Member with undefined coordinates')
  const length = z.length()
  z.normalize()
  const x = up.clone().cross(z)
  if (x.lengthSq() < 1e-6) x.crossVectors(Math.abs(z.x) > .9 ? V(0, 0, 1) : V(1, 0, 0), z)
  x.normalize()
  const y = z.clone().cross(x)
  return new T.Matrix4().makeBasis(x.multiplyScalar(w), y.multiplyScalar(h), z.multiplyScalar(length)).setPosition(mix(a, b, .5))
}

const plain = new Map()
function untextured(g, material) {
  if (material.map || material.normalMap || material.emissiveMap) return g
  if (!plain.has(g)) { const c = g.clone(); c.deleteAttribute('uv'); plain.set(g, c) }
  return plain.get(g)
}

export class Section {
  constructor(name) {
    this.name = name
    this.solids = new Map()
    this.batches = new Map()
  }
  add(material, ...geometries) {
    if (!this.solids.has(material)) this.solids.set(material, [])
    this.solids.get(material).push(...geometries)
  }
  batch(key, geometry, material) {
    if (!this.batches.has(key)) this.batches.set(key, { geometry, material, matrices: [] })
    return this.batches.get(key).matrices
  }
  beam(material, a, b, w, h = w, up = UP) {
    if (a.distanceTo(b) < .02) return
    this.batch('box ' + material.name, UNIT_BOX, material).push(along(a, b, w, h, up))
  }
  block(material, center, w, h, d, yaw = 0) {
    this.batch('box ' + material.name, UNIT_BOX, material).push(new T.Matrix4().makeRotationY(yaw).scale(V(w, h, d)).setPosition(center))
  }
  tube(material, a, b, diameter) {
    if (a.distanceTo(b) < .02) return
    this.batch('tube ' + material.name, UNIT_TUBE, material).push(along(a, b, diameter, diameter))
  }
  place(key, geometry, material, matrix) {
    this.batch(key, geometry, material).push(matrix)
  }
  finish() {
    const group = new T.Group()
    group.name = this.name
    for (const [material, list] of this.solids) {
      const mesh = new T.Mesh(untextured(merge(list), material), material)
      mesh.name = this.name + ' / ' + material.name
      group.add(mesh)
    }
    for (const [key, { geometry, material, matrices }] of this.batches) {
      if (!matrices.length) continue
      const mesh = new T.InstancedMesh(untextured(geometry, material), material, matrices.length)
      matrices.forEach((m, i) => mesh.setMatrixAt(i, m))
      mesh.name = this.name + ' / ' + key
      group.add(mesh)
    }
    return group
  }
}

function clip(poly, inside, cross) {
  const out = []
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]
    if (inside(p)) out.push(p)
    if (inside(p) !== inside(q)) out.push(cross(p, q))
  })
  return out
}

export function clipRect(poly, x0, y0, x1, y1) {
  const atX = x => (p, q) => new T.Vector2(x, p.y + (q.y - p.y) * (x - p.x) / (q.x - p.x))
  const atY = y => (p, q) => new T.Vector2(p.x + (q.x - p.x) * (y - p.y) / (q.y - p.y), y)
  let r = clip(poly, p => p.x >= x0, atX(x0))
  r = clip(r, p => p.x <= x1, atX(x1))
  r = clip(r, p => p.y >= y0, atY(y0))
  return clip(r, p => p.y <= y1, atY(y1))
}

function panes(points, outward, { du, dy, base, shift }) {
  const f = planeFrame(points, outward)
  let poly = points.map(f.to2)
  if (T.ShapeUtils.isClockWise(poly)) poly = poly.reverse()
  const xs = poly.map(p => p.x), ys = poly.map(p => p.y)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const dv = dy / f.v.y, vBase = (base - f.origin.y) / f.v.y
  const U = [], W = []
  for (let k = Math.floor((x0 - shift) / du); shift + k * du < x1 + du; k++) U.push(shift + k * du)
  for (let k = Math.floor((y0 - vBase) / dv); vBase + k * dv < y1 + dv; k++) W.push(vBase + k * dv)
  const span = (axis, value) => {
    const other = axis === 'x' ? 'y' : 'x', hits = []
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length]
      if ((p[axis] > value) !== (q[axis] > value)) hits.push(p[other] + (q[other] - p[other]) * (value - p[axis]) / (q[axis] - p[axis]))
    })
    return hits.sort((a, b) => a - b)
  }
  return { f, poly, U, W, span }
}

export function glaze(section, points, outward, { M, glass = M.glass, metal = M.mullion, du = 1.6, dy = 1.65, base = 16.6, width = .052, depth = .08, frame = .22, tilt = .006, shift = 0, heavy = 0, seed = 1, backing = true, joint = .034, voids = [] }) {
  const { f, poly, U, W, span } = panes(points, outward, { du, dy, base, shift })
  const cuts = voids.map(({ center, width: w, top }) => { const c = f.to2(center).x; return { x0: c - w / 2, x1: c + w / 2, y0: -1e3, y1: (top - f.origin.y) / f.v.y } })
  const rect = c => [new T.Vector2(c.x0, c.y0), new T.Vector2(c.x1, c.y0), new T.Vector2(c.x1, c.y1), new T.Vector2(c.x0, c.y1)]
  const runs = (axis, value) => {
    const h = span(axis, value)
    if (h.length !== 2) return []
    let list = [h]
    for (const c of cuts) {
      const [a, b, lo, hi] = axis === 'x' ? [c.x0, c.x1, c.y0, c.y1] : [c.y0, c.y1, c.x0, c.x1]
      if (value <= a || value >= b) continue
      list = list.flatMap(([p, q]) => [[p, Math.min(q, lo)], [Math.max(p, hi), q]].filter(([m, n]) => n - m > .02))
    }
    return list
  }
  const rnd = random(seed)
  const pos = [], nor = [], uv = [], idx = []
  for (let i = 0; i + 1 < U.length; i++) for (let j = 0; j + 1 < W.length; j++) {
    let pieces = [clipRect(poly, U[i], W[j], U[i + 1], W[j + 1])]
    for (const c of cuts) if (U[i] < c.x1 && U[i + 1] > c.x0 && W[j] < c.y1) pieces = pieces.flatMap(p => p.length > 2 ? subtract(p, rect(c)) : [])
    const n = f.n.clone().addScaledVector(f.u, (rnd() - .5) * tilt).addScaledVector(f.v, (rnd() - .5) * tilt).normalize()
    for (const c of pieces) {
    if (c.length < 3) continue
    const s = pos.length / 3
    for (const p of c) {
      const w = f.to3(p.x, p.y)
      pos.push(w.x, w.y, w.z); nor.push(n.x, n.y, n.z); uv.push(p.x / 4, p.y / 4)
    }
    for (let k = 1; k + 1 < c.length; k++) idx.push(s, s + k, s + k + 1)
    }
  }
  section.add(glass, geometry(pos, nor, uv, idx))
  U.forEach((x, k) => {
    const w = heavy && k % heavy === 0 ? width * 1.7 : width
    for (const h of runs('x', x)) {
      section.beam(metal, f.to3(x, h[0], depth / 2 + .012), f.to3(x, h[1], depth / 2 + .012), w, depth, f.n)
      section.beam(M.transom, f.to3(x, h[0], .008), f.to3(x, h[1], .008), w + .055, .018, f.n)
      if (backing) section.beam(M.steel, f.to3(x, h[0], -.13), f.to3(x, h[1], -.13), .075, .22, f.n)
    }
  })
  W.forEach(y => { for (const h of runs('y', y)) section.beam(M.transom, f.to3(h[0], y, .01), f.to3(h[1], y, .01), joint, .02, f.n) })
  if (frame) points.forEach((p, i) => {
    const q = points[(i + 1) % points.length], a = f.to2(p), b = f.to2(q), low = Math.min(...cuts.map(c => c.y1))
    if (!cuts.length || Math.abs(p.y - q.y) > 3 || Math.max(a.y, b.y) > low) return section.beam(metal, p, q, frame, frame * 1.3, f.n)
    const spots = cuts.map(c => [(c.x0 - a.x) / (b.x - a.x), (c.x1 - a.x) / (b.x - a.x)].sort((m, n) => m - n)).sort((m, n) => m[0] - n[0])
    let t = 0
    for (const [m, n] of [...spots, [1, 1]]) { const end = Math.min(1, Math.max(t, m)); if (end > t) section.beam(metal, mix(p, q, t), mix(p, q, end), frame, frame * 1.3, f.n); t = Math.max(t, n) }
  })
  return f
}

const LAP = { top: .006, bottom: .03, back: -.05, gap: .0015 }
const foldedEdge = (n, v) => n.clone().multiplyScalar(.8).addScaledVector(v, -.6)

function shingle(out, corners, normalAt, liftAt, bottomEdge, sideEdges, uvAt) {
  const { pos, nor, uv, idx } = out
  const s = pos.length / 3
  corners.forEach((p, i) => { const q = liftAt(p, i), n = normalAt; pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); uv.push(...uvAt(p, i)) })
  for (let k = 1; k + 1 < corners.length; k++) idx.push(s, s + k, s + k + 1)
  for (const [a, b, n, deep] of [...bottomEdge, ...sideEdges]) {
    const t = pos.length / 3
    for (const [v, w] of [[a, 0], [b, 0], [b.clone().add(deep), .02], [a.clone().add(deep), .02]]) { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push(v.x * .25, w) }
    idx.push(t, t + 3, t + 2, t, t + 2, t + 1)
  }
}

export function clad(points, outward, { course = .34, short = 2.4, long = 6, tile = 4, seed = 7, base = 0, holes = [] } = {}) {
  const f = planeFrame(points, outward), rnd = random(seed)
  let poly = points.map(f.to2)
  if (T.ShapeUtils.isClockWise(poly)) poly = poly.reverse()
  const voids = holes.map(h => { const c = h.map(f.to2); return { x0: Math.min(...c.map(p => p.x)), x1: Math.max(...c.map(p => p.x)), y0: Math.min(...c.map(p => p.y)), y1: Math.max(...c.map(p => p.y)), loop: c } })
  const xs = poly.map(p => p.x), ys = poly.map(p => p.y)
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  const dv = course / Math.max(.3, f.v.y), start = (base - f.origin.y) / f.v.y
  const out = { pos: [], nor: [], uv: [], idx: [] }
  const emit = (piece, a, b, wx, wy, tone) => {
    const lean = (LAP.bottom - LAP.top) / dv
    const n = f.n.clone().addScaledVector(f.v, lean * .6 + (rnd() - .5) * .006).addScaledVector(f.u, (rnd() - .5) * .006).normalize()
    const lift = p => LAP.bottom + (LAP.top - LAP.bottom) * (p.y - a) / (b - a)
    const place = p => f.to3(p.x, p.y, lift(p))
    const bottom = [], sides = []
    piece.forEach((p, i) => {
      const q = piece[(i + 1) % piece.length]
      const deep = f.n.clone().multiplyScalar(-(LAP.bottom - LAP.back) * .9)
      if (Math.abs(p.y - a) < 1e-5 && Math.abs(q.y - a) < 1e-5 && Math.abs(p.x - q.x) > .02) bottom.push([place(p), place(q), foldedEdge(f.n, f.v), deep])
    })
    shingle(out, piece, n, place, bottom, sides, p => [(p.x + wx) / tile, (p.y + wy) / tile])
  }
  for (let r = Math.floor((y0 - start) / dv); start + r * dv < y1; r++) {
    const a = start + r * dv, b = a + dv
    let x = x0 - rnd() * long
    while (x < x1) {
      const w = short + rnd() * (long - short), wx = rnd() * 40, wy = rnd() * 40
      let pieces = [clipRect(poly, x + LAP.gap, a, x + w - LAP.gap, b)]
      for (const h of voids) {
        if (x + w < h.x0 || x > h.x1 || b < h.y0 || a > h.y1) continue
        pieces = pieces.flatMap(piece => subtract(piece, h.loop))
      }
      for (const piece of pieces) if (piece.length > 2 && Math.abs(T.ShapeUtils.area(piece)) > .004) emit(piece, a, b, wx, wy)
      x += w
    }
  }
  return geometry(out.pos, out.nor, out.uv, out.idx)
}

function subtract(piece, loop) {
  const ring = T.ShapeUtils.isClockWise(loop) ? loop.slice().reverse() : loop
  const result = []
  let rest = piece
  ring.forEach((p, i) => {
    if (rest.length < 3) return
    const q = ring[(i + 1) % ring.length]
    const side = r => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)
    const cross = (r, s) => { const u = side(r), v = side(s); return new T.Vector2().lerpVectors(r, s, u / (u - v)) }
    const outside = clip(rest, r => side(r) < 0, cross)
    if (outside.length > 2) result.push(outside)
    rest = clip(rest, r => side(r) >= 0, cross)
  })
  return result
}

export function cladRuled(a0, a1, b0, b1, outward, { course = .34, short = 2.4, long = 6, tile = 4, seed = 9 } = {}) {
  const rnd = random(seed), height = Math.max(a0.distanceTo(b0), a1.distanceTo(b1)), length = Math.max(a0.distanceTo(a1), b0.distanceTo(b1))
  const rows = Math.max(1, Math.round(height / course)), at = (s, t) => mix(mix(a0, a1, s), mix(b0, b1, s), t)
  const out = { pos: [], nor: [], uv: [], idx: [] }
  for (let r = 0; r < rows; r++) {
    let x = -rnd() * long
    while (x < length) {
      const w = short + rnd() * (long - short), s0 = Math.max(0, x + LAP.gap) / length, s1 = Math.min(length, x + w - LAP.gap) / length
      x += w
      if (s1 - s0 < .02 / length) continue
      const c = [at(s0, r / rows), at(s1, r / rows), at(s1, (r + 1) / rows), at(s0, (r + 1) / rows)]
      let n = c[1].clone().sub(c[0]).cross(c[3].clone().sub(c[0]))
      if (n.lengthSq() < 1e-10) n = c[2].clone().sub(c[1]).cross(c[3].clone().sub(c[1]))
      n.normalize()
      if (n.dot(outward) < 0) { c.reverse(); [c[0], c[1], c[2], c[3]] = [c[2], c[3], c[0], c[1]]; n.negate() }
      const wx = rnd() * 40, wy = rnd() * 40, bottomFirst = c.map((p, i) => i < 2 ? LAP.bottom : LAP.top)
      const lifted = c.map((p, i) => p.clone().addScaledVector(n, bottomFirst[i]))
      const u = c[1].clone().sub(c[0]).normalize(), v = n.clone().cross(u)
      const jitter = n.clone().addScaledVector(v, .04 + (rnd() - .5) * .006).addScaledVector(u, (rnd() - .5) * .006).normalize()
      const s = out.pos.length / 3
      lifted.forEach((p, i) => { out.pos.push(p.x, p.y, p.z); out.nor.push(jitter.x, jitter.y, jitter.z); const d = c[i].clone().sub(c[0]); out.uv.push((d.dot(u) + wx) / tile, (d.dot(v) + wy) / tile) })
      out.idx.push(s, s + 1, s + 2, s, s + 2, s + 3)
      const deep = n.clone().multiplyScalar(-.07), fold = foldedEdge(n, v), t = out.pos.length / 3
      for (const p of [lifted[0], lifted[1], lifted[1].clone().add(deep), lifted[0].clone().add(deep)]) { out.pos.push(p.x, p.y, p.z); out.nor.push(fold.x, fold.y, fold.z); out.uv.push(0, 0) }
      out.idx.push(t, t + 3, t + 2, t, t + 2, t + 1)
    }
  }
  return geometry(out.pos, out.nor, out.uv, out.idx)
}

export function ruled(section, a0, a1, b0, b1, { M, glass = M.glass, metal = M.mullion, nu, nv = 1, width = .052, depth = .1, outward, gap }) {
  const at = (s, t) => mix(mix(a0, a1, s), mix(b0, b1, s), t)
  const inside = p => gap && p.y < gap.top && Math.abs(p.clone().sub(gap.center).dot(gap.along)) < gap.half
  const outside = (p, q, steps = 160) => {
    if (!gap) return [[p, q]]
    const runs = []
    let start = null
    for (let k = 0; k <= steps; k++) {
      const m = mix(p, q, k / steps)
      if (!inside(m)) start ??= m
      if (start && (inside(m) || k === steps)) { runs.push([start, inside(m) ? mix(p, q, (k - 1) / steps) : m]); start = null }
    }
    return runs.filter(([m, n]) => m.distanceTo(n) > .05)
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const pane = [at(i / nu, j / nv), at((i + 1) / nu, j / nv), at((i + 1) / nu, (j + 1) / nv), at(i / nu, (j + 1) / nv)]
    if (!gap || pane[0].y > gap.top) { section.add(glass, facing(...pane, outward, 4)); continue }
    const f = planeFrame(pane, outward), c = f.to2(gap.center).x, y = (gap.top - f.origin.y) / f.v.y
    let piece = pane.map(f.to2)
    if (T.ShapeUtils.isClockWise(piece)) piece = piece.reverse()
    const rect = [[c - gap.half, -50], [c + gap.half, -50], [c + gap.half, y], [c - gap.half, y]].map(q => new T.Vector2(...q))
    for (const part of subtract(piece, rect)) if (Math.abs(T.ShapeUtils.area(part)) > .002) section.add(glass, face(part.map(q => f.to3(q.x, q.y)), outward, { tile: 4 }))
  }
  const n = outward.clone().normalize(), out = (p, d) => p.clone().addScaledVector(n, d)
  for (let i = 0; i <= nu; i++) for (const [p, q] of outside(at(i / nu, 0), at(i / nu, 1))) {
    section.beam(metal, out(p, depth / 2 + .012), out(q, depth / 2 + .012), width, depth, outward)
    section.beam(M.transom, out(p, .008), out(q, .008), width + .055, .018, outward)
    section.beam(M.steel, out(p, -.13), out(q, -.13), .075, .2, outward)
  }
  for (let j = 0; j <= nv; j++) {
    const edge = j === 0 || j === nv
    for (const [p, q] of outside(at(0, j / nv), at(1, j / nv))) section.beam(edge ? metal : M.transom, out(p, .01), out(q, .01), edge ? .12 : .032, edge ? .14 : .02, outward)
  }
}
