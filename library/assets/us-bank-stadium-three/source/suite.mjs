import * as T from 'three'
import { V, UP, cushion, chamfer, merge, facing, box } from './kit.mjs'
import { rod, rodX, rodZ, localFrame } from './entries.mjs'
import { letters } from './letters.mjs'
import { venueScreen } from './wayfinding.mjs'
import { panel } from './concourse.mjs'
import { hallPrint, wallPrint } from './lounge.mjs'
import { SOFA, OTTOMAN, PLANT } from './boxes.mjs'

export const LOFT = { front: 45.9, room: 48.5, back: 57.4, floor: 28.115 }
const DROP = -.515, SOFFIT = 2.07, CEILING = 2.85, REAR = LOFT.back - LOFT.room, HALF = 3.38
const tilted = (g, turn, x, y, z) => g.rotateX(turn).translate(x, y, z)

const CHAIR = {
  leather: merge([
    tilted(cushion(.54, .17, .52), .06, 0, .43, -.06), ...[[.2, .25], [.4, .23], [.59, .22], [.78, .2]].map(([y, h]) => tilted(cushion(.55, h, .16, 0, y, 0), .2, 0, .42, .2)),
  ]),
  black: merge([...[-1, 1].flatMap(k => [chamfer(.05, .5, .44, .012, k * .305, .34, .02), chamfer(.075, .045, .46, .014, k * .305, .625, -.02), chamfer(.07, .02, .5, .004, k * .305, .012, .02)]), tilted(chamfer(.55, .86, .03, .012, 0, .46, .085), .2, 0, .42, .2)]),
}
const STOOL = {
  leather: merge([cushion(.42, .1, .4, 0, .76, 0), tilted(cushion(.42, .33, .07, 0, .2, 0), .12, 0, .8, .19)]),
  steel: merge([...[-1, 1].flatMap(x => [-1, 1].map(z => rod(.026, .74, x * .17, .37, z * .16, 10))), rodX(.02, .34, 0, .26, -.16, 8), rodX(.02, .34, 0, .26, .16, 8)]),
}
const SPHERES = Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, r = i ? .1 + .035 * i ** .72 : 0; return [r * Math.cos(a), 2.02 - (i % 4) * .085, r * Math.sin(a)] })
const PENDANT = {
  bright: merge([...SPHERES.map(([x, y, z]) => new T.SphereGeometry(.085, 20, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(x, y, z)), rod(.3, .03, 0, CEILING - .02, 0, 28)]),
  lamp: merge(SPHERES.map(([x, y, z]) => new T.SphereGeometry(.0845, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, y, z))),
  violetPaint: merge(SPHERES.map(([x, y, z]) => { const h = CEILING - .03 - y - .08; return new T.CylinderGeometry(.006, .006, h, 6).translate(0, h / 2, 0).applyMatrix4(new T.Matrix4().makeShear(0, -x * .75 / h, 0, 0, 0, -z * .75 / h)).translate(x, y + .08, z) })),
}

const drape = g => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1.3 + p.getY(i) * .4, p.getZ(i) / 1.3 + p.getY(i) * .4) }
const wallAt = (x, z0, z1, y0, y1, out, tile) => facing(V(x, y0, z0), V(x, y0, z1), V(x, y1, z1), V(x, y1, z0), V(out, 0, 0), tile)
const floorAt = (z0, z1, y, up = 1) => facing(V(-HALF, y, z0), V(HALF, y, z0), V(HALF, y, z1), V(-HALF, y, z1), V(0, up, 0), 2)

