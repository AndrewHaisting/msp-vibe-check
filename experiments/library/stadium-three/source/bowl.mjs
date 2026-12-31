import * as T from 'three'
import { V, UP, Section, geometry, facing, box, chamfer, merge, mix, face } from './kit.mjs'
import { LEVEL, PLAZA, roofY, ridgeY, ridgeZ } from './survey.mjs'
import { mount, letters } from './letters.mjs'
import { wordmark } from './mark.mjs'
import { localFrame, BIN, rod, rodX } from './entries.mjs'
import { ceremonialHorn, skolDrum, sectionFlag } from './traditions.mjs'
import { sidelineBlock, streetConcourse, overheadServices, columnMarks, guard, guardLine, tables, kiosk, standBay, restroomBay } from './concourse.mjs'
import { castBeam, suiteHall, hallPrint, wallPrint, columnDirectory, clubTerrace } from './lounge.mjs'
import { loftSuite, LOFT } from './suite.mjs'
import { lobbyWall, lobbyServices, arrivalWalk } from './lobby.mjs'
import { upperClub, underUpperClub, clubSpan, UPPER_CLUB } from './upperclub.mjs'
import { amberClub } from './amberclub.mjs'
import { skyClub } from './skyclub.mjs'
import { southClub, HOUSE } from './southclub.mjs'
import { sidelineHalls } from './halls.mjs'
import { outerStands, room } from './stands.mjs'
import { sectionAt, upperSectionAt, upperStand, number, signTint, sectionBlade, castColumn, beltLine } from './wayfinding.mjs'
import { at, outward, sweep, ring, samples, advance, lengthOf, radiusAt, reach, yaw, angleOf, rad, outline, clearance, SIDE_ANGLE, NORTH, SOUTH, UPPER, TERRACE, CLUB, DECK } from './plan.mjs'
import { tier, AISLES, DOORWAYS } from './tiers.mjs'
import { boxBand, pressBand, splitBand, STOOL } from './boxes.mjs'

const SUITE_DOOR = {
  leaf: merge([chamfer(.96, 2.13, .05, .006, 0, 1.075, .03)]),
  frame: merge([chamfer(.07, 2.2, .1, .006, -.52, 1.1, .04), chamfer(.07, 2.2, .1, .006, .52, 1.1, .04), chamfer(1.11, .07, .1, .006, 0, 2.2, .04), chamfer(2.6, .1, .03, .004, 0, .05, .01), chamfer(.3, .3, .03, .004, .82, 1.55, .02)]),
  pull: merge([chamfer(.03, .32, .035, .006, .38, 1.05, .09), chamfer(.24, .05, .012, .003, 0, 1.92, .058)]),
  plate: merge([chamfer(.17, .1, .012, .002, .82, 1.58, .04)]),
}

const mainSouth = x => angleOf(x, DECK.club, true)
const LOFT_CENTRE = 182.4, LOFT_SPAN = [LOFT_CENTRE - reach(LOFT_CENTRE, 3.55, LOFT.room), LOFT_CENTRE + reach(LOFT_CENTRE, 3.55, LOFT.room)]
const LEVELS = { exec: 7.75, club: 11.75, suites: LEVEL.suites - .1 }

function deck(s, M, a, b, d0, d1, y, t = .7, top = M.concrete) {
  const g = ring(a, b, d1)
  sweep(s, top, g, [[d0, y], [d1, y]], 6)
  sweep(s, M.concrete, g, [[d0, y - t], [d1, y - t]], 6, true)
  sweep(s, M.concrete, g, [[d0, y - t], [d0, y]], 6)
  sweep(s, M.concrete, g, [[d1, y - t], [d1, y]], 6, true)
  if (b - a < 360) for (const [e, k] of [[a, -1], [b, 1]]) s.add(M.concrete, facing(at(e, d0, y - t), at(e, d1, y - t), at(e, d1, y), at(e, d0, y), outward(e + 90 * k), 6))
}

function doorRow(s, M, bounds, front, d, y, prints = 3) {
  for (let i = 1; i < bounds.length; i++) {
    const [a, b] = [bounds[i - 1], bounds[i]], c = (a + b) / 2, half = at(a, front, 0).distanceTo(at(b, front, 0)) / 2, f = localFrame(at(c, front, y), outward(c)).matrix.multiply(new T.Matrix4().makeTranslation(half - .85, 0, d + .04 - front))
    for (const [part, mat] of [['leaf', M.walnut], ['frame', M.trim], ['pull', M.bright], ['plate', M.gold]]) s.place('suite door ' + part, SUITE_DOOR[part], mat, f)
    if (i % prints === 1) hallPrint(s, M, f, i / prints | 0)
  }
}

function stoolRing(s, M, centre, r, n, turn) {
  for (let k = 0; k < n; k++) { const q = turn * 1.7 + k * 2 * Math.PI / n; for (const [part, g] of Object.entries(STOOL)) s.place('box stool ' + part, g, M[part], new T.Matrix4().makeRotationY(q).setPosition(centre.x + r * Math.sin(q), centre.y, centre.z + r * Math.cos(q))) }
}

function seatingRibbon(s, M, a, b, d, y, h = .95) {
  const g = ring(a, b, d, 2), pos = [], uv = [], nor = [], idx = []
  let run = 0
  g.forEach((q, i) => {
    if (i) run += at(q, d, y).distanceTo(at(g[i - 1], d, y))
    const p = at(q, d, y), n = outward(q).negate()
    pos.push(p.x, y, p.z, p.x, y + h, p.z); nor.push(n.x, 0, n.z, n.x, 0, n.z); uv.push(run / 16, 1, run / 16, 0)
    if (i) idx.push(i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2 - 1)
  })
  s.add(M.ribbon, geometry(pos, nor, uv, idx))
  sweep(s, M.black, g, [[d + .16, y + h + .03], [d - .01, y + h + .03], [d - .01, y - .03], [d + .16, y - .03]], 4, true)
}

