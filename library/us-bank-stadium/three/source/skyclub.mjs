import * as T from 'three'
import { V, UP, box, chamfer, facing, geometry, merge } from './kit.mjs'
import { localFrame, rod } from './entries.mjs'
import { letters } from './letters.mjs'
import { venueScreen } from './wayfinding.mjs'
import { wallPrint } from './lounge.mjs'
import { PLANT, splitBand } from './boxes.mjs'
import { CHAIRS, GLASSWARE, TAPS, TERMINAL, cooler, counterRun, edgeFrame, pack, placeKit } from './upperclub.mjs'
import { GUARD, LEATHER, TOPS } from './amberclub.mjs'
import { advance, angleOf, at, lengthOf, NORTH, outward, ring, sweep, yaw } from './plan.mjs'

const BASE = 11.75, F = BASE + .014, CEIL = 15.55, FRONT = 35.1, BACK = 43.4, HEAD = 14.75, CARPET = 39.7, WAVE = 15
const BARS = [{ x: -26, half: 6.8, shows: [2, 0, 3] }, { x: 0, half: 5.6, shows: [1, 5], food: true }, { x: 26, half: 6.8, shows: [4, 2, 6] }]
const spot = (x, d, y = F) => at(angleOf(x, d), d, y)
const inward = x => outward(angleOf(x, BACK)).negate()
const backFrame = (x, d = BACK) => localFrame(spot(x, d), inward(x))
const hash = n => { const t = Math.sin(n * 91.7 + 13.1) * 43758.5; return t - Math.floor(t) }

const BURST = (() => {
  const n = 84, spikes = [], tips = [], turn = new T.Quaternion()
  for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), q = i * 2.39996, out = V(r * Math.cos(q), y, r * Math.sin(q)); turn.setFromUnitVectors(UP, out); spikes.push(new T.CylinderGeometry(.0025, .0025, .3, 3, 1, true).translate(0, .17, 0).applyQuaternion(turn)); tips.push(new T.OctahedronGeometry(.013).translate(0, .325, 0).applyQuaternion(turn)) }
  return pack({ bright: [...spikes, new T.SphereGeometry(.05, 12, 8)], black: [rod(.008, .9, 0, .77, 0, 5)], lightRibbon: tips.map(g => { const m = g.attributes.position.count; g.setIndex(Array.from({ length: m }, (_, k) => k)); return g }) })
})()

function glassFront(s, M) {
  const g = ring(...NORTH, BACK, 2.4), panes = splitBand(...NORTH, FRONT, 2.45), sill = BASE + .02
  sweep(s, M.concrete, g, [[FRONT - .15, HEAD], [FRONT - .15, CEIL + .1]], 5); sweep(s, M.concrete, g, [[FRONT - .15, HEAD], [FRONT + .15, HEAD]], 5, true)
  sweep(s, M.lining, g, [[FRONT + .15, HEAD], [FRONT + .15, CEIL]], 5, true); sweep(s, M.lining, g, [[32.6, CEIL + .08], [FRONT - .15, CEIL + .08]], 5, true)
  panes.forEach((q, i) => {
    if (i % 5 === 0) s.block(M.concrete, at(q, FRONT, (BASE + HEAD) / 2), .6, HEAD - BASE, .5, yaw(q)); else s.block(M.black, at(q, FRONT, (BASE + HEAD) / 2), .06, HEAD - BASE, .12, yaw(q))
    if (!i) return
    const p = panes[i - 1]
    s.beam(M.black, at(p, FRONT, HEAD - .04), at(q, FRONT, HEAD - .04), .1, .08)
    if (i % 5 !== 3) s.add(M.glass, facing(at(p, FRONT, sill), at(q, FRONT, sill), at(q, FRONT, HEAD), at(p, FRONT, HEAD), outward((p + q) / 2).negate()))
  })
}

