import * as T from 'three'
import { V, mix, UP, Section, face, planeFrame, geometry, facing, chamfer, merge, along } from './kit.mjs'
import { rod, rodZ, localFrame } from './entries.mjs'
import { R, FILM, STRIP, RIDGE, PITCH, onRoof, ridgeZ, ridgeY, roofY } from './survey.mjs'
import { markOutlines } from './mark.mjs'
import { at as bowlAt, outward, advance, lengthOf } from './plan.mjs'

const NORTH_EDGE = [R.tip, R.nw, R.nne, R.ne, R.east]
const SOUTH_EDGE = [R.tip, R.east, R.se, R.sse, R.s, R.sw, R.w]
const flat = pts => pts.map(p => [p.x, p.z])

function crossings(poly, ox, oz, dx, dz) {
  const hits = []
  poly.forEach(([ax, az], i) => {
    const [bx, bz] = poly[(i + 1) % poly.length]
    const ex = bx - ax, ez = bz - az, det = dx * ez - dz * ex
    if (Math.abs(det) < 1e-9) return
    const t = ((ax - ox) * ez - (az - oz) * ex) / det, u = ((ax - ox) * dz - (az - oz) * dx) / det
    if (u >= 0 && u < 1) hits.push(t)
  })
  return hits.sort((a, b) => a - b)
}
const below = (x, z, d) => onRoof(x, z, -d)

const BEACON = {
  lens: merge([new T.CylinderGeometry(.15, .17, .3, 24).translate(0, .22, 0), new T.SphereGeometry(.15, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, .37, 0)]),
  housing: merge([new T.CylinderGeometry(.2, .2, .08, 24).translate(0, .03, 0), new T.CylinderGeometry(.09, .12, .1, 16).translate(0, -.05, 0), ...[0, 1, 2, 3].map(i => chamfer(.018, .34, .018, .003, .178, .24, 0).rotateY(i * Math.PI / 2))]),
  foot: merge([new T.CylinderGeometry(.22, .3, .1, 20).translate(0, .03, 0), ...[0, 1, 2].map(i => chamfer(.02, .5, .26, .004, 0, .3, .12).rotateY(i * Math.PI * 2 / 3))]),
}

const MARK_START = 52.4, MARK_BASELINE = 25.6, RIDGE_LINE = [2.1, 2.7]
function northMembrane(s, M) {
  const west = R.tip.clone().sub(R.east).normalize(), normal = planeFrame(NORTH_EDGE, UP).n, up = normal.clone().cross(west).normalize()
  const lay = ([x, y]) => R.east.clone().addScaledVector(west, MARK_START + x).addScaledVector(up, y - MARK_BASELINE)
  const flush = (material, outer, holes = []) => s.add(material, face(outer.map(lay), UP, { tile: 12, holes: holes.map(h => h.map(lay)) }))
  const depth = p => -p.clone().sub(R.east).dot(up), cut = (a, b, d) => mix(a, b, d / depth(b))
  const [near, far] = RIDGE_LINE, prow = d => cut(R.tip, R.nw, d), gable = d => cut(R.east, R.ne, d)
  s.add(M.roof, face([R.tip, R.east, gable(near), prow(near)], UP, { tile: 12 }))
  s.add(M.coping, face([prow(near), gable(near), gable(far), prow(far)], UP, { tile: 12 }))
  const extent = ({ outer }, k) => [Math.min(...outer.map(p => p[k])), Math.max(...outer.map(p => p[k]))]
  const glyphs = markOutlines({ steps: 10 }).map(g => ({ ...g, x: extent(g, 0), y: extent(g, 1) })), bottom = -6.5, top = 16.5
  const columns = []
  for (const g of glyphs) columns.at(-1)?.at(-1).x[0] === g.x[0] ? columns.at(-1).push(g) : columns.push([g])
  const edges = [glyphs[0].x[0] - 1.5, ...columns.slice(1).map((c, i) => (columns[i][0].x[1] + c[0].x[0]) / 2), glyphs.at(-1).x[1] + 1.5]
  columns.forEach((stack, i) => {
    const [l, r] = [edges[i], edges[i + 1]], sorted = [...stack].sort((a, b) => a.y[0] - b.y[0])
    const levels = [bottom, ...sorted.slice(1).map((g, k) => (sorted[k].y[1] + g.y[0]) / 2), top]
    sorted.forEach((g, k) => {
      flush(M.roof, [[l, levels[k]], [r, levels[k]], [r, levels[k + 1]], [l, levels[k + 1]]], [g.outer])
      flush(M.roofInk, g.outer, g.holes)
      for (const h of g.holes) flush(M.roof, h)
    })
  })
  const panel = [[edges[0], bottom], [edges.at(-1), bottom], [edges.at(-1), top], [edges[0], top]].map(lay)
  s.add(M.roof, face([prow(far), R.nw, R.nne, R.ne, gable(far)], UP, { tile: 12, holes: [panel] }))
}

