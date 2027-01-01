import * as T from 'three'
import { V, UP, box, chamfer, cushion, facing, face, merge, mix, slab } from './kit.mjs'
import { localFrame, rod, rodX, rodZ } from './entries.mjs'
import { letters } from './letters.mjs'
import { venueScreen } from './wayfinding.mjs'
import { guardLine } from './concourse.mjs'
import { wallPrint } from './lounge.mjs'
import { SOFA, OTTOMAN, PLANT } from './boxes.mjs'
import { at, outward, ring, sweep, angleOf, reach } from './plan.mjs'

export const UPPER_CLUB = { floor: 22.68, slab: 22.42, ceiling: 26.45, deck: 27.39, west: -32, east: 33, front: 46, passages: [8.2, 21.3], well: [-29.8, -20, -89.59, -86.43] }
export const AMBER_CLUB = { floor: 22.68, slab: 22.42, ceiling: 26.45, deck: 27.39, west: -34, east: 38.4, front: 46, passages: [8.2, 21.3], well: [26.2, 32.3, 84.28, 89.07], outer: [[-34, 98.9], [-7, 99.9], [8, 99.9], [38.4, 96.8]] }
const { floor: F, slab: SLAB, ceiling: CEIL, deck: DECK, west: WEST, east: EAST, front: FRONT } = UPPER_CLUB
const LEAN = .9, MOUTH = 1.05, PASSAGE_HEAD = F + 2.3
const northEdge = x => -101.04 + .092 * x
const COLUMNS = [-34, -20.6, -7, 6.9, 20.4, 34]
const BAR = { x: 7, z: -92.3, loop: [[1, -95.1], [7, -95.8], [13, -95.2], [13, -89.4], [7, -88.9], [1, -89.6]] }
const EAST_BAR = [[26.6, -94.6], [24.1, -93.3], [23.6, -90.7], [24.1, -88.1], [26.6, -86.9]]
const KITCHEN = [[26.6, -94.6], [EAST, -94.6], [EAST, -86.9], [26.6, -86.9]]
const RESTROOMS = [[WEST, -98.3], [-19.6, -98.3], [-19.6, -89.72], [WEST, -89.72]]
const VESTIBULE = [[-16.5, northEdge(-16.5) + .1], [-13.6, -86.3], [-20, -86.36]]

export const pack = kit => Object.fromEntries(Object.entries(kit).map(([k, list]) => [k, merge(list)]))
const flat = (points, y) => points.map(([x, z]) => V(x, y, z))
const hash = n => { const t = Math.sin(n * 91.7 + 13.1) * 43758.5; return t - Math.floor(t) }
const clubAngles = () => [angleOf(WEST, FRONT), angleOf(EAST, FRONT)]
export const southEdge = x => { const line = AMBER_CLUB.outer, i = Math.min(line.length - 2, Math.max(0, line.findLastIndex(([u]) => u <= x))), [[a, p], [b, q]] = [line[i], line[i + 1]]; return p + (q - p) * (x - a) / (b - a) }
export const underUpperClub = ({ x, z }) => Math.abs(z) > 80 && (z < 0 ? x > WEST && x < EAST && z > northEdge(x) : x > AMBER_CLUB.west && x < AMBER_CLUB.east && z < southEdge(x))
export const clubSpan = (d, south = false) => { const club = south ? AMBER_CLUB : UPPER_CLUB; return [club.west, club.east].map(x => angleOf(x, d, south)).sort((a, b) => a - b) }
const passageAngles = south => UPPER_CLUB.passages.flatMap(x => [-1, 1].map(k => angleOf(k * x, 36, south))).sort((a, b) => a - b).map(a => ({ a, half: reach(a, MOUTH, 38.62) }))

