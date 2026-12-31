import * as T from 'three'
import { V, UP, box, chamfer, cushion, facing, face, geometry, merge, mix } from './kit.mjs'
import { localFrame, rod } from './entries.mjs'
import { letters } from './letters.mjs'
import { venueScreen } from './wayfinding.mjs'
import { guardLine } from './concourse.mjs'
import { wallPrint } from './lounge.mjs'
import { PLANT } from './boxes.mjs'
import { SEATING, BANQUETTE } from './southclub.mjs'
import { AMBER_CLUB, CHAIRS, GLASSWARE, PENDANT, TAPS, TERMINAL, clubSpan, cooler, counterRun, edgeFrame, exitDoor, glassPartition, pack, placeKit, seatPassages, southEdge, upright } from './upperclub.mjs'
import { at, outward, ring, angleOf, reach } from './plan.mjs'

const { floor: F, slab: SLAB, ceiling: CEIL, deck: DECK, west: WEST, east: EAST, front: FRONT, outer: OUTER } = AMBER_CLUB
const HALL = { west: 26, south: 89.2, door: 34.8 }, PANTRY = { west: 22.4, north: 87.3, south: 93 }, GLASS_FROM = 8
const COLUMNS = [[-34, 86], [-20.6, 86.4], [-7, 87], [6.9, 87], [20.4, 86.4], [-27, 97], [-15.6, 97.4], [-4.1, 97.8], [7.3, 97.7], [18.8, 97.3], [30.2, 96.9]]
const flat = (points, y) => points.map(([x, z]) => V(x, y, z))
const hash = n => { const t = Math.sin(n * 91.7 + 13.1) * 43758.5; return t - Math.floor(t) }
const frontAt = x => at(angleOf(x, FRONT, true), FRONT, 0).z
const spin = (x, z, turn, y = F) => new T.Matrix4().makeRotationY(turn).setPosition(x, y, z)

export const LEATHER = pack({ umber: [BANQUETTE.banquette.clone()], black: [BANQUETTE.black.clone()] })
const BARREL = pack({ umber: [SEATING.tub.ochre.clone()], black: [rod(.5, .03, 0, .015, 0, 24)] })
const DRUM = pack({ bright: [rod(.52, .46, 0, .24, 0, 28)], quartzTop: [rod(.54, .02, 0, .48, 0, 28)] })
export const TOPS = Object.fromEntries([['low', .74, .86], ['tall', 1.06, .76]].map(([k, h, w]) => [k, pack({ quartzTop: [chamfer(w, .032, w, .005, 0, h, 0)], bright: [rod(.075, h - .03, 0, h / 2, 0, 14), new T.CylinderGeometry(.05, .27, .03, 28).translate(0, .02, 0)] })]))
const RAIL_TABLE = pack({ quartzTop: [chamfer(2.6, .05, .6, .008, 0, 1.06, 0)], bright: [-1.15, 0, 1.15].flatMap(x => [-.22, .22].map(z => rod(.05, 1.03, x, .52, z, 10))).concat(chamfer(2.36, .035, .035, .004, 0, .24, 0)) })
const CURVED_SOFA = pack({
  umber: Array.from({ length: 9 }, (_, i) => (i - 4) * .25).flatMap(a => [cushion(.56, .2, .66, 0, .36, 1.95, .2), cushion(.66, .5, .16, 0, .62, 2.32, .24)].map(g => g.rotateY(a))),
  black: Array.from({ length: 9 }, (_, i) => (i - 4) * .25).map(a => chamfer(.58, .24, .7, .01, 0, .13, 2.05).rotateY(a)),
})
export const GUARD = pack({
  clear: [facing(V(-.72, .06, 0), V(.72, .06, 0), V(.72, .46, .14), V(-.72, .46, .14), V(0, 0, 1)), facing(V(-.72, .47, .14), V(.72, .47, .14), V(.72, .47, -.2), V(-.72, .47, -.2), UP)],
  bright: [-1, 1].map(k => rod(.032, .5, k * .74, .25, 0, 10)),
})

