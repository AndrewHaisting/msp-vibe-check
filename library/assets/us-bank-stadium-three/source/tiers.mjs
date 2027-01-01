import * as T from 'three'
import { V, UP, chamfer, merge, slab, face, facing, geometry } from './kit.mjs'
import { localFrame, rod } from './entries.mjs'
import { at, outward, sweep, samples, ring, lengthOf, advance, radiusAt, reach, yaw, rad } from './plan.mjs'
import { guard } from './concourse.mjs'

export const AISLES = {}
const HALF = 1.05, STEP = { rise: .17, tread: .29 }

const extrudeProfile = (loop, w, x = 0, soft = false) => {
  const pos = [], nor = [], idx = [], shape = loop.map(([z, y]) => new T.Vector2(z, y))
  const turn = T.ShapeUtils.isClockWise(shape) ? 1 : -1, N = loop.length, half = i => (loop[i % N][2] ?? w) / 2
  const edge = i => { const [z0, y0] = loop[(i + N) % N], [z1, y1] = loop[(i + 1) % N], l = Math.hypot(z1 - z0, y1 - y0); return [turn * (z1 - z0) / l, turn * -(y1 - y0) / l] }
  const at = (i, k) => {
    const a = edge(i), b = edge(i + (k ? 1 : -1))
    if (!soft || a[0] * b[0] + a[1] * b[1] < .72) return [0, ...a]
    const l = Math.hypot(a[0] + b[0], a[1] + b[1])
    return [0, (a[0] + b[0]) / l, (a[1] + b[1]) / l]
  }
  loop.forEach(([z0, y0], i) => {
    const [z1, y1] = loop[(i + 1) % N], s = pos.length / 3, h0 = half(i), h1 = half(i + 1), n0 = at(i, 0), n1 = at(i, 1)
    pos.push(x - h0, y0, z0, x + h0, y0, z0, x + h1, y1, z1, x - h1, y1, z1); nor.push(...n0, ...n0, ...n1, ...n1)
    turn > 0 ? idx.push(s, s + 2, s + 1, s, s + 3, s + 2) : idx.push(s, s + 1, s + 2, s, s + 2, s + 3)
  })
  const tris = T.ShapeUtils.triangulateShape(shape, [])
  for (const k of [-1, 1]) { const s = pos.length / 3; loop.forEach(([z, y], i) => { pos.push(x + k * half(i), y, z); nor.push(k, 0, 0) }); for (const [a, b, c] of tris) k * turn > 0 ? idx.push(s + a, s + b, s + c) : idx.push(s + a, s + c, s + b) }
  return geometry(pos, nor, null, idx)
}
export const SEAT = merge([
  extrudeProfile([[.2, .4, .43], [.232, .56, .455], [.262, .73, .45], [.288, .85, .4], [.284, .878, .33], [.262, .874, .33], [.248, .84, .4], [.218, .71, .45], [.19, .55, .455], [.165, .42, .43]], .45, 0, true),
  extrudeProfile([[.13, .43, .4], [.1, .52, .43], [.072, .66, .43], [.05, .77, .4], [.03, .8, .33], [.008, .785, .33], [.012, .74, .4], [.034, .58, .43], [.09, .4, .4]], .43, 0, true),
])
export const CHAIR = merge([
  extrudeProfile([[.27, .66], [-.06, .64], [-.06, .61], [.18, .59], [.24, .3], [.41, .3], [.41, .2], [.42, .2], [.42, .42], [.32, .44], [.29, .66]], .035, .255),
])

const RIBBON = { sill: 1.74, head: 2.46, back: .26 }
export function clubWindows(s, M, angles, y0) {
  const { sill, head, back } = RIBBON
  sweep(s, M.concrete, angles, [[0, -.05], [0, sill]], 5)
  sweep(s, M.concrete, angles, [[0, head], [0, y0 + .95]], 5)
  sweep(s, M.trim, angles, [[-.03, sill], [back, sill]], 4)
  sweep(s, M.trim, angles, [[0, head], [back, head]], 4, true)
  sweep(s, M.shadow, angles, [[back, sill], [back, head]], 4)
  const total = lengthOf(angles[0], angles.at(-1), 0), n = Math.round(total / 1.6)
  let last = angles[0]
  for (let i = 0; i <= n; i++) {
    const a = i === n ? angles.at(-1) : advance(angles[0], i * total / n, 0), pier = i % 6 === 0
    s.block(pier ? M.concrete : M.black, at(a, pier ? .12 : .16, (sill + head) / 2), pier ? .5 : .055, head - sill, pier ? .24 : .1, -a * rad)
    if (i) {
      for (const y of [sill + .03, head - .03]) s.beam(M.black, at(last, .16, y), at(a, .16, y), .06, .1)
      s.add(M.glass, facing(at(last, .17, sill), at(a, .17, sill), at(a, .17, head), at(last, .17, head), outward(a).negate()))
      if (i % 6 !== 1 && (i * 5) % 7 < 4) s.block(M.uplight, at((a + last) / 2, .235, head - .12), .9, .035, .03, -a * rad)
    }
    last = a
  }
}