function premiumLevels(s, M) {
  const S = LEVELS.suites, base = { front: DECK.club, floor: PLAZA, room: 11.3, palette: 'main', brow: 2.26, sign: 2 }
  const xs = list => list.map(x => angleOf(x, DECK.club))
  const evenly = (x0, x1, n) => Array.from({ length: n + 1 }, (_, i) => x0 + (x1 - x0) * i / n)
  const mainDoors = bounds => doorRow(s, M, bounds, DECK.club, 42.74, PLAZA + .012, 4)
  boxBand(s, M, { ...base, bounds: xs(evenly(-33.4, 33.4, 15)), label: 'NORSEMAN' }); mainDoors(xs(evenly(-33.4, 33.4, 15)))
  const south = list => list.map(mainSouth)
  boxBand(s, M, { ...base, bounds: south(evenly(33.4, 5.4, 6)), label: 'NORSEMAN', number: 16 })
  boxBand(s, M, { ...base, bounds: south(evenly(-5.4, -33.4, 6)), label: 'NORSEMAN', number: 22 }); mainDoors(south(evenly(33.4, 5.4, 6))); mainDoors(south(evenly(-5.4, -33.4, 6)))
  pressBand(s, M, { bounds: south([5.4, 0, -5.4]), front: 30, floor: PLAZA, height: 2.28, room: 6 })
  for (const [side, place] of [[1, xs], [-1, south]]) for (const k of [-1, 1]) {
    const span = (x0, x1) => place(k * side > 0 ? [k * x0, k * x1] : [k * x1, k * x0])
    boxBand(s, M, { ...base, sign: 0, kind: 'plain', bounds: span(33.4, 40.6) })
    boxBand(s, M, { ...base, sign: 0, kind: 'lounge', bounds: span(40.6, 49) })
    boxBand(s, M, { ...base, sign: 0, kind: 'plain', bounds: span(49, 53.9) })
  }
  const exec = angleOf(31, 17.4, true)
  boxBand(s, M, { bounds: splitBand(exec, 360 - exec, 17.4, 5.17), front: 17.4, floor: LEVELS.exec, room: 11.9, palette: 'exec', brow: 1.98 })
  doorRow(s, M, splitBand(exec, 360 - exec, 17.4, 5.17), 17.4, 29.36, LEVELS.exec + .012, 99)
  for (const [a, b] of [[SOUTH[0], exec], [360 - exec, SOUTH[1]]]) pressBand(s, M, { bounds: splitBand(a, b, 17.4, 6), front: 17.45, floor: 6.75, height: 2.75, room: 3.6 })
  const upper = { front: DECK.suites, floor: S, room: DECK.hall - DECK.suites, palette: 'upper' }
  const rows = [[...NORTH, 'SUITE', 1], [SIDE_ANGLE, 90.8, 'SUITE', 40], [172.5, LOFT_SPAN[0], 'SUITE', 23], [LOFT_SPAN[1], SOUTH[1], 'SUITE', 28], [SOUTH[1], 205, 'SUITE', 36]]
  for (const [a, b, label, number] of rows) {
    const bounds = splitBand(a, b, DECK.suites, 4.62)
    boxBand(s, M, { ...upper, bounds, label, number }); doorRow(s, M, bounds, DECK.suites, DECK.hall + .1, S)
    sweep(s, M.panelwall, ring(a, b, DECK.hall), [[DECK.hall + .1, S], [DECK.hall + .1, 32.6]], 6, true)
  }
  loftSuite(s, M, at(LOFT_CENTRE, LOFT.room, LOFT.floor), outward(LOFT_CENTRE))
  for (const q of LOFT_SPAN) { const f = localFrame(at(q, LOFT.front, S), outward(q)); s.add(M.concrete, chamfer(.3, 3.6, 11.5, .01, 0, 1.25, 5.75).applyMatrix4(f.matrix)) }
  pressBand(s, M, { bounds: splitBand(121, 172.5, DECK.suites, 7), front: DECK.suites, floor: S, height: 2.72, room: 8 })
  pressBand(s, M, { bounds: splitBand(121, 172.5, DECK.loge, 6.5), front: DECK.loge, floor: 30.95, height: 4, room: 4 })
  clubTerrace(s, M, [-75.8, -43.2], [DECK.club, DECK.suites], [19.35, S])
  for (const [a, b] of Object.values(CLUB)) { const g = ring(a, b, 45.7); sweep(s, M.concrete, g, [[45.7, 25.9], [45.7, 27.22], [46, 27.22]], 5); sweep(s, M.pad, g, [[45.66, 26.12], [45.66, 27.1]], 5) }
  for (const [a, word] of [[-27, 'SKOL'], [-5, 'MINNESOTA'], [5, 'SKOL'], [27, 'MINNESOTA'], [50, 'SKOL'], [72, 'MINNESOTA'], [135, 'SKOL'], [155, 'MINNESOTA'], [175, 'SKOL'], [185, 'MINNESOTA'], [208, 'SKOL'], [222, 'MINNESOTA']]) { const f = localFrame(at(a, 45.62, 26.34), outward(a).negate()); s.add(M.snow, letters(word, { size: .56, depth: .02, align: .5, weight: .24 }).applyMatrix4(f.matrix)) }
}

const inHouse = (p, pad = 0) => p.z > 60 && p.x > HOUSE.west - pad && p.x < HOUSE.east + pad && p.z < HOUSE.south + pad
const HOUSE_ANGLES = [angleOf(HOUSE.east, 46.5, true), angleOf(HOUSE.west, 46.5, true)]

function houseHollow() {
  const [a, b] = HOUSE_ANGLES, side = q => ring(...q, 46).map(a => at(a, 45.5, 0))
  return [...side([90, a]), V(HOUSE.east, 0, HOUSE.south - .1), V(HOUSE.west, 0, HOUSE.south - .1), ...side([b, 270])]
}

function houseShell(s, M) {
  const low = 12.42, high = PLAZA - .6, [a, b] = HOUSE_ANGLES, [p, q] = [a, b].map(e => at(e, 46.4, 0))
  const corner = [V(HOUSE.east, 0, HOUSE.south), V(HOUSE.west, 0, HOUSE.south)]
  for (const [m, n, out] of [[p, corner[0], V(1, 0, 0)], [corner[0], corner[1], V(0, 0, 1)], [corner[1], q, V(-1, 0, 0)]]) s.add(M.panelwall, facing(m.clone().setY(low), n.clone().setY(low), n.clone().setY(high), m.clone().setY(high), out, 6))
  lobbyWall(s, M, t => localFrame(V(HOUSE.west + t, low, HOUSE.south + .03), V(0, 0, 1)), HOUSE.east - HOUSE.west, 2)
  for (const [k, m] of [[1, p], [-1, q]]) lobbyWall(s, M, t => localFrame(V(k * (HOUSE.east + .03), low, m.z + t), V(k, 0, 0)), HOUSE.south - m.z)
  const arc = (from, to, first) => lobbyWall(s, M, t => { const e = advance(from, t, 46.5); return localFrame(at(e, 46.53, low), outward(e)) }, lengthOf(from, to, 46.5), first)
  arc(102, 148, 0); arc(b + .3, 208, 3)
  for (let x = HOUSE.west + 3; x < HOUSE.east; x += 3.4) for (const z of [101.2, 104.6, 108]) { const c = V(x, PLAZA - .66, z); if (z < 111 - Math.max(0, x + 32) * .13) s.block(M.lamp, c, 1.5, .05, .16) }
}