function shell(s, M) {
  const arc = ring(...clubSpan(FRONT, true), FRONT, 2.4), loop = y => [...arc.map(a => at(a, FRONT, y)), ...flat(OUTER, y)], [x0, x1, z0, z1] = AMBER_CLUB.well, well = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], middle = [(x0 + x1) / 2, (z0 + z1) / 2]
  s.add(M.amberFloor, face(loop(F), UP, { tile: 9, holes: [flat(well, F)] })); s.add(M.concrete, face(loop(SLAB), UP, { tile: 6, holes: [flat(well, SLAB)], flip: true }))
  well.forEach((a, i) => upright(s, M.lining, a, well[(i + 1) % 4], SLAB, F, middle))
  s.add(M.clubCeiling, face(loop(CEIL), UP, { tile: 4, flip: true })); s.add(M.lining, face(loop(DECK), UP, { tile: 6 }))
  for (const [x, k, z] of [[WEST, 1, 95.7], [EAST, -1, 94.9]]) {
    const a = [x, frontAt(x)], b = [x, southEdge(x)], beside = [x + k, (a[1] + b[1]) / 2]
    upright(s, k > 0 ? M.plumWall : M.ochreWall, a, b, F, CEIL, beside, 2.4); upright(s, M.panelwall, [x - k * .03, a[1]], [x - k * .03, b[1]], SLAB, DECK, [x - k, beside[1]], 6)
    exitDoor(s, M, localFrame(V(x + k * .01, F, z), V(k, 0, 0)))
  }
}

function outerWall(s, M) {
  const inside = [0, 80], outside = [0, 130], solid = OUTER.slice(0, 3)
  solid.slice(1).forEach((b, i) => { const a = solid[i]; upright(s, M.plumWall, a, b, F, CEIL, inside, 2.4); upright(s, M.panelwall, [a[0], a[1] + .03], [b[0], b[1] + .03], SLAB, DECK, outside, 6); s.beam(M.black, V(a[0], F + .07, a[1] - .012), V(b[0], F + .07, b[1] - .012), .02, .14) })
  const a = OUTER[2], b = OUTER[3], n = 15, foot = i => V(a[0] + (b[0] - a[0]) * i / n, F, a[1] + (b[1] - a[1]) * i / n), up = (i, h) => foot(i).setY(F + h), rise = CEIL - F
  for (let i = 0; i <= n; i++) { s.beam(M.door, up(i, .1), up(i, rise), .07, .16, V(0, 0, 1)); if (i) s.add(M.clear, facing(up(i - 1, .1), up(i, .1), up(i, rise), up(i - 1, rise), V(0, 0, 1))) }
  for (const h of [.1, 1.05, 2.75, rise - .04]) s.beam(M.door, up(0, h), up(n, h), .06, .12)
  s.beam(M.black, up(0, .05), up(n, .05), .22, .1)
  for (const [y0, y1] of [[SLAB, F + .02], [CEIL - .02, DECK]]) upright(s, M.panelwall, a, b, y0, y1, outside, 6)
}

