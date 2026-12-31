import * as T from 'three'
import { V, UP, chamfer, merge, facing, box } from './kit.mjs'
import { PLAZA } from './survey.mjs'
import { letters, mount } from './letters.mjs'
import { rod, localFrame } from './entries.mjs'
import { venueScreen, arrow, beltLine } from './wayfinding.mjs'
import { panel, slant, guardLine } from './concourse.mjs'
import { SCANNER } from './west.mjs'

const SOFFIT = PLAZA - .63
const STREET = { south: 12.42, north: 10.24 }
const pack = kit => Object.fromEntries(Object.entries(kit).map(([k, list]) => [k, merge(list)]))
const upright = (x, y0, y1, z) => facing(V(x, y0, 0), V(x, y1, 0), V(x, y1, z), V(x, y0, z), V(Math.sign(x), 0, 0), 2.4)

const TIMBER = pack({
  wood: [panel(-2.8, 2.8, .95, 2.95, .12, 2.4), upright(-2.8, .95, 2.95, .12), upright(2.8, .95, 2.95, .12)],
  black: [chamfer(5.68, .05, .15, .006, 0, 2.975, .06), chamfer(5.68, .05, .15, .006, 0, .925, .06), ...[-1.9, 0, 1.9].map(x => chamfer(.06, .42, .36, .006, x, .21, .36))],
  timber: Array.from({ length: 4 }, (_, i) => chamfer(4.6, .045, .085, .008, 0, .45, .22 + i * .1)),
  lamp: [box(5.2, .025, .05, 0, 2.94, .16)],
})
const MURAL = pack({
  pad: [chamfer(5.6, 2.5, .12, .008, 0, 1.75, .04)],
  violetPaint: [slant(-2.6, .5, 3, .8, 1.1, .1015), slant(.5, .5, 3, .8, 1.1, .1015)],
  stencil: [slant(-2.72, .5, 3, .16, 1.1, .1015), slant(1.62, .5, 3, .22, 1.1, .1015), letters('MINNESOTA', { size: .24, depth: .01, align: .5, weight: .22 }).translate(0, .82, .102)],
  decal: [letters('SKOL', { size: .92, depth: .018, align: .5, weight: .27 }).translate(0, 1.38, .102)],
})
const FOUNTAIN = pack({
  bright: [...[-.42, .42].map((x, i) => merge([chamfer(.46, .3, .42, .03, x, .78 + i * .13, .26), rod(.05, .05, x + .12, .97 + i * .13, .35), chamfer(.3, .5, .06, .01, x, .45, .08)])), chamfer(1.5, 1.7, .03, .004, 0, 1.05, .045)],
  red: [chamfer(.34, .74, .1, .01, 2.4, 1.35, .05)],
})
const DOORS = pack({
  black: [chamfer(2.1, 2.36, .06, .01, 0, 1.18, .02), chamfer(.5, .27, .05, .01, 1.55, 2.62, .04)],
  steel: [-1, 1].map(k => chamfer(.98, 2.26, .05, .006, k * .5, 1.13, .05)),
  bright: [-1, 1].flatMap(k => [chamfer(.7, .05, .06, .008, k * .5, 1.02, .1), chamfer(.92, .2, .006, .002, k * .5, .14, .078)]),
  exit: [letters('EXIT', { size: .125, depth: .004, align: .5, weight: .2 }).translate(1.55, 2.5325, .067)],
})
const ROOMS = ['CONCOURSE STAIR', 'RESTROOMS', 'ELEVATORS', 'GUEST SERVICES'].map(name => letters(name, { size: .16, depth: .02, align: .5, weight: .22 }).translate(-.15, 2.54, .01))
const FEATURES = ['timber', 'fountain', 'mural', 'fountain']

export function lobbyWall(s, M, line, length, first = 0) {
  const pitch = 10.9, count = Math.max(1, Math.floor((length - 2.4) / pitch * 2)), start = (length - count * pitch / 2) / 2
  for (let k = 0; k <= count; k++) {
    const f = line(start + k * pitch / 2), i = first + (k >> 1), put = (key, kit, m) => { for (const [part, g] of Object.entries(kit)) s.place(`${key} ${part}`, g, M[part], m) }
    if (k % 2 === 0) { put('lobby doors', DOORS, f.matrix); s.place('lobby room name ' + i % ROOMS.length, ROOMS[i % ROOMS.length], M.white, f.matrix); continue }
    const feature = FEATURES[i % 4]
    put('lobby ' + feature, { timber: TIMBER, mural: MURAL, fountain: FOUNTAIN }[feature], f.matrix)
    if (feature === 'timber') for (const e of [-1, 1]) venueScreen(s, M, f.matrix, 'wide', i + 2 + e, e * 1.3, 2.0, .12, 1.15)
    if (feature === 'fountain') for (const [x, shape] of [[-2.1, 'tall'], [1.6, 'tall']]) venueScreen(s, M, f.matrix, shape, i + (x > 0 ? 4 : 1), x, 1.6, .02)
  }
}