const CHAIR = (seat, legs) => pack({
  black: [cushion(.47, .07, .46, 0, seat, 0, .22), cushion(.45, .36, .05, 0, seat + .33, .22, .22)],
  leaf: [...[-1, 1].flatMap(x => [rod(.026, seat, x * .21, seat / 2, -.19, 8), rod(.026, seat + .3, x * .22, (seat + .3) / 2, .21, 8), rodZ(.024, .4, x * .22, seat - .04, .01, 8)]), ...(legs ? [rodX(.022, .42, 0, .3, -.19, 8), rodX(.022, .44, 0, .3, .21, 8)] : [])],
})
export const CHAIRS = { low: CHAIR(.46, false), tall: CHAIR(.76, true) }
const TABLES = Object.fromEntries([['low', .74, 1.05], ['tall', 1.06, .84]].map(([k, h, d]) => [k, pack({ tabletop: [rod(d, .035, 0, h, 0, 36)], black: [rod(d + .012, .02, 0, h - .012, 0, 36)], bright: [rod(.075, h - .04, 0, h / 2, 0, 14), new T.CylinderGeometry(.06, .27, .035, 28).translate(0, .03, 0)] })]))
export const PENDANT = pack({ black: [rod(.012, 1, 0, .65, 0, 6), rod(.15, .3, 0, 0, 0, 18)], bright: [rod(.153, .035, 0, -.1, 0, 18)], lamp: [rod(.12, .012, 0, -.151, 0, 18)] })
const LEAF = pack({
  black: [chamfer(.07, 2.36, .05, .005, .035, 1.18, 0), chamfer(.07, 2.36, .05, .005, .905, 1.18, 0), chamfer(.8, .09, .05, .005, .47, 2.315, 0), chamfer(.8, .22, .05, .005, .47, .12, 0)],
  clear: [facing(V(.07, .23, 0), V(.87, .23, 0), V(.87, 2.27, 0), V(.07, 2.27, 0), V(0, 0, 1))],
  bright: [-1, 1].flatMap(k => [rod(.028, 1.1, .82, 1.15, k * .075, 10), ...[.7, 1.6].map(y => rodZ(.018, .06, .82, y, k * .048, 8))]),
})
export const TAPS = pack({
  bright: [chamfer(1.5, .1, .1, .02, 0, .36, 0), ...[-.45, .45].map(x => rod(.07, .32, x, .17, 0, 12)), ...Array.from({ length: 8 }, (_, i) => rodZ(.022, .1, (i - 3.5) * .17, .34, .09, 8)), chamfer(1.5, .012, .34, .003, 0, .008, .1)],
  black: Array.from({ length: 8 }, (_, i) => chamfer(.036, .17, .036, .006, (i - 3.5) * .17, .49, .04)),
})
export const GLASSWARE = pack(Object.fromEntries([['green', 0], ['ochre', 1], ['clear', 2]].map(([m, k]) => [m, Array.from({ length: 5 }, (_, i) => { const x = (i * 3 + k - 7) * .1, h = .19 + ((i * 5 + k * 3) % 4) * .026; return merge([rod(.074, h, x, h / 2, 0, 10), rod(.027, .09, x, h + .045, 0, 8)]) })])))

export const placeKit = (s, M, name, kit, matrix) => { for (const [part, g] of Object.entries(kit)) s.place(`${name} ${part}`, g, M[part], matrix) }
export const upright = (s, material, a, b, y0, y1, toward, tile = 1) => s.add(material, facing(V(a[0], y0, a[1]), V(b[0], y0, b[1]), V(b[0], y1, b[1]), V(a[0], y1, a[1]), V(toward[0] - (a[0] + b[0]) / 2, 0, toward[1] - (a[1] + b[1]) / 2), tile))
const centreOf = loop => loop.reduce((q, [x, z]) => [q[0] + x / loop.length, q[1] + z / loop.length], [0, 0])
const awayFrom = (c, a, b) => [(a[0] + b[0]) - c[0], (a[1] + b[1]) - c[1]]
export const edgeFrame = (a, b, c, floor = F) => { const n = V(b[1] - a[1], 0, a[0] - b[0]).normalize(), mid = V((a[0] + b[0]) / 2, floor, (a[1] + b[1]) / 2); if (n.dot(V(mid.x - c[0], 0, mid.z - c[1])) < 0) n.negate(); return { f: localFrame(mid, n), length: Math.hypot(b[0] - a[0], b[1] - a[1]) } }

