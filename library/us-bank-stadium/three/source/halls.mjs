import * as T from 'three'
import { UPPER_CLUB, AMBER_CLUB } from './upperclub.mjs'
import { V, UP, chamfer, merge, facing, box, face, mix } from './kit.mjs'
import { rod, rodX, localFrame } from './entries.mjs'
import { PLAZA } from './survey.mjs'
import { letters } from './letters.mjs'
import { venueScreen, signTint, sectionAt, number } from './wayfinding.mjs'
import { guardLine, standBay, restroomBay, serviceBay, timberBay, muralBay } from './concourse.mjs'
import { wallPrint } from './lounge.mjs'
import { SOFA, OTTOMAN, PLANT, splitBand } from './boxes.mjs'
import { at, outward, sweep, ring, angleOf, reach } from './plan.mjs'

const HIGH = PLAZA + 5.3, SOFFIT = PLAZA + 3.9, CLUB_FLOOR = UPPER_CLUB.floor, BAY = 9.9
const pack = kit => Object.fromEntries(Object.entries(kit).map(([k, list]) => [k, merge(list)]))
const flat = (points, y) => points.map(([x, z]) => V(x, y, z))

export const BLOCKS = {
  north: {
    sign: -1, club: UPPER_CLUB, name: 'GOLD LOBBY', labels: 'SUITES 01-15',
    outline: [[-40.8, -82.6], [-40.8, -89.4], [-32.5, -94.9], [-21.5, -95.4], [-6.6, -92.9], [6, -90.6], [20, -87.4], [31, -85.2], [39.5, -83.2]],
    faces: ['wall', 'storefront', 'mural', 'restroom', 'timber', 'restroom', 'service', 'wall'],
    room: [[-40.6, -83], [-40.6, -89.3], [-32.45, -94.7], [-32.45, -91.3], [-14.6, -91.3], [-14.6, -84.9]],
    escalators: { x: -33.4, turn: 0, z: [-88.75, -87.15] }, door: -24.6, desk: [-37.3, -86, .55],
    seats: [[-17.2, -86.2, Math.PI], [-17.2, -89.4, Math.PI]],
  },
  south: {
    sign: 1, club: AMBER_CLUB, name: 'PURPLE LOBBY', labels: 'SUITES 16-27',
    outline: [[39, 82.4], [34, 89.2], [17.2, 90.9], [10.8, 91.6], [7.5, 90.6], [-14, 86.9], [-39, 83]],
    faces: ['wall', 'screens', 'storefront', 'wall', 'restroom timber', 'service mural'],
    room: [[33, 83.7], [32.9, 89.2], [17.1, 90.6], [10.9, 91.3], [8, 90.4], [8, 84.9]],
    escalators: { x: 18.9, turn: 0, z: [88.35, 85.12] }, door: 11.4, desk: [10.2, 87.4, Math.PI / 2],
    seats: [[14.8, 85.6, Math.PI / 2]],
  },
}

