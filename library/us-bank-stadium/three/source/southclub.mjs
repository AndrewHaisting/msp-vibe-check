import * as T from 'three'
import { V, UP, chamfer, cushion, merge, facing, box, face, mix } from './kit.mjs'
import { rod, rodX, rodZ, localFrame } from './entries.mjs'
import { mount, letters } from './letters.mjs'
import { venueScreen } from './wayfinding.mjs'
import { guardLine } from './concourse.mjs'
import { wallPrint } from './lounge.mjs'
import { STOOL, PLANT } from './boxes.mjs'
import { at, outward, sweep, ring, reach, angleOf, yaw, SOUTH } from './plan.mjs'

export const HOUSE = { west: -35.5, east: 35.5, south: 99.5 }
const LOW = 7.75, HIGH = 11.75, TOP = 15.84, HALL = 32.4, NORTH_WALL = 75.9, RAIL_LINE = 79.8, OPEN_EAST = 8.4
const ROOM = [[-15.6, NORTH_WALL], [20.2, NORTH_WALL], [20.6, 88.5], [14.6, 89.6], [15.4, 93.3], [14, 94.9], [-11.5, 97], [-12.2, 95], [-16.6, 95.9]]
const CARPET = [[-14.5, RAIL_LINE], [10.8, RAIL_LINE], [12.4, 88], [-14.5, 93.6]]
const PIERS = [[-6.8, 86.4], [6.8, 86.4]]
const pack = kit => Object.fromEntries(Object.entries(kit).map(([k, list]) => [k, merge(list)]))
const insideOut = g => { const list = g.index.array; for (let i = 0; i < list.length; i += 3) [list[i], list[i + 1]] = [list[i + 1], list[i]]; const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return g }
const flat = (points, y) => points.map(([x, z]) => V(x, y, z))

export const SEATING = {
  dining: pack({
    lilac: [cushion(.46, .09, .45, 0, .47, 0, .2), cushion(.44, .36, .06, 0, .8, .2, .2)],
    walnut: [...[-1, 1].flatMap(x => [chamfer(.04, .45, .04, .006, x * .2, .225, -.19), chamfer(.04, .98, .04, .006, x * .2, .49, .21)]), chamfer(.42, .04, .03, .004, 0, .4, -.19)],
  }),
  tall: pack({
    lilac: [cushion(.44, .09, .42, 0, .76, 0, .2), cushion(.42, .34, .06, 0, 1.06, .19, .2)],
    walnut: [...[-1, 1].flatMap(x => [chamfer(.04, .74, .04, .006, x * .19, .37, -.18), chamfer(.04, 1.22, .04, .006, x * .19, .61, .2)]), ...[-.18, .2].map(z => chamfer(.38, .03, .03, .004, 0, .28, z))],
  }),
  lounge: pack({
    cream: [cushion(.72, .2, .72, 0, .36, 0, .22), cushion(.72, .52, .18, 0, .7, .3, .22), ...[-.22, 0, .22].flatMap(x => [.58, .76].map(y => new T.SphereGeometry(.018, 8, 6).translate(x, y, .2)))],
    walnut: [-1, 1].flatMap(x => [-1, 1].map(z => rod(.045, .27, x * .29, .135, z * .28, 10))),
  }),
  tub: pack({
    ochre: [...[-1, 1].map(k => { const q = k * Math.PI * .72, rim = (r, y) => V(r * Math.sin(q), y, r * Math.cos(q)); return facing(rim(.28, .01), rim(.3, .01), rim(.39, .79), rim(.35, .79), V(k * Math.cos(q), 0, -k * Math.sin(q))) }), new T.CylinderGeometry(.39, .3, .78, 28, 1, true, -Math.PI * .72, Math.PI * 1.44).rotateY(0).translate(0, .4, 0), insideOut(new T.CylinderGeometry(.35, .28, .78, 28, 1, true, -Math.PI * .72, Math.PI * 1.44)).translate(0, .4, 0), cushion(.56, .16, .54, 0, .42, -.02, .4), new T.TorusGeometry(.36, .032, 8, 28, Math.PI * 1.44).rotateX(Math.PI / 2).rotateY(-Math.PI * .22).translate(0, .79, 0)],
  }),
}
const SURFACES = {
  square: pack({ stone: [chamfer(.78, .035, .78, .008, 0, .75, 0)], bright: [rod(.07, .7, 0, .37, 0, 14), chamfer(.46, .02, .46, .006, 0, .012, 0)] }),
  round: pack({ stone: [rod(.92, .035, 0, 1.05, 0, 32)], bright: [rod(.07, 1, 0, .53, 0, 14), rod(.52, .02, 0, .012, 0, 28)] }),
  communal: pack({ stone: [chamfer(1.15, .05, 3.4, .01, 0, 1.05, 0)], walnut: [...[-1, 1].flatMap(x => [-1.5, 1.5].map(z => chamfer(.08, 1.02, .08, .008, x * .46, .51, z))), chamfer(.06, .06, 3, .008, 0, .22, 0)] }),
  ottoman: pack({ ochre: [-1, 1].flatMap(x => [-1, 1].map(z => cushion(.8, .3, .8, x * .41, .33, z * .41, .14))), black: [rod(.46, .02, .3, .52, .3, 28)], bright: [rod(.03, .5, .3, .26, .3, 10), ...[-1, 1].flatMap(x => [-1, 1].map(z => rod(.05, .18, x * .72, .09, z * .72, 10)))] }),
}
const SHADE = (() => {
  const line = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return new T.Vector2(.72 - .16 * Math.sin(t * Math.PI) - .1 * t, -.45 + .9 * t) })
  return pack({ shade: [new T.LatheGeometry(line, 40), new T.CircleGeometry(.71, 40).rotateX(Math.PI / 2).translate(0, -.44, 0)], black: [rod(.012, 1.3, 0, 1.08, 0, 6), rod(.05, .03, 0, -.455, 0, 12), new T.TorusGeometry(.72, .008, 6, 40).rotateX(Math.PI / 2).translate(0, -.45, 0)] })
})()
const BOTTLES = pack(Object.fromEntries([['hedge', 0], ['ochre', 1], ['clear', 2]].map(([m, k]) => [m, Array.from({ length: 6 }, (_, i) => { const x = (i * 3 + k - 8.5) * .1, h = .2 + ((i * 7 + k * 5) % 4) * .025; return merge([rod(.075, h, x, h / 2, 0, 10), rod(.028, .09, x, h + .045, 0, 8)]) })])))
export const BANQUETTE = pack({
  banquette: [cushion(1.18, .2, .62, 0, .37, -.06, .2), ...[0, 1].map(k => chamfer(1.18, .62, .1, .03, 0, .8 + k * .64, .28 + k * .035)), ...Array.from({ length: 13 }, (_, i) => chamfer(.018, 1.2, .03, .006, (i - 6) * .09, 1.13, .235))],
  black: [chamfer(1.2, .27, .5, .006, 0, .135, .02)],
  uplight: [box(1.18, .02, .02, 0, 1.475, .22)],
})