function decks(M) {
  const s = new Section('Opaque roof')
  northMembrane(s, M)
  s.add(M.deck, face(NORTH_EDGE, UP, { tile: 2.4, offset: -.55, flip: true }))
  const hole = FILM.map(([x, z]) => onRoof(x, z))
  s.add(M.roof, face(SOUTH_EDGE, UP, { tile: 12, holes: [hole] }))
  s.add(M.deck, face(SOUTH_EDGE, UP, { tile: 2.4, holes: [hole], offset: -.55, flip: true }))
  hole.forEach((p, i) => s.beam(M.mullion, p, hole[(i + 1) % hole.length], .5, .5))
  s.beam(M.trim, R.tip.clone().add(V(0, .12, 0)), R.east.clone().add(V(0, .12, 0)), 1.1, .3)
  for (let i = 0; i <= 96; i++) {
    const p = mix(R.tip, R.east, (i + .6) / 97.5).add(V(0, .2, 0))
    s.beam(M.mullion, p, p.clone().add(V(0, 1.15, 0)), .07, .07)
  }
  for (const h of [.65, 1.3]) s.tube(M.mullion, mix(R.tip, R.east, .006).add(V(0, h, 0)), mix(R.tip, R.east, .994).add(V(0, h, 0)), .03)
  const rail = pts => pts.slice(1).forEach((b, i) => {
    const a = pts[i], n = Math.round(a.distanceTo(b) / 8)
    for (let k = 0; k <= n; k++) s.beam(M.mullion, mix(a, b, k / n), mix(a, b, k / n).add(V(0, .7, 0)), .06, .06)
    s.tube(M.mullion, a.clone().add(V(0, .66, 0)), b.clone().add(V(0, .66, 0)), .025)
  })
  const inward = p => { const q = p.clone().multiplyScalar(.965); return onRoof(q.x, q.z, .02) }
  rail([R.nw, R.nne, R.ne].map(inward)); rail([R.sw, R.s, R.sse, R.se].map(inward))
  for (const [x, z] of [[-120, -40], [-60, -95], [40, -80], [-60, 70], [60, 70], [118, -12], [-160, -31]]) {
    const p = onRoof(x, z)
    s.tube(M.mullion, p, p.clone().add(V(0, 5.5, 0)), .1)
    const m = new T.Matrix4().setPosition(p.clone().add(V(0, 5.5, 0)))
    s.place('beacon lens', BEACON.lens, M.beacon, m); s.place('beacon housing', BEACON.housing, M.black, m); s.place('beacon foot', BEACON.foot, M.mullion, new T.Matrix4().setPosition(p))
  }
  for (const [x, z] of [[-62, -24], [54, -14]]) s.block(M.steel, onRoof(x, z, .5), 2.4, 1.1, 1.6)
  ceiling(s, M)
  return s
}

const BAFFLE = (() => {
  const w = 3.02, l = 1.6, sag = .34, t = .05, n = 6, pos = [], nor = [], idx = []
  const drop = u => -sag * (1 - u * u), strip = rows => {
    const base = pos.length / 3
    rows.forEach(([a, b, na, nb]) => { pos.push(...a, ...b); nor.push(...na, ...nb) })
    for (let i = 0; i + 1 < rows.length; i++) { const p = base + i * 2; idx.push(p, p + 2, p + 3, p, p + 3, p + 1) }
  }
  const us = Array.from({ length: n + 1 }, (_, i) => -1 + 2 * i / n)
  strip(us.map(u => { const s = 4 * sag * u / w, h = Math.hypot(s, 1), k = [s / h, -1 / h, 0]; return [[u * w / 2, drop(u), -l / 2], [u * w / 2, drop(u), l / 2], k, k] }))
  strip(us.map(u => [[u * w / 2, drop(u), l / 2], [u * w / 2, drop(u) + t, l / 2], [0, 0, 1], [0, 0, 1]]))
  strip(us.map(u => [[u * w / 2, drop(u) + t, -l / 2], [u * w / 2, drop(u), -l / 2], [0, 0, -1], [0, 0, -1]]))
  return geometry(pos, nor, null, idx)
})()