function structure(M) {
  const s = new Section('Concourses and bowl structure'), S = LEVELS.suites
  deck(s, M, -90, 270, DECK.concourse, 46, PLAZA - .02, .7, M.floor)
  const loop = ring(-90, 270, 46).slice(0, -1).map(a => at(a, 45.5, PLAZA - .03))
  const shell = outline.map(([x, z]) => V(x, 0, z))
  const floor = y => {
    s.add(M.floor, face(shell.map(p => p.clone().setY(y)), UP, { tile: 8, holes: [loop.map(p => p.clone().setY(y))] }))
    s.add(M.lining, face(shell.map(p => p.clone().setY(y - .6)), UP, { tile: 8, holes: [loop.map(p => p.clone().setY(y - .6))], flip: true }))
  }
  floor(PLAZA - .03)
  shell.forEach((p, i) => { const q = shell[(i + 1) % shell.length]; s.add(M.precast, facing(p.clone().setY(PLAZA - .63), q.clone().setY(PLAZA - .63), q.clone().setY(PLAZA - .03), p.clone().setY(PLAZA - .03), mix(p, q, .5), 5)) })
  const street = [[-122.5, 0], [-134, -45.4], [-135.2, -56.3], [-128, -63.6], [-98.4, -95.6], [-84.1, -112.9], [28.5, -111.3], [87.3, -95.4], [128.2, -64.9], [134.2, -13.8], [135.4, 0], [136.7, 21.9], [130.8, 42.9], [99.4, 96.7], [67, 99.8], [-32.5, 113.7], [-101.8, 87.2]]
  const inner = ring(-90, 90, 46).map(a => at(a, 45.5, 0)), outerSouth = houseHollow()
  for (const [y, outline, hollow] of [[10.24, street.slice(0, 11), inner], [12.42, [...street.slice(10), street[0]], outerSouth]]) {
    const loop = [...outline.flatMap(([x, z]) => (x > 135 ? [.985] : x > 98 ? [.995] : x > 60 && z > 0 ? [.995, 1.009] : z > 0 ? [1.009] : [1.005]).map(reach => V(x * reach, y, z * reach))), ...hollow.slice().reverse().map(p => p.clone().setY(y))]
    s.add(M.floor, face(loop, UP, { tile: 8 }), face(loop, UP, { tile: 8, offset: -.3, flip: true }))
  }
  for (const [a, b, y] of [[0, 1, 10.2], [1, 2, 10.2], [2, 3, 10.2], [3, 4, 10.2], [4, 5, 10.2], [15, 16, 12.4], [16, 0, 12.4]]) {
    const [p, q] = [street[a], street[b]].map(([x, z]) => V(x * .998, y, z * .998)), up = V(0, PLAZA - .4 - y, 0)
    s.add(M.concrete, facing(p, q, q.clone().add(up), p.clone().add(up), mix(p, q, .5).setY(0).negate(), 5))
  }
  const eastRun = shell[11].clone().sub(shell[10]), eastWall = z => shell[10].clone().multiplyScalar(.997).addScaledVector(eastRun, (z - shell[10].z) / eastRun.z)
  for (const [from, to, y] of [[-15.6, 0, 10.2], [0, 23.4, 12.4]]) {
    const [p, q] = [eastWall(from), eastWall(to)]
    s.add(M.concrete, facing(p.clone().setY(y), q.clone().setY(y), q.clone().setY(PLAZA - .5), p.clone().setY(PLAZA - .5), V(-1, 0, 0), 5))
  }
  for (const [a, b] of [[7, 8], [8, 9]]) {
    const [p, q] = [street[a], street[b]].map(([x, z]) => V(x * .992, 0, z * .992)), inside = mix(p, q, .5).negate()
    s.add(M.concrete, facing(p.clone().setY(10.2), q.clone().setY(10.2), q.clone().setY(12.1), p.clone().setY(12.1), inside, 5), facing(p.clone().setY(12.1), q.clone().setY(12.1), q.clone().multiplyScalar(1.006).setY(12.1), p.clone().multiplyScalar(1.006).setY(12.1), UP, 5))
  }
  for (const [end, edge] of [[90, street[10]], [-90, street[0]]]) {
    const p = at(end, 45.5, 0).setZ(.02), q = V(edge[0], 0, .02), n = Math.round(p.distanceTo(q) / 1.6)
    s.add(M.concrete, facing(p.clone().setY(10.24), q.clone().setY(10.24), q.clone().setY(12.42), p.clone().setY(12.42), V(0, 0, -1), 5))
    guardLine(s, M, Array.from({ length: n + 1 }, (_, k) => mix(p, q, .02 + .96 * k / n).setY(12.42).setZ(.14)))
  }
  for (const [a, b] of [[30.2, 90], [-90, -34.2]]) sweep(s, M.panelwall, ring(a, b, 46.5), [[46.5, 10.24], [46.5, PLAZA - .6]], 6, true)
  sweep(s, M.panelwall, ring(90, 100, 46.5), [[46.5, 12.42], [46.5, PLAZA - .6]], 6, true)
  for (const a of ring(33, 148, 56, 3.8)) for (const d of [49.5, 55.5, 61.5, 67.5, 73.5]) {
    const p = at(a, d, PLAZA - .66)
    if (!inHouse(p, 1) && within(street.map(([x, z]) => [x * .96, z * .96]), p.x, p.z)) s.block(M.lamp, p, 1.5, .05, .16, -a * rad)
  }
  const brow = [street[15], street[16]].map(([x, z]) => V(x * .999, 0, z * .999)).concat(shell[16].clone().multiplyScalar(.998), shell[15].clone().multiplyScalar(.998))
  for (const [m, y, n] of [[M.floor, PLAZA - .034, 1], [M.lining, PLAZA - .604, -1]]) s.add(m, facing(...brow.map(p => p.clone().setY(y)), V(0, n, 0), 8))
  for (const [from, to] of [[100, HOUSE_ANGLES[0]], [HOUSE_ANGLES[1], 262]]) sweep(s, M.panelwall, ring(from, to, 46.5), [[46.5, 12.42], [46.5, PLAZA - .6]], 6, true)
  for (const a of ring(150, 210, 50, 3.4)) for (const d of [48.2, 53, 58]) { const p = at(a, d, PLAZA - .66); if (!inHouse(p, 1)) s.block(M.lamp, p, 1.5, .05, .16, -a * rad) }
  deck(s, M, ...UPPER, 46.1, DECK.edge + .9, LEVEL.upper, .7, M.floor)
  deck(s, M, ...TERRACE, 46.1, 50.6, LEVEL.upper, .5, M.floor)
  for (const [a, b, d] of [[-76, 205, 48.7], [205, 230, 46]]) deck(s, M, a, b, d, DECK.edge, S)
  premiumLevels(s, M)
  deck(s, M, ...NORTH, 32.8, 43.6, LEVELS.club, .5, M.floor)
  skyClub(s, M)
  const helpers = { at, outward, ring, advance, length: lengthOf, span: UPPER }
  suiteHall(s, M, helpers, { spans: [[-76, 205]], y: S, from: DECK.hall + .1, to: DECK.edge - .5, avoid: LOFT_CENTRE }, sweep)
  const club = clubSpan(52.1), amber = clubSpan(52.1, true)
  for (const [a, b, top] of [[SOUTH[0], amber[0], 27.4], [...amber, UPPER_CLUB.slab + .02], [amber[1], SOUTH[1], 27.4], [NORTH[0], club[0], 27.4], [club[1], NORTH[1], 27.4], [club[0], angleOf(-30.2, 52.1), UPPER_CLUB.slab + .02], [angleOf(-19.8, 52.1), club[1], UPPER_CLUB.slab + .02]]) sweep(s, M.concrete, ring(a, b, 52), [[52.1, PLAZA + 5.2], [52.1, top]], 6, true)
  const bypass = [at(angleOf(-30.2, 52.1), 52.1, 0), V(-30, 0, -89.72), V(-20, 0, -89.72), at(angleOf(-19.8, 52.1), 52.1, 0)]
  bypass.slice(1).forEach((q, i) => { const p = bypass[i], level = (v, y) => v.clone().setY(y), out = V(p.z - q.z, 0, q.x - p.x); s.add(M.concrete, facing(level(p, PLAZA + 5.2), level(q, PLAZA + 5.2), level(q, UPPER_CLUB.slab + .02), level(p, UPPER_CLUB.slab + .02), out.z > 0 ? out.negate() : out, 6)) })
  sidelineHalls(s, M, NORTH, SOUTH)
  sidelineBlock(s, M, helpers, [-34, 30], 10.24, ['stand', 'restroom', 'timber', 'mural', 'stand', 'restroom', 'timber', 'stand', 'mural', 'restroom', 'timber', 'stand', 'restroom', 'mural', 'timber', 'stand'].map(kind => [kind, 'CONCESSIONS']))
  streetConcourse(s, M, helpers, [-34, 30], 10.24)
  const ease = a => { const q = Math.min(...[0, 180, 360].map(k => Math.abs(a - k))), t = Math.max(0, Math.min(1, (17 - q) / 7)); return 5.4 * t * t * (3 - 2 * t) }
  const spans = [clubSpan(54), clubSpan(54, true)], ramp = t => { const q = Math.max(0, Math.min(1, t)); return q * q * (3 - 2 * q) }, beneath = a => Math.max(...spans.map(([lo, hi]) => ramp((a - lo + 6.5) / 5) * ramp((hi + 6.5 - a) / 5)))
  const lowered = (a, y) => y < 22.5 || y > 26.9 ? y : y + (20.95 + (y - 23.2) * .3 - y) * beneath(a)
  overheadServices(s, M, { ...helpers, at: (a, d, y) => at(a, d + ease(a), lowered(a, y)), soffit: a => beneath(a) > .98 ? UPPER_CLUB.slab : 27 })
  upperClub(s, M)
  amberClub(s, M)
  outerStands(s, M)
  houseShell(s, M)
  southClub(s, M, DOORWAYS)
  for (const span of [[-34, 30], [100, HOUSE_ANGLES[0] - 1.6], [HOUSE_ANGLES[1] + 1.6, 212]]) lobbyServices(s, M, helpers, span)
  arrivalWalk(s, M, V(26, 12.5, 107.6), V(.14, 0, 1), 7, 3.4, 'SOUTH GATE')
  arrivalWalk(s, M, V(-6, 10.43, -113.1), V(0, 0, -1), 6, 3.3, 'NORTH GATE')
  arrivalWalk(s, M, V(-34, 10.48, -113.3), V(0, 0, -1), 4, 3.3, 'NORTH GATE')
  for (const [y, d0, d1] of [[27.3, 53, 62], [32.5, 58.4, 61]]) ring(...UPPER, d1, 9).forEach((a, i) => { if (i) for (const e of d1 - d0 > 5 ? [.2, .5, .8] : [.5]) { const p = at(a, d0 + (d1 - d0) * e, y - .12); if (y < 28 && underUpperClub(p)) p.setY(UPPER_CLUB.slab - .1); s.block(M.lamp, p, 5.5, .08, .32, yaw(a)) } })
  for (const [a, b] of [CLUB.north, CLUB.south, CLUB.northwest, CLUB.southwest, CLUB.southeast, CLUB.northeast]) seatingRibbon(s, M, a, b, DECK.club - .18, 18.98)
  seatingRibbon(s, M, ...SOUTH, 18.72, 9.6, .78)
  for (const [a, b] of [[-76, 90.8], [121, 230], TERRACE]) seatingRibbon(s, M, a, b, DECK.loge - .18, 30.25)
  bowlFrame(s, M)
  for (const [a, text] of [[-108, 'CORNER BAR'], [-122, 'BEVERAGE MARKET'], [-81.5, '1ST AND FRY']]) kiosk(s, M, at(a, 40.4, PLAZA), outward(a), text)
  for (const [name, d, y] of [['lower west', 34.1, PLAZA], ['lower east', 34.1, PLAZA], ['loge north', 46.4, LEVEL.upper], ['loge south', 46.4, LEVEL.upper], ['loge southwest', 46.4, LEVEL.upper]]) {
    const list = AISLES[name]
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1] + reach(list[i - 1] + .1, .75, d), b = list[i] - reach(list[i] - .1, .75, d), n = Math.max(2, Math.round(lengthOf(a, b, d) / 1.55))
      guard(s, M, at, outward, Array.from({ length: n + 1 }, (_, k) => a + (b - a) * k / n), d, y)
    }
  }
  const line = (a, d0, d1, y) => { const n = Math.max(1, Math.round((d1 - d0) / 1.5)); return Array.from({ length: n + 1 }, (_, k) => at(a, d0 + (d1 - d0) * k / n, y)) }
  const lip = DECK.edge + .75, run = (a, b, d) => ring(a, b, d, 1.6)
  guard(s, M, at, outward, run(UPPER[0] + .1, UPPER[1] - .1, lip), lip, LEVEL.upper)
  guard(s, M, at, outward, run(UPPER[0] + .1, UPPER[1] - .1, DECK.edge - .15), DECK.edge - .15, S)
  guard(s, M, at, outward, run(90.9, 120.9, 46.3), 46.3, LEVEL.upper); guard(s, M, at, outward, run(90.9, 120.9, 48.9), 48.9, S); guard(s, M, at, outward, run(205.2, 229.8, 46.2), 46.2, S)
  guardLine(s, M, line(-75.9, 50.4, lip, LEVEL.upper)); guardLine(s, M, line(229.9, 51, lip, LEVEL.upper)); guard(s, M, at, outward, run(230, 253.9, 50.4), 50.4, LEVEL.upper); guardLine(s, M, line(253.9, 46.3, 50.4, LEVEL.upper))
  guardLine(s, M, line(229.9, 50, DECK.edge - .15, S))
  for (const name of ['lower west', 'lower east']) for (const a of AISLES[name].slice(1, -1)) {
    const q = ((a + 90) % 360) - 90
    if (!Object.values(CLUB).some(([lo, hi]) => q > lo && q < hi)) continue
    sectionBlade(s, M, localFrame(at(a, 40.2, PLAZA + 3.5), outward(a)), 23.6, [sectionAt(a - reach(a, 3.5, 40)), sectionAt(a + reach(a, 3.5, 40))])
  }
  for (const a of AISLES['lower north'].slice(1, -1)) sectionBlade(s, M, localFrame(at(a, 33.4, 14.95), outward(a)), 15.6, [sectionAt(a - reach(a, 3.5, 40)), sectionAt(a + reach(a, 3.5, 40))])
  for (const [from, to] of [[33, 45], [135, 147], [213, 225], [315, 327]]) beltLine(s, M, Array.from({ length: 7 }, (_, i) => at(from + (to - from) * i / 6, 38.6, PLAZA)))
  tierCheeks(s, M)
  hornBalcony(s, M)
  skolDrum(s, M, localFrame(at(-99, 38.6, PLAZA), outward(-99)).matrix)
  for (const name of ['lower west', 'lower east']) AISLES[name].slice(1, -1).filter(a => !Object.keys(CLUB).some(key => (AISLES['club ' + key] ?? []).some(q => Math.abs(((q - a + 540) % 360) - 180) < reach(a, 2.6, 34)))).forEach(a => sectionFlag(s, M, localFrame(at(a + reach(a, .95, 34.4), 34.4, PLAZA), outward(a)), sectionAt(a + reach(a, 3.5, 40))))
  for (const d of [63, 69, 75]) for (let a = -30; a < 27; a += .62) {
    const p = at(a, d, PLAZA - .67)
    if (within(street.map(([x, z]) => [x * .955, z * .955]), p.x, p.z)) s.block(M.lamp, p, 1.5, .05, .16, yaw(a))
  }
  upperRooms(s, M)
  tables(s, M, AISLES['lower west'].slice(1, -1).flatMap(a => [-1.4, 1.4, 4.2].map(o => at(a + o, 37.2, PLAZA))))
  stair(s, M, V(-109, PLAZA, 28), V(-94.7, S, 59.3)); stair(s, M, V(-118.4, PLAZA, -10), V(-115.2, S, -38.6))
  return s
}

