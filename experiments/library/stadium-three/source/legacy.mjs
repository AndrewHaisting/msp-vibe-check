import * as T from 'three'
import { V, mix, UP, geometry, box, chamfer, merge } from './kit.mjs'
import { rod, rodX, rodZ } from './entries.mjs'

export function sheet(nu, nv, at, { outward, tile = 1 } = {}) {
  const pos = [], uv = [], idx = []
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const p = at(i / nu, j / nv)
    pos.push(p.x, p.y, p.z); uv.push(p.x / tile + p.z / tile, p.y / tile)
    if (i && j) { const d = i * (nv + 1) + j, c = d - 1, b = d - nv - 1, a = b - 1; idx.push(a, b, d, a, d, c) }
  }
  let g = geometry(pos, null, uv, idx)
  const k = Math.floor(nu / 2) * (nv + 1) + Math.floor(nv / 2)
  const n = V(0, 0, 0).fromBufferAttribute(g.attributes.normal, k)
  if (outward && n.dot(outward) < 0) g = geometry(pos, null, uv, idx.map((_, q) => idx[q - q % 3 + 2 - q % 3]))
  return g
}

export function ribbon(points, widths, thick, sides) {
  const faces = [[], [], []], idx = [[], [], []]
  const n = points.length
  points.forEach((p, i) => {
    const t = points[Math.min(n - 1, i + 1)].clone().sub(points[Math.max(0, i - 1)]).normalize()
    const w = sides[i].clone().addScaledVector(t, -sides[i].dot(t)).normalize(), o = t.clone().cross(w)
    const c = (a, b) => p.clone().addScaledVector(w, a * widths[i] / 2).addScaledVector(o, b * thick / 2)
    for (const [k, a, b, normal] of [[0, c(-1, 1), c(1, 1), o], [1, c(1, -1), c(-1, -1), o.clone().negate()], [2, c(1, 1), c(1, -1), w], [2, c(-1, -1), c(-1, 1), w.clone().negate()]]) faces[k].push([a, b, normal])
  })
  return faces.map((list, k) => {
    const strips = k === 2 ? 2 : 1, pos = [], nor = [], ids = []
    list.forEach(([a, b, m]) => { pos.push(a.x, a.y, a.z, b.x, b.y, b.z); nor.push(m.x, m.y, m.z, m.x, m.y, m.z) })
    for (let i = 0; i + 1 < n; i++) for (let s = 0; s < strips; s++) {
      const a = (i * strips + s) * 2, d = a + strips * 2
      ids.push(a, a + 1, d + 1, a, d + 1, d)
    }
    const g = geometry(pos, nor, null, ids)
    const e = V(0, 0, 0).fromBufferAttribute(g.attributes.position, ids[1]).sub(V(0, 0, 0).fromBufferAttribute(g.attributes.position, ids[0])).cross(V(0, 0, 0).fromBufferAttribute(g.attributes.position, ids[2]).sub(V(0, 0, 0).fromBufferAttribute(g.attributes.position, ids[0])))
    return e.dot(V(...nor.slice(0, 3))) < 0 ? geometry(pos, nor, null, ids.map((_, q) => ids[q - q % 3 + 2 - q % 3])) : g
  })
}