const upright = (s, material, a, b, y0, y1, toward, tile = 1) => {
  const p = V(a[0], y0, a[1]), q = V(b[0], y0, b[1])
  s.add(material, facing(p, q, q.clone().setY(y1), p.clone().setY(y1), V(toward[0] - (a[0] + b[0]) / 2, 0, toward[1] - (a[1] + b[1]) / 2), tile))
}
const wall = (s, M, a, b, y0, y1, toward) => { upright(s, M.taupeWall, a, b, y0, y1, toward); const n = V(toward[0] - a[0], 0, toward[1] - a[1]), run = V(b[0] - a[0], 0, b[1] - a[1]), side = V(run.z, 0, -run.x).normalize(); if (side.dot(n) < 0) side.negate(); s.beam(M.walnut, V(a[0], y0 + .08, a[1]).addScaledVector(side, .012), V(b[0], y0 + .08, b[1]).addScaledVector(side, .012), .02, .16) }

function clad(s, material, [x, z], w, d, y0, y1, tile = 1.2) {
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, k]) => [x + i * w / 2, z + k * d / 2])
  c.forEach((a, i) => { const b = c[(i + 1) % 4]; upright(s, material, a, b, y0, y1, [(a[0] + b[0]) - x, (a[1] + b[1]) - z], tile) })
}

function slits(s, M, [x, z], w, d, y0, y1, seed) {
  for (let y = y0 + .5, i = seed; y < y1 - .4; y += .78, i++) for (const k of [-1, 1]) {
    s.block(M.slit, V(x + k * (w / 2 + .004), y + (k > 0 ? .3 : 0), z + ((i * 37) % 10 / 10 - .5) * d * .5), .012, .055, .55 + (i % 3) * .18)
    s.block(M.slit, V(x + ((i * 53) % 10 / 10 - .5) * w * .45, y + .5, z + k * (d / 2 + .004)), .4 + (i % 2) * .2, .055, .012)
  }
}

function hearthPier(s, M, centre, seed) {
  const [x, z] = centre, w = 1.9, d = 3.3
  clad(s, M.split, centre, w, d, LOW, LOW + .72); clad(s, M.split, centre, w, d, LOW + 1.5, TOP)
  for (const y of [LOW + .75, LOW + 1.47]) s.add(M.stone, chamfer(w + .16, .07, d + .16, .01, x, y, z))
  clad(s, M.black, centre, w - .5, d - .5, LOW + .72, LOW + 1.5)
  for (const k of [-1, 1]) { s.add(M.clear, facing(V(x + k * w * .46, LOW + .78, z - d * .44), V(x + k * w * .46, LOW + .78, z + d * .44), V(x + k * w * .46, LOW + 1.44, z + d * .44), V(x + k * w * .46, LOW + 1.44, z - d * .44), V(k, 0, 0))); s.block(M.amberSign, V(x + k * w * .36, LOW + .86, z), .05, .1, d * .62) }
  slits(s, M, centre, w, d, LOW + 1.6, TOP, seed)
}