const EAST_UPPER = [58, 116]
const inEast = a => a > EAST_UPPER[0] - 1 && a < EAST_UPPER[1] + 1
const columnAngles = () => { const list = ['north', 'east', 'south'].flatMap((part, i) => AISLES['upper ' + part].slice(i ? 1 : 0)); return list.slice(1).map((a, i) => (a + list[i]) / 2) }

function bowlFrame(s, M) {
  const CAST = { outer: castColumn(.9, 34.6), main: castColumn(.9, 17.3), short: castColumn(.9, 27.3 - PLAZA), deck: castColumn(.8, 5.7) }, angles = columnAngles()
  angles.forEach((a, i) => {
    const frame = (d, y) => localFrame(at(a, d, y), outward(a))
    const inClub = Object.values(CLUB).some(([lo, hi]) => a > lo && a < hi), flank = [NORTH, SOUTH].some(([lo, hi]) => a > lo && a < hi)
    const outer = inEast(a) ? 57.9 : DECK.outer
    castBeam(s, M, at(a, 44.6, 35.45), inEast(a) ? at(a, 54, 41.8) : at(a, 59.2, 45.3), .7, 1.05)
    s.place('cast column outer', CAST.outer, M.concrete, frame(outer, 10).matrix)
    if (!flank) s.place('cast column main', CAST.main, M.concrete, frame(DECK.column, 10).matrix)
    s.place('cast column deck', CAST.deck, M.concrete, frame(50.9, LEVEL.upper).matrix)
    columnMarks(s, M, frame(outer, PLAZA), sectionAt(a), .45, underUpperClub(at(a, outer, 0)) ? 4.7 : 7.4)
    if (!flank) { columnMarks(s, M, localFrame(at(a, DECK.column, PLAZA), outward(a).negate()), sectionAt(a), .45); if (i % 2) columnDirectory(s, M, localFrame(at(a, DECK.column - .455, PLAZA), outward(a).negate()), 1 + (i >> 1) % 2); if (inClub) castBeam(s, M, at(a, 32.6, 18.75), at(a, DECK.column, 27), .6, .9) }
    const p = at(a, outer, 44.6), q = at(a, outer + .7, 45)
    q.y = roofY(q.x, q.z) - 4.4
    if (q.y > 46) {
      castBeam(s, M, p, q, .8, .8)
      s.block(M.steel, q.clone().add(V(0, .06, 0)), 1.15, .14, 1.15, yaw(a))
      for (const [side, d] of [[-3, outer + .5], [3, outer + .5], [0, outer - 2.5], [0, outer + 1.2]]) { const e = at(a + reach(a, side, d), d, 0); s.tube(M.steel, q.clone().add(V(0, .12, 0)), e.setY(roofY(e.x, e.z) - 2.2), .3) }
    }
    if (i) castBeam(s, M, at(angles[i - 1], inEast(angles[i - 1]) ? 57.9 : DECK.outer, 44.9), at(a, outer, 44.9), .8, 1)
    for (const y of [LEVEL.upper, LEVELS.suites]) {
      const f = localFrame(at(a, outer - .455, y), outward(a).negate())
      if (y === LEVEL.upper) { number(s, signTint(M, upperSectionAt(a)), upperSectionAt(a), .5, f.at(0, 2.5, .004), f.right) }
      s.add(M.bright, merge([-1, 1].flatMap(u => [-1, 1].flatMap(k => [box(.09, 1.25, .006, u * .41, .63, k * .4535), box(.006, 1.25, .09, u * .4535, .63, k * .41)]))).applyMatrix4(frame(outer, y).matrix))
    }
  })
  for (const x of [-34, -20.6, -7, 6.9, 20.4, 34]) for (const south of [false, true]) { const d = south ? 48.7 : 47.4, a = angleOf(x, d, south), above = inHouse(at(a, d, 0)); s.place('cast column ' + (above ? 'short' : 'main'), above ? CAST.short : CAST.main, M.concrete, localFrame(at(a, d, above ? PLAZA : 10), outward(a)).matrix) }
  for (const a of ring(-90, 270, 45, 12)) s.beam(M.precast, at(a, 36.5, 0), at(a, 36.5, inHouse(at(a, 36.5, 0)) ? LEVELS.exec - .3 : PLAZA - .5), .9, .9, outward(a))
}