export function sculpture(s, M, matrix) {
  const turns = 4.6, steps = 400, pts = [], widths = [], sides = []
  let z = 0
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, a = (u * turns - .1) * Math.PI * 2, A = 3.1 * (1 - u) + 1.15 * u
    const swell = Math.sin(a * .37 + .6)
    z += A * .34 * turns * Math.PI * 2 / steps
    pts.push(V(1.45 * Math.sin(a) * (1 - u * .4) + .35 * swell, 0.36 + A * (1 - Math.cos(a)), z + A * Math.sin(a) - 8.2))
    widths.push(1.75 * (1 - u * .42) * (.5 + .5 * Math.min(1, Math.min(u, 1 - u) * 14)))
    sides.push(V(1, .16 * Math.sin(a * .5 + 1), .3 * Math.sin(a * .5)))
  }
  const [gold, purple, edge] = ribbon(pts, widths, .3, sides)
  s.add(M.violetSkin, gold.applyMatrix4(matrix)); s.add(M.sculpture, purple.applyMatrix4(matrix)); s.add(M.mirror, edge.applyMatrix4(matrix))
  s.add(M.granite, chamfer(5.6, .2, 24, .02, 0, .1, 0).applyMatrix4(matrix))
  s.add(M.shadow, box(5.5, .03, 23.9, 0, .012, 0).applyMatrix4(matrix))
  for (let k = 1; k <= 5; k++) {
    const i = Math.round((k - 1 + .1) / turns * steps), p = pts[i]
    const parts = [chamfer(.9, .03, .7, .006, p.x, .215, p.z), ...[-1, 1].flatMap(a => [-1, 1].map(b => rod(.05, .04, p.x + a * .38, .245, p.z + b * .28, 6)))]
    s.add(M.bright, merge(parts).applyMatrix4(matrix))
  }
}