function shell(s, M) {
  const g = ring(...NORTH, BACK, 2.4), stops = [NORTH[0], ...BARS.flatMap(({ x, half }) => [x - half, x + half].map(v => angleOf(v, BACK))), NORTH[1]]
  sweep(s, M.plaid, g, [[FRONT + .2, F], [CARPET, F]], 3.8); sweep(s, M.creamFloor, g, [[CARPET, F], [BACK, F]], 3); sweep(s, M.black, g, [[CARPET - .02, F + .003], [CARPET + .02, F + .003]], 1)
  sweep(s, M.clubCeiling, g, [[FRONT + .15, CEIL], [BACK, CEIL]], 4, true)
  for (let i = 0; i < stops.length; i += 2) { const q = ring(stops[i], stops[i + 1], BACK, 2.4); sweep(s, M.umberWall, q, [[BACK, BASE], [BACK, CEIL]], 2); sweep(s, M.black, q, [[BACK - .015, BASE], [BACK - .015, BASE + .16]], 2) }
  for (const [a, k] of [[NORTH[0], 1], [NORTH[1], -1]]) {
    const n = outward(a + 90 * k), p = d => at(a, d, 0).addScaledVector(n, .03), wall = [FRONT, BACK].map(p)
    s.add(M.umberWall, facing(wall[0].clone().setY(BASE), wall[1].clone().setY(BASE), wall[1].clone().setY(CEIL), wall[0].clone().setY(CEIL), n, 2))
    const f = localFrame(p(40.4).addScaledVector(n, .01).setY(F), n), g2 = localFrame(p(37.2).addScaledVector(n, .01).setY(F), n)
    clubDoor(s, M, f); wallPrint(s, M, g2.matrix, k > 0 ? 0 : 5, 0, 1.75, .01, 1.8)
  }
}

function clubDoor(s, M, f) {
  s.add(M.walnutGrain, chamfer(1.8, 2.2, .05, .006, 0, 1.1, .01).applyMatrix4(f.matrix)); s.add(M.black, merge([chamfer(.02, 2.2, .06, .002, 0, 1.1, .02), ...[-1, 1].map(k => chamfer(.09, 2.3, .12, .008, k * .95, 1.15, .02)), chamfer(2, .09, .12, .008, 0, 2.27, .02)]).applyMatrix4(f.matrix))
  s.add(M.bright, merge([-1, 1].map(k => rod(.03, .4, k * .1, 1.05, .09, 10))).applyMatrix4(f.matrix)); s.add(M.exit, letters('EXIT', { size: .13, depth: .01, align: .5, weight: .2 }).translate(0, 2.42, .02).applyMatrix4(f.matrix))
}