function upperRooms(s, M) {
  const angles = columnAngles(), y = LEVEL.upper
  angles.slice(1).forEach((b, i) => {
    const a = angles[i], mid = (a + b) / 2, f = localFrame(at(mid, 60.15, y), outward(mid).negate()), kind = i % 4
    if (clearance(mid) < 65) return
    if (kind === 0) standBay(s, M, f, upperStand(mid), i)
    else if (kind === 2) restroomBay(s, M, f)
    else { tables(s, M, [-3.6, -1.2, 1.2, 3.6].map(o => at(mid + reach(mid, o, 60.6), 60.6, y))); return }
    room(s, M, f, 9.98, 3.02, 5.32)
    for (const [part, mat] of [['shell', M.black], ['slats', M.bright], ['mouth', M.shadow]]) s.place('concourse bin ' + part, BIN[part], mat, f.matrix.clone().multiply(new T.Matrix4().makeTranslation(5.4, 0, .5)))
  })
  const total = lengthOf(...UPPER, 55), n = Math.round(total / 5)
  for (let i = 0; i < n; i++) { const a = advance(UPPER[0], (i + .5) * total / n, 55); s.block(M.lamp, at(a, 55 + (i % 2) * 2.6, y + 4.7), 2.4, .06, .1, yaw(a) + (i % 2 ? .45 : -.35)); s.tube(M.black, at(a, 55 + (i % 2) * 2.6, y + 4.7), at(a, 55 + (i % 2) * 2.6, 40.5), .012) }
}

function tierCheeks(s, M) {
  const north = ['201-224', '101-119'], south = ['225-242', '120-141'], club = [.49 / .915, 20.4, 45.7]
  for (const [a, k, lines, [slope, start, end]] of [[-75.8, -1, north, [.6, 20.4, 45.8]], [CLUB.northeast[1], 1, north, club], [CLUB.southeast[0], -1, south, club], [CLUB.southwest[1], 1, south, club]]) {
    const top = d => start + (d - DECK.club) * slope, across = outward(a + 90 * k), edge = (d, y, o) => at(a, d, y).addScaledVector(across, o)
    const loop = [[DECK.club - .2, 18.4], [DECK.club - .2, top(DECK.club)], [end, top(end)], [end, top(end) - 2.9]], n = loop.length
    s.add(M.concrete, face(loop.map(([d, y]) => edge(d, y, .34)), across, { tile: 5 }), face(loop.map(([d, y]) => edge(d, y, .02)), across.clone().negate(), { tile: 5 }))
    loop.forEach(([d, y], i) => { const [e, h] = loop[(i + 1) % n], out = at(a, (d + e) / 2, (y + h) / 2).sub(at(a, 39, 22)); s.add(M.concrete, facing(edge(d, y, .02), edge(e, h, .02), edge(e, h, .34), edge(d, y, .34), out, 5)) })
    lines.forEach((text, i) => s.add(signTint(M, +text.slice(0, 3)), mount(letters(text, { size: .5, depth: .09, align: .5, weight: .2 }), edge(39 + (i ? -.7 : .7), top(39) - 1.15 - i * .9, .34), UP.clone().cross(across), UP)))
  }
}

function within(poly, x, z) {
  return poly.reduce((odd, [ax, az], i) => { const [bx, bz] = poly[(i + 1) % poly.length]; return (az > z) !== (bz > z) && x < ax + (z - az) / (bz - az) * (bx - ax) ? !odd : odd }, false)
}


function hornBalcony(s, M) {
  const y = LEVEL.upper, a0 = -79.4, a1 = UPPER[0], g = [a0, (a0 + a1) / 2, a1], d0 = 46.1, d1 = 50.6, low = y - 1.15
  sweep(s, M.floor, g, [[d0, y + .004], [d1, y + .004]], 6)
  sweep(s, M.leaf, g, [[d0, low], [d1, low]], 6, true)
  sweep(s, M.leaf, g, [[d0, low], [d0, y + .004]], 6)
  sweep(s, M.leaf, g, [[d1, low], [d1, y + .004]], 6, true)
  s.add(M.leaf, facing(at(a0, d0, low), at(a0, d1, low), at(a0, d1, y), at(a0, d0, y), at(a0 - 4, 48, 0).sub(at(a0, 48, 0))))
  for (const d of [46.8, 49.9]) s.beam(M.leaf, at(a0 + .4, d, y - .86), at(a1 + 3, d, y - .86), .3, .3)
  const edge = Array.from({ length: 6 }, (_, i) => a0 + .05 + (a1 - a0) * i / 5)
  guard(s, M, at, outward, edge, d0 + .1, y); guard(s, M, at, outward, edge, d1 - .1, y)
  guardLine(s, M, [d0 + .1, 47.6, 49.1, d1 - .1].map(d => at(a0 + .05, d, y)))
  const mid = (a0 + a1) / 2, inward = outward(mid).negate()
  ceremonialHorn(s, M, new T.Matrix4().makeBasis(inward, UP, inward.clone().cross(UP)).setPosition(at(mid, 47.6, y + .14)))
}