function shell(s, M) {
  const arc = ring(...clubAngles(), FRONT, 2.4), loop = (y, lean = 0) => [...arc.map(a => at(a, FRONT, y)), V(EAST, y, northEdge(EAST) - lean), V(WEST, y, northEdge(WEST) - lean)]
  const [x0, x1, z0, z1] = UPPER_CLUB.well, well = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
  const rug = [[-13.1, -87.6], [-1.4, -87.6], [-1.4, northEdge(-1.4) + .5], [-15.7, northEdge(-15.7) + .5]]
  s.add(M.rubber, face(loop(F), UP, { tile: 2, holes: [flat(well, F), flat(rug, F)] })); s.add(M.patchwork, face(flat(rug, F), UP, { tile: 3.2 }))
  s.add(M.concrete, face(loop(SLAB), UP, { tile: 6, holes: [flat(well, SLAB)], flip: true }))
  well.forEach((a, i) => { const b = well[(i + 1) % 4]; upright(s, M.lining, a, b, SLAB, F, centreOf(well)) })
  s.add(M.clubCeiling, face(loop(CEIL, LEAN), UP, { tile: 4, flip: true })); s.add(M.lining, face(loop(DECK, LEAN), UP, { tile: 6 }))
  const corners = [[WEST, northEdge(WEST)], [EAST, northEdge(EAST)]]
  s.add(M.trim, facing(...[SLAB - .02, F + .1].flatMap((y, i) => { const p = corners.map(([x, z]) => V(x, y, z - .01)); return i ? p.reverse() : p }), V(0, 0, -1)))
  for (const [x, k] of [[WEST, 1], [EAST, -1]]) {
    const near = at(angleOf(x, FRONT), FRONT, 0), a = [x, near.z], b = [x, northEdge(x)], top = [x, northEdge(x) - LEAN]
    upright(s, M.clubWall, a, top, F, CEIL, [x + k, 0].map((v, i) => i ? (a[1] + top[1]) / 2 : v), 2.4)
    s.add(M.panelwall, facing(V(x - k * .02, SLAB, a[1]), V(x - k * .02, SLAB, b[1]), V(x - k * .02, DECK, top[1]), V(x - k * .02, DECK, a[1]), V(-k, 0, 0), 6))
    exitDoor(s, M, localFrame(V(x + k * .01, F, k > 0 ? -100.6 : -96.6), V(k, 0, 0)))
  }
}

export function exitDoor(s, M, f) {
  s.add(M.walnutGrain, chamfer(1.8, 2.2, .05, .006, 0, 1.1, .01).applyMatrix4(f.matrix))
  s.add(M.black, merge([chamfer(.02, 2.2, .06, .002, 0, 1.1, .02), ...[-1, 1].map(k => chamfer(.09, 2.3, .12, .008, k * .95, 1.15, .02)), chamfer(2, .09, .12, .008, 0, 2.27, .02)]).applyMatrix4(f.matrix))
  s.add(M.bright, merge([-1, 1].map(k => rod(.03, .4, k * .1, 1.05, .09, 10))).applyMatrix4(f.matrix)); s.add(M.exit, letters('EXIT', { size: .13, depth: .01, align: .5, weight: .2 }).translate(0, 2.42, .02).applyMatrix4(f.matrix))
}

function windowWall(s, M) {
  const n = Math.round((EAST - WEST) / 2.1), foot = i => { const x = WEST + (EAST - WEST) * i / n; return V(x, F, northEdge(x)) }, rise = CEIL - F, up = (p, h) => V(p.x, p.y + h, p.z - LEAN * h / rise)
  for (let i = 0; i <= n; i++) {
    const p = foot(i)
    s.beam(M.door, up(p, .1), up(p, rise), .07, .16, V(0, 0, 1))
    if (!i) continue
    const q = foot(i - 1)
    for (const h of [.1, 1.05, 2.75, rise - .04]) s.beam(M.door, up(q, h), up(p, h), h > .1 && h < 3 ? .05 : .09, .12)
    s.add(M.clear, facing(up(q, .1), up(p, .1), up(p, rise), up(q, rise), V(0, 0, 1)))
  }
  s.add(M.panelwall, facing(up(foot(0), rise - .02), up(foot(n), rise - .02), V(EAST, DECK, northEdge(EAST) - LEAN), V(WEST, DECK, northEdge(WEST) - LEAN), V(0, 0, -1), 6))
  s.beam(M.black, foot(0).add(V(0, .05, .06)), foot(n).add(V(0, .05, .06)), .22, .1)
}