function ceiling(s, M) {
  const shrink = pts => flat(pts.map(p => V(p.x * .925, 0, p.z * .925))), holds = (poly, x, z) => crossings(poly, x, z, 1, 0).filter(k => k > 0).length % 2 === 1
  const north = shrink(NORTH_EDGE), south = shrink(SOUTH_EDGE), run = V(1, 0, RIDGE.drift).normalize()
  for (const [sign, solid, open] of [[-1, north, null], [1, south, FILM]]) for (let row = 0; row < 62; row++) {
    const d = 3.72 + (row + .5) * 1.76
    for (let i = -48; i < 48; i++) {
      const o = V(-20, 0, ridgeZ(-20)).addScaledVector(STRIP, d * sign).addScaledVector(run, i * 3.2)
      const corners = [-1.6, 1.6].flatMap(a => [-.88, .88].map(b => o.clone().addScaledVector(run, a).addScaledVector(STRIP, b)))
      if (!corners.every(p => holds(solid, p.x, p.z)) || (open && corners.some(p => holds(open, p.x, p.z)))) continue
      const c = onRoof(o.x, o.z), e = o.clone().add(run), q = o.clone().add(STRIP), x = onRoof(e.x, e.z).sub(c).normalize(), y = onRoof(q.x, q.z).sub(c).cross(x).normalize()
      s.place('acoustic ceiling panels', BAFFLE, M.baffle, new T.Matrix4().makeBasis(x, y, x.clone().cross(y)).setPosition(c.addScaledVector(y, -.62)))
    }
  }
}

function cushions(M) {
  const s = new Section('ETFE cushions')
  const across = V(STRIP.z, 0, -STRIP.x)
  const project = FILM.map(([x, z]) => x * across.x + z * across.z)
  const lo = Math.min(...project), hi = Math.max(...project)
  const count = 57, pitch = (hi - lo) / count, seg = 8
  const pos = [], idx = []
  for (let i = 0; i < count; i++) {
    const lines = []
    for (let j = 0; j <= seg; j++) {
      const o = lo + (i + (j / seg) * .965 + .0175) * pitch
      const t = crossings(FILM, across.x * o, across.z * o, STRIP.x, STRIP.z)
      if (t.length > 1) lines.push([o, t[0], t.at(-1), j])
    }
    for (const a of [0]) {
      const o = lo + i * pitch
      const t = crossings(FILM, across.x * o, across.z * o, STRIP.x, STRIP.z)
      if (t.length > 1) {
        const p = k => onRoof(across.x * o + STRIP.x * k, across.z * o + STRIP.z * k, .12)
        s.beam(M.mullion, p(t[0]), p(t.at(-1)), .3, .26)
      }
    }
    const steps = 20, base = pos.length / 3
    for (const [o, t0, t1, j] of lines) for (let k = 0; k <= steps; k++) {
      const t = t0 + (t1 - t0) * k / steps
      const x = across.x * o + STRIP.x * t, z = across.z * o + STRIP.z * t
      const end = Math.min(1, Math.sin(Math.PI * k / steps) * 3)
      pos.push(x, roofY(x, z) + .1 + .62 * Math.sin(Math.PI * j / seg) * end, z)
    }
    for (let a = 0; a + 1 < lines.length; a++) for (let k = 0; k < steps; k++) {
      const p = base + a * (steps + 1) + k, q = p + steps + 1
      idx.push(p, p + 1, q + 1, p, q + 1, q)
    }
  }
  s.add(M.etfe, geometry(pos, null, null, idx))
  return s
}