function clubBar(s, M, { x, half, shows, food }) {
  const f = backFrame(x, BACK + .06), put = (m, ...g) => s.add(M[m], ...g.map(q => q.applyMatrix4(f.matrix))), top = 2.86, deep = 3.1, rise = CEIL - F
  put('creamWall', facing(V(-half - .1, 0, .02), V(half + .1, 0, .02), V(half + .1, top, .02), V(-half - .1, top, .02), V(0, 0, 1)))
  for (const k of [-1, 1]) put('creamWall', chamfer(.3, rise, 1.9, .02, k * half, rise / 2, .95))
  put('creamWall', chamfer(half * 2 + .7, rise - top, deep, .02, 0, (rise + top) / 2, deep / 2)); put('lamp', ...Array.from({ length: 8 }, (_, i) => rod(.09, .012, (i % 4 - 1.5) * half * .46, top - .006, i < 4 ? 1.1 : 2.5, 12)))
  const w = shows.length * 2.1; put('mosaic', facing(V(-w / 2, .95, .035), V(w / 2, .95, .035), V(w / 2, top, .035), V(-w / 2, top, .035), V(0, 0, 1), .8))
  shows.forEach((show, i) => venueScreen(s, M, f.matrix, 'wide', show, (i - (shows.length - 1) / 2) * 2.1, 1.98, .05, .95))
  put('black', chamfer(half * 2 - .5, .9, .6, .01, 0, .45, .33)); put('bright', chamfer(half * 2 - .46, .04, .66, .006, 0, .92, .35))
  const bays = Math.round((half * 2 - 1.4) / 1.3); put('chiller', ...Array.from({ length: bays }, (_, i) => cooler((i - (bays - 1) / 2) * 1.3, .642, 1)))
  for (const k of [-1, 1]) placeKit(s, M, 'club bottles', GLASSWARE, f.matrix.clone().multiply(new T.Matrix4().makeTranslation(k * half * .72, .94, .4)))
  const flat = (u, v) => { const p = f.at(u, 0, v); return [p.x, p.z] }, loop = [flat(-half + .15, 1.9), flat(-half + .8, 2.75), flat(half - .8, 2.75), flat(half - .15, 1.9)], centre = flat(0, .4)
  counterRun(s, M, loop, false, centre, 'terrazzo', .7, 'quartzTop', { floor: F, glowTop: 'slit', glowFoot: 'slit' })
  const { f: g, length } = edgeFrame(loop[1], loop[2], centre, F), local = (u, y, v, turn = 0) => g.matrix.clone().multiply(new T.Matrix4().makeRotationY(turn).setPosition(u, y, v))
  if (food) { const n = Math.floor((length - .4) / 1.5); for (let k = 0; k < n; k++) placeKit(s, M, 'club food guard', GUARD, local((k - (n - 1) / 2) * 1.5, 1.1, -.12)) }
  else {
    for (const k of [-1, 1]) { placeKit(s, M, 'club taps', TAPS, local(k * length * .26, 1.1, -.34, Math.PI)); s.place('club terminal', TERMINAL, M.black, local(k * length * .08, 1.1, -.38, Math.PI)) }
    const n = Math.floor((length - .4) / .86); for (let k = 0; k < n; k++) placeKit(s, M, 'club tall chair', CHAIRS.tall, local((k - (n - 1) / 2) * .86, 0, .5))
  }
  for (const [u, v, y, size] of [[-half * .86, 3.75, 2.78, 1], [-half * .72, 4.05, 2.55, .74], [-half * .1, 3.7, 2.72, .9], [half * .06, 4, 2.95, .7], [half * .7, 3.8, 2.6, .8], [half * .84, 3.65, 2.86, 1]]) placeKit(s, M, 'club burst pendant', BURST, f.matrix.clone().multiply(new T.Matrix4().makeScale(size, size, size).setPosition(u, y, v)))
}

function wallBays(s, M) {
  for (const x of [-12.3, 12.3]) {
    const f = backFrame(x, BACK - .01), put = (m, ...g) => s.add(M[m], ...g.map(q => q.applyMatrix4(f.matrix)))
    put('seaGlass', facing(V(-2.3, 1.02, .03), V(2.3, 1.02, .03), V(2.3, 2.75, .03), V(-2.3, 2.75, .03), V(0, 0, 1))); put('black', ...[1, 2.77].map(y => chamfer(4.7, .07, .1, .006, 0, y, .03)), ...[-2.33, -.77, .77, 2.33].map(u => chamfer(.05, 1.8, .08, .004, u, 1.88, .03)))
    for (const k of [-1, 1]) { wallPrint(s, M, f.matrix, k > 0 ? 3 : 7, k * 3.9, 1.75, .01, 1.3) }
    for (const u of [-1.5, 0, 1.5]) placeKit(s, M, 'club tall chair', CHAIRS.tall, f.matrix.clone().multiply(new T.Matrix4().makeTranslation(u, 0, .85)))
    put('quartzTop', chamfer(4.6, .045, .44, .006, 0, 1.06, .24)); put('black', ...[-2, 0, 2].map(u => chamfer(.05, 1.02, .34, .005, u, .52, .2)))
  }
  for (const k of [-1, 1]) {
    clubDoor(s, M, backFrame(k * 35.6, BACK - .01))
    const show = backFrame(k * 41.6, BACK - .01); venueScreen(s, M, show.matrix, 'wide', k > 0 ? 0 : 6, 0, 1.98, .02, 2.3)
    for (let i = 0; i < 5; i++) placeKit(s, M, 'club leather bench', LEATHER, backFrame(k * (46.4 + i * 1.2), BACK - .38).matrix.clone().multiply(new T.Matrix4().makeRotationY(Math.PI)))
    for (let i = 0; i < 2; i++) placeKit(s, M, 'club square low table', TOPS.low, backFrame(k * (47.4 + i * 2.6), BACK - 1.35).matrix)
    placeKit(s, M, 'suite plant', PLANT, backFrame(k * 37.6, BACK - .4).matrix)
  }
}