function floors(s, M, front) {
  const edge = ring(front.at(-1), front[0], front.d, 3), arc = (y, d = front.d) => edge.map(a => at(a, d, y))
  const corner = x => at(angleOf(x, 29.35, true), 29.35, LOW + .012), lower = [corner(HALL), ...arc(LOW + .012, 29.35).filter(p => Math.abs(p.x) < HALL - .1), corner(-HALL), V(-HALL, LOW + .012, NORTH_WALL), V(HALL, LOW + .012, NORTH_WALL)]
  s.add(M.oak, face(lower, UP, { tile: 2 }), face(flat(ROOM, LOW + .012), UP, { tile: 2, holes: [flat(CARPET, LOW + .012)] }))
  s.add(M.scroll, face(flat(CARPET, LOW + .012), UP, { tile: 3 }))
  const deck = y => [...arc(y), V(-HALL - .8, y, 75.6), V(-15.6, y, 75.6), V(-15.6, y, RAIL_LINE), V(OPEN_EAST, y, RAIL_LINE), V(OPEN_EAST, y, NORTH_WALL + .1), V(17.5, y, NORTH_WALL + .1), V(17.5, y, 78.4), V(20.4, y, 78.4), V(20.4, y, 75.6), V(HALL + .8, y, 75.6)]
  const lounge = [[-14.9, 73], [7.8, 73], [7.8, 79.4], [-14.9, 79.4]]
  s.add(M.oak, face(deck(HIGH), UP, { tile: 2, holes: [flat(lounge, HIGH)] })); s.add(M.scroll, face(flat(lounge, HIGH), UP, { tile: 3 }))
  s.add(M.lining, face(deck(HIGH - .55), UP, { tile: 4, flip: true }))
  const rim = deck(0).slice(edge.length + 1)
  rim.slice(1, 8).forEach((p, i) => { const q = rim[i], inside = V(0, 0, 72); s.add(M.taupeWall, facing(q.clone().setY(HIGH - .55), p.clone().setY(HIGH - .55), p.clone().setY(HIGH), q.clone().setY(HIGH), mix(p, q, .5).sub(inside), 1)) })
}

function frontWall(s, M, front, doors) {
  const y1 = 13.96, spans = [], sorted = [...doors].sort((p, q) => p.a - q.a)
  let from = angleOf(HALL + .8, front.d, true)
  for (const { a, half } of sorted) { spans.push([from, a - half]); from = a + half }
  spans.push([from, angleOf(-HALL - .8, front.d, true)])
  for (const [a, b] of spans) { const g = ring(a, b, front.d, 2.5); sweep(s, M.taupeWall, g, [[front.d, y1], [front.d, HIGH]], 1); sweep(s, M.walnut, g, [[front.d + .015, HIGH + .16], [front.d + .015, HIGH]], 1) }
  for (const span of [[SOUTH[0], angleOf(HALL + .8, 31.42, true)], [angleOf(-HALL - .8, 31.42, true), SOUTH[1]]]) sweep(s, M.concrete, ring(...span, 31.42, 2.5), [[31.42, 13.9], [31.42, 16]], 5)
  const whole = ring(angleOf(HALL + .8, 31.4, true), angleOf(-HALL - .8, 31.4, true), 31.4, 2.5)
  sweep(s, M.baffle, whole, [[front.d, y1], [31.42, y1]], 2, true)
  sweep(s, M.taupeWall, whole, [[31.42, 14.32], [31.42, y1]], 1)
  sweep(s, M.black, whole, [[31.36, 14.32], [31.48, 14.32]], 1); sweep(s, M.black, whole, [[31.36, 15.6], [31.48, 15.6]], 1, true)
  whole.forEach((a, i) => { s.beam(M.black, at(a, 31.42, 14.32), at(a, 31.42, 15.62), .06, .1, outward(a)); if (i) s.add(M.glass, facing(at(whole[i - 1], 31.42, 14.32), at(a, 31.42, 14.32), at(a, 31.42, 15.6), at(whole[i - 1], 31.42, 15.6), outward(a))) })
  sorted.forEach(({ a, half, low, head }, i) => {
    const f = localFrame(at(a, front.d + .02, low), outward(a)), w = reach(a, 1, front.d), half2 = half / w
    s.add(M.taupeWall, facing(f.at(-half2, head - low, -.02), f.at(half2, head - low, -.02), f.at(half2, y1 - low, -.02), f.at(-half2, y1 - low, -.02), f.n))
    s.add(M.black, merge([...[-1, 1].map(k => chamfer(.09, head - low + .09, .14, .008, k * (half2 + .02), (head - low + .09) / 2, .02)), chamfer(half2 * 2 + .13, .09, .14, .008, 0, head - low + .045, .02)]).applyMatrix4(f.matrix))
    const g = localFrame(at(a, 31.5, 14.14), outward(a)).matrix; s.add(M.black, chamfer(1.7, .34, .07, .008).applyMatrix4(g)); s.add(M.decal, letters(`V${6 + i}`, { size: .22, depth: .006, align: .5, weight: .2 }).translate(-.42, -.11, .036).applyMatrix4(g), letters('SEATING', { size: .11, depth: .006, align: .5, weight: .2 }).translate(.32, -.055, .036).applyMatrix4(g))
  })
}