export function seatPassages(s, M, { south = false, floor = 'rubber', wall = 'clubWall', jamb = 'taupeWall', signs }) {
  const doors = passageAngles(south), [lo, hi] = clubSpan(FRONT, south), cuts = [lo, ...doors.flatMap(({ a, half }) => [a - half, a + half]), hi]
  for (let i = 0; i < cuts.length; i += 2) {
    const g = ring(cuts[i], cuts[i + 1], FRONT, 2.4)
    sweep(s, M[wall], g, [[FRONT, CEIL], [FRONT, F]], 2.4); sweep(s, M.black, g, [[FRONT + .015, F + .16], [FRONT + .015, F]], 2)
  }
  doors.forEach(({ a, half }, i) => {
    const mouth = [a - half, a, a + half], deep = 42.2
    sweep(s, M[floor], mouth, [[deep, F], [FRONT, F]], 2); sweep(s, M.lining, mouth, [[deep, PASSAGE_HEAD], [FRONT, PASSAGE_HEAD]], 4, true)
    sweep(s, M.lining, mouth, [[deep, SLAB], [FRONT, SLAB]], 4, true)
    sweep(s, M[wall], mouth, [[FRONT, CEIL], [FRONT, PASSAGE_HEAD]], 2.4)
    for (const [edge, k] of [[a - half, 1], [a + half, -1]]) { const inward = outward(edge + 90 * k); s.add(M[jamb], facing(at(edge, deep, F), at(edge, FRONT, F), at(edge, FRONT, PASSAGE_HEAD), at(edge, deep, PASSAGE_HEAD), inward)); s.beam(M.walnut, at(edge, deep, F + .08).addScaledVector(inward, .012), at(edge, FRONT, F + .08).addScaledVector(inward, .012), .02, .16) }
    s.block(M.lamp, at(a, 44, PASSAGE_HEAD - .02), 1.2, .03, .12, -a * Math.PI / 180)
    const f = localFrame(at(a, FRONT, F), outward(a)), w = at(a - half, FRONT, 0).distanceTo(at(a + half, FRONT, 0)) / 2
    s.add(M.black, merge([...[-1, 1].map(k => chamfer(.1, 2.36, .16, .008, k * (w + .03), 1.18, .02)), chamfer(w * 2 + .16, .1, .16, .008, 0, 2.35, .02), chamfer(1.9, .36, .07, .008, 0, 2.68, .05)]).applyMatrix4(f.matrix))
    s.add(M.decal, letters(signs[i], { size: .17, depth: .006, align: .5, weight: .2 }).translate(0, 2.595, .087).applyMatrix4(f.matrix)); s.add(M.exit, letters('EXIT', { size: .11, depth: .008, align: .5, weight: .2 }).translate(0, 2.98, .02).applyMatrix4(f.matrix))
  })
}

function frontWall(s, M) {
  seatPassages(s, M, { signs: Array(4).fill('CLUB SEATS') })
  for (const [x, count, shows] of [[-14.2, 2, [0, 3]], [0, 3, [6, 1, 0]], [14.2, 2, [1, 4]]]) {
    const a = angleOf(x, FRONT), f = localFrame(at(a, FRONT, F), outward(a)), w = count * 4.02
    s.add(M.black, chamfer(w + .3, 2.62, .16, .02, 0, 1.92, .12).applyMatrix4(f.matrix)); s.add(M.lamp, box(w, .02, .04, 0, .57, .1).applyMatrix4(f.matrix))
    shows.forEach((show, i) => venueScreen(s, M, f.matrix, 'wide', show, (i - (count - 1) / 2) * 4.02, 1.92, .16, 2.5))
  }
}

export function glassPartition(s, M, a, b, doors) {
  const { f, length } = edgeFrame(a, b, [a[0] - 5, a[1] - 3]), top = 2.95, half = length / 2, lift = CEIL - F, W = .96, put = (m, ...g) => s.add(M[m], ...g.map(q => q.applyMatrix4(f.matrix)))
  const stops = [-half, ...doors.flatMap(d => [d.x - W, d.x + W]), half]
  for (let i = 0; i < stops.length; i += 2) {
    const [p, q] = [stops[i], stops[i + 1]], n = Math.max(1, Math.round((q - p) / 1.5))
    for (let k = 0; k <= n; k++) put('black', chamfer(.07, top, .12, .006, p + (q - p) * k / n, top / 2, 0))
    put('clear', facing(V(p, .1, 0), V(q, .1, 0), V(q, top, 0), V(p, top, 0), V(0, 0, 1))); put('black', chamfer(q - p, .1, .12, .006, (p + q) / 2, .05, 0))
  }
  put('black', chamfer(length, .1, .14, .008, 0, top, 0)); for (const d of doors) put('black', chamfer(W * 2, .08, .12, .006, d.x, 2.42, 0))
  for (const d of doors) put('clear', facing(V(d.x - W, 2.46, 0), V(d.x + W, 2.46, 0), V(d.x + W, top, 0), V(d.x - W, top, 0), V(0, 0, 1)))
  for (const k of [1, -1]) put('clubWall', facing(V(-half, top, k * .06), V(half, top, k * .06), V(half, lift, k * .06), V(-half, lift, k * .06), V(0, 0, k), 2.4))
  for (const d of doors) for (const [hinge, turn] of [[-W, 0], [W, Math.PI]]) placeKit(s, M, 'club glass leaf', LEAF, f.matrix.clone().multiply(new T.Matrix4().makeTranslation(d.x + hinge, 0, 0)).multiply(new T.Matrix4().makeRotationY(turn + (d.open ? (turn ? -1 : 1) * d.open : 0))))
  return { f, put }
}