const notchHalf = (a, d) => reach(a, HALF, d)

const mirrored = g => {
  const p = g.attributes.position, n = g.attributes.normal, idx = g.index.array
  for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)) }
  for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]
  return g
}
const stairKit = (drop, turn) => {
  const steps = Math.round(drop / STEP.rise), rise = drop / steps, X = 1.25, run = steps * STEP.tread
  const slope = (y, w, h, z) => { const a = new T.Shape([new T.Vector2(X, y), new T.Vector2(X + run, y - drop), new T.Vector2(X + run, y - drop + h), new T.Vector2(X, y + h)]), g = new T.ExtrudeGeometry(a, { depth: w, bevelEnabled: false }); return g.translate(0, 0, z) }
  const bar = (a, b, r) => { const c = new T.CatmullRomCurve3([a, b]), g = new T.TubeGeometry(c, 1, r, 10, false); return g }
  const rail = (z, h, r) => [bar(V(X, h, z), V(X + run, h - drop, z), r)]
  return Object.fromEntries(Object.entries({
    concrete: [chamfer(2.5, .22, 1.5, .01, 0, -.11, .75), ...Array.from({ length: steps - 1 }, (_, i) => chamfer(STEP.tread + .03, .07, 1.36, .006, X + (i + .5) * STEP.tread, -(i + 1) * rise - .035, .75))],
    galvanised: [...[.03, 1.41].map(z => slope(-.3, .06, .34, z)), ...[-1.1, 1.1].flatMap(x => [chamfer(.14, drop, .14, .008, x, -drop / 2, 1.36)])],
    bright: [...[.06, 1.44].flatMap(z => [...rail(z, .98, .026), ...rail(z, .62, .013), ...rail(z, .3, .013)]), ...[.06, 1.44].flatMap(z => Array.from({ length: 5 }, (_, i) => rod(.034, 1, X + run * i / 4, .49 - drop * i / 4, z, 8))), bar(V(-1.22, .98, 1.44), V(1.22, .98, 1.44), .026), bar(V(-1.22, .98, .04), V(-1.22, .98, 1.44), .026), ...[.3, .62].flatMap(h => [bar(V(-1.22, h, 1.44), V(1.22, h, 1.44), .012), bar(V(-1.22, h, .04), V(-1.22, h, 1.44), .012)]), ...[[-1.22, .06], [-1.22, 1.44], [0, 1.44], [1.22, 1.44]].map(([x, z]) => rod(.034, 1, x, .49, z, 8))],
    nosing: Array.from({ length: steps }, (_, i) => chamfer(.05, .012, 1.34, .002, X + i * STEP.tread + .03, -i * rise + .004, .75)),
  }).map(([k, list]) => [k, turn < 0 ? mirrored(merge(list)) : merge(list)]))
}
const STAIRS = new Map()
function sideStair(s, M, f, drop, turn) {
  const key = drop.toFixed(2) + (turn < 0 ? ' left' : ' right')
  if (!STAIRS.has(key)) STAIRS.set(key, stairKit(drop, turn))
  for (const [part, g] of Object.entries(STAIRS.get(key))) s.place(`seating stair ${key} ${part}`, g, M[part], f.matrix)
}

export const DOORWAYS = []
function straightStair(s, M, g, d, y, low, open) {
  const steps = Math.max(1, Math.round((y - low) / STEP.rise)), rise = (y - low) / steps, foot = d + steps * STEP.tread, end = foot + 1.5
  sweep(s, M.concrete, g, [[d, y], ...Array.from({ length: steps }, (_, i) => [[d + i * STEP.tread, y - (i + 1) * rise], [d + (i + 1) * STEP.tread, y - (i + 1) * rise]]).flat(), [end, low]], 4)
  for (let i = 0; i < steps; i++) sweep(s, M.gasket, g, [[d + i * STEP.tread - .06, y - i * rise + .013], [d + i * STEP.tread - .01, y - i * rise + .013]], 4)
  const head = open ? 2.2 : 2.5
  sweep(s, M.lining, g, [[d, y + 2.3], [foot, low + head], [end, low + head]], 4, true)
  if (open) DOORWAYS.push({ a: g[1], half: g[2] - g[1], d: end, low, head: low + head })
  else stairDoor(s, M, g, end, low)
  for (const k of [0, 2]) {
    const inward = outward(g[k] + (k ? -90 : 90)), wall = [[d, y], [foot, low], [end, low], [end, low + head], [foot, low + head], [d, y + 2.3]].map(([q, h]) => at(g[k], q, h))
    s.add(M.panel, face(wall, inward))
    s.tube(M.bright, at(g[k], d, y + .95).addScaledVector(inward, .07), at(g[k], foot, low + .95).addScaledVector(inward, .07), .045)
  }
  s.block(M.lamp, at(g[1], foot + .4, low + head - .04), 1.5, .04, .14, yaw(g[1]))
}

