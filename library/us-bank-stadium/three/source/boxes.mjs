import * as T from 'three'
import { V, UP, cushion, chamfer, merge, facing, box } from './kit.mjs'
import { rod, rodX, rodZ, localFrame } from './entries.mjs'
import { at, outward, lengthOf, advance, radiusAt, rad } from './plan.mjs'
import { SEAT, CHAIR } from './tiers.mjs'
import { venueScreen } from './wayfinding.mjs'
import { letters } from './letters.mjs'
import { panel } from './concourse.mjs'
import { wallPrint } from './lounge.mjs'

const HEIGHT = 2.75, STEP = .48
const side = (x, z0, z1, y0, y1, out, tile = 1) => facing(V(x, y0, z0), V(x, y0, z1), V(x, y1, z1), V(x, y1, z0), V(out, 0, 0), tile)
const flat = (x0, x1, z0, z1, y, up = 1, tile = 2) => facing(V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1), V(0, up, 0), tile)
const fin = (x, k) => facing(V(x, -STEP - .5, 0), V(x, -STEP + .62, 0), V(x, .95, 3), V(x, -.3, 3), V(k, 0, 0), 4)

export const STOOL = {
  leather: merge([cushion(.42, .1, .4, 0, .76, 0), cushion(.42, .3, .07, 0, .99, .19)]),
  bright: merge([...[-1, 1].flatMap(x => [-1, 1].map(z => rod(.026, .74, x * .17, .37, z * .16, 8))), rodX(.02, .34, 0, .26, -.16, 8)]),
}
const DRUM = merge([rod(.36, .34, 0, 0, 0, 28)])
const DRUM_CAPS = merge([rod(.375, .02, 0, .17, 0, 28), rod(.375, .02, 0, -.17, 0, 28), rod(.012, .5, 0, .42, 0, 8)])

function suiteKit(w, room, palette, brow) {
  const H = palette.height ?? HEIGHT
  const h = w / 2, back = room, counter = Math.min(3.1, w * .62)
  return {
    concrete: [flat(-h, h, 0, 1.25, -STEP, 1, 4), panel(-h, h, -STEP, 0, 1.25, 4, -1), flat(-h, h, 1.25, 2.98, 0, 1, 4), panel(-h, h, -STEP - .5, -STEP + .1, 0, 4, -1), fin(-h + .09, 1), fin(h - .09, -1), fin(-h, -1), fin(h, 1), flat(-h, h, 0, 3, -STEP - .5, -1, 4)],
    stripe: [...[-1, 1].map(k => chamfer(.16, H + .06, .2, .008, k * h, H / 2, 3)), chamfer(w, H + .06 - brow, .2, .008, 0, (H + .06 + brow) / 2, 3), chamfer(w - .5, .05, .3, .01, 0, 1.04, 2.62), chamfer(w - .5, .11, .03, .006, 0, .97, 2.48), ...[-.32, 0, .32].map(e => chamfer(.06, 1.02, .06, .006, e * w, .51, 2.62))],
    clear: [facing(V(-h + .1, -STEP + .1, .04), V(h - .1, -STEP + .1, .04), V(h - .1, -STEP + .95, .04), V(-h + .1, -STEP + .95, .04), V(0, 0, -1)), facing(V(.06, .04, 3.04), V(h - .1, .04, 3.04), V(h - .1, brow - .03, 3.04), V(.06, brow - .03, 3.04), V(0, 0, -1)), facing(V(h - .16 - w * .47, .04, 3.1), V(h - .16, .04, 3.1), V(h - .16, brow - .03, 3.1), V(h - .16 - w * .47, brow - .03, 3.1), V(0, 0, -1))],
    bright: [rodX(.045, w - .16, 0, -STEP + 1.0, .04), ...[.06, h - .1].map(x => chamfer(.05, brow - .05, .07, .006, x, brow / 2, 3.07)), rodX(.02, counter * .8, h - 1.6, .93, 5.02, 8), chamfer(.72, 1.85, .06, .01, -h + .62, .95, back - .64), rod(.02, .7, -h + .36, 1.1, back - .7, 8)],
    [palette.floor]: [flat(-h, h, 2.98, back, .012)],
    [palette.wall]: [side(-h + .07, 3, back, 0, H, 1), side(h - .07, 3, back, 0, H, -1), panel(-h, h, 0, H, back - .02, 1, -1), ...[-1, 1].map(k => side(k * (h - .06), 3, back, 0, H, k))],
    lining: [flat(-h, h, 2.9, back, H, -1, 4), ...palette.canopy ? [flat(-h, h, -.2, 2.98, brow, -1, 4)] : []],
    [palette.grain]: [chamfer(counter, .98, .62, .01, h - .95 - counter / 2, .49, 5.4), panel(-h + .1, -h + 2.9, 0, Math.min(2.25, H), back - .62, 1.4, -1), chamfer(.98, 2.16, .06, .006, h - .85, 1.08, back - .04), side(h - .1, 3.75, 6.1, .1, H, -1, 1.4), facing(V(h - .1, .1, 3.75), V(h - .07, .1, 3.75), V(h - .07, H, 3.75), V(h - .1, H, 3.75), V(0, 0, -1), 1.4), facing(V(h - .1, .1, 6.1), V(h - .07, .1, 6.1), V(h - .07, H, 6.1), V(h - .1, H, 6.1), V(0, 0, 1), 1.4)],
    stone: [chamfer(counter + .16, .05, .8, .01, h - .95 - counter / 2, 1.005, 5.4), chamfer(1.5, .05, .62, .008, -h + 1.95, .93, back - .78)],
    black: [chamfer(1.56, .88, .5, .008, -h + 1.95, .44, back - .74), chamfer(1.36, .8, .06, .01, h * .1, 1.75, back - .06), box(.04, 2.2, .06, h - 1.36, 1.1, back - .05), box(.04, 2.2, .06, h - .34, 1.1, back - .05), ...[-1, 1].map(k => chamfer(.05, .05, 2.3, .006, k * (h - .1), 1.02, room > 10 ? 7.8 : 5))],
    lamp: [...[4.2, 6.1, back - 1.1].flatMap(z => [-.28, .28].map(e => rod(.1, .012, e * w, H - .006, z, 18))), chamfer(w - .5, .03, .05, .004, 0, H - .16, back - .7)],
    uplight: [chamfer(1.5, .02, .05, .003, -h + 1.95, 2.28, back - .66), chamfer(w * .7, .03, .06, .004, 0, H - .22, 3.16)],
    trim: [box(w - .2, .1, .014, 0, .05, back - .03), ...[-1, 1].map(k => box(.014, .1, back - 3.1, k * (h - .08), .05, (back + 3.1) / 2))],
  }
}