function arrival(s, M) {
  const { west, south, door } = HALL, north = frontAt(west), wall = (m, a, b, toward) => upright(s, M[m], a, b, F, CEIL, toward, 2.4)
  wall('taupeWall', [west, north], [west, south], [west + 1, south]); wall('ochreWall', [west, north], [west, PANTRY.north], [west - 1, north])
  wall('taupeWall', [west, south], [door, south], [west + 3, south - 1]); wall('ochreWall', [west, south + .1], [door, south + .1], [west + 3, south + 1])
  s.add(M.taupeWall, facing(V(door, F, south), V(door, F, south + .1), V(door, CEIL, south + .1), V(door, CEIL, south), V(1, 0, 0)))
  const { f, put } = glassPartition(s, M, [door, south + .1], [door, southEdge(door)], [{ x: -1.9, open: 1.42 }, { x: 1.9, open: 1.42 }])
  put('bright', letters('UPPER CLUB', { size: .34, depth: .04, align: .5, weight: .2 }).translate(0, 3.12, .07))
  const [x0, x1, z0, z1] = AMBER_CLUB.well, step = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n))
  guardLine(s, M, step(V(x0 + .05, F, z0 - .06), V(x1 + .05, F, z0 - .06), 4)); guardLine(s, M, step(V(x1 + .05, F, 85.93), V(x1 + .05, F, 87.55), 1))
  for (const [z, name] of [[84.2, 'MEN'], [87.4, 'WOMEN']]) { const g = localFrame(V(EAST - .01, F, z), V(-1, 0, 0)); s.add(M.walnutGrain, chamfer(1, 2.15, .05, .006, 0, 1.08, .02).applyMatrix4(g.matrix)); s.add(M.black, merge([...[-1, 1].map(k => chamfer(.08, 2.25, .1, .008, k * .54, 1.12, .02)), chamfer(1.16, .08, .1, .008, 0, 2.2, .02)]).applyMatrix4(g.matrix)); s.add(M.bright, chamfer(.3, .1, .02, .003, .3, 1.1, .055).applyMatrix4(g.matrix), letters(name, { size: .17, depth: .02, align: .5, weight: .2 }).translate(0, 2.38, .01).applyMatrix4(g.matrix)) }
  wallPrint(s, M, localFrame(V(29.4, F, south - .012), V(0, 0, -1)).matrix, 4, 0, 1.75, .01, 1.7)
  for (const [x, z, nx, nz, i] of [[24.2, PANTRY.south + .012, 0, 1, 5], [west + .012, 91.1, 1, 0, 3], [24.2, PANTRY.north - .012, 0, -1, 7], [west - .012, 85.4, -1, 0, 2]]) wallPrint(s, M, localFrame(V(x, F, z), V(nx, 0, nz)).matrix, i, 0, 1.8, .01, 1.8)
  for (const [x, i] of [[28.4, 1], [31.9, 6]]) wallPrint(s, M, localFrame(V(x, F, south + .112), V(0, 0, 1)).matrix, i, 0, 1.7, .01, 1.8)
}

function facetWall(s, M, f, width, y0, y1) {
  const nx = Math.max(4, Math.round(width / 1.25)), ny = 3, node = (i, j) => { const edge = !i || i === nx || !j || j === ny, q = hash(i * 7 + j * 31 + width); return V(-width / 2 + width * (i + (i && i < nx ? (q - .5) * .62 : 0)) / nx, y0 + (y1 - y0) * (j + (j && j < ny ? (hash(i * 13 + j * 5) - .5) * .6 : 0)) / ny, edge ? .02 : .04 + hash(i * 17 + j * 3) * .15) }
  const pos = [], nor = [], idx = [], tri = (...p) => { const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize(); p.forEach(v => { idx.push(pos.length / 3); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z) }) }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const [a, b, c, d] = [node(i, j), node(i + 1, j), node(i + 1, j + 1), node(i, j + 1)]; if (hash(i * 3 + j * 19) > .5) { tri(a, b, c); tri(a, c, d) } else { tri(a, b, d); tri(b, c, d) } }
  s.add(M.facetNavy, geometry(pos, nor, null, idx).applyMatrix4(f.matrix))
}