function steel(M) {
  const s = new Section('Roof steel')
  const north = flat(NORTH_EDGE.map(p => V(p.x * .955, 0, p.z * .955)))
  const south = flat(SOUTH_EDGE.map(p => V(p.x * .955, 0, p.z * .955)))
  const chord = (a, b, w) => s.beam(M.steel, a, b, w, w)
  const ridge = (x, drop, side) => V(x, ridgeY(x) - drop, ridgeZ(x) + side)
  const xs = Array.from({ length: 38 }, (_, i) => -160 + i * 282 / 37)
  const depth = x => Math.min(11, 3.4 + (x + 160) * .11)
  xs.slice(1).forEach((x, i) => {
    const p = xs[i]
    for (const side of [-3.4, 3.4]) {
      chord(ridge(p, 1.9, side), ridge(x, 1.9, side), .62)
      chord(ridge(p, depth(p), side * .75), ridge(x, depth(x), side * .75), .62)
      chord(ridge(p, 1.9, side), ridge(p, depth(p), side * .75), .32)
      chord(ridge(i % 2 ? p : x, 1.9, side), ridge(i % 2 ? x : p, depth(i % 2 ? x : p), side * .75), .36)
    }
    chord(ridge(p, depth(p), -2.55), ridge(p, depth(p), 2.55), .26)
    chord(ridge(p, 1.9, -3.4), ridge(x, 1.9, 3.4), .2)
    if (i > 3) for (const side of [-1.2, 1.2]) s.beam(M.mullion, ridge(p, depth(p) - .5, side), ridge(x, depth(x) - .5, side), 1, .08)
  })
  const queen = (x0, sign, poly) => {
    const z0 = ridgeZ(x0)
    const t = crossings(poly, x0, z0, STRIP.x * sign, STRIP.z * sign).filter(k => k > 6).at(-1)
    if (!t) return
    const n = Math.max(6, Math.round(t / 6.4))
    const at = (k, d, o = 0) => { const q = 3 + (t - 3) * k / n; return below(x0 + STRIP.x * sign * q + o * STRIP.z, z0 + STRIP.z * sign * q - o * STRIP.x, d) }
    const sag = k => 3.1 + 5.2 * Math.min(1, k / n / .3, (1 - k / n) / .3)
    for (let k = 0; k < n; k++) {
      for (const o of [-1.1, 1.1]) {
        chord(at(k, 1.7, o), at(k + 1, 1.7, o), .42)
        chord(at(k, 3.9, o), at(k + 1, 3.9, o), .3)
        chord(at(k + (k % 2), 1.7, o), at(k + 1 - (k % 2), 3.9, o), .17)
      }
      chord(at(k, 1.7, -1.1), at(k + 1, 1.7, 1.1), .14)
      chord(at(k, 3.9, -1.1), at(k, 3.9, 1.1), .16)
      s.tube(M.steel, at(k, sag(k)), at(k + 1, sag(k + 1)), .34)
      if (k) for (const o of [-1.1, 1.1]) s.tube(M.steel, at(k, 3.9, o), at(k, sag(k)), .2)
      if (k % 2 && k < n - 1) s.tube(M.steel, at(k, sag(k)), at(k + 1, 3.9), .15)
    }
  }
  for (const x of [-104, -60, -18, 26, 70, 104]) { queen(x, 1, south); queen(x, -1, north) }
  const joist = (dist, sign, poly) => {
    const dir = V(1, 0, RIDGE.drift).normalize()
    const o = V(-20, 0, ridgeZ(-20)).addScaledVector(STRIP, dist * sign)
    const t = crossings(poly, o.x, o.z, dir.x, dir.z)
    if (t.length < 2) return
    const n = Math.max(2, Math.round((t.at(-1) - t[0]) / 5.2))
    const at = (k, d) => { const q = t[0] + (t.at(-1) - t[0]) * k / n; return below(o.x + dir.x * q, o.z + dir.z * q, d) }
    for (let k = 0; k < n; k++) {
      chord(at(k, .85), at(k + 1, .85), .24)
      chord(at(k, 2.3), at(k + 1, 2.3), .2)
      chord(at(k + (k % 2), .85), at(k + 1 - (k % 2), 2.3), .12)
    }
  }
  for (let d = 9; d < 122; d += 8.8) { joist(d, 1, south); if (d < 98) joist(d, -1, north) }
  const rim = [R.nw, R.nne, R.ne, R.east, R.se, R.sse, R.s, R.sw].map(p => p.clone().multiplyScalar(.955).setY(p.y - 1.6))
  rim.slice(1).forEach((b, i) => {
    const a = rim[i], n = Math.round(a.distanceTo(b) / 5), d = V(0, -3.2, 0)
    for (let k = 0; k < n; k++) {
      const p = mix(a, b, k / n), q = mix(a, b, (k + 1) / n)
      chord(p, q, .45); chord(p.clone().add(d), q.clone().add(d), .45)
      chord(p, p.clone().add(d), .22); chord(k % 2 ? p : p.clone().add(d), k % 2 ? q.clone().add(d) : q, .22)
    }
  })
  for (let d = 26.6; d < 100; d += 17.6) for (const [sign, poly] of [[1, south], [-1, north]]) for (let x = -80; x < 90; x += 7) {
    const o = V(x, 0, ridgeZ(x)).addScaledVector(STRIP, d * sign)
    if (Math.abs(o.z) < 88 && crossings(poly.map(([a, b]) => [a * .88, b * .88]), o.x, o.z, 1, 0).filter(k => k > 0).length % 2) s.block(M.uplight, below(o.x, o.z, 2.55), 4.2, .09, .16)
  }
  lightWalks(s, M)
  rigging(s, M, ridge, depth, xs)
  return s
}