const curve = list => new T.CatmullRomCurve3(list.map(([x, y]) => V(x, y, 0)), false, 'centripetal')
const STEM = curve([[-.2, .18], [5, .16], [9.6, .2], [12.2, .5], [13.35, 2.4], [13.5, 5], [13.05, 8.2], [12.1, 11.2], [11.1, 13]])
const SHEER = curve([[-.2, 2.55], [2.5, 2.6], [5, 3.0], [7, 4.2], [8.5, 6.0], [9.3, 7.7], [9.55, 9.6], [9.65, 11.4], [9.75, 12.4]])
const BREADTH = [[0, 2.75], [.25, 2.7], [.42, 2.35], [.58, 1.6], [.72, 1.05], [.86, .74], [1, .62]]
const breadth = t => { const i = Math.max(1, BREADTH.findIndex(([k]) => k >= t)); const [a, b] = [BREADTH[i - 1], BREADTH[i]], q = (t - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * q * q * (3 - 2 * q) }
const STEM_HALF = .62

function hull(t, v, side, lift = 0) {
  const a = STEM.getPoint(t), b = SHEER.getPoint(t), wide = breadth(t)
  const keel = STEM_HALF + (1.95 - STEM_HALF) * Math.max(0, 1 - t / .42)
  const p = mix(a, b, .06 + v * .94)
  const w = keel + (wide - keel) * Math.pow(v, .62)
  return V(p.x, p.y, side * (w + lift))
}

function ship(s, M, matrix) {
  const add = (m, ...g) => s.add(m, ...g.map(q => q.applyMatrix4(matrix)))
  const strakes = 6, bays = 9
  for (const side of [-1, 1]) {
    const out = V(0, 0, side)
    for (let k = 0; k < strakes; k++) for (let b = 0; b < bays; b++) {
      const t0 = b / bays + .0012, t1 = (b + 1) / bays - .0012, v0 = k / strakes, v1 = (k + 1) / strakes
      add(M.plate, sheet(6, 3, (i, j) => hull(t0 + (t1 - t0) * i, v0 + (v1 - v0) * j, side, .05 - j * .04), { outward: out, tile: 2.2 }))
    }
    add(M.shadow, sheet(40, 8, (i, j) => hull(i, j, side, -.03), { outward: out }))
    add(M.black, sheet(40, 8, (i, j) => hull(i, j, side, -.12), { outward: out.clone().negate() }))
    for (let k = 1; k <= strakes; k++) {
      const pts = Array.from({ length: 46 }, (_, i) => hull(i / 45, k / strakes, side, .045))
      const capping = k === strakes
      for (const g of ribbon(pts, pts.map(() => capping ? .3 : .1), capping ? .14 : .07, pts.map(() => V(-.4, 1, 0)))) add(capping ? M.plate : M.black, g)
    }
    for (let b = 1; b < bays; b++) for (let k = 0; k < strakes; k++) for (let q = 0; q < 4; q++) for (const d of [-.006, .006]) {
      const p = hull(b / bays + d, (k + .18 + q * .21) / strakes, side, .04)
      add(M.bright, new T.SphereGeometry(.022, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(side * Math.PI / 2).translate(p.x, p.y, p.z + side * .002))
    }
    for (const x of [.045, .115, .185, .255]) {
      const pts = Array.from({ length: 12 }, (_, i) => hull(x + i * .0012, i / 11, side, .1))
      for (const g of ribbon(pts, pts.map(() => .3), .12, pts.map(() => V(1, 0, 0)))) add(M.trim, g)
    }
  }
  add(M.black, sheet(30, 2, (i, j) => { const p = hull(i, .9, 1, -.1); return V(p.x, p.y, p.z * (1 - 2 * j)) }, { outward: UP }))
  const stem = Array.from({ length: 41 }, (_, i) => STEM.getPoint(.44 + .56 * i / 40).setZ(0))
  for (let b = 0; b < 5; b++) {
    const part = stem.slice(b * 8, b * 8 + 9)
    const [front, back, edge] = ribbon(part, part.map(() => STEM_HALF * 2 + .34), .5, part.map(() => V(0, 0, 1)))
    add(M.plate, front, back, edge)
    const j = part[0], dir = part[1].clone().sub(j).normalize(), n = V(dir.y, -dir.x, 0)
    if (b) for (const o of [.07, -.07]) for (let k = -4; k <= 4; k++) { const p = j.clone().addScaledVector(dir, o).addScaledVector(n, .252); add(M.bright, new T.SphereGeometry(.02, 6, 3).translate(p.x, p.y, k * .17)) }
    if (b) add(M.black, ...ribbon([j.clone().addScaledVector(dir, -.012), j.clone().addScaledVector(dir, .012)], [1.6, 1.6], .515, [V(0, 0, 1), V(0, 0, 1)]))
  }
  head(add, M)
  sail(add, M)
  shields(add, M)
  add(M.granite, chamfer(17.6, .34, 8.2, .05, 5.6, -.03, 0), chamfer(18.4, .3, 9, .04, 5.6, -.34, 0))
  add(M.black, chamfer(4.6, .2, 2.2, .03, 11.2, .22, 0))
  add(M.precast, box(19, .62, 9.6, 5.6, -.79, 0))
}

const spiral = (r0, r1, turns, from, dir = 1, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = from + dir * turns * Math.PI * 2 * t, r = r0 + (r1 - r0) * t; return [r * Math.cos(a), r * Math.sin(a)] })

function head(add, M) {
  const smooth = pts => new T.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, 0)), true, 'centripetal').getPoints(pts.length * 6).slice(0, -1).map(p => [p.x, p.y])
  const extrude = (pts, depth, bevel = .03) => new T.ExtrudeGeometry(new T.Shape(smooth(pts).map(p => new T.Vector2(...p))), { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -depth / 2 + bevel)
  const collar = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return V(11.15 - t * 1.6 - t * t * .75, 12.72 + Math.sin(t * 1.35) * 2.15, 0) })
  for (const g of ribbon(collar, collar.map((_, i) => 1.86 - i * .05), .34, collar.map(() => V(0, 0, 1)))) add(M.plate, g)
  const neck = [[9.4, 12.2], [11.35, 12.5], [11.0, 13.4], [10.35, 14.3], [9.3, 14.85], [8.55, 15.6], [8.2, 16.7], [7.3, 16.5], [7.35, 15.2], [7.9, 14.2], [8.7, 13.5]]
  add(M.satin, extrude(neck, .9, .05))
  const scale = new T.CylinderGeometry(.24, .24, .03, 12, 1, false, 0, Math.PI).rotateX(Math.PI / 2)
  for (const side of [-1, 1]) for (let r = 0; r < 8; r++) for (let c = 0; c < 7; c++) {
    const t = r / 7, x = 9.65 - t * 1.75 + c * .27 * (1 - t * .3) + (r % 2) * .13, y = 12.75 + t * 2.7 - c * .02
    if (x > 11.05 - t * 2.3 || x < 9.45 - t * 1.7) continue
    add(M.plate, scale.clone().rotateZ(-.9 - t * .3).translate(x, y, side * (.47 + (c % 2) * .012)))
  }
  const crest = [[7.0, 14.9], [6.6, 15.5], [6.35, 16.4], [6.5, 17.4], [7.1, 18.2], [7.9, 18.5], [8.6, 18.2], [8.9, 17.5], [8.75, 16.6], [8.3, 15.9], [7.7, 15.5]]
  add(M.satin, extrude(crest, .8, .05))
  const barrel = (x, y, r, w, turn) => {
    add(M.plate, rodZ(r * 2, w, x, y, 0, 28))
    for (const side of [-1, 1]) {
      const line = spiral(r * .98, r * .16, 1.9, turn, 1, 46).map(([a, b]) => V(x + a, y + b, side * (w / 2 + .03)))
      for (const g of ribbon(line, line.map(() => .1), .05, line.map(() => V(0, 0, 1)))) add(M.bright, g)
      add(M.bronze, rodZ(r * .3, .09, x, y, side * (w / 2 + .02), 18))
    }
  }
  barrel(8.95, 15.75, .42, 1.34, 0); barrel(9.2, 16.55, .5, 1.42, .4); barrel(9.05, 17.4, .42, 1.36, .8); barrel(8.55, 18.15, .46, 1.3, 1.2); barrel(7.75, 18.85, .52, 1.2, 1.7)
  for (const side of [-1, 1]) {
    const snout = [...Array.from({ length: 12 }, (_, i) => [7.2 - i * .11, 16.2 + Math.sin(i / 11 * 1.5) * .35]), ...spiral(.36, .09, 1.2, -1.4, -1, 26).map(([a, b]) => [5.84 + a, 16.92 + b])].map(([x, y]) => V(x, y, side * .3))
    for (const g of ribbon(snout, snout.map(() => .3), .16, snout.map(() => V(0, 0, 1)))) add(M.plate, g)
    for (const [cx, cy, r, from, dir] of [[7.3, 17.55, .5, 0, 1], [7.85, 16.7, .55, 2, -1], [7.0, 15.75, .36, 1, 1], [8.1, 15.75, .3, 3, -1]]) {
      const line = spiral(r, r * .16, 1.7, from, dir, 40).map(([a, b]) => V(cx + a, cy + b, side * .45))
      for (const g of ribbon(line, line.map(() => .11), .07, line.map(() => V(0, 0, 1)))) add(M.bright, g)
    }
    add(M.sculpture, new T.SphereGeometry(.13, 18, 12).translate(7.02, 17.05, side * .44)); add(M.bright, new T.TorusGeometry(.17, .035, 8, 24).translate(7.02, 17.05, side * .43))
  }
}