function mountainLedge(s, M, f, width) {
  const ridge = [[0, .3], [.13, .42], [.27, .74], [.38, .6], [.5, .84], [.6, .62], [.74, .98], [.87, .5], [1, .34]].map(([t, h]) => [(t - .5) * width, .94 + h * .78])
  ridge.slice(1).forEach(([x1, h1], i) => {
    const [x0, h0] = ridge[i], pos = [x0, .92, .21, x1, .92, .21, x1, h1, .21, x0, h0, .21], n = [0, 0, 1]
    s.add(M.ledge, geometry(pos, [...n, ...n, ...n, ...n], [x0 / .9, 0, x1 / .9, 0, x1 / .9, -(h1 - .92) / .9, x0 / .9, -(h0 - .92) / .9], [0, 1, 2, 0, 2, 3]).applyMatrix4(f.matrix))
    s.beam(M.uplight, f.at(x0, h0, .235), f.at(x1, h1, .235), .05, .025)
  })
}

function ribbonCanopy(s, M, f, width, reachOut) {
  const y = 2.78, half = width / 2, bow = (x, z, turn, k) => {
    const g = new T.CylinderGeometry(2.2, 2.2, .5, 8, 1, true, -.3, .6), m = new T.Matrix4().makeRotationY(turn).multiply(new T.Matrix4().makeTranslation(0, 0, -2.2 + (k % 2) * .07)).premultiply(new T.Matrix4().makeTranslation(x, y + .29 + ((k * 5) % 3) * .035, z))
    s.add(M.ribbonShade, g.clone().applyMatrix4(m).applyMatrix4(f.matrix)); const back = g.clone(), order = back.index.array; for (let i = 0; i < order.length; i += 3) [order[i], order[i + 1]] = [order[i + 1], order[i]]
    const n = back.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); s.add(M.ribbonShade, back.applyMatrix4(m).applyMatrix4(f.matrix))
  }
  const across = Math.round(width / 1.16), deep = Math.max(1, Math.round((reachOut - .3) / 1.16))
  for (let k = 0; k < across; k++) bow(-half + width * (k + .5) / across, reachOut, 0, k)
  for (const e of [-1, 1]) for (let k = 0; k < deep; k++) bow(e * half, .3 + (reachOut - .3) * (k + .5) / deep, e * Math.PI / 2, k + 1)
  const slats = Math.round((reachOut - .5) / .3)
  for (let k = 0; k < slats; k++) s.add(M.ribbonShade, box(width - .24, .13, .035, 0, y + .16 + k * .05, reachOut - .28 - k * .3).applyMatrix4(f.matrix))
  s.add(M.clubCeiling, box(width + .1, .05, reachOut, 0, CEIL - F - .1, reachOut / 2).applyMatrix4(f.matrix))
  for (let k = 0, n = Math.round(width / 1.3); k < n; k++) { const x = -half + width * (k + .5) / n; s.beam(M.uplight, f.at(x - .22, 3.34, reachOut - .2), f.at(x + .22, 3.52, reachOut - 1.1), .05, .045); s.tube(M.black, f.at(x, 3.42, reachOut - .65), f.at(x, CEIL - F - .1, reachOut - .65), .014); s.tube(M.black, f.at(x, y + .5, reachOut - .02), f.at(x, CEIL - F - .1, reachOut - .02), .012) }
}