function arrival(s, M) {
  const [north, corner, west] = VESTIBULE, entry = glassPartition(s, M, north, corner, [{ x: 4.6 }, { x: 2.2, open: 1.45 }])
  glassPartition(s, M, corner, west, [{ x: -.55, open: -1.45 }])
  const sign = letters('UPPER CLUB', { size: .34, depth: .04, align: .5, weight: .2 })
  entry.put('bright', sign.clone().translate(1, 3.12, -.02).rotateY(entry.f.n.x < 0 ? Math.PI : 0))
  const [x0, x1, z0, z1] = UPPER_CLUB.well, step = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n))
  guardLine(s, M, [...step(V(x1, F, z1 + .06), V(x0 - .06, F, z1 + .06), 7), ...step(V(x0 - .06, F, z1 + .06), V(x0 - .06, F, z0 + .02), 2).slice(1)])
  const c = centreOf(RESTROOMS)
  RESTROOMS.forEach((a, i) => { const b = RESTROOMS[(i + 1) % 4]; if (i === 3) return; upright(s, i === 1 ? M.taupeWall : M.clubWall, a, b, F, CEIL, awayFrom(c, a, b), i === 1 ? 1 : 2.4); const { f, length } = edgeFrame(a, b, c); s.add(M.black, box(length, .14, .02, 0, .07, .01).applyMatrix4(f.matrix)) })
  for (const [z, name] of [[-96.4, 'WOMEN'], [-92.6, 'MEN']]) { const f = localFrame(V(-19.59, F, z), V(1, 0, 0)); s.add(M.walnutGrain, chamfer(1, 2.15, .05, .006, 0, 1.08, .02).applyMatrix4(f.matrix)); s.add(M.black, merge([...[-1, 1].map(k => chamfer(.08, 2.25, .1, .008, k * .54, 1.12, .02)), chamfer(1.16, .08, .1, .008, 0, 2.2, .02)]).applyMatrix4(f.matrix)); s.add(M.bright, chamfer(.3, .1, .02, .003, .3, 1.1, .055).applyMatrix4(f.matrix), letters(name, { size: .17, depth: .02, align: .5, weight: .2 }).translate(0, 2.38, .01).applyMatrix4(f.matrix)) }
  for (const [x, i] of [[-29, 2], [-25, 5], [-21.4, 0]]) wallPrint(s, M, localFrame(V(x, F, -98.31), V(0, 0, -1)).matrix, i, 0, 1.62, .01, 1.3)
  wallPrint(s, M, localFrame(V(-19.59, F, -94.5), V(1, 0, 0)).matrix, 6, 0, 1.62, .01, 1)
}

export function counterRun(s, M, loop, closed, centre, front, depth = .78, surface = 'gasket', { floor = F, glowTop = 'lamp', glowFoot = 'lamp' } = {}) {
  const inset = loop.map(([x, z], i) => { const n = loop.length, prev = closed || i ? loop[(i + n - 1) % n] : loop[i], next = closed || i < n - 1 ? loop[(i + 1) % n] : loop[i], normals = [[prev, loop[i]], [loop[i], next]].filter(([p, q]) => p !== q).map(([p, q]) => { const v = V(q[1] - p[1], 0, p[0] - q[0]).normalize(); return v.dot(V((p[0] + q[0]) / 2 - centre[0], 0, (p[1] + q[1]) / 2 - centre[1])) < 0 ? v.negate() : v }), m = normals.reduce((a, b) => a.clone().add(b)).normalize(), k = depth / m.dot(normals[0]); return [x - m.x * k, z - m.z * k] })
  const spread = (points, o) => points.map(([x, z]) => { const v = V(x - centre[0], 0, z - centre[1]), l = v.length(); return [centre[0] + v.x * (1 + o / l), centre[1] + v.z * (1 + o / l)] })
  const lip = spread(loop, .14), top = floor + 1.1
  for (let i = 0; i < loop.length - (closed ? 0 : 1); i++) {
    const j = (i + 1) % loop.length, a = loop[i], b = loop[j], { f, length: L } = edgeFrame(a, b, centre, floor), put = (m, ...g) => s.add(M[m], ...g.map(q => q.applyMatrix4(f.matrix)))
    s.add(M[front], facing(V(a[0], floor + .13, a[1]), V(b[0], floor + .13, b[1]), V(b[0], top - .06, b[1]), V(a[0], top - .06, a[1]), f.n, 2.1)); upright(s, M.black, inset[i], inset[j], floor, top - .06, centre)
    put('black', box(L - .08, .13, .02, 0, .065, -.06)); put(glowFoot, box(L - .06, .02, .02, 0, .125, .012)); put(glowTop, box(L - .06, .022, .03, 0, 1.025, .03))
    s.add(M[surface], slab([lip[i], lip[j], inset[j], inset[i]].map(([x, z]) => V(x, top, z)), UP, .07, {})); s.beam(M.bright, V(lip[i][0], top - .035, lip[i][1]), V(lip[j][0], top - .035, lip[j][1]), .02, .076)
  }
  return inset
}