function enclosure(s, M) {
  const inside = [2, 84]
  for (const [a, b] of [[[-15.6, NORTH_WALL], [-6, NORTH_WALL]], [[6, NORTH_WALL], [18, NORTH_WALL]], [[19.7, NORTH_WALL], [20.2, NORTH_WALL]]]) { wall(s, M, a, b, LOW, HIGH - .55, [a[0], 90]); wall(s, M, [a[0], 75.6], [b[0], 75.6], LOW, 10.7, [a[0], 60]) }
  wall(s, M, [-6, 75.35], [6, 75.35], LOW, HIGH - .55, [0, 90]); wall(s, M, [-6, 75.2], [6, 75.2], LOW, 10.7, [0, 60])
  for (const k of [-1, 1]) { wall(s, M, [k * 6, 75.35], [k * 6, 78.4], LOW, HIGH - .55, [0, 77]); wall(s, M, [k * 6.2, 75.35], [k * 6.2, 78.4], LOW, HIGH - .55, [k * 12, 77]); s.block(M.walnut, V(k * 6.1, (LOW + HIGH - .55) / 2, 78.42), .24, HIGH - .55 - LOW, .05); wall(s, M, [k * 6, 75.2], [k * 6, 75.6], LOW, 10.7, [k * 8, 75]) }
  upright(s, M.taupeWall, [18, 75.6], [18, NORTH_WALL], LOW, 10.05, [19, 75.7]); upright(s, M.taupeWall, [19.7, 75.6], [19.7, NORTH_WALL], LOW, 10.05, [19, 75.7])
  for (const [z, to] of [[75.6, 60], [NORTH_WALL, 90]]) upright(s, M.taupeWall, [18, z], [19.7, z], 10.05, z > 75.7 ? HIGH : 10.7, [18.8, to])
  s.add(M.walnut, chamfer(1.8, .12, .44, .008, 18.85, 10.08, 75.75), ...[-1, 1].map(k => chamfer(.08, 2.3, .44, .008, 18.85 + k * .87, LOW + 1.15, 75.75)))
  upright(s, M.taupeWall, [OPEN_EAST, NORTH_WALL], [18, NORTH_WALL], HIGH - .55, HIGH, [10, 90])
  ROOM.slice(1).forEach((p, i) => wall(s, M, p, ROOM[(i + 2) % ROOM.length], LOW, TOP, inside))
  wall(s, M, [20.2, 75.62], [23, 75.62], HIGH, TOP, [21, 90])
  for (const k of [-1, 1]) {
    const near = k < 0 ? -15.6 : 20.2
    wall(s, M, [near, 75.6], [k * (HALL + .8), 75.6], HIGH, TOP, [near, 60]); wall(s, M, [near, 75.6], [k * HALL, 75.6], LOW, 10.7, [near, 60])
    wall(s, M, [k * (HALL + .8), 66], [k * (HALL + .8), 75.6], HIGH, TOP, [0, 70]); wall(s, M, [k * HALL, 66.2], [k * HALL, 75.6], LOW, 10.7, [0, 70])
    for (const [y, x, z] of [[LOW, HALL, 71.6], [HIGH, HALL + .8, 72.4]]) { const f = localFrame(V(k * (x - .01), y, z), V(-k, 0, 0)); s.add(M.walnutGrain, chamfer(1.86, 2.2, .05, .006, 0, 1.1, .02).applyMatrix4(f.matrix)); s.add(M.black, merge([chamfer(.02, 2.2, .06, .003, 0, 1.1, .022), ...[-1, 1].map(e => chamfer(.09, 2.3, .12, .008, e * .98, 1.15, .02)), chamfer(2.05, .09, .12, .008, 0, 2.27, .02)]).applyMatrix4(f.matrix)); s.add(M.bright, merge([-1, 1].map(e => rod(.03, .4, e * .1, 1.05, .09, 10))).applyMatrix4(f.matrix)); s.add(M.exit, letters('EXIT', { size: .12, depth: .01, align: .5, weight: .2 }).translate(0, 2.42, .02).applyMatrix4(f.matrix)) }
    for (const x of [18.8, 22.2, 25.6, 29]) wallPrint(s, M, localFrame(V(k * x + (k > 0 ? 2.4 : 0), HIGH, 75.6), V(0, 0, -1)).matrix, Math.round(x) + k, 0, 1.65, .01, x % 3 > 1 ? 1.7 : 1.1)
  }
  for (const ends of [[HALL + .02, HALL - .9], [.9 - HALL, -HALL - .02]]) { const span = ends.map(x => angleOf(x, 29.37, true)); sweep(s, M.taupeWall, span, [[29.37, 10.7], [29.37, LOW]], 1); sweep(s, M.walnut, span, [[29.38, LOW + .16], [29.38, LOW]], 1) }
  wallPrint(s, M, localFrame(V(19.95, HIGH, 77.2), V(-1, 0, 0)).matrix, 3, 0, 1.7, .01, 1.6)
  for (const x of [-28, -23.5, -19, -11, -8, 9, 12, 15, 23, 27.5]) wallPrint(s, M, localFrame(V(x, LOW, 75.6), V(0, 0, -1)).matrix, Math.abs(Math.round(x)), 0, 1.62, .01, 1.2)
  const shaft = [0, 76.85]
  clad(s, M.split, shaft, 2.7, 3, LOW, TOP, 1.2)
  for (const y of [LOW, HIGH]) { const f = localFrame(V(0, y, y === LOW ? 75.19 : 75.34), V(0, 0, -1)); s.add(M.counter, merge([-1, 1].map(k => chamfer(.6, 2.14, .04, .004, k * .305, 1.07, .02))).applyMatrix4(f.matrix)); s.add(M.black, merge([...[-1, 1].map(k => chamfer(.1, 2.3, .1, .008, k * .68, 1.15, .02)), chamfer(1.46, .12, .1, .008, 0, 2.25, .02), chamfer(.12, .2, .03, .004, .92, 1.15, .02)]).applyMatrix4(f.matrix)) }
}