function servingBar(s, M, { loop, centre, wall, out, width, deep, shows, food, piers }) {
  const f = localFrame(V(wall[0], F, wall[1]), out), put = (m, ...g) => s.add(M[m], ...g.map(q => q.applyMatrix4(f.matrix)))
  facetWall(s, M, f, width, .9, 3.72); mountainLedge(s, M, f, width - .1)
  if (piers) put('concrete', ...[-1, 1].map(k => chamfer(.34, CEIL - F, .7, .02, k * (width / 2 + .16), (CEIL - F) / 2, .35)))
  put('black', chamfer(width - .1, .9, .6, .01, 0, .45, .3)); put('bright', chamfer(width - .06, .04, .66, .006, 0, .92, .32))
  const bays = Math.round((width - 1) / 1.3); put('chiller', ...Array.from({ length: bays }, (_, i) => cooler((i - (bays - 1) / 2) * 1.3, .612, 1)))
  shows.forEach((show, i) => venueScreen(s, M, f.matrix, 'wide', show, (i - (shows.length - 1) / 2) * width / (shows.length + .15), 2.36, .23, .82))
  for (const x of [-.36, .36]) { s.place('club terminal', TERMINAL, M.black, f.matrix.clone().multiply(new T.Matrix4().makeTranslation(x * width, .94, .36))); placeKit(s, M, 'club bottles', GLASSWARE, f.matrix.clone().multiply(new T.Matrix4().makeTranslation(x * width * .5, .94, .4))) }
  counterRun(s, M, loop, false, centre, 'amberFacets', .74, 'quartzTop')
  loop.slice(1).forEach((b, i) => {
    const { f: g, length } = edgeFrame(loop[i], b, centre); if (length < 2.6) return
    const place = (kit, name, x, z, turn = 0) => placeKit(s, M, name, kit, g.matrix.clone().multiply(new T.Matrix4().makeRotationY(turn).setPosition(x, 1.1, z)))
    if (food) { const n = Math.floor((length - .4) / 1.5); for (let k = 0; k < n; k++) place(GUARD, 'club food guard', (k - (n - 1) / 2) * 1.5, -.12) } else { place(TAPS, 'club taps', -.85, -.36, Math.PI); s.place('club terminal', TERMINAL, M.black, g.matrix.clone().multiply(new T.Matrix4().makeRotationY(Math.PI).setPosition(1.1, 1.1, -.4))) }
    if (!food) { const n = Math.floor((length - .3) / .82); for (let k = 0; k < n; k++) placeKit(s, M, 'club tall chair', CHAIRS.tall, g.matrix.clone().multiply(new T.Matrix4().makeTranslation((k - (n - 1) / 2) * .82, 0, .5))) }
  })
  ribbonCanopy(s, M, f, width - .1, deep)
}

function bars(s, M) {
  servingBar(s, M, { loop: [[-3.3, 99.9], [-3.3, 97.9], [-1.7, 97], [5.1, 97], [6.7, 97.9], [6.7, 99.9]], centre: [1.7, 99.4], wall: [1.7, 99.88], out: V(0, 0, -1), width: 9.3, deep: 2.75, shows: [2, 0, 5], food: true, piers: true })
  servingBar(s, M, { loop: [[WEST, 86.8], [-31.5, 86.8], [-30.4, 88.2], [-30.4, 92.2], [-31.5, 93.6], [WEST, 93.6]], centre: [-33.4, 90.2], wall: [WEST + .01, 90.2], out: V(1, 0, 0), width: 6.6, deep: 3.4, shows: [3, 1] })
  const { west, north, south } = PANTRY
  servingBar(s, M, { loop: [[west, north], [20.7, north], [19.6, 88.6], [19.6, 91.7], [20.7, south], [west, south]], centre: [21.9, 90.15], wall: [west - .01, 90.15], out: V(-1, 0, 0), width: 5.5, deep: 2.6, shows: [4, 2] })
  for (const [a, b, toward] of [[[west, north], [west, south], [west - 1, 90]], [[west, south], [HALL.west, south], [24, south + 1]], [[HALL.west, HALL.south + .1], [HALL.west, south], [HALL.west + 1, 91]], [[west, north], [HALL.west, north], [24, north - 1]]]) upright(s, M.ochreWall, a, b, F, CEIL, toward, 2.4)
}