function shell(add, M) {
  const front = LOFT.front - LOFT.room, rise = DROP / 2
  add(M.oak, floorAt(4.1, REAR, 0)); add(M.bright, box(HALF * 2, .008, .03, 0, .003, 4.1))
  add(M.hallCarpet, floorAt(.1, 4.1, 0), floorAt(-1.32, .1, rise), panel(-HALF, HALF, DROP, rise, -1.32, 2, -1), panel(-HALF, HALF, rise, 0, .1, 2, -1))
  add(M.concrete, floorAt(front, -1.32, DROP + .03))
  for (const k of [-1, 1]) {
    add(M.suiteWall, wallAt(k * HALF, front, .1, DROP, SOFFIT, -k), wallAt(k * HALF, .1, REAR, 0, CEILING, -k))
    add(M.stripe, wallAt(k * (HALF + .1), .1, REAR + .1, -.03, CEILING + .1, k))
    add(M.black, box(.012, .12, REAR, k * (HALF + .107), .03, REAR / 2 + .1))
  }
  add(M.suiteWall, panel(-HALF, HALF, SOFFIT, CEILING, .1, 1, 1), facing(V(-HALF, SOFFIT, front), V(HALF, SOFFIT, front), V(HALF, SOFFIT, .1), V(-HALF, SOFFIT, .1), V(0, -1, 0)))
  add(M.shadow, facing(V(-HALF - .1, CEILING + .1, .1), V(HALF + .1, CEILING + .1, .1), V(HALF + .1, CEILING + .1, REAR + .1), V(-HALF - .1, CEILING + .1, REAR + .1), UP))
  add(M.baffle, facing(V(-HALF, CEILING, .1), V(HALF, CEILING, .1), V(HALF, CEILING, REAR), V(-HALF, CEILING, REAR), V(0, -1, 0)))
  add(M.leaf, ...Array.from({ length: 10 }, (_, i) => box(.022, .012, REAR - .1, (i - 4.5) * .7, CEILING - .004, REAR / 2 + .05)), ...Array.from({ length: 7 }, (_, i) => box(HALF * 2, .012, .022, 0, CEILING - .004, .45 + i * .7)))
  add(M.lamp, ...[-2.45, -1.05, 1.05, 2.45].flatMap(x => [1.5, 3.6, 5.9, 7.9].map(z => rod(.13, .01, x, CEILING - .012, z, 20))))
  add(M.trim, ...[-1, 1].map(k => box(.014, .1, REAR - .1, k * (HALF - .008), .05, REAR / 2)))
}

const DOOR_X = 2.3
function rearWall(add, M) {
  const a = DOOR_X - .5, b = DOOR_X + .5
  for (const [z, side] of [[REAR, -1], [REAR + .1, 1]]) add(side < 0 ? M.suiteWall : M.stripe, panel(-HALF - .1, a, -.03, CEILING + .1, z, 1, side), panel(b, HALF + .1, -.03, CEILING + .1, z, 1, side), panel(a, b, 2.14, CEILING + .1, z, 1, side))
  add(M.walnut, chamfer(.98, 2.14, .05, .006, DOOR_X, 1.07, REAR + .05))
  add(M.black, chamfer(.07, 2.2, .22, .006, a - .02, 1.1, REAR + .08), chamfer(.07, 2.2, .22, .006, b + .02, 1.1, REAR + .08), chamfer(1.11, .07, .22, .006, DOOR_X, 2.165, REAR + .08), box(HALF * 2 + .2, .12, .012, 0, .03, REAR + .107))
  add(M.bright, ...[-1, 1].map(k => rodX(.024, .13, DOOR_X - .36, 1.02, REAR + .05 + k * .07, 12)), ...[-1, 1].map(k => rodZ(.05, .05, DOOR_X - .42, 1.02, REAR + .05 + k * .045, 16)))
  hallPortal(add, M, a - .055, b + .055)
}

function hallPortal(add, M, a, b) {
  const z = REAR + .1, left = a - .62, right = HALF + .1, top = CEILING + .1, face = z + .06
  add(M.walnutGrain, panel(left, a, .09, top, face, 1.4, 1), panel(b, right, .09, top, face, 1.4, 1), panel(a, b, 2.2, top, face, 1.4, 1), wallAt(left, z, face, .09, top, -1, 1.4), wallAt(right, z, face, .09, top, 1, 1.4))
  add(M.bright, box(b - a + .06, .016, .02, (a + b) / 2, 2.255, face + .004), chamfer(.2, .28, .018, .004, a - .3, 1.5, face + .008))
  add(M.violetPaint, box(.168, .2, .004, a - .3, 1.525, face + .019))
  add(M.stripe, letters('LOFT SUITE', { size: .15, depth: .018, align: .5, weight: .2 }).translate(DOOR_X, 2.5, face + .002), letters('LOFT', { size: .034, depth: .003, align: .5, weight: .2 }).translate(a - .3, 1.51, face + .021))
  add(M.black, chamfer(HALF * 2 + .32, .07, .2, .008, 0, top + .035, z), ...[-1, 1].map(k => chamfer(.2, .07, REAR + .1, .008, k * (HALF + .1), top + .035, REAR / 2 + .05)))
  add(M.shadow, ...[-1.95, -.15].map(x => box(.012, top - .09, .004, x, top / 2 + .045, z + .001)), ...[-1, 1].flatMap(k => [1.75, 3.5, 5.3, 7].map(d => box(.004, top - .09, .012, k * (HALF + .101), top / 2 + .045, d))))
  add(M.black, ...[left + .3, right - .3].map(x => rod(.05, .22, x, 2.45, face + .07, 20)))
  add(M.lamp, ...[left + .3, right - .3].flatMap(x => [2.338, 2.562].map(y => rod(.042, .006, x, y, face + .07, 20))))
}