function sail(add, M) {
  const w = 9.6, h = 7.6, y0 = 3.5, bulge = .85, X = -.6
  const at = (u, v, o) => V(X + o + bulge * Math.sin(Math.PI * v), y0 + h * v, (u - .5) * w * (1 + .05 * (1 - v)))
  const panel = (o, face, mat, turn) => {
    const g = sheet(1, 24, (u, v) => at(u, v, o), { outward: V(face, 0, 0) }), uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) { const u = i < 25 ? 0 : 1; uv.setXY(i, turn ? u : 1 - u, 1 - (i % 25) / 24) }
    add(mat, g)
  }
  panel(.22, 1, M.display, false); panel(-.22, -1, M.display, true)
  for (const k of [0, 1]) add(M.black, sheet(1, 24, (u, v) => at(k, v, (u - .5) * .43).add(V(0, 0, (k - .5) * .02)), { outward: V(0, 0, k ? 1 : -1) }))
  for (const o of [.25, -.25]) for (const k of [0, 1]) { const line = Array.from({ length: 25 }, (_, i) => at(k, i / 24, o)); for (const g of ribbon(line, line.map(() => .14), .05, line.map(() => V(0, 0, 1)))) add(M.black, g) }
  for (const [v, r] of [[0, .3], [1, .28]]) {
    const c = at(.5, v, 0)
    add(M.plate, rodZ(r * 2, w + .7, c.x, c.y, 0, 28))
    for (const side of [-1, 1]) add(M.black, rodZ(r * 2.12, .1, c.x, c.y, side * (w / 2 + .4), 28), rodZ(r, .06, c.x, c.y, side * (w / 2 + .48), 20))
    for (const z of [-3.2, -1.1, 1.1, 3.2]) add(M.black, rodZ(r * 2.08, .07, c.x, c.y, z, 28))
  }
  add(M.plate, rod(.62, 12.2, X - .75, 6.1, 0, 28), rod(.8, .5, X - .75, 11.9, 0, 28), rod(.7, .3, X - .75, 12.3, 0, 28))
  for (const y of [y0 + .3, y0 + h - .1]) add(M.black, box(.9, .22, .5, X - .4, y, 0), rod(.76, .3, X - .75, y, 0, 24))
  add(M.bright, rod(.06, 1.9, X - .75, 13.3, 0, 12))
  const flag = [1, -1].map(k => sheet(12, 2, (u, v) => V(X - .75 - u * 1.7, 14.1 - (v - .5) * .9 * (1 - u) - u * .1, .1 * Math.sin(u * 5) * u + k * .006), { outward: V(0, 0, k) }))
  add(M.pad, ...flag)
  const rope = Array.from({ length: 21 }, (_, i) => { const t = i / 20; return V(X + t * 10.4, 11.2 + t * 2.0 - Math.sin(Math.PI * t) * 1.0, 0) })
  for (const g of ribbon(rope, rope.map(() => .035), .035, rope.map(() => V(0, 0, 1)))) add(M.bright, g)
}