function slatCanopy(s, M) {
  const y0 = F + 2.3, y1 = CEIL - .06, base = [.95, .62], rim = [6.9, 3.95], rows = 17, c = V(BAR.x, 0, BAR.z)
  const level = t => ({ y: y0 + (y1 - y0) * t ** .82, w: base[0] + (rim[0] - base[0]) * t, d: base[1] + (rim[1] - base[1]) * t })
  const strip = (p, q, seed, pitch) => {
    const L = p.distanceTo(q), n = Math.max(1, Math.round(L / 2.1))
    for (let k = 0; k < n; k++) { const lo = (k + .5 * hash(seed + k) * (k ? 1 : 0)) / n, hi = Math.min(1, (k + 1 + .5 * hash(seed + k + 1) * (k + 1 < n ? 1 : 0)) / n), glow = hash(seed * 3 + k * 7) > .9; s.beam(glow ? M.slit : M.paleSlat, mix(p, q, lo + .012 / L), mix(p, q, hi - .03 / L), glow ? .035 : .05, glow ? .05 : .085, pitch) }
  }
  for (let r = 0; r <= rows; r++) { const { y, w, d } = level(r / rows), P = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, z]) => V(c.x + x, y, c.z + z)); P.forEach((p, i) => strip(p, P[(i + 1) % 4], r * 13 + i * 131, UP)) }
  for (let i = 0; i < 4; i++) for (let r = 0; r < rows; r++) { const p = [level(r / rows), level((r + 1) / rows)].map(({ y, w, d }) => V(c.x + (i % 3 ? w : -w), y + .05, c.z + (i < 2 ? -d : d))); s.beam(M.paleSlat, p[0], p[1], .06, .09) }
  for (let y = F + 1.12, r = 0; y < y0; y += .125, r++) { const [w, d] = base, P = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, z]) => V(c.x + x, y, c.z + z)); P.forEach((p, i) => strip(p, P[(i + 1) % 4], 900 + r * 17 + i * 53, UP)) }
  s.add(M.black, box(base[0] * 2 - .16, CEIL - F, base[1] * 2 - .16, c.x, (CEIL + F) / 2, c.z))
}

function islandBar(s, M) {
  counterRun(s, M, BAR.loop, true, [BAR.x, BAR.z], 'plankGrain')
  const c = V(BAR.x, F, BAR.z), put = (m, ...g) => s.add(M[m], ...g.map(q => q.translate(c.x, c.y, c.z)))
  for (const k of [-1, 1]) {
    put('black', chamfer(2.9, .92, 1.1, .01, k * 2.55, .46, 0)); put('bright', chamfer(2.96, .04, 1.16, .006, k * 2.55, .94, 0))
    for (const y of [1.28, 1.62]) { put('counter', chamfer(2.7, .025, .5, .004, k * 2.55, y, 0)); put('uplight', box(2.6, .012, .02, k * 2.55, y - .02, 0)); for (const x of [-.67, .67]) for (const z of [-.13, .13]) placeKit(s, M, 'club bottles', GLASSWARE, new T.Matrix4().makeRotationY(z < 0 ? Math.PI : 0).setPosition(c.x + k * 2.55 + x, F + y + .013, c.z + z)) }
    put('bright', ...[-1.3, 1.3].map(x => rod(.03, .72, k * 2.55 + x, 1.3, 0, 8))); put('chiller', ...[-1, 1].flatMap(e => [-.7, .7].map(x => cooler(k * 2.55 + x, .56, e))))
  }
  for (const [x, z, turn] of [[4.2, -89.95, 0], [9.8, -89.85, 0], [4.2, -94.6, Math.PI], [9.8, -94.75, Math.PI]]) { placeKit(s, M, 'club taps', TAPS, new T.Matrix4().makeRotationY(turn + Math.PI).setPosition(x, F + 1.1, z)); for (const e of [-1.3, 1.3]) s.place('club terminal', TERMINAL, M.black, new T.Matrix4().makeRotationY(turn + Math.PI).setPosition(x + e, F + 1.1, z)) }
  for (const [x, z, turn] of [[-3.9, 2.1, 0], [0, 2.1, 0], [3.9, 2.1, 0], [-3.9, -2.1, Math.PI], [0, -2.1, Math.PI], [3.9, -2.1, Math.PI]]) { const m = new T.Matrix4().makeRotationY(turn).setPosition(c.x + x, F + 2.42, c.z + z); venueScreen(s, M, m, 'wide', Math.abs(Math.round(x + z)) % 8, 0, 0, 0, .8); s.tube(M.black, V(c.x + x, F + 2.6, c.z + z), V(c.x + x, CEIL - .3, c.z + z), .04) }
  slatCanopy(s, M)
}
export const cooler = (x, z, dir) => { const g = facing(V(x - .55, .1, z), V(x + .55, .1, z), V(x + .55, .88, z), V(x - .55, .88, z), V(0, 0, dir)), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (g.attributes.position.getX(i) - x + .55) / 1.1, g.attributes.position.getY(i) > .5 ? .3 : 1); return g }
export const TERMINAL = merge([chamfer(.34, .26, .03, .006, 0, .3, 0), rod(.05, .2, 0, .1, .02, 10), chamfer(.2, .02, .2, .004, 0, .012, .02)])