function ribbonPath(corners, closed, radius = .6) {
  const n = corners.length, points = [], put = p => { if (!points.length || points.at(-1).distanceTo(p) > .02) points.push(p) }
  corners.forEach((c, i) => {
    if (!closed && (!i || i === n - 1)) return put(c.clone())
    const p = corners[(i + n - 1) % n], q = corners[(i + 1) % n], from = c.clone().addScaledVector(p.clone().sub(c).normalize(), Math.min(radius, c.distanceTo(p) * .45)), to = c.clone().addScaledVector(q.clone().sub(c).normalize(), Math.min(radius, c.distanceTo(q) * .45))
    const bend = new T.QuadraticBezierCurve3(from, c, to); for (let k = 0; k <= 6; k++) put(bend.getPoint(k / 6))
  })
  if (closed) points.push(points[0].clone())
  return points
}

function lightRibbon(s, M, corners, closed = false) {
  const points = ribbonPath(corners.map(([x, d, y = 0]) => spot(x, d, F + 3.06 + y)), closed), n = points.length, W = .15, H = .11
  const sides = points.map((p, i) => { const a = closed && !i ? points[n - 2] : points[Math.max(0, i - 1)], b = closed && i === n - 1 ? points[1] : points[Math.min(n - 1, i + 1)], run = b.clone().sub(a); return V(run.z, 0, -run.x).normalize() })
  const strip = (material, left, right, normal) => { const pos = [], nor = [], idx = []; points.forEach((p, i) => { const l = left(p, sides[i]), r = right(p, sides[i]), m = normal(sides[i]); pos.push(l.x, l.y, l.z, r.x, r.y, r.z); nor.push(m.x, m.y, m.z, m.x, m.y, m.z); if (i) { const e = i * 2; idx.push(e - 2, e - 1, e, e - 1, e + 1, e) } }); const [a, b, c] = idx.slice(0, 3).map(k => V(...pos.slice(k * 3, k * 3 + 3))); if (b.sub(a).cross(c.sub(a)).dot(V(...nor.slice(0, 3))) < 0) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; s.add(material, geometry(pos, nor, null, idx)) }
  const off = (k, y) => (p, m) => p.clone().addScaledVector(m, k * W).add(V(0, y, 0))
  strip(M.lightRibbon, off(-1, 0), off(1, 0), () => V(0, -1, 0)); strip(M.black, off(-1, H), off(1, H), () => UP.clone())
  for (const k of [-1, 1]) strip(M.black, off(k * 1.06, -.015), off(k * 1.06, H), m => m.clone().multiplyScalar(k))
  let run = 0; points.slice(1).forEach((p, i) => { run += p.distanceTo(points[i]); if (run > 2.2) { run = 0; s.tube(M.black, p.clone().add(V(0, H, 0)), p.clone().setY(CEIL), .008) } })
}