function shields(add, M) {
  for (const side of [-1, 1]) for (const [k, t] of [.075, .16, .245].entries()) {
    const p = hull(t, 1, side, .22), lean = new T.Matrix4().makeRotationX(side * -.14).setPosition(p.x, p.y - .12, p.z)
    const turn = g => (side < 0 ? g.rotateY(Math.PI) : g).applyMatrix4(lean)
    const dish = new T.LatheGeometry([[0, .16], [.35, .15], [.66, .1], [.8, .02], [.84, -.02], [.84, -.07], [0, -.07]].map(q => new T.Vector2(...q)), 44).rotateX(Math.PI / 2)
    add(M.satin, turn(dish))
    add(M.bright, turn(new T.TorusGeometry(.83, .045, 10, 48)), turn(new T.SphereGeometry(.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(0, 0, .14)), turn(new T.TorusGeometry(.27, .02, 8, 32).translate(0, 0, .155)))
    add(M.bright, ...Array.from({ length: 16 }, (_, i) => turn(new T.SphereGeometry(.026, 8, 4).translate(.7 * Math.cos(i * Math.PI / 8), .7 * Math.sin(i * Math.PI / 8), .09))))
    add(M.black, turn(box(.5, .1, .16, 0, .2, -.14)))
    const from = V(p.x + 1.5, p.y + 1.35, p.z - side * .5), to = V(p.x - 1.15, .62, p.z + side * 1.55), blade = mix(from, to, 1.26)
    const shaft = (a, b, d, m) => { const l = a.distanceTo(b), q = new T.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize()); add(m, new T.CylinderGeometry(d / 2, d / 2, l, 14).applyQuaternion(q).translate(...mix(a, b, .5).toArray())) }
    shaft(from, to, .11, M.timber); shaft(from, mix(from, to, .06), .125, M.bright); shaft(mix(from, to, .97), to, .13, M.bright)
    const q = new T.Quaternion().setFromUnitVectors(UP, to.clone().sub(from).normalize())
    add(M.plate, chamfer(.32, from.distanceTo(to) * .26, .045, .01).applyQuaternion(q).translate(...mix(to, blade, .5).setY(Math.max(.34, mix(to, blade, .5).y)).toArray()))
    add(M.black, chamfer(.24, .2, .4, .02, p.x - .28 + k * 0, p.y - .62, p.z + side * .02))
  }
}
export { ship }