function ceiling(s, M, front) {
  const span = z => { const xs = ROOM.map((p, i) => [p, ROOM[(i + 1) % ROOM.length]]).filter(([a, b]) => (a[1] > z) !== (b[1] > z)).map(([a, b]) => a[0] + (z - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); return z < 75.6 ? [-HALL - .7, HALL + .7] : xs.length ? [Math.min(...xs) + .05, Math.max(...xs) - .05] : null }
  for (let i = 0; i < 64; i++) {
    const z = 70.4 + i * .42, x = span(z)
    if (!x) continue
    const n = Math.round((x[1] - x[0]) / 6)
    for (let k = 0; k < n; k++) s.block(M.slat, V(x[0] + (x[1] - x[0]) * (k + .5) / n, 15.12 + ((k + (i >> 3)) % 2) * .06, z), (x[1] - x[0]) / n - .02, .26, .09)
    if (i % 5 === 2) for (let k = 0; k < n; k++) for (const e of [-.16, .16]) s.add(M.lamp, rod(.11, .012, x[0] + (x[1] - x[0]) * (k + .5) / n + e, 14.985, z + .21, 14))
  }
  const cover = [[-HALL - .8, 69], [HALL + .8, 69], [HALL + .8, 75.6], [20.2, 75.6], ...ROOM.slice(1), [-15.6, 75.6], [-HALL - .8, 75.6]]
  s.add(M.shadow, face(flat(cover, TOP), UP, { flip: true }))
  const low = ring(angleOf(HALL, 29.35, true), angleOf(-HALL, 29.35, true), 29.35, 3)
  s.add(M.baffle, face([...low.map(a => at(a, 29.35, 10.7)), V(-HALL, 10.7, 75.6), V(HALL, 10.7, 75.6)], UP, { tile: 2, flip: true }))
  sweep(s, M.taupeWall, low, [[29.36, 10.7], [29.36, LOW]], 1); sweep(s, M.walnut, low, [[29.375, LOW + .16], [29.375, LOW]], 1)
  for (let x = -30; x <= 30; x += 3) s.add(M.lamp, rod(.16, .012, x, 10.692, 71.9, 18))
  for (let x = -14.4; x < 8; x += 2.4) for (const z of [76.9, 78.7]) if (Math.abs(x) > 1.6 || z > 78.5) s.add(M.lamp, rod(.14, .012, x, HIGH - .556, z, 18))
}

function clubStair(s, M) {
  const x0 = 9.2, z = 77.15, w = 2.1, steps = 24, rise = (HIGH - LOW) / steps, tread = .3, pause = 1.1, half = steps / 2
  const xAt = i => x0 + i * tread + (i >= half ? pause : 0), yAt = i => LOW + i * rise
  for (let i = 0; i < steps; i++) {
    const x = xAt(i), y = yAt(i + 1), deep = i === half - 1 ? tread + pause : tread
    s.block(M.marble, V(x + deep / 2 - .01, y - .03, z), deep + .03, .06, w); s.block(M.marble, V(x + .01, y - rise / 2, z), .02, rise, w); s.block(M.gasket, V(x + .035, y + .002, z), .03, .006, w)
    s.block(M.partition, V(x + deep / 2, (LOW + y - .06) / 2, z), deep, y - .06 - LOW, w - .04)
  }
  const line = z => [V(x0, LOW, z), V(xAt(half - 1) + tread, yAt(half), z), V(xAt(half), yAt(half), z), V(xAt(steps - 1) + tread, HIGH, z)]
  const split = p => p.slice(1).flatMap((b, i) => { const a = p[i], n = Math.max(1, Math.round(a.distanceTo(b) / 1.3)); return Array.from({ length: n }, (_, k) => mix(a, b, (k + (i ? 1 : 0) * 0) / n)) }).concat(p.at(-1))
  for (const k of [-1, 1]) guardLine(s, M, split(line(z + k * (w / 2 - .06))))
  guardLine(s, M, [V(17.5, HIGH, 78.32), V(18.9, HIGH, 78.32), V(20.1, HIGH, 78.32)])
  const run = (a, b) => { const n = Math.round(a.distanceTo(b) / 1.5); return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)) }
  guardLine(s, M, [...run(V(-15.5, HIGH, RAIL_LINE - .08), V(OPEN_EAST - .08, HIGH, RAIL_LINE - .08)), ...run(V(OPEN_EAST - .08, HIGH, RAIL_LINE - .08), V(OPEN_EAST - .08, HIGH, NORTH_WALL)).slice(1), ...run(V(OPEN_EAST - .08, HIGH, NORTH_WALL), V(17.4, HIGH, NORTH_WALL)).slice(1)])
  for (const [x, zed, y, k] of [[10.4, 78.8, 14.15, 1], [11.9, 77.3, 14.3, .95], [13.3, 78.9, 14.05, 1.05], [14.7, 77.2, 14.25, .9], [12.1, 80.1, 13.9, .9], [15.9, 78.6, 14.1, .95]]) for (const [part, g] of Object.entries(SHADE)) s.place('club shade ' + part, g, M[part], new T.Matrix4().makeScale(k, k, k).setPosition(x, y, zed))
}