const ESCALATOR = (() => {
  const n = 26, tread = .4, rise = (CLUB_FLOOR - PLAZA) / n, lead = 1.5, run = n * tread, W = 1.04, total = run + lead * 2
  const line = [[0, 0], [lead, 0], [lead + run, n * rise], [total, n * rise]]
  const steps = Array.from({ length: n + 1 }, (_, i) => [box(tread, .03, W, lead + (i + .5) * tread - tread, i * rise + .005, 0), box(.02, rise, W, lead + i * tread, (i + .5) * rise, 0)]).flat()
  const strip = (z, dir, y0, y1) => line.slice(1).map(([x, y], i) => { const [p, q] = line[i]; return facing(V(p, q + y0, z), V(x, y + y0, z), V(x, y + y1, z), V(p, q + y1, z), V(0, 0, dir)) })
  const tubes = k => { const path = new T.CurvePath(), z = k * (W / 2 + .11), pts = [[.1, .55], [.12, .92], [.34, 1.0], ...[[lead, 1.0], [lead + run, n * rise + 1.0]], [total - .34, n * rise + 1.0], [total - .12, n * rise + .92], [total - .1, n * rise + .55]].map(([x, y]) => V(x, y, z)); pts.slice(1).forEach((p, i) => path.add(new T.LineCurve3(pts[i], p))); return new T.TubeGeometry(path, 60, .04, 8, false) }
  return pack({
    counter: [...steps, box(lead, .02, W, lead / 2, .004, 0), box(lead, .02, W, total - lead / 2, n * rise + .004, 0)],
    yellow: Array.from({ length: n }, (_, i) => box(.025, .034, W - .02, lead + i * tread + .01, (i + 1) * rise + .005, 0)),
    bright: [-1, 1].flatMap(k => strip(k * (W / 2 + .012), -k, -.3, .2).concat(line.slice(1).map(([x, y], i) => { const [p, q] = line[i], a = k * (W / 2 + .01), b = k * (W / 2 + .24); return facing(V(p, q + .2, a), V(x, y + .2, a), V(x, y + .2, b), V(p, q + .2, b), UP) }))),
    clear: [-1, 1].flatMap(k => strip(k * (W / 2 + .11), k, .2, .96)),
    black: [-1, 1].map(tubes),
    leaf: [...[-1, 1].flatMap(k => strip(k * (W / 2 + .24), k, -.75, .2)), ...line.slice(1).map(([x, y], i) => { const [p, q] = line[i], h = W / 2 + .24; return facing(V(p, q - .75, -h), V(x, y - .75, -h), V(x, y - .75, h), V(p, q - .75, h), V(0, -1, 0)) }), facing(V(total, n * rise - .75, -W / 2 - .24), V(total, n * rise - .75, W / 2 + .24), V(total, n * rise + .2, W / 2 + .24), V(total, n * rise + .2, -W / 2 - .24), V(1, 0, 0))],
    uplight: [-1, 1].map(k => merge(line.slice(1).map(([x, y], i) => { const [p, q] = line[i], z = k * (W / 2 + .005); return facing(V(p, q + .13, z), V(x, y + .13, z), V(x, y + .155, z), V(p, q + .155, z), V(0, 0, -k)) }))),
  })
})()
const RUN = 26 * .4 + 3

const DOOR_LEAF = pack({
  black: [...[-1, 1].map(k => chamfer(.07, 2.38, .05, .006, k * .43, 1.2, 0)), ...[.05, 2.36].map(y => chamfer(.93, y < 1 ? .2 : .08, .05, .006, 0, y < 1 ? .12 : y, 0))],
  clear: [box(.8, 2.1, .012, 0, 1.27, 0)],
  bright: [...[-1, 1].map(k => rod(.032, .9, .3, 1.15, k * .07, 12)), ...[-1, 1].flatMap(k => [.8, 1.5].map(y => rod(.02, .01, .3, y, k * .04, 8)))],
})

function storefront(s, M, f, length, name) {
  const put = (m, ...g) => s.add(M[m], ...g.map(q => q.applyMatrix4(f.matrix))), h = length / 2, sill = 3.0, pairs = 3, span = 1.96, bank = pairs * span
  put('stripe', chamfer(length, HIGH - PLAZA - sill, .5, .02, 0, (HIGH - PLAZA + sill) / 2, -.1)); put('uplight', box(length - .4, .03, .05, 0, sill - .012, .02)); put('black', box(length, .1, .16, 0, sill - .05, -.05), box(length, .08, .16, 0, 2.48, -.05), box(length, .06, .16, 0, .03, -.05))
  const title = letters(name, { size: Math.min(.62, length * .067), depth: .1, align: .5, weight: .24 }); put('counter', title.translate(0, sill + .78, .16))
  put('clear', facing(V(-h, 2.52, -.05), V(h, 2.52, -.05), V(h, sill - .1, -.05), V(-h, sill - .1, -.05), V(0, 0, 1)))
  for (const k of [-1, 1]) if (h - bank / 2 > .2) { const a = k * bank / 2, b = k * h; put('clear', facing(V(a, .06, -.05), V(b, .06, -.05), V(b, 2.44, -.05), V(a, 2.44, -.05), V(0, 0, 1))) }
  const posts = [-h + .04, h - .04, ...Array.from({ length: pairs + 1 }, (_, i) => (i - pairs / 2) * span)]
  put('black', ...posts.map(x => chamfer(.08, sill, .16, .006, x, sill / 2, -.05)))
  for (let i = 0; i < pairs; i++) for (const k of [-1, 1]) {
    const hinge = (i - (pairs - 1) / 2) * span + k * .94, swing = i === 1 ? k * 1.35 : 0
    const m = f.matrix.clone().multiply(new T.Matrix4().setPosition(hinge, 0, -.05)).multiply(new T.Matrix4().makeRotationY(swing + (k > 0 ? Math.PI : 0))).multiply(new T.Matrix4().makeTranslation(.47, 0, 0))
    for (const [part, g] of Object.entries(DOOR_LEAF)) s.place('lobby glass door ' + part, g, M[part], m)
  }
}