function fieldWall(s, M) {
  seatPassages(s, M, { south: true, floor: 'amberFloor', jamb: 'clubWall', signs: ['C7   C6', 'C8   C7', 'C9   C8', 'C10   C9'] })
  for (const [x, count, shows] of [[-27.6, 3, [1, 3, 6]], [0, 0, []], [24.2, 1, [4]]]) {
    if (!count) continue
    const a = angleOf(x, FRONT, true), f = localFrame(at(a, FRONT, F), outward(a)), pitch = 2
    shows.forEach((show, i) => venueScreen(s, M, f.matrix, 'wide', show, (i - (count - 1) / 2) * pitch, 2.55, .03, 1.18))
    for (let i = 0, n = count * 2 - (count > 1 ? 0 : 0); i < n; i++) placeKit(s, M, 'club leather bench', LEATHER, f.matrix.clone().multiply(new T.Matrix4().makeRotationY(Math.PI).setPosition((i - (n - 1) / 2) * 1.2, 0, .36)))
    for (let i = 0; i < count; i++) placeKit(s, M, 'club drum table', DRUM, f.matrix.clone().multiply(new T.Matrix4().makeTranslation((i - (count - 1) / 2) * 2.2, 0, 1.25)))
  }
  for (const [x, prints] of [[-14.6, [0, 2, 5]], [0, [7, 3, 1]], [14.6, [4, 6, 0]]]) {
    const a = angleOf(x, FRONT, true), f = localFrame(at(a, FRONT, F), outward(a))
    prints.forEach((p, i) => { wallPrint(s, M, f.matrix, p, (i - 1) * 2.9, 1.75, .01, 1.9); s.add(M.black, rod(.09, .2, (i - 1) * 2.9, 3.25, .5, 12).applyMatrix4(f.matrix)); s.add(M.lamp, rod(.07, .012, (i - 1) * 2.9, 3.145, .5, 12).applyMatrix4(f.matrix)) })
  }
}

function furniture(s, M) {
  const barrels = (x, z, n, r, turn) => { placeKit(s, M, 'club drum table', DRUM, spin(x, z, 0)); for (let k = 0; k < n; k++) { const q = turn + k * 2 * Math.PI / n; placeKit(s, M, 'club barrel chair', BARREL, spin(x + r * Math.sin(q), z + r * Math.cos(q), q)) } }
  const group = (x, z, turn) => {
    placeKit(s, M, 'club curved sofa', CURVED_SOFA, spin(x, z, turn))
    for (const [dx, dz] of [[0, .3], [.5, .62], [-.42, .72]]) { const p = V(dx, 0, dz).applyAxisAngle(UP, turn); placeKit(s, M, 'club drum table', DRUM, spin(x + p.x, z + p.z, 0)) }
    for (const q of [-.62, 0, .62]) { const p = V(Math.sin(q) * 1.75, 0, -Math.cos(q) * 1.75).applyAxisAngle(UP, turn); placeKit(s, M, 'club barrel chair', BARREL, spin(x + p.x, z + p.z, turn + Math.PI - q)) }
  }
  const groups = [[1.7, 91.9, 0], [-14.6, 91.4, Math.PI / 2], [13.3, 91.2, -Math.PI / 2]], pods = [[-22.6, 90.4], [-8.4, 93.6], [8.2, 93.6], [-22.8, 94.6], [31.4, 92.6]]
  groups.forEach(g => group(...g)); pods.forEach(([x, z], i) => barrels(x, z, 4, .98, i * .5 + .3))
  const set = (kind, x, z, turn) => { placeKit(s, M, `club square ${kind} table`, TOPS[kind], spin(x, z, turn)); const r = kind === 'low' ? .78 : .7; for (let k = 0; k < 4; k++) { const q = turn + k * Math.PI / 2 + (hash(x * 3 + z + k) - .5) * .2; placeKit(s, M, `club ${kind} chair`, CHAIRS[kind], spin(x + r * Math.sin(q), z + r * Math.cos(q), q)) } }
  const taken = [...groups.map(([x, z]) => [x, z, 3.1]), ...pods.map(([x, z]) => [x, z, 1.7]), ...COLUMNS.map(([x, z]) => [x, z, .7]), [1.7, 97.6, 3.4], [-1.6, 97.6, 2.4], [5, 97.6, 2.4]]
  for (let i = 0; i < 20; i++) for (let j = 0; j < 5; j++) { const x = -28.4 + i * 2.5 + (j % 2) * .7, z = 88.2 + j * 2.05; if (x < 15.9 && z < southEdge(x) - 2.6 && !(x < -28 && z < 95) && taken.every(([p, q, r]) => Math.hypot(x - p, z - q) > r + 1.05)) set((i * 3 + j) % 5 < 3 ? 'tall' : 'low', x, z, hash(i * 7 + j) * .5) }
  for (const [x, z] of [[23.2, 96.7], [26.9, 96.5]]) set('tall', x, z, .785)
  const wallAngle = Math.atan2(1, 27)
  for (let i = 0; i < 5; i++) { const x = -24.9 + i * 1.2; placeKit(s, M, 'club leather bench', LEATHER, spin(x, southEdge(x) - .36, -wallAngle)); if (i % 2) placeKit(s, M, 'club drum table', DRUM, spin(x, southEdge(x) - 1.35, 0)) }
  for (const x of [-10.9, 11.8, 15.4]) placeKit(s, M, 'club rail table', RAIL_TABLE, spin(x, southEdge(x) - .55, x > 0 ? .1 : -wallAngle))
  for (const [x, z] of [[-33.3, 97.9], [-4.6, 99.2], [25.3, 86.7], [35.5, 96.3], [38, 89.4]]) placeKit(s, M, 'suite plant', PLANT, spin(x, z, 0))
  exitDoor(s, M, localFrame(V(-16.4, F, southEdge(-16.4) - .02), V(wallAngle, 0, -1).normalize()))
  for (const [x, i] of [[-31.6, 2], [-23.7, 0], [-21.2, 5], [-12.1, 3], [-9.4, 7], [-6.4, 1]]) wallPrint(s, M, localFrame(V(x, F, southEdge(x) - .012), V(wallAngle, 0, -1).normalize()).matrix, i, 0, 1.95, .01, 1.75)
}