function kitchen(add, M) {
  const x = -HALF, z0 = 4.65, z1 = 8, mid = (z0 + z1) / 2
  add(M.mosaic, wallAt(x + .012, z0, z1, .96, CEILING, 1, .6))
  add(M.walnutGrain, ...[0, 1, 2, 3].map(i => wallAt(x + .6, z0 + i * .84 + .006, z0 + (i + 1) * .84 - .01, .1, .88, 1, 1.4)), wallAt(x, z0, z1, 0, 0.01, 1))
  add(M.black, box(.52, .1, z1 - z0, x + .26, .05, mid), box(.58, .8, z1 - z0 - .02, x + .29, .49, mid))
  add(M.stone, chamfer(.66, .045, z1 - z0 + .04, .008, x + .33, .925, mid))
  add(M.bright, chamfer(.4, .012, .56, .004, x + .31, .952, 6.45), rod(.028, .3, x + .1, 1.1, 6.45, 12), rodX(.022, .2, x + .19, 1.25, 6.45, 10), ...[0, 1, 2, 3].map(i => rodZ(.014, .2, x + .625, .78, z0 + (i + .5) * .84, 8)))
  add(M.shadow, chamfer(.33, .006, .48, .002, x + .31, .957, 6.45))
  add(M.black, chamfer(.03, .19, .26, .008, x + .42, 1.05, 4.92).rotateZ(0), chamfer(.05, .68, 1.18, .01, x + .05, 1.82, 5.45))
  add(M.clear, ...[1.35, 1.7, 2.05].map(y => chamfer(.26, .012, .72, .003, x + .15, y, 7.55)))
  const y = REAR - .33
  add(M.walnutGrain, panel(-HALF + .02, -2.42, 0, 2.42, REAR - .66, 1.4, -1), panel(-1.5, .55, 0, 2.42, REAR - .66, 1.4, -1), panel(-2.42, -1.5, 1.86, 2.42, REAR - .66, 1.4, -1), facing(V(.55, 0, REAR - .66), V(.55, 0, REAR), V(.55, 2.42, REAR), V(.55, 2.42, REAR - .66), V(1, 0, 0), 1.4))
  add(M.black, box(3.95, .04, .68, -1.4, 2.44, y), ...[-2.42, -1.5, -.82, -.14].map(x => box(.012, 2.4, .012, x, 1.2, REAR - .662)))
  add(M.counter, facing(V(-2.38, .06, REAR - .72), V(-1.54, .06, REAR - .72), V(-1.54, .68, REAR - .72), V(-2.38, .68, REAR - .72), V(0, 0, -1)), facing(V(-2.38, .71, REAR - .72), V(-1.54, .71, REAR - .72), V(-1.54, 1.82, REAR - .72), V(-2.38, 1.82, REAR - .72), V(0, 0, -1)))
  add(M.black, box(.88, 1.82, .05, -1.96, .93, REAR - .69))
  add(M.bright, rod(.026, .8, -1.62, 1.22, REAR - .775, 12), rodX(.026, .6, -1.96, .6, REAR - .775, 12))
}