function bay(s, M, f, kind, index) {
  if (kind === 'restroom') restroomBay(s, M, f)
  if (kind === 'timber') timberBay(s, M, f, index)
  if (kind === 'mural') muralBay(s, M, f, index)
  if (kind === 'service') serviceBay(s, M, f, 'GUEST SERVICES', 'leaf', index)
  if (kind === 'stand') standBay(s, M, f, 'RED ZONE GRILL', index)
}

function facades(s, M, { outline, faces, name }) {
  const centre = outline.reduce((c, [x, z]) => c.add(V(x, 0, z)), V(0, 0, 0)).divideScalar(outline.length)
  faces.forEach((program, i) => {
    const a = V(outline[i][0], PLAZA, outline[i][1]), b = V(outline[i + 1][0], PLAZA, outline[i + 1][1]), run = b.clone().sub(a), out = V(run.z, 0, -run.x).normalize()
    if (out.dot(mix(a, b, .5).sub(centre)) < 0) out.negate()
    const kinds = program.split(' '), share = run.length() / kinds.length
    kinds.forEach((kind, k) => {
      const f = localFrame(a.clone().addScaledVector(run, (k + .5) / kinds.length), out), h = share / 2, half = BAY / 2
      if (kind === 'storefront') return storefront(s, M, f, share, name)
      const plain = kind === 'wall' || kind === 'screens' ? [[-h, h]] : [[-h, -half], [half, h]]
      for (const [x0, x1] of plain) { s.add(M.panel, facing(V(x0, .16, 0), V(x1, .16, 0), V(x1, HIGH - PLAZA, 0), V(x0, HIGH - PLAZA, 0), V(0, 0, 1)).applyMatrix4(f.matrix)); s.add(M.black, box(x1 - x0, .16, .03, (x0 + x1) / 2, .08, 0).applyMatrix4(f.matrix)); if (x1 - x0 > .8) s.add(M.shadow, ...[1.25, 2.5, 3.75].map(y => box(x1 - x0, .012, .006, (x0 + x1) / 2, y, .002).applyMatrix4(f.matrix))) }
      if (kind === 'screens') { for (const [e, x] of [-5.2, -2.6, 0, 2.6, 5.2].entries()) venueScreen(s, M, f.matrix, 'tall', e, x, 2.3, .01, 1.25); return }
      if (kind === 'wall') { if (share > 5) { const c = f.at(0, 0, 0), angle = angleOf(c.x, 50, c.z > 0), label = sectionAt(angle); number(s, signTint(M, label), label, .8, f.at(-1.4, 2.1, .004), f.right); wallPrint(s, M, f.matrix, i, 1.6, 2.35, .01, 1.5) } return }
      bay(s, M, f, kind, i * 2 + k)
    })
  })
}

function escalatorWell({ escalators: E }) {
  const z0 = Math.min(...E.z) - .84, z1 = Math.max(...E.z) + .72, x1 = E.x + RUN
  return [[E.x + 3.6, z0], [x1, z0], [x1, z1], [E.x + 3.6, z1]]
}