const NODE = merge([chamfer(1.7, 1.15, .05, .01), ...[-.55, -.3, .3, .55].flatMap(x => [-.32, 0, .32].map(y => rodZ(.06, .1, x, y, 0, 6)))])
const ARRAY = (() => {
  const boxes = [], frame = [], grille = []
  let y = 0, z = 0
  for (let i = 0; i < 12; i++) {
    const a = i * i * .0042, h = .36
    const m = new T.Matrix4().makeRotationX(a).setPosition(0, y - h / 2 * Math.cos(a), z - h / 2 * Math.sin(a))
    boxes.push(chamfer(1.24, h - .02, .62, .02).applyMatrix4(m)); grille.push(chamfer(1.12, h - .07, .012, .003, 0, 0, .313).applyMatrix4(m))
    y -= h * Math.cos(a); z -= h * Math.sin(a)
  }
  frame.push(chamfer(1.3, .1, 1.1, .01, 0, .1, -.1), ...[-.5, .5].flatMap(x => [-.5, .3].map(d => rod(.03, 3.4, x, 1.8, d, 8))), chamfer(1.5, .14, 1.3, .01, 0, 3.5, -.1))
  return { boxes: merge(boxes), grille: merge(grille), frame: merge(frame) }
})()

const LAMP_BAY = 2.4
const WALK = (() => {
  const L = LAMP_BAY, bar = (a, b, w) => chord(V(...a), V(...b), w), steel = [], rail = []
  const chord = (a, b, w) => new T.BoxGeometry(1, 1, 1).applyMatrix4(along(a, b, w, w))
  for (const z of [-.75, .75]) {
    for (const y of [0, 1.7]) steel.push(bar([-L / 2, y, z], [L / 2, y, z], .13))
    steel.push(bar([-L / 2, 0, z], [-L / 2, 1.7, z], .1), bar([-L / 2, 0, z], [0, 1.7, z], .07), bar([0, 1.7, z], [L / 2, 0, z], .07))
    for (const y of [.62, 1.12]) rail.push(bar([-L / 2, y, z * .84], [L / 2, y, z * .84], .035))
  }
  for (const y of [0, 1.7]) steel.push(bar([-L / 2, y, -.75], [-L / 2, y, .75], .09))
  steel.push(bar([-L / 2, 1.7, -.75], [L / 2, 1.7, .75], .06), chamfer(L, .05, 1.15, .008, 0, .1, 0))
  for (const y of [-.32, -1.02]) steel.push(bar([-L / 2, y, .98], [L / 2, y, .98], .06))
  for (const x of [-L / 2, 0]) steel.push(bar([x, .05, .8], [x, -1.1, 1], .06))
  return { steel: merge(steel), rail: merge(rail) }
})()
const LUMINAIRE = { body: merge([chamfer(.5, .44, .1, .02), ...[-.16, -.08, 0, .08, .16].map(x => chamfer(.012, .4, .09, .003, x, 0, -.09)), chamfer(.56, .05, .05, .008, 0, 0, -.15)]), lens: merge([chamfer(.42, .36, .014, .004, 0, 0, .055)]) }