function island(add, M) {
  const z = 5.85
  add(M.walnutGrain, ...[-1, 1].map(k => panel(-1.15, 1.15, .1, .88, z + k * .42, 1.4, k)), ...[-1, 1].map(k => facing(V(k * 1.15, .1, z - .42), V(k * 1.15, .1, z + .42), V(k * 1.15, .88, z + .42), V(k * 1.15, .88, z - .42), V(k, 0, 0), 1.4)))
  add(M.black, box(2.2, .1, .74, 0, .05, z))
  add(M.stone, chamfer(2.6, .05, .3, .01, 0, .925, z - .37), chamfer(2.6, .05, .3, .01, 0, .925, z + .37), chamfer(1.5, .05, .46, .01, -.55, .925, z), chamfer(.3, .05, .46, .01, 1.15, .925, z))
  add(M.bright, box(.8, .01, .44, .6, .74, z), ...[-1, 1].map(k => box(.8, .2, .008, .6, .84, z + k * .222)), ...[-1, 1].map(k => box(.008, .2, .44, .6 + k * .398, .84, z)))
  add(M.decal, ...Array.from({ length: 26 }, (_, i) => chamfer(.07, .05, .06, .012, .28 + (i * .137) % .64, .775 + (i % 3) * .018, z - .16 + (i * .091) % .32)))
}

export function loftSuite(s, M, origin, outward) {
  const f = localFrame(origin, outward), parts = new Map()
  const add = (m, ...g) => parts.set(m, [...parts.get(m) ?? [], ...g])
  shell(add, M); rearWall(add, M); kitchen(add, M); island(add, M)
  add(M.stripe, chamfer(5.0, .05, .24, .01, -.7, DROP / 2 + .98, -1.12), chamfer(5.0, .09, .03, .008, -.7, DROP / 2 + .93, -1.235), ...[-3, -1.6, -.2, 1.2].map(x => chamfer(.06, 1.2, .06, .006, x + .2, DROP / 2 + .36, -1.12)))
  add(M.stone, chamfer(5.0, .045, .42, .01, -.7, 1.06, .32)); add(M.walnutGrain, panel(-3.2, 1.8, 0, 1.04, .16, 1.4, -1), panel(-3.2, 1.8, 0, 1.04, .2, 1.4, 1)); add(M.black, box(5.0, .03, .06, -.7, 1.025, .18))
  for (const g of parts.get(M.stone)) drape(g)
  for (const [m, list] of parts) s.add(m, merge(list).applyMatrix4(f.matrix))
  const put = (key, kit, x, y, z, turn = 0) => { const m = f.matrix.clone().multiply(new T.Matrix4().makeRotationY(turn).setPosition(x, y, z)); for (const [part, g] of Object.entries(kit)) s.place(`${key} ${part}`, g, M[part], m) }
  for (let i = 0; i < 8; i++) { put('suite recliner', CHAIR, -2.95 + i * .645, DROP + .03, -1.78); put('suite recliner', CHAIR, -2.95 + i * .645, DROP / 2, -.42) }
  for (let i = 0; i < 6; i++) put('suite stool', STOOL, -2.8 + i * .82, 0, .78)
  put('suite cluster pendant', PENDANT, 0, 0, 5.85)
  put('suite sofa', SOFA, HALF - .56, 0, 2.45); put('suite ottoman', OTTOMAN, HALF - 1.75, 0, 2.45); put('suite plant', PLANT, HALF - .45, 0, 4.1)
  put('suite sofa', SOFA, -HALF + .56, 0, 2.75, Math.PI); put('suite ottoman', OTTOMAN, -HALF + 1.75, 0, 2.75)
  const leftWall = f.matrix.clone().multiply(new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(-HALF, 0, 2.75))
  wallPrint(s, M, leftWall, 5, -.7, 1.72, .012); wallPrint(s, M, leftWall, 1, .7, 1.72, .012)
  const screen = (index, x, y, z, turn, k) => venueScreen(s, M, f.matrix.clone().multiply(new T.Matrix4().makeRotationY(turn).setPosition(x, y, z)), 'wide', index, 0, 0, 0, k)
  screen(5, -HALF + .06, 1.82, 5.45, Math.PI / 2, .7); screen(2, HALF, 1.8, 2.2, -Math.PI / 2, .85)
  const sideWall = f.matrix.clone().multiply(new T.Matrix4().makeRotationY(-Math.PI / 2).setPosition(HALF, -.05, 2.5))
  wallPrint(s, M, sideWall, 2, 1.55, 1.75, .012)
  for (const [i, x] of [-4.6, -3.1].entries()) hallPrint(s, M, f.matrix.clone().multiply(new T.Matrix4().setPosition(x, 0, REAR + .1)), i)
}