function eastBar(s, M) {
  const c = [28.5, -90.7]
  KITCHEN.forEach((a, i) => { if (i === 1) return; const b = KITCHEN[(i + 1) % 4]; upright(s, M.clubWall, a, b, F, CEIL, awayFrom(centreOf(KITCHEN), a, b), 2.4) })
  counterRun(s, M, EAST_BAR, false, c, 'oak', .7)
  const f = localFrame(V(26.59, F, -90.75), V(-1, 0, 0)), put = (m, ...g) => s.add(M[m], ...g.map(q => q.applyMatrix4(f.matrix)))
  put('mosaic', facing(V(-3.6, .95, .01), V(3.6, .95, .01), V(3.6, 2.9, .01), V(-3.6, 2.9, .01), V(0, 0, 1), .8)); put('black', chamfer(6.8, .92, .55, .01, 0, .46, .3)); put('bright', chamfer(6.86, .04, .6, .006, 0, .94, .3)); put('uplight', box(6.6, .02, .03, 0, 2.93, .05))
  put('chiller', ...[-2.6, -1.3, 1.3, 2.6].map(x => cooler(x, .582, 1)))
  for (const y of [1.36, 1.72]) { put('counter', ...[-1, 1].map(k => chamfer(1.7, .025, .24, .004, k * 2.55, y, .14))); for (const k of [-1, 1]) placeKit(s, M, 'club bottles', GLASSWARE, f.matrix.clone().multiply(new T.Matrix4().makeTranslation(k * 2.55, y + .013, .15))) }
  venueScreen(s, M, f.matrix, 'wide', 2, -.83, 1.9, .02, 1); venueScreen(s, M, f.matrix, 'wide', 3, .83, 1.9, .02, 1)
  const run = EAST_BAR.slice(1, 4); run.slice(1).forEach((b, i) => { const { f: g } = edgeFrame(run[i], b, c); placeKit(s, M, 'club taps', TAPS, g.matrix.clone().multiply(new T.Matrix4().makeRotationY(Math.PI).setPosition(0, 1.1, -.35))) })
  for (const [z, name] of [[-94.61, -1], [-86.89, 1]]) { const g = localFrame(V(30.6, F, z), V(0, 0, name)); wallPrint(s, M, g.matrix, name > 0 ? 3 : 7, 0, 1.62, .01, 1.5) }
}