function loungeKit(w, room, palette, brow) {
  const H = palette.height ?? HEIGHT
  const h = w / 2, back = room, bar = w * .6
  return {
    concrete: [flat(-h, h, 0, 1.25, -STEP, 1, 4), panel(-h, h, -STEP, 0, 1.25, 4, -1), flat(-h, h, 1.25, 2.98, 0, 1, 4), panel(-h, h, -STEP - .5, -STEP + .1, 0, 4, -1), fin(-h + .09, 1), fin(h - .09, -1), fin(-h, -1), fin(h, 1), flat(-h, h, 0, 3, -STEP - .5, -1, 4)],
    stripe: [...[-1, 0, 1].map(k => chamfer(.16, H + .06, .2, .008, k * h, H / 2, 3)), chamfer(w, H + .06 - brow, .2, .008, 0, (H + .06 + brow) / 2, 3), ...[-1, 1].flatMap(k => [chamfer(h - .7, .05, .3, .01, k * h / 2, 1.04, 2.62), ...[-.3, .3].map(e => chamfer(.06, 1.02, .06, .006, k * h / 2 + e * h, .51, 2.62))])],
    clear: [facing(V(-h + .1, -STEP + .1, .04), V(h - .1, -STEP + .1, .04), V(h - .1, -STEP + .95, .04), V(-h + .1, -STEP + .95, .04), V(0, 0, -1)), ...[-1, 1].map(k => facing(V(k * h * .52, .04, 3.04), V(k * (h - .1), .04, 3.04), V(k * (h - .1), brow - .03, 3.04), V(k * h * .52, brow - .03, 3.04), V(0, 0, -1)))],
    bright: [rodX(.045, w - .16, 0, -STEP + 1.0, .04), rodX(.04, bar - .3, 0, .22, back - 1.96, 10), ...Array.from({ length: 3 }, (_, i) => chamfer(bar * .26, .03, .28, .004, (i - 1) * bar * .3, 1.55, back - .3))],
    [palette.floor]: [flat(-h, h, 2.98, back, .012)],
    [palette.wall]: [side(-h + .07, 3, back, 0, H, 1), side(h - .07, 3, back, 0, H, -1), panel(-h, h, 0, H, back - .02, 1, -1)],
    lining: [flat(-h, h, 2.9, back, H, -1, 4), ...palette.canopy ? [flat(-h, h, -.2, 2.98, brow, -1, 4)] : []],
    [palette.grain]: [chamfer(bar, 1.04, .5, .01, 0, .52, back - 1.66), panel(-bar / 2, bar / 2, .1, 2.4, back - .1, 1.4, -1)],
    stone: [chamfer(bar + .2, .06, .76, .012, 0, 1.07, back - 1.72)],
    black: [chamfer(1.36, .8, .06, .01, -h * .72, 1.8, back - .06), chamfer(1.36, .8, .06, .01, h * .72, 1.8, back - .06), ...Array.from({ length: Math.round(w * 1.2) }, (_, i) => box(.05, .14, back - 3.3, -h + (i + .5) * w / Math.round(w * 1.2), H - .08, (back + 3.1) / 2))],
    lamp: [...[4.4, 6.4].flatMap(z => [-.36, -.12, .12, .36].map(e => rod(.1, .012, e * w, H - .16, z, 18))), chamfer(bar, .03, .05, .004, 0, 2.42, back - .14)],
    trim: [box(w - .2, .1, .014, 0, .05, back - .03)],
  }
}