function stairDoor(s, M, g, end, low) {
  sweep(s, M.panelwall, g, [[end, low], [end, low + 2.5]], 4)
  const door = localFrame(at(g[1], end - .05, low), outward(g[1]).negate())
  s.add(M.black, chamfer(1.86, 2.16, .08, .008, 0, 1.08, 0).applyMatrix4(door.matrix)); s.add(M.exit, chamfer(.34, .16, .05, .006, 0, 2.3, .03).applyMatrix4(door.matrix))
  s.add(M.glass, chamfer(.7, 1.7, .02, .003, -.42, 1.12, .05).applyMatrix4(door.matrix), chamfer(.7, 1.7, .02, .003, .42, 1.12, .05).applyMatrix4(door.matrix))
}

function opening(s, M, { a, row, deep, low, mode, turn = 1, open }, { d0, y0, tread, rise }) {
  const d = d0 + row * tread, end = d + deep * tread, y = y0 + row * rise, h = notchHalf(a, d), g = [a - h, a, a + h]
  const level = mode === 'level', steps = level ? Math.round((y - low) / STEP.rise) : Math.floor((end - d) / STEP.tread), drop = level ? (y - low) / steps : STEP.rise, foot = y - steps * drop, slope = q => y + (q - d) / tread * rise
  const profile = [[d, y], ...Array.from({ length: steps }, (_, i) => [[d + i * STEP.tread, y - (i + 1) * drop], [i + 1 === steps ? end : d + (i + 1) * STEP.tread, y - (i + 1) * drop]]).flat()]
  sweep(s, M.concrete, g, profile, 4)
  const lip = level ? foot - .3 : y - .45
  sweep(s, M.concrete, g, [[d, lip], [end, foot - .3]], 4, true)
  for (let i = 0; i < steps; i++) sweep(s, M.nosing, g, [[d + i * STEP.tread + .005, y - i * drop + .012 - (i ? 0 : .002)], [d + i * STEP.tread + .05, y - i * drop + .012 - (i ? 0 : .002)]], 4)
  for (const k of [-1, 1]) {
    const side = V(Math.cos(a * rad), 0, Math.sin(a * rad)).multiplyScalar(-k), edge = a + h * k
    const loop = [at(edge, d, lip), at(edge, end, foot - .3), at(edge, end, slope(end) + .95), at(edge, d, y + .95)]
    s.add(M.concrete, slab(loop, side, .16, { tile: 4 }))
    s.tube(M.bright, loop[3].clone().add(V(0, .14, 0)), loop[2].clone().add(V(0, .14, 0)), .05)
    for (const t of [0, .5, 1]) { const p = loop[3].clone().lerp(loop[2], t); s.tube(M.bright, p, p.clone().add(V(0, .14, 0)), .04) }
    s.tube(M.bright, at(edge, d + .1, y + .9).addScaledVector(side, .2), at(edge, end, foot + .9).addScaledVector(side, .2), .042)
  }
  if (mode !== 'straight') sweep(s, M.concrete, g, [[end + .005, foot - .32], [end + .005, foot]], 4, true)
  const head = foot + 2.3
  sweep(s, M.concrete, g, [[end - .06, head], [end - .06, slope(end) + .95]], 4)
  sweep(s, M.concrete, g, [[end - .06, slope(end) + .95], [end + .12, slope(end) + .95]], 4)
  sweep(s, M.concrete, g, [[end + .12, head], [end + .12, slope(end) + .95]], 4, true)
  sweep(s, M.concrete, g, [[end - .06, head], [end + .12, head]], 4, true)
  s.tube(M.bright, at(g[0], end, slope(end) + 1.09), at(g[2], end, slope(end) + 1.09), .05)
  if (level) return
  if (mode === 'straight') return straightStair(s, M, g, end, foot, low, open)
  sideStair(s, M, localFrame(at(a, end, foot), outward(a)), foot - low, turn)
}