function furniture(s, M) {
  const inBar = (x, z, pad) => x > 1 - pad && x < 13 + pad && z > -95.8 - pad && z < -88.9 + pad
  const free = (x, z, r) => !inBar(x, z, r + 1.35) && z > northEdge(x) + r + .35 && z < -87.4 - r && COLUMNS.every(q => Math.hypot(x - q, z + 98) > r + .75)
  const set = (kind, x, z, turn) => { placeKit(s, M, `club ${kind} table`, TABLES[kind], new T.Matrix4().makeRotationY(turn).setPosition(x, F, z)); const r = kind === 'low' ? .84 : .72; for (let k = 0; k < 4; k++) { const q = turn + k * Math.PI / 2 + (hash(x * 3 + z + k) - .5) * .22; placeKit(s, M, `club ${kind} chair`, CHAIRS[kind], new T.Matrix4().makeRotationY(q).setPosition(x + r * Math.sin(q), F, z + r * Math.cos(q))) } }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const x = -11.6 + i * 2.95 + (j % 2) * .5, z = -89.1 - j * 2.55; if (free(x, z, 1.1) && x > -13.4 - (z + 86) * -.18 + 1.2) set((i + j) % 3 ? 'low' : 'tall', x, z, .4 + hash(i * 7 + j) * .6) }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const x = 16.4 + i * 2.7, z = -89.1 - j * 2.6; if (free(x, z, 1.05) && (x < 20.9 || z < -95.6)) set((i + j) % 2 ? 'tall' : 'low', x, z, .3 + hash(i * 5 + j * 3) * .7) }
  const stools = (a, b, c, gap) => { const { f, length } = edgeFrame(a, b, c), n = Math.floor((length - .5) / gap); for (let k = 0; k < n; k++) placeKit(s, M, 'club tall chair', CHAIRS.tall, f.matrix.clone().multiply(new T.Matrix4().makeTranslation((k - (n - 1) / 2) * gap, 0, .52))) }
  BAR.loop.forEach((a, i) => stools(a, BAR.loop[(i + 1) % 6], [BAR.x, BAR.z], .92)); EAST_BAR.slice(1, 3).forEach((a, i) => stools(a, EAST_BAR[i + 2], [28.5, -90.7], .92))
  const lounge = (x, z, turn) => { const m = new T.Matrix4().makeRotationY(turn).setPosition(x, F, z), ahead = new T.Matrix4().makeRotationY(turn).multiply(new T.Matrix4().makeTranslation(-1.2, 0, 0)).elements; placeKit(s, M, 'suite sofa', SOFA, m); placeKit(s, M, 'suite ottoman', OTTOMAN, new T.Matrix4().setPosition(x + ahead[12], F, z + ahead[14])) }
  lounge(30.6, -84.9, Math.PI); lounge(-27.4, -84.3, Math.PI)
  for (const [x, z] of [[-12.6, -101.2], [23.2, -98.1], [32.3, -87.5], [-31.3, -83.6]]) placeKit(s, M, 'suite plant', PLANT, new T.Matrix4().setPosition(x, F, z))
}

function overhead(s, M) {
  const overBar = (x, z) => Math.abs(x - BAR.x) < 7.3 && Math.abs(z - BAR.z) < 4.4
  for (const [z0, h] of [[-87.1, .42], [-97.6, .46]]) for (let x = WEST + 1; x < EAST - 1; x += 3.02) { const z = z0 + (z0 < -90 ? .06 * x : Math.abs(x) * .012); if (x > -20 || z0 > -90) { s.block(M.clubDuct, V(x + 1.5, CEIL - .06 - h / 2, z), 2.96, h, .8); s.block(M.clubDuct, V(x + 3.01, CEIL - .06 - h / 2, z), .04, h + .05, .85) } }
  for (const x of [-11.4, -5, 16.6, 22.5]) { s.block(M.clubDuct, V(x, CEIL - .2, -92.3), .5, .28, 9); for (const z of [-90, -94.5]) s.block(M.galvanised, V(x, CEIL - .35, z), .42, .03, .42) }
  for (let x = -12.5; x < 26; x += 3.2) for (const z of [-86, -89.6, -92.2, -94.8, -98.9]) if (!overBar(x, z) && z > northEdge(x) + .8 && !(x > 23 && z > -96 && z < -86.5)) placeKit(s, M, 'club pendant', PENDANT, new T.Matrix4().setPosition(x, F + 2.72 - (z < -98 ? .1 : 0), z))
  for (let x = -30; x < -14; x += 3) for (const z of [-84.9, -100.6]) placeKit(s, M, 'club pendant', PENDANT, new T.Matrix4().setPosition(x, F + 2.72, z))
  for (const x of [28, 31.2]) for (const z of [-85, -96.8]) placeKit(s, M, 'club pendant', PENDANT, new T.Matrix4().setPosition(x, F + 2.72, z))
  for (const z of [-88.2, -91, -100]) placeKit(s, M, 'club pendant', PENDANT, new T.Matrix4().setPosition(-17.4, F + 2.72, z))
  for (const [z, w] of [[-88.35, .09], [-88.55, .06], [-96.4, .11]]) s.tube(M.black, V(z < -90 ? -13 : WEST + .1, CEIL - .16, z), V(z < -90 ? 0 : EAST - .1, CEIL - .16, z), w)
}

export function upperClub(s, M) {
  for (const build of [shell, windowWall, frontWall, arrival, islandBar, eastBar, furniture, overhead]) build(s, M)
}