function stair(s, M, foot, head) {
  const dir = head.clone().sub(foot).setY(0).normalize(), side = V(dir.z, 0, -dir.x), yaw = Math.atan2(dir.x, dir.z)
  const flights = 3, steps = 24, tread = .31, rise = (head.y - foot.y) / (flights * steps), pause = 2.2
  let p = foot.clone()
  for (let f = 0; f < flights; f++) {
    const start = p.clone()
    for (let i = 0; i < steps; i++) {
      s.block(M.precast, start.clone().addScaledVector(dir, (i + .5) * tread).add(V(0, (i + 1) * rise - .05, 0)), 3.6, .1, tread + .03, yaw)
      s.block(M.shadow, start.clone().addScaledVector(dir, i * tread + .03).add(V(0, (i + 1) * rise + .002, 0)), 3.5, .008, .05, yaw)
    }
    p = start.clone().addScaledVector(dir, steps * tread).add(V(0, steps * rise, 0))
    for (const k of [-1.85, 1.85]) {
      const o = side.clone().multiplyScalar(k), up = V(0, 1.02, 0)
      s.beam(M.steel, start.clone().add(o), p.clone().add(o), .12, .5)
      s.tube(M.bright, start.clone().add(o).add(up), p.clone().add(o).add(up), .055)
      for (let t = 0; t <= 6; t++) { const q = mix(start, p, t / 6).add(o); s.tube(M.bright, q, q.clone().add(up), .04) }
      for (const h of [.38, .54, .7, .86]) s.tube(M.bright, start.clone().add(o).add(V(0, h, 0)), p.clone().add(o).add(V(0, h, 0)), .012)
      const grip = side.clone().multiplyScalar(k - Math.sign(k) * .09).add(V(0, .9, 0))
      s.tube(M.bright, start.clone().add(grip), p.clone().add(grip), .042)
    }
    const landing = f === flights - 1 ? Math.max(pause, head.clone().sub(p).setY(0).length()) : pause
    const next = p.clone().addScaledVector(dir, landing)
    s.block(M.precast, mix(p, next, .5).add(V(0, -.12, 0)), 3.8, .24, landing, yaw)
    for (const k of [-1.85, 1.85]) { const o = side.clone().multiplyScalar(k).add(V(0, 1.02, 0)); s.tube(M.bright, p.clone().add(o), next.clone().add(o), .055); for (const h of [.16, .32, .48, .64]) s.tube(M.bright, p.clone().add(o).add(V(0, -h, 0)), next.clone().add(o).add(V(0, -h, 0)), .012); s.beam(M.steel, p.clone().add(o).add(V(0, -1.12, 0)), next.clone().add(o).add(V(0, -1.12, 0)), .12, .5) }
    for (const k of [-1.4, 1.4]) { const q = mix(p, next, .5).addScaledVector(side, k); s.beam(M.steel, q.clone().setY(PLAZA), q.clone().add(V(0, -.24, 0)), .3, .3) }
    p = next
  }
}

function boards(M) {
  const s = new Section('Scoreboards')
  const board = (c, out, w, h, foot, sign) => {
    const n = out.clone().normalize(), r = UP.clone().cross(n), at3 = (x, y, z) => c.clone().addScaledVector(r, x).add(V(0, y, 0)).addScaledVector(n, z)
    const g = new T.PlaneGeometry(w, h)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i))
    s.add(M.board, mount(g, at3(0, 0, .02), r, UP))
    const yaw = Math.atan2(n.x, n.z)
    s.block(M.gasket, at3(0, 0, -.35), w + .6, h + .6, .6, yaw)
    for (const k of [-1, 1]) { s.block(M.black, at3(k * (w / 2 + .34), 0, -.2), .16, h + .84, 1, yaw); s.block(M.black, at3(0, k * (h / 2 + .34), -.2), w + .84, .16, 1, yaw); s.block(M.leaf, at3(k * (w / 2 + 1.5), 0, -1.9), 2.1, h + .5, 2.4, yaw) }
    s.block(M.leaf, at3(0, -h / 2 - .56, -1.7), w + 5.1, .28, 3, yaw)
    for (let i = 1; i < 10; i++) s.block(M.shadow, at3(-w / 2 - 2.55 + (w + 5.1) * i / 10, -h / 2 - .56, -.195), .03, .28, .01, yaw)
    if (sign) crown(s, M, at3, w * .84, h / 2 + .5, 5.6, yaw, r)
    for (const y of [-h / 2, -h / 6, h / 6, h / 2]) { s.beam(M.steel, at3(-w / 2, y, -1.1), at3(w / 2, y, -1.1), .25, .25); s.beam(M.steel, at3(-w / 2, y, -2.6), at3(w / 2, y, -2.6), .25, .25); s.beam(M.mullion, at3(-w / 2, y + .1, -1.85), at3(w / 2, y + .1, -1.85), 1.3, .06) }
    const cols = 8
    for (let i = 0; i <= cols; i++) {
      const x = -w / 2 + w * i / cols
      s.beam(M.steel, at3(x, -h / 2, -1.1), at3(x, h / 2, -1.1), .22, .22); s.beam(M.steel, at3(x, -h / 2, -2.6), at3(x, h / 2, -2.6), .22, .22)
      for (let k = 0; k < 3; k++) if (i < cols) s.beam(M.steel, at3(x, -h / 2 + h * k / 3, -2.6), at3(x + w / cols, -h / 2 + h * (k + 1) / 3, -2.6), .1, .1)
    }
    for (const x of [-w * .36, w * .36]) for (const z of [-1.1, -2.6]) s.beam(M.steel, at3(x, foot - c.y, z), at3(x, -h / 2, z), .55, .55)
  }
  board(V(-101.5, 31, -1), V(1, 0, 0), 36.6, 17, PLAZA, true)
  board(at(101.6, 41.6, 28.3), outward(101.6).negate(), 26.8, 12.2, 22.2)
  banner(s, M, at(106.5, 56.2, 48.9), outward(106.5).negate(), 24, 7.6)
  banner(s, M, at(72, 56.2, 48.9), outward(72).negate(), 24, 7.6)
  flag(s, M, V(84, 0, 0))
  return s
}

function crown(s, M, at3, w, foot, h, yaw, right) {
  const head = foot + h, bays = 14, x = i => -w / 2 + w * i / bays
  for (const z of [-.5, -1.9]) {
    for (const y of [foot + .2, head]) s.beam(M.black, at3(-w / 2, y, z), at3(w / 2, y, z), .22, .22)
    for (let i = 0; i <= bays; i++) s.beam(M.black, at3(x(i), foot, z), at3(x(i), head, z), i % bays ? .1 : .24, i % bays ? .1 : .24)
  }
  for (let i = 0; i <= bays; i += 2) { s.beam(M.black, at3(x(i), head, -.5), at3(x(i), head, -1.9), .1, .1); if (i < bays) s.beam(M.black, at3(x(i), foot + .2, -1.9), at3(x(i + 2), head, -1.9), .1, .1) }
  for (let k = 1; k < 9; k++) s.beam(M.black, at3(-w / 2, foot + .2 + (h - .2) * k / 9, -.5), at3(w / 2, foot + .2 + (h - .2) * k / 9, -.5), .05, .05)
  const g = wordmark({ size: w * .0635, stacked: false, depth: .34 }), base = foot + h / 2 - w * .0635 * .46
  s.add(M.white, mount(g.white, at3(-g.width / 2, base, -.36), right, UP))
}

function banner(s, M, c, n, w, h) {
  const f = localFrame(c, n)
  const add = (m, ...g) => s.add(m, ...g.map(q => q.applyMatrix4(f.matrix)))
  add(M.pad, chamfer(w, h, .12, .02))
  add(M.steel, ...[-1, 1].map(k => chamfer(w + .4, .18, .2, .02, 0, k * (h / 2 + .06), -.05)), ...[-1, 1].map(k => chamfer(.18, h + .3, .2, .02, k * (w / 2 + .1), 0, -.05)))
  for (const x of [-w * .35, 0, w * .35]) s.tube(M.steel, f.at(x, h / 2, -.05), f.at(x, h / 2, -.05).setY(roofY(f.at(x, 0, 0).x, f.at(x, 0, 0).z) - 3), .06)
  const g = wordmark({ size: 1.75, stacked: true, depth: .08 })
  add(M.snow, g.white.translate(-g.width / 2, .35, .07))
}