export function lobbyServices(s, M, { at, outward, ring }, [from, to]) {
  const loop = ring(from, to, 49, 3)
  loop.forEach((a, i) => {
    if (!i) return
    const b = loop[i - 1]
    s.tube(M.steel, at(b, 49.4, SOFFIT - .3), at(a, 49.4, SOFFIT - .3), .44)
    s.tube(M.bright, at(a, 49.4, SOFFIT - .3).add(outward(a + 90).multiplyScalar(-.025)), at(a, 49.4, SOFFIT - .3).add(outward(a + 90).multiplyScalar(.025)), .48)
    s.tube(M.black, at(b, 52.2, SOFFIT - .16), at(a, 52.2, SOFFIT - .16), .09)
    for (const d of [47.7, 48]) s.beam(M.galvanised, at(b, d, SOFFIT - .3), at(a, d, SOFFIT - .3), .02, .09)
    for (let k = 0; k < 6; k++) { const c = b + (a - b) * k / 6; s.beam(M.galvanised, at(c, 47.7, SOFFIT - .32), at(c, 48, SOFFIT - .32), .035, .016) }
    const p = at(a, 52.2, SOFFIT - .16), along = outward(a + 90).multiplyScalar(.055)
    s.tube(M.red, p.clone().sub(along), p.clone().add(along), .13); s.tube(M.black, p, p.clone().add(V(0, -.3, 0)), .03); s.block(M.bright, p.clone().add(V(0, -.31, 0)), .05, .04, .05)
  })
}

function hangingSign(s, M, frame, faces) {
  const w = 3.6, h = .62, d = .09
  s.add(M.leaf, chamfer(w, h, d, .01).applyMatrix4(frame.matrix))
  for (const x of [-1.4, 1.4]) s.tube(M.leaf, frame.at(x, h / 2, 0), frame.at(x, 0, 0).setY(SOFFIT), .032)
  faces.forEach(([title, detail], i) => {
    const k = i ? -1 : 1, right = frame.right.clone().multiplyScalar(k), put = (g, x, y) => mount(g, frame.at(k * x, y, k * d / 2), right, UP)
    const write = (text, size) => letters(text, { size, depth: .004, align: 0, weight: .2 })
    s.add(M.ink, put(arrow(.34, Math.PI / 2), -1.5, 0), put(write(title, .16), -1.16, .04), put(write(detail, .1), -1.16, -.2))
  })
}

export function arrivalWalk(s, M, origin, out, pairs, back, name) {
  const f = localFrame(origin, out), floor = origin.z > 0 ? STREET.south : STREET.north, drop = origin.y - floor, half = (pairs * 2.01 + .13) / 2 + .17
  const flat = -back - .6, end = flat - drop * 20, low = .004 - drop, P = (x, y, z) => f.at(x, y, z)
  s.add(M.floor, facing(P(-half, -.003, -.1), P(half, -.003, -.1), P(half, -.003, flat), P(-half, -.003, flat), UP, 8), facing(P(-half, -.003, flat), P(half, -.003, flat), P(half, low, end), P(-half, low, end), UP, 8))
  s.add(M.concrete, facing(P(-half, -.003, -.1), P(half, -.003, -.1), P(half, low - .1, -.1), P(-half, low - .1, -.1), f.n, 5))
  for (const k of [-1, 1]) {
    const x = k * half, side = f.right.clone().multiplyScalar(k)
    s.add(M.concrete, facing(P(x, -.003, -.1), P(x, -.003, flat), P(x, low - .02, flat), P(x, low - .02, -.1), side, 5), facing(P(x, -.003, flat), P(x, low, end), P(x, low - .02, end), P(x, low - .02, flat), side, 5))
    guardLine(s, M, [P(k * (half - .1), -.003, flat + .3), P(k * (half - .1), -.003, flat), P(k * (half - .1), low, end)])
  }
  s.add(M.stripe, facing(P(-half + .2, 0, flat + .02), P(half - .2, 0, flat + .02), P(half - .2, 0, flat + .1), P(-half + .2, 0, flat + .1), UP))
  const line = end - 1.6
  for (let k = 0; k < pairs; k++) {
    const m = localFrame(P((k - (pairs - 1) / 2) * 2.01, low, line), out).matrix
    s.place('ticket scanner', SCANNER.metal, M.bright, m); s.place('ticket scanner face', SCANNER.dark, M.black, m)
  }
  for (const k of [-1, 1]) beltLine(s, M, [P(k * (half - .1), low, end - .5), P(k * (half - .1), low, line), P(k * (half - .1), low, line - 1.8)])
  const hang = localFrame(P(0, 0, line - 2.6).setY(SOFFIT - .75), out)
  hangingSign(s, M, hang, [['ALL SECTIONS', 'ELEVATORS AND RESTROOMS'], [name, 'EXIT']])
}