function overhead(s, M) {
  for (const k of [-1, 1]) {
    lightRibbon(s, M, [[k * 17.5, 36.4], [k * 25.5, 36.3, .06], [k * 26.6, 38.6], [k * 18.6, 38.9, .06]], true)
    lightRibbon(s, M, [[k * 28, 39.2], [k * 31.2, 36.6, .1], [k * 32.8, 37.9, -.04], [k * 37.8, 36.2, .1], [k * 39.6, 38.8], [k * 44.6, 37.1, .12], [k * 46.4, 38.9], [k * 51.6, 36.8]])
    lightRibbon(s, M, [[k * 34.4, 40.3], [k * 39, 39.6, .08], [k * 41.2, 41.2], [k * 46.8, 40.2, .1], [k * 48.6, 41.4], [k * 52.4, 40.6]])
    lightRibbon(s, M, [[k * 41.6, 36.2, .05], [k * 48.4, 35.9], [k * 49.2, 37.6, .1], [k * 43, 38.2]], true)
  }
  waveBaffles(s, M, angleOf(-WAVE, 39), angleOf(WAVE, 39), FRONT + .6, BACK - 3.3)
  for (const x of [-WAVE - .1, WAVE + .1]) s.beam(M.creamWall, spot(x, FRONT + .2, CEIL - .3), spot(x, BACK - .1, CEIL - .3), .2, .6)
  for (const [d, size, x0, x1] of [[37.2, .4, 15.8, 53], [39.4, .3, 15.8, 53]]) for (const k of [-1, 1]) { const a = ring(angleOf(x0, d), angleOf(x1, d), d, 3); a.slice(1).forEach((q, i) => s.tube(M.clubDuct, at(k * a[i], d, CEIL - .24), at(k * q, d, CEIL - .24), size)) }
  for (let x = 17; x < 54; x += 3.1) for (const k of [-1, 1]) { s.beam(M.clubJoist, spot(k * x, FRONT + .2, CEIL - .07), spot(k * x, BACK - .05, CEIL - .07), .12, .14); if (Math.abs(x - 26) > 7.4 && x < 35) s.add(M.lamp, rod(.1, .012, 0, 0, 0, 12).translate(...spot(k * x + 1, 41.2, CEIL - .012).toArray())) }
}

function waveBaffles(s, M, a, b, d0, d1) {
  const rows = Math.round((d1 - d0) / .5)
  for (let k = 0; k <= rows; k++) {
    const d = d0 + (d1 - d0) * k / rows, total = lengthOf(a, b, d), n = Math.round(total / .62), low = i => CEIL - .42 - .2 * Math.sin(i * .62 / 1.05 + k * .62) - .1 * Math.sin(i * .62 / 2.9 - k * .35), pos = [], nor = [], idx = []
    for (let i = 0; i <= n; i++) {
      const q = advance(a, total * i / n, d), toField = outward(q).negate(), y = low(i)
      for (const [depth, side] of [[d - .015, 1], [d + .015, -1]]) { const p = at(q, depth, 0); pos.push(p.x, y, p.z, p.x, CEIL - .02, p.z); nor.push(toField.x * side, 0, toField.z * side, toField.x * side, 0, toField.z * side) }
      for (const depth of [d - .015, d + .015]) { const p = at(q, depth, 0); pos.push(p.x, y, p.z); nor.push(0, -1, 0) }
      if (i) { const c = i * 6, p = c - 6; idx.push(p, c, c + 1, p, c + 1, p + 1, p + 2, c + 3, c + 2, p + 2, p + 3, c + 3, p + 5, c + 5, c + 4, p + 5, c + 4, p + 4) }
    }
    s.add(M.stripe, geometry(pos, nor, null, idx))
  }
}

function furniture(s, M) {
  for (let i = 0; i < 38; i++) for (const [row, d] of [[0, 36.75], [1, 38.95]]) {
    const x = -50.6 + i * 2.74 + row * 1.1
    if (Math.abs(x) > 51.5 || (row && (Math.abs(x) < 7.2 || Math.abs(Math.abs(x) - 26) < 8))) continue
    const kind = (i * 3 + row * 2) % 5 < 2 ? 'low' : 'tall', p = spot(x, d), turn = hash(i * 7 + row) * .7, r = kind === 'low' ? .78 : .7
    placeKit(s, M, `club square ${kind} table`, TOPS[kind], new T.Matrix4().makeRotationY(turn).setPosition(p))
    for (let k = 0; k < 4; k++) { const q = turn + k * Math.PI / 2 + (hash(x * 3 + d + k) - .5) * .2; placeKit(s, M, `club ${kind} chair`, CHAIRS[kind], new T.Matrix4().makeRotationY(q).setPosition(p.x + r * Math.sin(q), F, p.z + r * Math.cos(q))) }
  }
}

export function skyClub(s, M) {
  glassFront(s, M); shell(s, M); BARS.forEach(bar => clubBar(s, M, bar)); wallBays(s, M); overhead(s, M); furniture(s, M)
}