function lid(s, M, side, block) {
  const { outline, sign } = block
  const x = outline.map(p => p[0]), [lo, hi] = [Math.min(...x), Math.max(...x)], ends = [lo, hi].map(e => angleOf(e, 46.4, sign > 0)).sort((p, q) => p - q)
  const inner = ring(...ends, 46, 3).map(a => at(a, 46.4, 0)), edge = flat(outline, 0)
  const loop = (inner[0].distanceTo(edge.at(-1)) < inner[0].distanceTo(edge[0]) ? [...edge, ...inner] : [...edge, ...inner.reverse()])
  s.add(M.lining, face(loop.map(p => p.clone().setY(HIGH)), UP, { tile: 4, holes: [flat(escalatorWell(block), HIGH)] }))
  const [west, east] = [block.club.west, block.club.east], gap = [west, east].map(x => angleOf(x, 49, sign > 0)).sort((p, q) => p - q)
  for (const [a, b] of [[side[0], gap[0]], [gap[1], side[1]]]) sweep(s, M.concrete, ring(a, b, 52), [[46.4, HIGH + .02], [52.1, HIGH + .02]], 5, true)
}

function lobby(s, M, block) {
  const { room, name, sign, escalators, door, desk, seats, labels, outline } = block
  const c = room.reduce((q, [x, z]) => [q[0] + x / room.length, q[1] + z / room.length], [0, 0]), gold = sign < 0
  s.add(M.oak, face(flat(room, PLAZA + .012), UP, { tile: 2 }))
  const area = room.reduce((t, [x, z], i) => { const [u, w] = room[(i + 1) % room.length]; return t + x * w - u * z }, 0)
  const inner = (a, b) => { const k = Math.sign(area); return [(a[0] + b[0]) / 2 - (b[1] - a[1]) * k, (a[1] + b[1]) / 2 + (b[0] - a[0]) * k] }
  const wall = (a, b, y0, y1, material = M.taupeWall, tile = 1, toward = inner(a, b)) => s.add(material, facing(V(a[0], y0, a[1]), V(b[0], y0, b[1]), V(b[0], y1, b[1]), V(a[0], y1, a[1]), V(toward[0] - (a[0] + b[0]) / 2, 0, toward[1] - (a[1] + b[1]) / 2), tile))
  const glazed = ([ax, az], [bx, bz]) => gold ? ax === -40.6 && bx === -32.45 : ax === 17.1 && bx === 10.9
  room.forEach((a, i) => {
    const b = room[(i + 1) % room.length], back = i === room.length - 1
    if (glazed(a, b)) { for (const p of [a, b]) { const q = outline.reduce((best, o) => Math.hypot(o[0] - p[0], o[1] - p[1]) < Math.hypot(best[0] - p[0], best[1] - p[1]) ? o : best), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; for (const e of [1, -1]) wall(p, q, PLAZA, SOFFIT, M.taupeWall, 1, [p[0] + (mid[0] - p[0]) * e, p[1] + (mid[1] - p[1]) * e]) } return }
    if (!back) { wall(a, b, PLAZA, SOFFIT, i === (gold ? 0 : 4) ? M.split : M.taupeWall, i === (gold ? 0 : 4) ? 1.2 : 1); return }
    const along = V(b[0] - a[0], 0, b[1] - a[1]), t = (door - a[0]) / along.x, w = 1.1 / along.length(), pick = e => [a[0] + along.x * e, a[1] + along.z * e]
    wall(a, pick(t - w), PLAZA, SOFFIT); wall(pick(t + w), b, PLAZA, SOFFIT); wall(pick(t - w), pick(t + w), PLAZA + 2.5, SOFFIT)
    const n = V(along.z, 0, -along.x).normalize(), p = pick(t)
    if (n.dot(V(c[0] - p[0], 0, c[1] - p[1])) < 0) n.negate()
    const f = localFrame(V(p[0], PLAZA, p[1]), n)
    s.add(M.walnut, merge([...[-1, 1].map(k => chamfer(.12, 2.56, .34, .008, k * 1.1, 1.28, -.08)), chamfer(2.32, .12, .34, .008, 0, 2.54, -.08)]).applyMatrix4(f.matrix))
    s.add(M.bright, letters('SUITE LEVEL', { size: .26, depth: .05, align: .5, weight: .22 }).translate(0, 2.98, .02).applyMatrix4(f.matrix)); s.add(M.ink, letters(labels, { size: .13, depth: .012, align: .5, weight: .2 }).translate(0, 2.72, .01).applyMatrix4(f.matrix))
    for (const [k, x] of [[0, 4.6], [3, -4.6]]) { const q = f.at(x, 0, 0); if (Math.abs(q.x) < 32 && q.x > Math.min(a[0], b[0]) + 1 && q.x < Math.max(a[0], b[0]) - 1) wallPrint(s, M, localFrame(q, n).matrix, k + (gold ? 0 : 2), 0, 1.9, .012, 1.8) }
  })
  const E = escalators, zs = E.z, clip = escalatorWell(block), [lowZ, highZ] = [clip[0][1], clip[2][1]], lift = block.club.slab
  s.add(M.baffle, face(flat(room, SOFFIT), UP, { tile: 2, flip: true, holes: [flat(clip, SOFFIT)] }))
  clip.forEach((a, i) => { const b = clip[(i + 1) % 4], mid = [(clip[0][0] + clip[2][0]) / 2, (clip[0][1] + clip[2][1]) / 2]; wall(a, b, SOFFIT, lift, M.taupeWall, 1, mid) })
  for (const z of zs) for (const [part, g] of Object.entries(ESCALATOR)) s.place('escalator ' + part, g, M[part], new T.Matrix4().setPosition(E.x, PLAZA + .012, z))
  const xs = room.map(p => p[0]), left = Math.min(...xs), wide = Math.max(...xs) - left
  for (let i = 0; i < 9; i++) { const x = left + wide * (i + .5) / 9, z = c[1] + (i % 2 ? 1.6 : -1.4), hit = x > clip[0][0] - 1.3 && z > lowZ - .8 && z < highZ + .8; if (!hit) s.block(M.uplight, V(x, SOFFIT - .03, z), 2.6, .04, .1, i % 2 ? .5 : -.5) }
  for (let i = 0; i < 14; i++) { const x = left + wide * (i + .5) / 14; s.add(M.lamp, rod(.15, .012, x, SOFFIT - .008, sign * 84.95 + sign * (gold ? .1 : .3), 18)) }
  const f = localFrame(V(desk[0], PLAZA + .012, desk[1]), V(Math.sin(desk[2] + (gold ? Math.PI : 0)), 0, Math.cos(desk[2] + (gold ? Math.PI : 0))))
  const put = (m, ...g) => s.add(M[m], ...g.map(q => q.applyMatrix4(f.matrix)))
  put('walnutGrain', facing(V(-1.5, .1, .35), V(1.5, .1, .35), V(1.5, 1.04, .35), V(-1.5, 1.04, .35), V(0, 0, 1), 1.4)); put('black', box(3, .1, .6, 0, .05, 0), box(2.98, .92, .66, 0, .57, 0)); put('stone', chamfer(3.2, .06, .85, .01, 0, 1.08, 0)); put(gold ? 'gold' : 'violet', box(2.8, .03, .02, 0, .99, .36)); put('black', ...[-.7, .7].map(x => chamfer(.42, .3, .03, .006, x, 1.32, -.1)))
  for (const [x, z, turn] of seats) { const m = new T.Matrix4().makeRotationY(turn).setPosition(x, PLAZA + .012, z), ahead = new T.Matrix4().makeRotationY(turn).multiply(new T.Matrix4().makeTranslation(-1.2, 0, 0)).elements; for (const [part, g] of Object.entries(SOFA)) s.place('suite sofa ' + part, g, M[part], m); for (const [part, g] of Object.entries(OTTOMAN)) s.place('suite ottoman ' + part, g, M[part], new T.Matrix4().setPosition(x + ahead[12], PLAZA + .012, z + ahead[14])) }
  for (const [x, z] of gold ? [[-40, -83.6], [-15.2, -90.7], [-33.1, -92.4]] : [[8.6, 85.5], [16.5, 90.1]]) for (const [part, g] of Object.entries(PLANT)) s.place('suite plant ' + part, g, M[part], new T.Matrix4().setPosition(x, PLAZA + .012, z))
  const show = gold ? localFrame(V(-23.5, PLAZA, -91.28), V(0, 0, 1)) : localFrame(V(25, PLAZA, 89.74), V(-.1, 0, -.995).normalize())
  for (const [k, x] of [[2, -4.5], [5, 0], [0, 4.5]]) venueScreen(s, M, show.matrix, 'wide', k, x, 2.1, .02, 1.5)
}