function lightWalks(s, M) {
  const D = 44.5, Y = 53
  for (const [from, to] of [[-51, 43], [137, 231]]) {
    const total = lengthOf(from, to, D), n = Math.floor(total / LAMP_BAY)
    for (let i = 0; i < n; i++) {
      const a = advance(from, (i + .5) * total / n, D), out = outward(a).negate(), p = bowlAt(a, D, Y), f = localFrame(p, out).matrix
      s.place('light catwalk truss', WALK.steel, M.steel, f); s.place('light catwalk rail', WALK.rail, M.mullion, f)
      for (const y of [-.34, -.98]) for (const x of [-.9, -.3, .3, .9]) {
        const m = f.clone().multiply(new T.Matrix4().makeRotationX(.62).setPosition(x, y, 1.16))
        s.place('sports luminaire body', LUMINAIRE.body, M.black, m); s.place('sports luminaire lens', LUMINAIRE.lens, M.flood, m)
      }
      if (i % 5 === 2) for (const z of [-.75, .75]) { const q = p.clone().add(V(0, 1.7, 0)).addScaledVector(out, z), top = roofY(q.x, q.z) - 2.3; if (top > q.y) s.tube(M.steel, q, q.clone().setY(top), .13) }
    }
  }
}

const PLAN = [R.w, R.nw, R.nne, R.ne, R.east, R.se, R.sse, R.s, R.sw].map(p => [p.x * .9, p.z * .9])
const indoors = p => crossings(PLAN, p.x, p.z, 1, 0).filter(k => k > 0).length % 2 === 1

function rigging(s, M, ridge, depth, xs) {
  xs.forEach((x, i) => {
    for (const side of [-1, 1]) for (const [p, k] of [[ridge(x, 1.9, side * 3.4), .33], [ridge(x, depth(x), side * .75), .33]]) {
      s.place('truss node plate', NODE, M.steel, new T.Matrix4().setPosition(p.clone().add(V(0, k * (p.y > ridge(x, 4, 0).y ? -1 : 1), side * .16))))
    }
    if (i < 5 || i + 1 >= xs.length) return
    const n = xs[i + 1]
    for (const side of [-1.72, 1.72]) {
      const a = ridge(x, depth(x) - .5, side), b = ridge(n, depth(n) - .5, side)
      for (const h of [.55, 1.08]) s.tube(M.mullion, a.clone().add(V(0, h, 0)), b.clone().add(V(0, h, 0)), .045)
      s.beam(M.mullion, a.clone().add(V(0, .06, 0)), b.clone().add(V(0, .06, 0)), .012, .12)
      for (let k = 0; k < 4; k++) { const p = mix(a, b, k / 4); s.beam(M.mullion, p, p.clone().add(V(0, 1.08, 0)), .045, .045) }
    }
    for (const [o, w, m] of [[.5, .1, M.black], [.62, .06, M.black], [-.5, .14, M.precast]]) s.tube(m, ridge(x, depth(x) - .62, o), ridge(n, depth(n) - .62, o), w)
  })
  for (const [d, w] of [[-13, 1.15], [-57, 1.0], [-88, .85]]) for (let x = -92; x < 96; x += 4) {
    const at = q => below(q, ridgeZ(q) + d, 3.6)
    if (!indoors(at(x - 4)) || !indoors(at(x + 8))) continue
    s.tube(M.steel, at(x), at(x + 4), w); s.tube(M.mullion, at(x), at(x + .06), w + .07)
    if (x % 8 === 0) { const p = at(x + 2); s.tube(M.steel, p, p.clone().add(V(0, -w * .85, 0)), .42); s.tube(M.black, p.clone().add(V(0, -w * .8, 0)), p.clone().add(V(0, -w * .87, 0)), .56); s.tube(M.black, p, p.clone().add(V(0, 1.6, 0)), .025) }
  }
  for (const side of [-1, 1]) for (let k = 0; k < 7; k++) {
    const x = -84 + k * 29, z = ridgeZ(x) + side * 26 + (side > 0 ? 14 : 0), p = below(x, z, 8.6)
    if (!indoors(p)) continue
    const m = new T.Matrix4().makeRotationY(side > 0 ? 0 : Math.PI).setPosition(p)
    s.place('line array cabinets', ARRAY.boxes, M.leaf, m); s.place('line array grilles', ARRAY.grille, M.black, m); s.place('line array rigging', ARRAY.frame, M.black, m)
  }
}

export const buildRoof = M => [decks(M), cushions(M), steel(M)]