function overhead(s, M) {
  const covered = (x, z) => (x > -3.8 && x < 7.2 && z > 96.2) || (x < -30 && z > 86 && z < 94.4) || (x > 19 && x < 26 && z > 86.5 && z < 93.8), inHall = (x, z) => x > HALL.west - .3 && z < HALL.south + .4
  for (let x = WEST + 1.6; x < EAST - 1; x += 2.9) { const z0 = frontAt(x) + .1, z1 = southEdge(x) - .1; s.beam(M.clubJoist, V(x, CEIL - .13, z0), V(x, CEIL - .13, z1), .16, .26) }
  for (const [z, d, x0, x1] of [[88.4, .52, -30, 19], [94.9, .44, -33, 34]]) { s.tube(M.clubDuct, V(x0, CEIL - .55, z), V(x1, CEIL - .55, z), d); for (let x = x0 + 2; x < x1; x += 4.4) s.block(M.galvanised, V(x, CEIL - .55 - d / 2, z), .5, .04, .2) }
  for (const [z, w] of [[86.1, .08], [86.35, .05], [91.9, .1]]) s.tube(M.black, V(-30, CEIL - .34, z), V(z > 90 ? 18.6 : 25, CEIL - .34, z), w)
  for (let i = 0, x = WEST + 3; x < EAST - 1; i++, x += 2.9) for (const z of [85.3, 87.6, 90.4, 93.2, 96]) if (!covered(x, z) && !inHall(x, z) && z > frontAt(x) + .7 && (i + Math.round(z)) % 2) placeKit(s, M, 'club pendant', PENDANT, spin(x, z, 0, F + 2.82))
  for (const [x, z] of [[33.6, 84.6], [36.6, 84.6], [36.6, 87.6], [37.5, 90.8], [37.5, 95.2], [33.4, 88]]) placeKit(s, M, 'club pendant', PENDANT, spin(x, z, 0, F + 2.82))
}

export function amberClub(s, M) {
  for (const build of [shell, outerWall, arrival, bars, fieldWall, furniture, overhead]) build(s, M)
}