function flag(s, M, { x }) {
  const w = 14.6, h = 7.7, z0 = ridgeZ(x), top = ridgeY(x) - 14
  for (const k of [1, -1]) {
    const pos = [], uv = [], idx = [], nx = 24, ny = 8
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const u = i / nx, v = j / ny
      pos.push(x + .16 * Math.sin(u * 9) * v + k * .012, top - v * w, z0 - h / 2 + u * h); uv.push(v, k > 0 ? 1 - u : u)
      if (i && j) { const d = i * (ny + 1) + j, c = d - 1, b = d - ny - 1, a = b - 1; k > 0 ? idx.push(a, d, b, a, c, d) : idx.push(a, b, d, a, d, c) }
    }
    s.add(M.flag, geometry(pos, null, uv, idx))
  }
  s.tube(M.bright, V(x, top, z0 - h / 2 - .2), V(x, top, z0 + h / 2 + .2), .09)
  for (const k of [-1, 1]) s.tube(M.black, V(x, top, z0 + k * h * .4), V(x, top + 4.2, z0 + k * .7), .025)
}

function mouth(s, M, a, h) {
  const yaw = -a * rad, side = k => a + k * h, put = (x, d, y) => at(a + x / (radiusAt(a) + d) / rad, d, y)
  for (const k of [-1, 1]) {
    const p = at(side(k), -.8, -.05), q = at(side(k), 0, -.05), along = at(a, 0, 0).sub(at(side(k), 0, 0))
    s.add(M.pad, facing(p, q, q.clone().setY(1.3), p.clone().setY(1.3), along, 4))
    s.beam(M.yellow, p.clone().setY(1.32), q.clone().setY(1.32), .05, .04)
  }
  s.block(M.floor, put(0, -.4, -.02), 3.5, .05, .82, yaw)
  s.block(M.black, put(0, -.06, 2.42), 3.5, .2, .16, yaw)
  s.block(M.trim, put(0, -.08, 2.54), 3.7, .04, .24, yaw)
  for (const x of [-1.66, 0, 1.66]) s.block(M.black, put(x, -.06, 1.16), x ? .16 : .07, 2.32, .16, yaw)
  for (const x of [-.81, .81]) {
    s.block(M.trim, put(x, -.05, 1.16), 1.56, 2.3, .07, yaw)
    for (let k = 0; k < 10; k++) s.block(M.steel, put(x, -.092, .2 + k * .215), 1.5, .025, .016, yaw)
    s.block(M.bright, put(x, -.095, .12), 1.5, .2, .012, yaw)
    s.block(M.bright, put(x * .16, -.13, 1.05), .05, .34, .05, yaw)
  }
  s.block(M.exit, put(0, -.16, 2.42), .42, .14, .05, yaw)
}

const PERCH = {
  shell: merge([chamfer(2.36, .07, .5, .02, 0, .47, 0), chamfer(2.36, .5, .07, .02, 0, .84, -.27), chamfer(2.36, .3, .46, .02, 0, .2, -.02)]),
  frame: merge([...[-1.05, 1.05].flatMap(x => [chamfer(.08, 1.12, .08, .01, x, .56, -.34), chamfer(.08, .06, .8, .01, x, .03, -.04)]), chamfer(2.4, .04, .38, .008, 0, 1.13, -.42), chamfer(2.36, .02, .02, .004, 0, .506, .25)]),
  stripe: merge([chamfer(2.2, .035, .012, .003, 0, 1, -.236)]),
}
const JUG = {
  body: merge([new T.CylinderGeometry(.2, .18, .5, 20).translate(0, .29, 0), new T.CylinderGeometry(.212, .212, .035, 20).translate(0, .06, 0)]),
  lid: merge([new T.CylinderGeometry(.19, .212, .07, 20).translate(0, .575, 0), chamfer(.05, .06, .09, .01, 0, .14, .22), chamfer(.16, .03, .03, .008, 0, .625, 0)]),
}
const TABLE = merge([chamfer(1.9, .04, .72, .01, 0, .78, 0), ...[-.8, .8].flatMap(x => [-.28, .28].map(z => rod(.035, .77, x, .385, z, 8))), chamfer(1.7, .02, .6, .004, 0, .22, 0)])
const CASE = {
  body: merge([chamfer(1.15, .56, .6, .02, 0, .4, 0)]),
  metal: merge([chamfer(1.17, .025, .62, .004, 0, .53, 0), ...[-.56, .56].flatMap(x => [-.28, .28].map(z => chamfer(.05, .58, .05, .006, x, .4, z))), ...[-.3, .3].map(x => chamfer(.1, .1, .02, .004, x, .5, .305))]),
  wheel: merge([-.45, .45].flatMap(x => [-.22, .22].map(z => rodX(.11, .05, x, .055, z, 12)))),
}

function sideline(s, M, k) {
  const on = (x, z) => new T.Matrix4().makeRotationY(k > 0 ? Math.PI : 0).setPosition(x, -.04, k * z)
  const set = (name, kit, mats, m) => { for (const [part, mat] of mats) s.place(name + ' ' + part, kit[part], mat, m) }
  for (let i = 0; i < 14; i++) set('team bench', PERCH, [['shell', M.pad], ['frame', M.black], ['stripe', M.yellow]], on((i - 6.5) * 2.44 + Math.sign(i - 6.5) * 1.2, 31))
  for (const x of [-21, 0, 21]) {
    s.place('refreshment table', TABLE, M.steel, on(x, 32.4))
    for (const q of [-.6, 0, .6]) { const m = on(x + q, 32.4); m.elements[13] += .8; set('drink cooler', JUG, [['body', M.jug], ['lid', M.snow]], m) }
  }
  for (const x of [-24.4, -18.2, 18.2, 24.4, 27]) set('equipment case', CASE, [['body', M.black], ['metal', M.bright], ['wheel', M.gasket]], on(x, 32.6))
}

function upright(s, M, k) {
  const x = k * 54.864, back = x + k * 2, bend = Array.from({ length: 11 }, (_, i) => { const t = i / 10 * Math.PI / 2; return V(back - k * 1.5 * (1 - Math.cos(t)), 1.55 + 1.5 * Math.sin(t), 0) })
  const neck = new T.CatmullRomCurve3([V(back, .02, 0), V(back, .8, 0), ...bend, V(x, 3.05, 0)])
  s.add(M.yellow, new T.TubeGeometry(neck, 40, .085, 14, false), merge([-2.82, 2.82].map(z => new T.SphereGeometry(.085, 14, 10).translate(x, 3.05, z))))
  s.tube(M.yellow, V(x, 3.05, -2.82), V(x, 3.05, 2.82), .17)
  for (const z of [-2.82, 2.82]) {
    s.tube(M.yellow, V(x, 3.05, z), V(x, 13.72, z), .1)
    s.block(M.pylon, V(x, 13.2, z + .04), .012, 1.07, .1)
  }
  s.add(M.pad, new T.CylinderGeometry(.34, .34, 1.83, 28).translate(back, .92, 0))
  s.add(M.yellow, new T.CylinderGeometry(.345, .345, .05, 28).translate(back, 1.62, 0))
  s.tube(M.black, V(back, -.04, 0), V(back, .03, 0), .9)
  for (const z of [-24.6, 24.6]) for (const d of [0, 9.144]) s.block(M.pylon, V(k * (45.72 + d), .23, z), .1, .46, .1)
}