function mainBar(s, M) {
  const f = localFrame(V(-3.2, LOW + .012, 92.95), V(-.19, 0, -.982).normalize()), L = 17.2, put = (m, ...g) => s.add(M[m], ...g.map(q => q.applyMatrix4(f.matrix)))
  put('barglow', box(L - .3, .86, .04, 0, .62, -.1)); put('black', box(L, .18, .5, 0, .09, -.3), box(L, .1, .55, 0, 1.0, -.28), box(L, .96, .06, 0, .55, -.72), box(L - .1, .03, .6, 0, .5, -.42), ...[-1, 1].map(k => box(.06, 1.06, .7, k * (L / 2 - .03), .53, -.4)))
  put('stone', chamfer(L + .1, .06, .82, .01, 0, 1.09, -.26)); put('lamp', box(L - .4, .02, .03, 0, 1.03, -.06), box(L - .4, .02, .03, 0, .19, -.09)); put('bright', rodX(.045, L - .6, 0, .24, .14))
  for (let i = 0; i < 118; i++) s.place('bar slat', SLAT, M.walnut, f.matrix.clone().multiply(new T.Matrix4().makeTranslation((i - 58.5) * .142, .62, -.07)))
  put('black', box(L - 2, .92, .6, 0, .46, -2.2), box(L - 2, 1.95, .05, 0, 1.95, -2.42)); put('stone', chamfer(L - 2, .05, .66, .008, 0, .95, -2.2)); put('chiller', ...[-6, -4.6, -3.2, 3.2, 4.6, 6].map(x => chillerFace(x)))
  put('counter', ...[1.45, 1.85].map(y => chamfer(L - 3, .03, .24, .004, 0, y, -2.28))); put('uplight', ...[1.425, 1.825].map(y => box(L - 3.2, .012, .02, 0, y, -2.38)))
  for (const y of [1.465, 1.865]) for (let k = 0; k < 7; k++) for (const [part, g] of Object.entries(BOTTLES)) s.place('bar bottles ' + part, g, M[part], f.matrix.clone().multiply(new T.Matrix4().makeTranslation((k - 3) * 1.95, y, -2.28)))
  put('bright', ...[-4.4, 0, 4.4].map(x => merge([chamfer(1.1, .1, .1, .02, x, 1.46, -.5), ...[-.3, .3].map(e => rod(.06, .32, x + e, 1.28, -.5, 12)), ...Array.from({ length: 6 }, (_, i) => rodZ(.022, .1, x + (i - 2.5) * .16, 1.44, -.59, 8))]))); put('black', ...[-4.4, 0, 4.4].flatMap(x => Array.from({ length: 6 }, (_, i) => chamfer(.035, .16, .035, .006, x + (i - 2.5) * .16, 1.58, -.55))), ...[-6.6, -2.2, 2.2, 6.6].map(x => chamfer(.34, .27, .03, .006, x, 1.3, -.5)))
  const deep = -1.05, reachHigh = TOP - LOW
  put('taupeWall', facing(V(-L / 2, 2.75, deep), V(L / 2 + 1, 2.75, deep), V(L / 2 + 1, reachHigh, deep), V(-L / 2, reachHigh, deep), V(0, 0, 1))); put('black', facing(V(-L / 2, 2.75, deep), V(L / 2 + 1, 2.75, deep), V(L / 2 + 1, 2.75, -2.5), V(-L / 2, 2.75, -2.5), V(0, -1, 0))); put('lamp', ...Array.from({ length: 9 }, (_, i) => rod(.11, .012, (i - 4) * 1.9, 2.74, -1.6, 14)))
  for (let i = 0; i < 9; i++) { put('amberSign', new T.SphereGeometry(.1, 16, 12).translate((i - 4) * 1.95, 2.18, -.45)); put('black', rod(.012, .55, (i - 4) * 1.95, 2.5, -.45, 6), rod(.09, .04, (i - 4) * 1.95, 2.29, -.45, 12)) }
  const screen = f.matrix.clone().multiply(new T.Matrix4().setPosition(1.6, 5.35, deep - .02))
  put('bright', chamfer(7.5, 4.4, .08, .02, 1.6, 5.35, deep + .03)); venueScreen(s, M, screen, 'wide', 0, 0, 0, .06, 4.4)
  put('black', ...[-1, 0, 1].map(k => box(.02, 3.96, .004, 1.6 + k * 1.76, 5.35, deep + .13)), ...[-1, 0, 1].map(k => box(7.04, .02, .004, 1.6, 5.35 + k * .99, deep + .13)))
  for (let i = 0; i < 15; i++) for (const [part, g] of Object.entries(SEATING.tall)) s.place('club tall chair ' + part, g, M[part], f.matrix.clone().multiply(new T.Matrix4().makeTranslation((i - 7) * 1.08, 0, .62)))
}
const SLAT = chamfer(.03, .84, .035, .004)
const chillerFace = x => { const g = facing(V(x - .55, .1, -1.89), V(x + .55, .1, -1.89), V(x + .55, .88, -1.89), V(x - .55, .88, -1.89), V(0, 0, 1)), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (g.attributes.position.getX(i) - x + .55) / 1.1, g.attributes.position.getY(i) > .5 ? .3 : 1); return g }