const plainKit = (w, room, palette, brow) => ({
  concrete: [...suiteKit(w, room, palette, brow).concrete, panel(-w / 2, w / 2, 0, brow + .3, 2.98, 4, -1)],
  bright: [rodX(.045, w - .16, 0, -STEP + 1.0, .04)],
  clear: [facing(V(-w / 2 + .1, -STEP + .1, .04), V(w / 2 - .1, -STEP + .1, .04), V(w / 2 - .1, -STEP + .95, .04), V(-w / 2 + .1, -STEP + .95, .04), V(0, 0, -1))],
  stripe: [chamfer(.16, brow, .2, .008, -w / 2, brow / 2, 2.95), chamfer(.16, brow, .2, .008, w / 2, brow / 2, 2.95)],
})
const PALETTES = {
  main: { floor: 'norseCarpet', wall: 'suiteWall', grain: 'walnutGrain' },
  exec: { floor: 'oak', wall: 'suiteWall', grain: 'walnutGrain', height: 2.3 },
  upper: { floor: 'hallCarpet', wall: 'suiteWall', grain: 'walnutGrain', canopy: true },
}
const KITS = new Map()
const BUILD = { suite: suiteKit, lounge: loungeKit, plain: plainKit }
function kitFor(kind, w, room, palette, brow) {
  const key = `${kind} ${w.toFixed(2)} ${room} ${palette}`
  if (!KITS.has(key)) KITS.set(key, Object.entries(BUILD[kind](w, room, PALETTES[palette], brow)).map(([m, list]) => [m, merge(list)]))
  return [key, KITS.get(key)]
}

export function splitBand(from, to, d, width) {
  const n = Math.max(1, Math.round(lengthOf(from, to, d) / width))
  return Array.from({ length: n + 1 }, (_, i) => i === n ? to : advance(from, lengthOf(from, to, d) * i / n, d))
}