function field(M) {
  const s = new Section('Football field')
  const pitch = geometry([-56, 0, -28, 56, 0, -28, 56, 0, 28, -56, 0, 28], Array(4).fill([0, 1, 0]).flat(), [0, 0, 1, 0, 1, 1, 0, 1], [0, 2, 1, 0, 3, 2])
  pitch.setAttribute('uv1', new T.Float32BufferAttribute([0, 0, 70, 0, 70, 35, 0, 35], 2))
  s.add(M.field, pitch)
  const edge = ring(-90, 270, 0, 2).slice(0, -1).map(a => at(a, -.8, -.01))
  s.add(M.turf, face(edge.map(p => p.setY(-.05)), UP, { tile: 3 }))
  const mouths = [-40, 40].flatMap(x => [0, 180].map(base => {
    let lo = base - SIDE_ANGLE, hi = base + SIDE_ANGLE
    const rising = at(hi, -.8, 0).x > at(lo, -.8, 0).x
    for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; (at(m, -.8, 0).x < x) === rising ? lo = m : hi = m }
    return lo
  })).sort((a, b) => a - b)
  const half = a => 1.75 / (radiusAt(a) - .8) / rad, inMouth = a => mouths.some(m => Math.abs(a - m) < half(m) + .001)
  const runs = [-90, ...mouths.flatMap(m => [m - half(m), m + half(m)]), 270].reduce((list, a, i, all) => i % 2 ? [...list, [all[i - 1], a]] : list, []).map(([a, b]) => ring(a, b, 0, 2))
  for (const g of runs) {
    sweep(s, M.pad, g, [[-.8, -.05], [-.8, 1.3]], 4)
    sweep(s, M.black, g, [[-.8, 1.3], [0, 1.3]], 4)
    sweep(s, M.yellow, g, [[-.81, 1.16], [-.81, 1.21]], 4)
  }
  mouths.forEach(m => mouth(s, M, m, half(m)))
  const rim = lengthOf(-90, 270, -.8), pads = Math.round(rim / 1.83)
  for (let i = 0; i < pads; i++) {
    const a = advance(-90, i * rim / pads, -.8)
    if (inMouth(a)) continue
    s.block(M.shadow, at(a, -.803, .625), .014, 1.34, .012, -a * rad); s.block(M.black, at(a, -.4, 1.31), .02, .012, .8, -a * rad)
  }
  for (let i = 0; i < 16; i++) {
    const a = advance(-90, (i + .5) * rim / 16, -.8), n = outward(a).negate()
    if (mouths.some(m => Math.abs(a - m) < half(m) * 2.4)) continue
    const f = localFrame(at(a, -.82, .34), n)
    s.add(M.snow, mount(letters(i % 2 ? 'SKOL' : 'MINNESOTA', { size: .42, weight: .26, depth: .006, align: .5 }), f.at(0, 0, 0), f.right, UP))
  }
  for (const k of [-1, 1]) {
    upright(s, M, k)
    sideline(s, M, k)
    s.block(M.snow, V(0, .012, k * 27.6), 46, .012, .1)
  }
  return s
}

export function buildBowl(M) {
  const concrete = new Section('Bowl terraces'), seats = new Section('Seats'), both = [concrete, seats]
  const north = x => angleOf(x, 16), south = (x, d = 16) => angleOf(x, d, true), pairs = (place, ...xs) => xs.flatMap(x => [place(-x), place(x)])
  tier(both, M, { name: 'lower north', from: NORTH[0], to: NORTH[1], d0: 0, y0: 1.3, rows: 35, rise: .28, aisles: pairs(north, 6.6, 19, 30.4, 42), landing: { h: .65, d: 32.9 } })
  tier(both, M, { name: 'field south', from: SOUTH[0], to: SOUTH[1], d0: 0, y0: 1.9, rows: 19, rise: .222, back: .75, aisles: pairs(x => south(x, 8), 7.8, 19.9, 28.2, 41), openings: pairs(x => south(x, 8), 7.8, 19.9, 28.2).map(a => ({ a, row: 5, deep: 4, low: .05, mode: 'straight' })) })
  tier(both, M, { name: 'club terrace south', from: SOUTH[0], to: SOUTH[1], d0: 18.9, y0: 10.1, rows: 10, rise: .345, skirt: .5, aisles: pairs(x => south(x, 24), 8.2, 21, 30.6, 37.6, 50.1), landing: { h: .7, d: 31.4, t: .27 }, openings: [...pairs(x => south(x, 24), 8.2, 21, 30.6).map(a => ({ a, row: 8, deep: 2, low: 11.75, mode: 'straight', open: true })), ...pairs(x => south(x, 24), 37.6, 50.1).map(a => ({ a, row: 2, deep: 4, low: 7.75, mode: 'straight' }))] })
  tier(both, M, { name: 'lower east', from: SIDE_ANGLE, to: 180 - SIDE_ANGLE, d0: 0, y0: 1.3, rows: 37, rise: .41 })
  tier(both, M, { name: 'lower west', from: 180 + SIDE_ANGLE, to: 360 - SIDE_ANGLE, d0: 0, y0: 1.3, rows: 37, rise: .41 })
  const club = { d0: DECK.club, y0: 19.35, rows: 12, rise: .49, skirt: .5, landing: { h: .77, d: 45.7 } }, gate = (a, mode, turn = 1) => ({ a, row: 2, deep: 3, low: PLAZA, mode, turn })
  const clubAisles = south => pairs(x => angleOf(x, 36, south), ...UPPER_CLUB.passages, 31.8, 38.4, 51.2), clubOpenings = south => [...pairs(x => angleOf(x, 36, south), 38.4, 51.2).map(a => gate(a, 'straight')), ...pairs(x => angleOf(x, 36, south), ...UPPER_CLUB.passages).map(a => ({ a, row: 8, deep: 4, low: UPPER_CLUB.floor, mode: 'level' }))]
  tier(both, M, { ...club, name: 'club north', from: NORTH[0], to: NORTH[1], aisles: clubAisles(false), openings: clubOpenings(false) })
  tier(both, M, { ...club, name: 'club south', from: SOUTH[0], to: SOUTH[1], aisles: clubAisles(true), openings: clubOpenings(true) })
  const corner = (name, aisles, turn) => tier(both, M, { ...club, name: 'club ' + name, from: CLUB[name][0], to: CLUB[name][1], aisles, openings: aisles.map(a => gate(a, 'side', turn)) })
  corner('northwest', [-17.5, -30], 1)
  corner('northeast', [17.5, 30, 42.4, 55, 67.5, 80.4, 85.6], 1)
  corner('southeast', [125.5, 137.2, 149.6, 162.5], -1)
  corner('southwest', [197.5, 210, 222.4], -1)
  for (const [name, a, b] of [['north', -76, 90.8], ['south', 172.5, 230], ['southwest', ...TERRACE]]) tier(both, M, { name: 'loge ' + name, from: a, to: b, d0: DECK.loge, y0: 30.9, rows: 4, rise: .56, skirt: .6, seat: M.premium })
  for (const [part, from, to, rows] of [['north', UPPER[0], EAST_UPPER[0], 17], ['east', ...EAST_UPPER, 12], ['south', EAST_UPPER[1], UPPER[1], 17]]) {
    const total = lengthOf(from, to, DECK.upper), n = Math.round(total / 11.2), exits = Array.from({ length: n - 1 }, (_, i) => advance(from, total * (i + 1) / n, DECK.upper))
    tier(both, M, { name: 'upper ' + part, from, to, d0: DECK.upper, y0: 35.8, rows, rise: .62, skirt: .9, back: .95, aisles: exits, openings: exits.map((a, i) => ({ a, row: 1, deep: 3, low: LEVEL.upper, mode: 'side', turn: i % 2 ? 1 : -1 })) })
  }
  return [concrete, seats, structure(M), boards(M), field(M)]
}