function suiteCorridor(s, M, side, { sign, room, door }) {
  const d0 = 42.74, d1 = 46.3, y = PLAZA + .012, top = PLAZA + 2.95, g = ring(...side, d1, 2.4)
  sweep(s, M.hallCarpet, g, [[d0, y], [d1, y]], 4); sweep(s, M.baffle, g, [[d0, top], [d1, top]], 2, true)
  sweep(s, M.taupeWall, g, [[d0, top], [d0, PLAZA]], 1); sweep(s, M.walnut, g, [[d0 + .012, PLAZA + .16], [d0 + .012, PLAZA]], 1)
  const c = angleOf(door, d1, sign > 0), w = reach(c, 1.05, d1)
  for (const [a, b] of [[side[0], c - w], [c + w, side[1]]]) { const q = ring(a, b, d1, 2.4); sweep(s, M.taupeWall, q, [[d1, PLAZA], [d1, top]], 1); sweep(s, M.walnut, q, [[d1 - .012, PLAZA], [d1 - .012, PLAZA + .16]], 1) }
  sweep(s, M.taupeWall, [c - w, c + w], [[d1, PLAZA + 2.6], [d1, top]], 1)
  const edge = room.length - 1, near = [room[edge], room[0]], z = x => near[0][1] + (x - near[0][0]) / (near[1][0] - near[0][0]) * (near[1][1] - near[0][1])
  const jambs = [-1, 1].map(k => { const p = at(c + k * w, d1, 0), q = V(p.x, 0, z(p.x)); return [p, q] })
  jambs.forEach(([p, q], i) => s.add(M.taupeWall, facing(p.clone().setY(PLAZA), q.clone().setY(PLAZA), q.clone().setY(PLAZA + 2.6), p.clone().setY(PLAZA + 2.6), mix(jambs[1 - i][0], jambs[1 - i][1], .5).sub(mix(p, q, .5)), 1)))
  const [[p, q], [r, t]] = jambs
  for (const [h, m, n] of [[PLAZA + .011, M.oak, 1], [PLAZA + 2.6, M.baffle, -1]]) s.add(m, facing(p.clone().setY(h), q.clone().setY(h), t.clone().setY(h), r.clone().setY(h), V(0, n, 0), 2))
  for (const a of splitBand(...side, 44.5, 3.2)) s.add(M.lamp, rod(.15, .012, 0, 0, 0, 18).translate(...at(a, 44.5, top - .008).toArray()))
  for (const a of splitBand(...side, d1, 6.2).slice(1, -1)) if (Math.abs(a - c) > w * 2.4) wallPrint(s, M, localFrame(at(a, d1 - .01, PLAZA), outward(a).negate()).matrix, Math.round(Math.abs(a) * 10), 0, 1.65, .01, 1.25)
  for (const [a, k] of [[side[0], 1], [side[1], -1]]) {
    const f = localFrame(at(a, (d0 + d1) / 2, PLAZA), outward(a + 90 * k)), h = (d1 - d0) / 2
    s.add(M.taupeWall, facing(f.at(-h, 0, 0), f.at(h, 0, 0), f.at(h, 2.95, 0), f.at(-h, 2.95, 0), f.n))
    s.add(M.walnutGrain, chamfer(1.8, 2.2, .05, .006, 0, 1.1, .02).applyMatrix4(f.matrix)); s.add(M.black, merge([chamfer(.02, 2.2, .06, .002, 0, 1.1, .024), ...[-1, 1].map(e => chamfer(.09, 2.28, .1, .008, e * .95, 1.14, .02)), chamfer(1.98, .09, .1, .008, 0, 2.26, .02)]).applyMatrix4(f.matrix)); s.add(M.exit, letters('EXIT', { size: .13, depth: .02, align: .5, weight: .2 }).translate(0, 2.45, .01).applyMatrix4(f.matrix))
  }
}