function backLanding(s, M, aisles, closed, { D, Y, lastTread, under }, { h, d, t = .5 }) {
  const from = aisles[0], to = aisles.at(-1), top = Y + h, g = ring(from, to, d, 2.2), up = top - lastTread, n = Math.ceil(up / .19)
  sweep(s, M.concrete, g, [[D - .02, top - t], [D - .02, top], [d, top]], 5)
  sweep(s, M.concrete, g, [[D - .02, top - t], [d, top - t]], 5, true)
  const gaps = [...closed].sort((p, q) => p - q), edges = [from, ...gaps.flatMap(a => [a - notchHalf(a, D), a + notchHalf(a, D)]), to], solid = edges.flatMap((e, i) => i % 2 ? [] : [ring(e, edges[i + 1], d, 2.2)])
  for (const g of solid) if (top - t > Y - .1) sweep(s, M.concrete, g, [[D - .02, Y - .1], [D - .02, top - t]], 5)
  if (top - t > under) {
    for (const g of solid) sweep(s, M.concrete, g, [[D + .01, top - t + .02], [D + .01, under]], 5)
  }
  aisles.forEach((a, i) => {
    if (i && i < aisles.length - 1 && !closed.has(a)) for (let k = 1; k < n; k++) s.block(M.precast, at(a, D - (n - k) * .28 + .14, lastTread - .3 + (k * up / n + .3) / 2), 1.2, k * up / n + .3, .285, yaw(a))
    if (!i) return
    const gap = q => q === from || q === to || closed.has(q) ? 0 : reach(q, .68, D), p = aisles[i - 1] + gap(aisles[i - 1]), q = a - gap(a), count = Math.max(1, Math.round(lengthOf(p, q, D) / 1.55))
    guard(s, M, at, outward, Array.from({ length: count + 1 }, (_, k) => p + (q - p) * k / count), D + .06, top)
  })
}