export function boxBand(s, M, { bounds, front, floor, room, palette, brow = 2.7, kind = 'suite', label = '', number = 1, sign = 0 }) {
  for (let i = 1; i < bounds.length; i++) {
    const a = bounds[i - 1], b = bounds[i], mid = (a + b) / 2, w = Math.round(at(a, front, 0).distanceTo(at(b, front, 0)) * 50) / 50
    const f = localFrame(at(mid, front, floor), outward(mid)), [key, kit] = kitFor(kind, w, room, palette, brow)
    for (const [m, g] of kit) s.place(`${key} ${m}`, g, M[m], f.matrix)
    const put = (name, g, m, x, y, z, turn = 0) => s.place(name, g, m, f.matrix.clone().multiply(new T.Matrix4().makeRotationY(turn).setPosition(x, y, z)))
    const n = Math.floor((w - .7) / .56)
    for (const [y, z] of [[-STEP, .62], [0, 1.72]]) for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * .56; put('suite chair', SEAT, M.premium, x, y, z, Math.PI); put('suite chair frame', CHAIR, M.standard, x, y, z, Math.PI) }
    if (kind === 'lounge') {
      const stools = Math.floor(w * .6 / .75)
      for (let k = 0; k < stools; k++) for (const [part, g] of Object.entries(STOOL)) put('box stool ' + part, g, M[part], (k - (stools - 1) / 2) * .75, 0, room - 2.45, Math.PI)
      for (const e of [-.36, -.12, .12, .36]) { put('box table top', TABLE.top, M.stone, e * w, 0, 4.9); put('box table base', TABLE.base, M.black, e * w, 0, 4.9); for (const q of [.4, 2.5, 4.6]) for (const [part, g] of Object.entries(STOOL)) put('box stool ' + part, g, M[part], e * w + .72 * Math.sin(q), 0, 4.9 + .72 * Math.cos(q), q) }
      for (const e of [-.24, 0, .24]) { put('box shade', DRUM, M.shade, e * w, 2.05, room - 1.7); put('box shade caps', DRUM_CAPS, M.black, e * w, 2.05, room - 1.7) }
    } else if (kind === 'suite') {
      const counter = Math.min(3.1, w * .62), x0 = w / 2 - .95 - counter / 2
      for (const e of [-.34, 0, .34]) for (const [part, g] of Object.entries(STOOL)) put('box stool ' + part, g, M[part], x0 + e * counter, 0, 4.72, Math.PI)
      put('box shade', DRUM, M.shade, x0, (PALETTES[palette].height ?? HEIGHT) - .63, 5.4); put('box shade caps', DRUM_CAPS, M.black, x0, (PALETTES[palette].height ?? HEIGHT) - .63, 5.4)
      furnish(s, M, f.matrix, put, w, room, i)
    }
    if (sign && (i + 1) % sign === 0) deckSign(s, M, f, w, i)
    if (label && kind === 'suite') s.add(M.ink, letters(`${label} ${String(number + i - 1).padStart(2, '0')}`, { size: .1, depth: .012, align: .5, weight: .22 }).rotateY(Math.PI).applyMatrix4(new T.Matrix4().makeTranslation(w / 2 - .85, 2.35, room - .06)).applyMatrix4(f.matrix))
  }
}
const turned = (matrix, turn, x, y, z) => matrix.clone().multiply(new T.Matrix4().makeRotationY(turn).setPosition(x, y, z))
export const SOFA = {
  banquette: merge([cushion(.86, .22, 2.2, 0, .3, 0, .25), cushion(.22, .5, 2.2, .34, .62, 0, .3), ...[-1, 1].map(k => cushion(.84, .32, .2, 0, .5, k * 1.08, .3)), ...[-.51, .51].map(z => cushion(.62, .15, .98, -.06, .46, z, .35))]),
  bright: merge([-1, 1].flatMap(x => [-.95, .95].map(z => rod(.04, .2, x * .32, .1, z, 10)))),
}
export const OTTOMAN = {
  ochre: merge([cushion(.8, .3, .8, 0, .27, 0, .22)]),
  black: merge([chamfer(.7, .11, .7, .01, 0, .055, 0), rod(.36, .018, 0, .43, 0, 28)]),
}
export const PLANT = { black: merge([new T.CylinderGeometry(.2, .15, .5, 20).translate(0, .25, 0)]), hedge: merge(Array.from({ length: 17 }, (_, i) => { const a = i * 2.4, lean = .25 + (i % 4) * .16; const g = new T.ConeGeometry(.055, .95, 5, 1, true).scale(1, 1, .3); g.computeVertexNormals(); return g.translate(0, .47, 0).rotateZ(-lean).rotateY(a).translate(0, .48, 0) })) }

function furnish(s, M, matrix, put, w, room, i) {
  const h = w / 2
  venueScreen(s, M, turned(matrix, Math.PI, -h + 1.95, 1.62, room - .63), 'wide', i, 0, 0, 0, .8)
  venueScreen(s, M, turned(matrix, -Math.PI / 2, h - .11, 1.78, 4.85), 'wide', i + 3, 0, 0, 0, 1)
  for (const [k, z] of (room > 10 ? [3.9, 5.7, 7.5] : [4.4]).entries()) wallPrint(s, M, turned(matrix, Math.PI / 2, -h + .07, 1.62, z), i * 3 + k, 0, 0, 0, .9)
  if (room < 10) return
  wallPrint(s, M, turned(matrix, -Math.PI / 2, h - .07, 1.66, 7.8), i * 3 + 4, 0, 0, 0, 1.15)
  const set = (name, kit, x, z, turn = 0) => { for (const [part, g] of Object.entries(kit)) put(`${name} ${part}`, g, M[part], x, 0, z, turn) }
  set('suite sofa', SOFA, h - .56, 7.8); set('suite ottoman', OTTOMAN, h - 1.65, 7.8); set('suite plant', PLANT, h - .42, 9.35)
  put('box table top', TABLE.top, M.stone, -h * .42, 0, 8.2); put('box table base', TABLE.base, M.black, -h * .42, 0, 8.2)
  for (const q of [.4, 2.5, 4.6]) for (const [part, g] of Object.entries(STOOL)) put('box stool ' + part, g, M[part], -h * .42 + .7 * Math.sin(q), 0, 8.2 + .7 * Math.cos(q), q)
}
const TABLE = { top: merge([rod(.42, .035, 0, .98, 0, 28)]), base: merge([rod(.05, .96, 0, .48, 0, 14), rod(.26, .03, 0, .015, 0, 24)]) }