const STAND_LINE = 49.5
function blockEnd(s, M, a, b, first, labels) {
  const mid = (a + b) / 2, w = reach(mid, BAY / 2, STAND_LINE), f = localFrame(at(mid, STAND_LINE + .02, PLAZA), outward(mid)), free = first ? a : b
  bay(s, M, f, 'stand', Math.round(Math.abs(a)))
  for (const [from, to, k] of [[a, mid - w, 1], [mid + w, b, 4]]) {
    const g = ring(from, to, STAND_LINE, 1.4), centre = (from + to) / 2
    sweep(s, M.panel, g, [[STAND_LINE, HIGH + .02], [STAND_LINE, PLAZA + .16]], 6); sweep(s, M.black, g, [[STAND_LINE - .01, PLAZA + .16], [STAND_LINE - .01, PLAZA]], 6)
    venueScreen(s, M, localFrame(at(centre, STAND_LINE + .03, PLAZA), outward(centre)).matrix, 'tall', k, 0, 2.2, .01, 1.35)
  }
  const out = outward(free + (first ? -90 : 90)), profile = [[33.9, PLAZA], [STAND_LINE, PLAZA], [STAND_LINE, HIGH + .02], [52.1, HIGH + .02], [52.1, 27.45], [45.7, 27.45], [45.7, 25.4], [42.4, 24.6], [33.9, 20.05]]
  s.add(M.panel, face(profile.map(([d, y]) => at(free, d, y)), out, { tile: 6 }))
  const door = localFrame(at(free, 44.6, PLAZA).addScaledVector(out, .01), out)
  s.add(M.walnutGrain, chamfer(1.8, 2.2, .05, .006, 0, 1.1, .02).applyMatrix4(door.matrix)); s.add(M.black, merge([chamfer(.02, 2.2, .06, .002, 0, 1.1, .024), ...[-1, 1].map(e => chamfer(.09, 2.28, .1, .008, e * .95, 1.14, .02)), chamfer(1.98, .09, .1, .008, 0, 2.26, .02)]).applyMatrix4(door.matrix))
  s.add(M.bright, merge([-1, 1].map(e => chamfer(.03, .5, .04, .006, e * .12, 1.15, .07))).applyMatrix4(door.matrix)); s.add(M.ink, letters(labels, { size: .16, depth: .012, align: .5, weight: .2 }).translate(0, 2.5, .01).applyMatrix4(door.matrix))
}

export function sidelineHalls(s, M, NORTH, SOUTH) {
  for (const [side, block] of [[NORTH, BLOCKS.north], [SOUTH, BLOCKS.south]]) {
    facades(s, M, block); lid(s, M, side, block); lobby(s, M, block); suiteCorridor(s, M, side, block)
    const xs = block.outline.map(p => p[0]), lo = angleOf(Math.min(...xs), 46.4, block.sign > 0), hi = angleOf(Math.max(...xs), 46.4, block.sign > 0)
    for (const [a, b] of [[side[0], Math.min(lo, hi)], [Math.max(lo, hi), side[1]]]) blockEnd(s, M, a, b, a === side[0], block.labels)
  }
}