function servery(s, M) {
  const corner = V(13, LOW + .012, 81.7), legs = [[corner, V(20.1, corner.y, 80.3), V(-.193, 0, -.981)], [corner, V(14.8, corner.y, 88.9), V(-.97, 0, .243)]]
  for (const [a, b, out] of legs) {
    const n = out.clone().normalize(), f = localFrame(mix(a, b, .5), n), L = a.distanceTo(b), put = (m, ...g) => s.add(M[m], ...g.map(q => q.applyMatrix4(f.matrix)))
    put('walnutGrain', facing(V(-L / 2, .1, 0), V(L / 2, .1, 0), V(L / 2, .88, 0), V(-L / 2, .88, 0), V(0, 0, 1), 1.4)); put('black', box(L, .1, .6, 0, .05, -.36), box(L, .78, .5, 0, .5, -.3)); put('stone', chamfer(L + .1, .05, .95, .01, 0, .905, -.42))
    put('clear', facing(V(-L / 2, .93, -.12), V(L / 2, .93, -.12), V(L / 2, 1.42, -.3), V(-L / 2, 1.42, -.3), V(0, 0, 1)), facing(V(-L / 2, 1.42, -.3), V(L / 2, 1.42, -.3), V(L / 2, 1.42, -.66), V(-L / 2, 1.42, -.66), UP))
    const n2 = Math.round(L / 1.3)
    put('bright', ...Array.from({ length: n2 + 1 }, (_, i) => rod(.025, .5, -L / 2 + .1 + (L - .2) * i / n2, 1.18, -.3, 8)), ...Array.from({ length: n2 }, (_, i) => chamfer(.62, .04, .44, .01, -L / 2 + (i + .5) * L / n2, .935, -.52)), rodX(.03, L - .2, 0, 1.44, -.32))
    put('lamp', box(L - .4, .02, .05, 0, 1.4, -.5))
  }
  const hood = [[12.7, 81.2], [20.25, 79.7], [20.6, 88.5], [14.6, 89.6]], y0 = LOW + 2.55
  hood.forEach((a, i) => upright(s, M.taupeWall, a, hood[(i + 1) % 4], y0, TOP, [(a[0] + hood[(i + 1) % 4][0]) - 17, (a[1] + hood[(i + 1) % 4][1]) - 84.7]))
  s.add(M.baffle, face(flat(hood, y0), UP, { tile: 2, flip: true }))
  for (const [x, z] of [[15, 83], [17, 83], [19, 82.6], [15.6, 86], [17.6, 86], [19.4, 86]]) s.add(M.lamp, rod(.14, .012, x, y0 - .006, z, 18))
  s.add(M.counter, chamfer(1.6, .9, 2.6, .01, 17.3, LOW + .46, 86)); s.add(M.stone, chamfer(1.75, .05, 2.75, .01, 17.3, LOW + .94, 86)); s.add(M.black, rod(1.05, .1, 17.3, LOW + 1.01, 86, 32), rod(.5, .1, 17.3, LOW + 1.02, 84.95, 24)); s.add(M.amberSign, ...[84.95, 86, 87].map(z => merge([new T.CylinderGeometry(.05, .17, .22, 18).translate(17.3, LOW + 1.95, z)])))
  s.add(M.black, ...[84.95, 86, 87].map(z => rod(.014, .5, 17.3, LOW + 2.3, z, 6)))
}

function furniture(s, M) {
  const set = (name, kit, x, y, z, turn = 0) => { const m = new T.Matrix4().makeRotationY(turn).setPosition(x, y, z); for (const [part, g] of Object.entries(kit)) s.place(`club ${name} ${part}`, g, M[part], m) }
  const y = LOW + .012
  const around = (name, kit, x, z, r, n, turn, top) => { set(top, SURFACES[top], x, y, z, turn); for (let k = 0; k < n; k++) { const q = turn + k * 2 * Math.PI / n; set(name, kit, x + r * Math.sin(q), y, z + r * Math.cos(q), q) } }
  for (const x of [-5.6, -3.7, -1.8, 2.5, 4.4, 6.3]) around('dining chair', SEATING.dining, x, 80.95, .62, 4, 0, 'square')
  for (const x of [-6.5, -4.6, -2.7, 1.8, 3.6, 5.5]) around('dining chair', SEATING.dining, x, 82.65, .62, 4, Math.PI / 4, 'square')
  for (const [x, z] of [[-11.4, 91.1], [-9.5, 90.7], [-7.6, 90.3], [-5.7, 89.9], [-12, 92.9], [-10.1, 92.5], [-8.2, 92.1], [-6.3, 91.7]]) around('dining chair', SEATING.dining, x, z, .62, 4, .19, 'square')
  for (const z of [82.4, 84.1, 85.8, 87.5]) around('club tall chair', SEATING.tall, 8.9, z, .78, 3, z, 'round')
  for (const z of [83.3, 85, 86.7]) around('club tall chair', SEATING.tall, 10.9, z, .78, 3, z * 2, 'round')
  for (const [x, z] of [[-11.5, 81.8], [-9.2, 81.8], [-1.7, 86.5], [1.7, 86.5]]) { set('communal', SURFACES.communal, x, y, z); for (const k of [-1, 1]) for (let i = 0; i < 5; i++) set('tall chair', SEATING.tall, x + k * .82, y, z + (i - 2) * .66, k * Math.PI / 2) }
  for (const x of [-9.4, -4.2, 4.2]) { set('ottoman', SURFACES.ottoman, x, y, 86.4); for (const k of [-1, 1]) for (const e of [-.4, .4]) set('lounge chair', SEATING.lounge, x + e, y, 86.4 + k * 1.6, k > 0 ? 0 : Math.PI) }
  for (let i = 0; i < 6; i++) set('banquette', BANQUETTE, -15.15, y, 84.2 + i * 1.2, -Math.PI / 2)
  for (let i = 0; i < 4; i++) { set('square', SURFACES.square, -14, y, 84.6 + i * 1.75); set('dining chair', SEATING.dining, -13.25, y, 84.6 + i * 1.75, Math.PI / 2) }
  for (const k of [-1, 1]) { for (let i = 0; i < 3; i++) set('banquette', BANQUETTE, k * (2.2 + i * 1.2), y, 75.75, Math.PI); for (let i = 0; i < 2; i++) { set('banquette', BANQUETTE, k * 5.6, y, 76.9 + i * 1.2, k * Math.PI / 2) } for (const x of [2.4, 3.9]) set('square', SURFACES.square, k * x, y, 76.8) }
  for (const x of [-13.9, -11.6, -9.3]) { set('square', SURFACES.square, x, y, 77.2); for (const k of [-1, 1]) set('tub chair', SEATING.tub, x + k * .85, y, 77.2, k * Math.PI / 2) }
  for (const [x, z] of [[-11.6, 76.4], [4.6, 76.4]]) set('ottoman', SURFACES.ottoman, x, HIGH, z)
  for (const x of [-9, -5.2, -2.9, 2.3]) for (const e of [-.4, .4]) set('lounge chair', SEATING.lounge, x + e, HIGH, 74.1, Math.PI)
  for (const x of [-8.6, -6.4, -4.2, 2.6, 6.4]) { set('round', SURFACES.round, x, HIGH, 78.6); for (const q of [1.2, 3.14, 5.1]) set('tall chair', SEATING.tall, x + .76 * Math.sin(q), HIGH, 78.6 + .76 * Math.cos(q), q) }
  for (let i = 0; i < 4; i++) set('banquette', BANQUETTE, -15.2, HIGH, 74.6 + i * 1.2, -Math.PI / 2)
  for (const [x, z] of [[-14.9, 80.4], [12.2, 80.6], [19.6, 78.9]]) set('plant', PLANT, x, y, z)
}