export function tier(sections, M, { name, from, to, d0, y0, rows, tread = .915, rise, seat = M.seat, bay = 11.5, aisles, openings = [], landing, back = 0, skirt = 1 }) {
  const [concrete, seats] = sections, D = d0 + rows * tread, Y = y0 + rows * rise, mid = d0 + rows * tread * .5
  const angles = samples(from, to, D, 2.2)
  if (aisles) aisles = [from, ...aisles.filter(a => a > from && a < to).sort((p, q) => p - q), to]
  else { const total = lengthOf(from, to, mid), bays = Math.max(1, Math.round(total / bay)); aisles = Array.from({ length: bays + 1 }, (_, i) => i === bays ? to : advance(from, total * i / bays, mid)) }
  AISLES[name] = aisles
  const nearest = a => aisles.slice(1, -1).reduce((best, q) => Math.abs(q - a) < Math.abs(best - a) ? q : best, Infinity)
  openings = openings.map(v => ({ ...v, a: v.snap === false ? v.a : nearest(v.a) }))
  const cuts = r => openings.filter(v => r >= v.row && r < v.row + v.deep)
  const blocked = (a, r, margin = 0) => cuts(r).some(v => Math.abs(a - v.a) < notchHalf(v.a, d0 + v.row * tread) + margin)
  const spans = r => {
    let start = from
    const out = []
    for (const v of cuts(r).sort((p, q) => p.a - q.a)) { const h = notchHalf(v.a, d0 + v.row * tread); out.push([start, v.a - h]); start = v.a + h }
    return [...out, [start, to]]
  }
  const depth = r => openings.some(v => r >= v.row + v.deep && r < v.row + v.deep + 4) ? rise + .02 : Math.max(.55, rise + .14)
  for (let r = 0; r < rows; r++) for (const [a, b] of spans(r)) {
    const d = d0 + r * tread, y = y0 + r * rise, g = samples(a, b, D, 2.2)
    sweep(concrete, M.concrete, g, [[d, y], [d + tread, y], [d + tread, y + rise]], 5)
    const thin = depth(r), before = r ? depth(r - 1) : thin
    if (Math.abs(before - thin) > .01) { const step = [[d, y - Math.min(thin, before) + .03], [d, y - Math.max(thin, before)]]; sweep(concrete, M.concrete, g, step, 5); sweep(concrete, M.concrete, g, step, 5, true) }
    sweep(concrete, M.concrete, g, [[d, y - thin], [d + tread, y + rise - thin]], 5, true)
  }
  for (const v of openings) opening(concrete, M, v, { d0, y0, tread, rise })
  if (landing) backLanding(concrete, M, aisles, new Set(openings.filter(v => v.row + v.deep >= rows).map(v => v.a)), { D, Y, lastTread: Y - rise, under: Y - depth(rows - 1) - .02 }, landing)
  else {
    sweep(concrete, M.concrete, angles, [[D - .02, Y - .6], [D + .08, Y - .6], [D + .08, Y + back]], 5, true)
    if (back) sweep(concrete, M.concrete, angles, [[D - .1, Y], [D - .1, Y + back], [D + .08, Y + back]], 5)
  }
  sweep(concrete, M.concrete, angles, [[d0, d0 ? y0 - skirt : -.05], [d0, y0 + .95]], 5)
  if (d0) sweep(concrete, M.concrete, angles, [[d0, y0 - skirt], [d0 + 1.2, y0 - .42]], 5, true)
  sweep(concrete, M.concrete, angles, [[d0 + .15, y0 + .95], [d0 + .15, y0]], 5)
  sweep(concrete, M.concrete, angles, [[d0, y0 + .95], [d0 + .15, y0 + .95]], 5)
  for (const [i, a] of angles.entries()) if (i) { const p = at(angles[i - 1], d0 + .08, y0 + 1.2), q = at(a, d0 + .08, y0 + 1.2); concrete.tube(M.bright, p, q, .05); if (i % 2) concrete.beam(M.bright, q.clone().add(V(0, -.25, 0)), q, .04) }
  for (let i = 0; i + 1 < aisles.length; i++) for (let r = 0; r < rows; r++) {
    const d = d0 + (r + .52) * tread, y = y0 + r * rise, l = lengthOf(aisles[i], aisles[i + 1], d), n = Math.floor((l - 1.25) / .483)
    for (let k = 0; k < n; k++) {
      const a = advance(aisles[i], (l - (n - 1) * .483) / 2 + k * .483, d), p = at(a, d, y)
      if (blocked(a, r, reach(a, 1.25, d))) continue
      const m = new T.Matrix4().makeRotationY(-a * rad + Math.PI).setPosition(p)
      seats.place(`seats ${name} ${Math.floor(i / 4)}`, SEAT, seat, m); seats.place(`seat standards ${name} ${Math.floor(i / 4)}`, CHAIR, M.standard, m)
    }
  }
  const flight = (a, r) => {
    concrete.block(M.precast, at(a, d0 + (r + .75) * tread, y0 + r * rise + rise / 4), 1.05, rise / 2, tread / 2, yaw(a))
    concrete.block(M.nosing, at(a, d0 + (r + .5) * tread + .04, y0 + (r + .5) * rise + .004), 1.05, .012, .06, yaw(a))
    concrete.block(M.nosing, at(a, d0 + r * tread + .04, y0 + r * rise + .012), 1.05, .02, .06, yaw(a))
  }
  aisles.forEach((a, i) => {
    if (!i || i === aisles.length - 1) return
    for (let r = 0; r + 1 < rows; r++) {
      const v = cuts(r).find(q => Math.abs(q.a - a) < 1e-6)
      if (!v) { flight(a, r); continue }
      const off = reach(a, HALF + .72, d0 + r * tread)
      flight(a - off, r); flight(a + off, r)
    }
    for (let r = 2; r + 3 < rows; r += 4) {
      if ([0, 1, 2].some(k => blocked(a, r + k))) continue
      const p = at(a, d0 + r * tread, y0 + r * rise + .95), q = at(a, d0 + (r + 2) * tread, y0 + (r + 2) * rise + .95)
      concrete.tube(M.bright, p, q, .045)
      for (const e of [p, q]) concrete.tube(M.bright, e, e.clone().add(V(0, -.95, 0)), .04)
    }
  })
  for (const a of [from, to]) {
    const foot = d0 ? y0 - skirt - .05 : -.05
    const pts = [at(a, d0, foot), at(a, d0, y0 + 1), at(a, D, Y + 1), at(a, D, Y - 1.2)]
    const t = V(Math.cos(a * rad), 0, Math.sin(a * rad)).multiplyScalar(.15)
    concrete.add(M.concrete, ...[1, -1].map(k => face(pts.map(p => p.clone().addScaledVector(t, k)), t.clone().multiplyScalar(k), { tile: 5 })))
    concrete.add(M.concrete, facing(pts[0].clone().add(t), pts[0].clone().sub(t), pts[3].clone().sub(t), pts[3].clone().add(t), V(0, -1, 0), 5))
    concrete.add(M.concrete, facing(pts[1].clone().add(t), pts[1].clone().sub(t), pts[2].clone().sub(t), pts[2].clone().add(t), UP, 5))
  }
}