const WORDS = ['SKOL', 'MINNESOTA', 'SKOL', 'VIKINGS']
function deckSign(s, M, f, w, i) {
  const wide = w - .5, g = f.matrix.clone().multiply(new T.Matrix4().makeRotationY(Math.PI).setPosition(0, -STEP - .22, -.02))
  s.place(`deck sign ${wide.toFixed(2)}`, chamferSign(wide), M.black, g)
  s.add(M.display, ...[-1, 1].flatMap(k => [0, .22].map(o => facing(V(k * (wide / 2 - .2 - o) - .05, -.4, .062), V(k * (wide / 2 - .2 - o) + .05, -.4, .062), V(k * (wide / 2 - .2 - o) + .17, .4, .062), V(k * (wide / 2 - .2 - o) + .07, .4, .062), V(0, 0, 1)))).map(q => q.applyMatrix4(g)))
  s.add(M.white, letters(WORDS[i % 4], { size: .46, depth: .02, align: .5, weight: .22 }).translate(0, -.23, .06).applyMatrix4(g))
}
const SIGNS = new Map()
const chamferSign = w => { const k = w.toFixed(2); if (!SIGNS.has(k)) SIGNS.set(k, chamfer(w, .92, .12, .01)); return SIGNS.get(k) }

export function pressBand(s, M, { bounds, front, floor, height, room }) {
  for (let i = 1; i < bounds.length; i++) {
    const mid = (bounds[i - 1] + bounds[i]) / 2, w = Math.round(at(bounds[i - 1], front, 0).distanceTo(at(bounds[i], front, 0)) * 50) / 50, h = w / 2
    const f = localFrame(at(mid, front, floor), outward(mid)), wide = h * (1 + room / (radiusAt(mid) + front)) + .01, key = `press ${w.toFixed(2)} ${wide.toFixed(2)} ${height}`
    const spread = (y, dir) => facing(V(-h - .16, y, .3), V(h + .16, y, .3), V(wide + .2, y, room), V(-wide - .2, y, room), V(0, dir, 0), 4)
    if (!KITS.has(key)) KITS.set(key, Object.entries({
      glass: [facing(V(-h, .85, .06), V(h, .85, .06), V(h, height - .3, .06), V(-h, height - .3, .06), V(0, 0, -1))],
      concrete: [panel(-wide, wide, -.02, height + .02, room + .03, 4), panel(-h, h, -.6, .85, 0, 4, -1), flat(-h, h, 0, .3, .85, 1, 4), panel(-h, h, height - .3, height, 0, 4, -1), flat(-h, h, 0, .3, height - .3, -1, 4), facing(V(-h, -.6, 0), V(h, -.6, 0), V(wide, -.6, room), V(-wide, -.6, room), V(0, -1, 0), 4)],
      black: [...[-1, 0, 1].map(k => box(.07, height - 1.15, .12, k * (h - .035), (height + .55) / 2, .08)), panel(-wide, wide, 0, height, room, 4, -1), ...[-1, 1].map(k => chamfer(.6, .38, .03, .006, k * h * .5, 1.28, .78))],
      carpet: [spread(.01, 1)],
      lining: [spread(height - .02, -1)],
      walnut: [chamfer(w - .1, .06, .75, .01, 0, .98, .72), chamfer(w - .1, .06, .75, .01, 0, 1.3, 2.6)],
      uplight: [box(w * .7, .03, .08, 0, height - .06, 1.6)],
    }).map(([m, list]) => [m, merge(list)]))
    for (const [m, g] of KITS.get(key)) s.place(`${key} ${m}`, g, M[m], f.matrix)
    for (const e of [-.3, .3]) for (const z of [1.5, 3.4]) for (const [part, g] of Object.entries(STOOL)) s.place('box stool ' + part, g, M[part], f.matrix.clone().multiply(new T.Matrix4().makeRotationY(Math.PI).setPosition(e * w, 0, z)))
  }
}