function galleryBar(s, M, front) {
  const f = localFrame(at(180, front.d + 2.6, HIGH), outward(180)), L = 9.4, put = (m, ...g) => s.add(M[m], ...g.map(q => q.applyMatrix4(f.matrix)))
  put('barglow', box(L - .2, .84, .04, 0, .62, -.1)); put('black', box(L, .18, .5, 0, .09, -.3), box(L, .1, .55, 0, 1, -.28), box(L, .96, .06, 0, .55, -.72), box(L - .1, .03, .6, 0, .5, -.42), ...[-1, 1].map(k => box(.06, 1.06, .7, k * (L / 2 - .03), .53, -.4))); put('stone', chamfer(L + .1, .06, .82, .01, 0, 1.09, -.26)); put('lamp', box(L - .3, .02, .03, 0, 1.03, -.06), box(L - .3, .02, .03, 0, .19, -.09))
  for (let i = 0; i < 64; i++) s.place('bar slat', SLAT, M.walnut, f.matrix.clone().multiply(new T.Matrix4().makeTranslation((i - 31.5) * .142, .62, -.07)))
  put('black', box(L - .6, .92, .55, 0, .46, -2.28)); put('stone', chamfer(L - .6, .05, .6, .008, 0, .95, -2.28)); put('split', facing(V(-L / 2, .97, -2.57), V(L / 2, .97, -2.57), V(L / 2, 1.96, -2.57), V(-L / 2, 1.96, -2.57), V(0, 0, 1), 1.2)); put('counter', chamfer(L - 1, .03, .24, .004, 0, 1.42, -2.42)); put('uplight', box(L - 1.1, .012, .02, 0, 1.4, -2.5))
  for (let k = 0; k < 4; k++) for (const [part, g] of Object.entries(BOTTLES)) s.place('bar bottles ' + part, g, M[part], f.matrix.clone().multiply(new T.Matrix4().makeTranslation((k - 1.5) * 1.95, 1.435, -2.42)))
  for (const x of [-3, 0, 3]) put('black', chamfer(.34, .27, .03, .006, x, 1.3, -.5))
  for (let i = 0; i < 8; i++) for (const [part, g] of Object.entries(SEATING.tall)) s.place('club tall chair ' + part, g, M[part], f.matrix.clone().multiply(new T.Matrix4().makeTranslation((i - 3.5) * 1.08, 0, .6)))
}

export function southClub(s, M, doors) {
  const front = Object.assign([angleOf(-HALL - .8, doors[0].d, true), angleOf(HALL + .8, doors[0].d, true)], { d: doors[0].d })
  floors(s, M, front); frontWall(s, M, front, doors); enclosure(s, M); ceiling(s, M, front); clubStair(s, M); mainBar(s, M); servery(s, M); furniture(s, M); galleryBar(s, M, front)
  PIERS.forEach((p, i) => hearthPier(s, M, p, i * 5 + 1))
  for (const x of [-6.6, 6.6, -15.2, 19.8]) { clad(s, M.split, [x, 74.95], 1.15, 1.25, HIGH, TOP); slits(s, M, [x, 74.95], 1.15, 1.25, HIGH + .6, TOP, Math.round(x + 20)); s.add(M.precast, chamfer(1, 3, .5, .01, x, LOW + 1.48, 75.4)) }
  for (const [x, z, turn, k, i] of [[-15.59, 88, Math.PI / 2, 2.6, 3], [-15.59, 92, Math.PI / 2, 2.6, 5]]) wallPrint(s, M, new T.Matrix4().makeRotationY(turn).setPosition(x, 0, z), i, 0, 13.4, .01, k)
}
