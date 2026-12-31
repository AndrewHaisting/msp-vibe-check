import * as T from 'three'
import { V, mix, UP, Section, facing, geometry, box, chamfer, merge, random, clipRect, face } from './kit.mjs'
import { W, PLAZA, westWall, WEST_OUT } from './survey.mjs'
import { railing, rod, rodZ, localFrame, BIN } from './entries.mjs'
import { sculpture, ship } from './legacy.mjs'

const deck = PLAZA
const PLATE = [V(-88, deck, -108), V(-99, deck, -96), V(-128.8, deck, -64.2), V(-136.3, deck, -56.5), V(-135.1, deck, -45.3), W.prowBase.clone(), W.swBase.clone(), V(-37.5, deck, 112.6), V(-37.5, deck, 140), V(-120, deck, 150), V(-212, deck, 112), V(-212, deck, -84), V(-124, deck, -140)]

const BAY = 8.02
const WALL_GRID = { origin: westWall(-4.9, 0, 0), across: V(.2254, 0, .974), away: WEST_OUT.clone() }
const FIELD_GRID = { origin: V(0, 0, 0), across: V(1, 0, 0), away: V(0, 0, -1) }
const hash = (i, j) => { const t = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return t - Math.floor(t) }

function pave(s, M, points, { origin, across, away }) {
  const [p, q, r] = points, n = q.clone().sub(p).cross(r.clone().sub(p)).normalize()
  const flat = points.map(k => new T.Vector2(k.clone().sub(origin).dot(across), k.clone().sub(origin).dot(away)))
  const lift = v => { const w = origin.clone().addScaledVector(across, v.x).addScaledVector(away, v.y); return w.setY(p.y - (n.x * (w.x - p.x) + n.z * (w.z - p.z)) / n.y) }
  const span = k => [Math.floor(Math.min(...flat.map(v => v[k])) / BAY), Math.ceil(Math.max(...flat.map(v => v[k])) / BAY)]
  const [i0, i1] = span('x'), [j0, j1] = span('y'), tones = [M.paver, M.paverWarm, M.paverWorn]
  for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) {
    const piece = clipRect(flat, i * BAY, j * BAY, (i + 1) * BAY, (j + 1) * BAY)
    if (piece.length < 3 || Math.abs(T.ShapeUtils.area(piece)) < .002) continue
    const loop = T.ShapeUtils.isClockWise(piece) ? piece.reverse() : piece, pos = [], uv = [], idx = []
    const du = Math.floor(hash(i, j) * 3) / 3, dv = Math.floor(hash(j, i + 9) * 6) / 6
    for (const v of loop) { const w = lift(v); pos.push(w.x, w.y, w.z); uv.push(v.x / BAY + du, v.y / BAY + dv) }
    const up = across.clone().cross(away).y > 0
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(loop, [])) if (Math.abs(T.ShapeUtils.area([loop[a], loop[b], loop[c]])) > 1e-5) idx.push(...(up ? [a, b, c] : [a, c, b]))
    s.add(tones[Math.floor(hash(i + 3, j * 7) * 3)], geometry(pos, null, uv, idx))
  }
}

const within = (p, loop) => loop.reduce((inside, a, i) => { const b = loop[(i + 1) % loop.length]; return (a.z > p.z) !== (b.z > p.z) && p.x < (b.x - a.x) * (p.z - a.z) / (b.z - a.z) + a.x ? !inside : inside }, false)

function bands(s, M) {
  const at = (i, o) => WALL_GRID.origin.clone().addScaledVector(WALL_GRID.across, i * BAY).addScaledVector(WEST_OUT, o).setY(deck + .006)
  const strip = (a, b, w) => {
    const steps = Math.ceil(a.distanceTo(b) / .5)
    let from = null
    for (let k = 0; k <= steps; k++) {
      const p = mix(a, b, k / steps), ok = within(p, PLATE)
      if (ok) from ??= p
      if (from && (!ok || k === steps)) { const end = ok ? p : mix(a, b, (k - 1) / steps); if (from.distanceTo(end) > 1) s.beam(M.granite, from, end, w, .016); from = null }
    }
  }
  for (let i = -18; i < 26; i++) strip(at(i, 1.7), at(i, 110), .22)
  for (const o of [3, 6, 9, 12]) strip(at(-18, o * BAY), at(26, o * BAY), .22)
}

const SIGHTLINES = [[-172, 114, 24], [-196, -92, 13]]

function border(s, M) {
  const edge = PLATE.slice(9)
  edge.slice(1).forEach((b, i) => {
    const a = edge[i], dir = b.clone().sub(a), length = dir.length(), beds = Math.round(length / 24), pitch = length / beds
    dir.normalize()
    const inward = V(-dir.z, 0, dir.x)
    if (inward.dot(V(-140, 0, 10).sub(a)) < 0) inward.negate()
    const yaw = Math.atan2(-dir.z, dir.x)
    for (let k = 0; k < beds; k++) {
      const long = pitch - 4.2, centre = a.clone().addScaledVector(dir, (k + .5) * pitch).addScaledVector(inward, 2.7), m = new T.Matrix4().makeRotationY(yaw).setPosition(centre)
      for (const [w, d, x, z] of [[long, .22, 0, 1.79], [long, .22, 0, -1.79], [.22, 3.36, long / 2 - .11, 0], [.22, 3.36, -long / 2 + .11, 0]]) s.add(M.precast, chamfer(w, .4, d, .015, x, .2, z).applyMatrix4(m))
      s.add(M.soil, box(long - .44, .28, 3.36, 0, .16, 0).applyMatrix4(m))
      const spot = (x, z, turn, k) => m.clone().multiply(new T.Matrix4().makeRotationY(turn).scale(V(k, k, k)).setPosition(x, .28, z))
      const n = Math.floor((long - 1.2) / .82)
      for (let j = 0; j <= n; j++) for (const [r, z] of [-1.1, -.3, 1.05].entries()) {
        const h = hash(j + k * 31, r + i * 17), x = (j - n / 2) * .82 + (h - .5) * .3
        s.place(r < 2 ? 'barberry' : 'spirea', SHRUB, r < 2 ? M.barberry : M.hedge, spot(x, z + (h - .5) * .24, h * 6.28, .8 + h * .42))
      }
      for (let j = 0; j < 4; j++) { const h = hash(j * 5 + k, i + 41), t = spot((j - 1.5) * long / 4.2, .35, h * 6.28, .86 + h * .3), clear = SIGHTLINES.every(([x, z, r]) => Math.hypot(t.elements[12] - x, t.elements[14] - z) > r); if (clear) s.place('columnar maple stem', COLUMN.wood, M.bark, t); if (clear) s.place('columnar maple leaves', COLUMN.leaves, M.maple, t) }
    }
  })
}

function plaza(M) {
  const s = new Section('West plaza')
  pave(s, M, PLATE, WALL_GRID)
  bands(s, M)
  border(s, M)
  const run = PLATE.slice(7).concat(PLATE[0])
  run.slice(1).forEach((b, i) => {
    const a = run[i], down = V(0, -7, 0)
    const out = V(-(b.z - a.z), 0, b.x - a.x)
    if (out.dot(mix(a, b, .5).sub(V(-140, 0, 10))) < 0) out.negate()
    s.add(M.concrete, facing(a, b, b.clone().add(down), a.clone().add(down), out, 5))
    s.beam(M.granite, a.clone().add(V(0, .09, 0)), b.clone().add(V(0, .09, 0)), .5, .22)
    railing(s, M, [a.clone().add(V(0, .2, 0)), b.clone().add(V(0, .2, 0))], { post: 2.4, cables: 5 })
  })
  for (const o of [1.7, 9, 17.7]) s.beam(M.granite, westWall(-18, deck + .008, o), westWall(88, deck + .008, o), .3, .02)
  drain(s, M)
  furniture(s, M)
  sculpture(s, M, localFrame(westWall(35, deck, 32), WEST_OUT).matrix.multiply(new T.Matrix4().makeRotationY(Math.PI / 2)))
  ship(s, M, new T.Matrix4().makeRotationY(-.5).setPosition(-172, deck + 1.02, 114))
  return s
}

function drain(s, M) {
  const bar = chamfer(.03, .02, .225, .004)
  s.beam(M.black, westWall(-16, deck + .006, 1.25), westWall(87, deck + .006, 1.25), .24, .014)
  for (const o of [1.12, 1.38]) s.beam(M.bright, westWall(-16, deck + .013, o), westWall(87, deck + .013, o), .02, .022)
  const { matrix } = localFrame(V(0, 0, 0), WEST_OUT)
  for (let z = -15.95; z < 87; z += .06) s.place('drain grate bar', bar, M.bright, matrix.clone().setPosition(westWall(z, deck + .014, 1.25)))
  for (let z = -15.98; z < 87; z += .96) s.place('drain grate joint', DRAIN_JOINT, M.black, matrix.clone().setPosition(westWall(z, deck + .025, 1.25)))
}
const DRAIN_JOINT = box(.006, .003, .25)

const BOLLARD = {
  body: merge([rod(.32, .9, 0, .45, 0, 28), new T.SphereGeometry(.16, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .62, 1).translate(0, .9, 0)]),
  dark: merge([rod(.4, .012, 0, .006, 0, 28), rod(.324, .012, 0, .78, 0, 28)]),
}
const MAST = {
  pole: merge([new T.CylinderGeometry(.13, .19, 14, 20).translate(0, 7.1, 0), chamfer(.62, .04, .62, .006, 0, .1, 0), ...[0, 1, 2, 3].map(i => box(.018, .22, .14, 0, .22, .23).rotateY(i * Math.PI / 2)), rod(.36, .9, 0, 14.4, 0, 24), rod(.42, .05, 0, 14.88, 0, 24), chamfer(.16, .34, .02, .006, 0, .95, .172), box(.16, .16, .22, 0, 8.6, .2), rod(.2, .24, 0, 8.6, .36, 16)]),
  hardware: merge([...[-1, 1].flatMap(a => [-1, 1].flatMap(b => [rod(.075, .035, a * .24, .137, b * .24, 6), rod(.034, .1, a * .24, .17, b * .24, 12)])), ...[-.13, .13].map(y => rodZ(.016, .006, 0, .95 + y, .184, 8))]),
  foot: merge([rod(.95, .08, 0, .04, 0, 32)]),
  light: merge([0, 1, 2].map(k => rod(.375, .11, 0, 14.12 + k * .24, 0, 24))),
}
const DOME = new T.CylinderGeometry(.009, .018, .007, 6).translate(0, .003, 0)
const LAMP = {
  pole: merge([new T.CylinderGeometry(.065, .1, 8.8, 16).translate(0, 4.5, 0), chamfer(.42, .035, .42, .005, 0, .07, 0), rod(.26, .4, 0, .26, 0, 20), chamfer(.09, .09, 1.7, .01, 0, 8.86, .8), chamfer(.36, .1, .74, .03, 0, 8.88, 1.6), chamfer(.13, .28, .012, .004, 0, .9, .098)]),
  bolts: merge([-1, 1].flatMap(a => [-1, 1].map(b => rod(.05, .05, a * .16, .11, b * .16, 6)))),
  foot: merge([rod(.62, .07, 0, .03, 0, 28)]),
  light: merge([box(.28, .012, .6, 0, 8.826, 1.6)]),
}
const LAMP_KIT = M => [LAMP, [['pole', M.black], ['bolts', M.bright], ['foot', M.precast], ['light', M.lamp]]]
const BENCH = {
  stone: merge([chamfer(3.4, .3, .5, .015, 0, .21, 0), chamfer(3.2, .07, .36, .005, 0, .035, 0)]),
  slats: merge(Array.from({ length: 6 }, (_, k) => chamfer(3.3, .035, .072, .006, 0, .405, (k - 2.5) * .084))),
  steel: merge([-1.35, -.45, .45, 1.35].map(x => chamfer(.05, .03, .48, .004, x, .374, 0)).concat([-.9, .9].map(x => merge([chamfer(.045, .22, .04, .005, x, .52, -.16), chamfer(.045, .22, .04, .005, x, .52, .16), chamfer(.045, .04, .36, .005, x, .64, 0)])))),
}
const COVER = { ring: merge([new T.TorusGeometry(.36, .012, 6, 36).rotateX(Math.PI / 2), rod(.7, .012, 0, .002, 0, 36)]), studs: merge(Array.from({ length: 60 }, (_, k) => { const a = k * 2.39996, r = .042 * Math.sqrt(k); return box(.045, .008, .018).rotateY(a).translate(r * Math.cos(a), .011, r * Math.sin(a)) })) }

function furniture(s, M) {
  const put = (kit, key, p, out, turn = 0) => { const m = localFrame(p, out).matrix.multiply(new T.Matrix4().makeRotationY(turn)); for (const [part, mat] of kit[1]) s.place(key + ' ' + part, kit[0][part], mat, m) }
  const bollard = [BOLLARD, [['body', M.cement], ['dark', M.shadow]]], mast = [MAST, [['pole', M.black], ['hardware', M.bright], ['foot', M.precast], ['light', M.lamp]]]
  const bench = [BENCH, [['stone', M.granite], ['slats', M.timber], ['steel', M.bright]]], bin = [BIN, [['shell', M.black], ['slats', M.bright], ['mouth', M.shadow]]], cover = [COVER, [['ring', M.black], ['studs', M.trim]]]
  for (let i = 0; i < 62; i++) put(bollard, 'bollard', westWall(-22 + i * 1.83, deck, 66), WEST_OUT)
  s.beam(M.granite, westWall(-24, deck + .008, 66.9), westWall(92, deck + .008, 66.9), .34, .02)
  for (const o of [14, 58]) for (let i = 0; i < 5; i++) put(mast, 'plaza mast', westWall(2.9 + i * 16.04, deck, o), WEST_OUT)
  for (const [x, z] of [[-150, -52], [-160, -78], [-146, -96]]) put(mast, 'plaza mast', V(x, deck, z), WEST_OUT)
  for (let i = 0; i < 5; i++) for (const k of [-1, 1]) put(bench, 'bench', westWall(2.9 + i * 16.04 + k * 2.6, deck, 46), WEST_OUT)
  for (const i of [0, 2, 4]) put(bin, 'litter bin', westWall(2.9 + i * 16.04, deck, 46), WEST_OUT)
  for (const [z, o] of [[-9, 11], [12.2, 22], [47.5, 13], [58, 40], [22, 52]]) put(cover, 'utility cover', westWall(z, deck + .004, o), WEST_OUT, z)
  const bed = (p, w, d, yaw, trees) => {
    const m = new T.Matrix4().makeRotationY(yaw).setPosition(p)
    for (const [bw, bd, x, z] of [[w, .3, 0, d / 2 - .15], [w, .3, 0, -d / 2 + .15], [.3, d - .6, w / 2 - .15, 0], [.3, d - .6, -w / 2 + .15, 0]]) s.add(M.precast, chamfer(bw, .46, bd, .02, x, .23, z).applyMatrix4(m))
    s.add(M.soil, box(w - .6, .3, d - .6, 0, .2, 0).applyMatrix4(m))
    tuft(s, M, m, w - 1, d - 1)
    for (const [k, [x, z]] of trees.entries()) tree(s, M, new T.Matrix4().makeRotationY(k * 2.1 + p.x).scale(V(1, 1, 1).multiplyScalar(.88 + (k * 7 % 5) * .06)).setPosition(V(x, .34, z).applyMatrix4(m)))
  }
  const row = (n, step) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * step, 0])
  const yaw = Math.atan2(WEST_OUT.x, WEST_OUT.z)
  bed(westWall(14, deck, 76), 30, 3.4, yaw, row(4, 7.6))
  bed(westWall(58, deck, 76), 30, 3.4, yaw, row(4, 7.6))
  bed(V(-150, deck, -108), 24, 4, -.55, row(3, 7.6))
  bed(V(-172, deck, -90), 16, 4, -.75, row(2, 7.6))
}

const BLADE = merge(Array.from({ length: 16 }, (_, i) => {
  const a = i * 2.4, r = .02 + (i % 4) * .03, h = .42 + (i % 5) * .09, lean = .1 + (i % 3) * .14, w = .011
  const g = geometry([-w, 0, 0, w, 0, 0, w * .8, h * .55, lean * h * .4, -w * .8, h * .55, lean * h * .4, 0, h, lean * h * 1.3], null, null, [0, 1, 2, 0, 2, 3, 3, 2, 4, 1, 0, 3, 1, 3, 2, 2, 3, 4]).toNonIndexed()
  g.computeVertexNormals()
  return g.rotateY(a).translate(r * Math.cos(a), 0, -r * Math.sin(a))
}))

function tuft(s, M, matrix, w, d) {
  const n = Math.round(w * d * 5)
  for (let i = 0; i < n; i++) {
    const a = (i * .618034) % 1, b = (i * .381966 * 1.7 + .13) % 1, k = .7 + ((i * 7) % 10) / 12
    s.place('ornamental grass', BLADE, M.planting, matrix.clone().multiply(new T.Matrix4().makeRotationY(i).scale(V(k, k, k)).setPosition((a - .5) * w, .34, (b - .5) * d)))
  }
}

const crisp = g => { g.computeVertexNormals(); return g }
const canopyShade = (g, center) => {
  const p = g.attributes.position, n = g.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const q = V(n.getX(i), n.getY(i), n.getZ(i)).multiplyScalar(1.06).add(V(p.getX(i), p.getY(i), p.getZ(i)).sub(center).normalize()).normalize()
    n.setXYZ(i, q.x, q.y, q.z)
  }
  return g
}
const TREE = (() => {
  const rnd = random(77), wood = [], leaves = []
  const limb = (a, b, r0, r1, seg) => { const l = a.distanceTo(b); wood.push(new T.CylinderGeometry(r1, r0, l, seg, 1, true).applyQuaternion(new T.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize())).translate(...mix(a, b, .5).toArray())) }
  const spray = (c, r, n) => {
    for (let i = 0; i < n; i++) {
      const p = V(rnd() - .5, (rnd() - .5) * .7, rnd() - .5).normalize().multiplyScalar(r * Math.cbrt(rnd())).add(c), q = .042 + rnd() * .042
      leaves.push(crisp(geometry([-q, 0, 0, 0, -q * .45, .02, q, 0, 0, 0, q * .45, .02], null, null, [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0]).toNonIndexed().rotateX(rnd() * 6).rotateY(rnd() * 6).translate(p.x, p.y, p.z)))
      canopyShade(leaves.at(-1), V(0, 3.4, 0))
    }
  }
  const base = V(0, 0, 0), fork = V(.05, 2.5, -.03)
  limb(base, V(0, .35, 0), .15, .105, 12); limb(V(0, .35, 0), fork, .105, .085, 12)
  limb(fork, V(-.08, 4.4, .06), .08, .05, 9); limb(V(-.08, 4.4, .06), V(.1, 6.2, -.1), .05, .02, 7)
  spray(V(.1, 6.2, -.1), 1.0, 380)
  for (let i = 0; i < 11; i++) {
    const h = 2.3 + i * .33, a = i * 2.4, len = 2.3 - i * .11, tip = V(Math.cos(a) * len, h + len * .62, Math.sin(a) * len), knee = mix(V(0, h, 0), tip, .5).add(V(0, .16, 0))
    limb(V(0, h, 0), knee, .042, .028, 7); limb(knee, tip, .028, .012, 6)
    for (let k = 0; k < 3; k++) { const e = tip.clone().add(V((rnd() - .5) * 1.4, rnd() * .7, (rnd() - .5) * 1.4)); limb(mix(knee, tip, .3 + k * .3), e, .013, .005, 5); spray(e, .66, 165) }
    spray(tip, .8, 175)
  }
  return { wood: merge(wood), leaves: merge(leaves), guard: merge([rod(1.1, .02, 0, .01, 0, 28)]) }
})()

const leafCloud = (rnd, n, size, place, center) => merge(Array.from({ length: n }, () => {
  const q = size * (.7 + rnd() * .6), p = place()
  return canopyShade(crisp(geometry([-q, 0, 0, 0, -q * .5, q * .25, q, 0, 0, 0, q * .5, q * .25], null, null, [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0]).toNonIndexed().rotateX(rnd() * 6).rotateY(rnd() * 6).translate(p.x, p.y, p.z)), center(p))
}))
const SHRUB = (() => {
  const rnd = random(311)
  return leafCloud(rnd, 170, .056, () => { const a = rnd() * 6.283, u = Math.sqrt(rnd()), r = .42 * u * (.75 + .25 * Math.sin(a * 3)); return V(Math.cos(a) * r, .06 + (.72 - .42 * u * u) * Math.pow(rnd(), .5), Math.sin(a) * r) }, () => V(0, 0, 0))
})()
const COLUMN = (() => {
  const rnd = random(511), limbs = Array.from({ length: 14 }, (_, i) => {
    const a = i * 2.4, h = 1 + i * .3
    return new T.CylinderGeometry(.008, .026, 1.3, 5, 1, true).translate(0, .65, 0).rotateZ(-.42).rotateY(a).translate(0, h, 0)
  })
  const radius = t => .16 + .72 * Math.pow(Math.sin(Math.PI * Math.min(1, .1 + t * .9)), .7) * (1 - t * .35)
  return {
    wood: merge([new T.CylinderGeometry(.018, .085, 5.9, 10, 1, true).translate(0, 2.95, 0), ...limbs]),
    leaves: leafCloud(rnd, 1500, .07, () => { const t = rnd(), a = rnd() * 6.283, r = radius(t) * Math.sqrt(.25 + rnd() * .75); return V(Math.cos(a) * r, 1 + t * 5.2, Math.sin(a) * r) }, p => V(0, p.y - .35, 0)),
  }
})()

function tree(s, M, matrix) {
  s.place('honey locust limbs', TREE.wood, M.bark, matrix); s.place('honey locust leaves', TREE.leaves, M.leafage, matrix)
}

const STAIR = { z0: -17, z1: 25, bay: 3 }
const GRIP = (() => {
  const length = STAIR.bay - .06
  return {
    frame: merge([-.034, .034].map(x => chamfer(.007, .012, length, .002, x, 0, 0))),
    ribs: merge([-.021, -.007, .007, .021].map(x => chamfer(.01, .01, length, .002, x, .001, 0))),
  }
})()

function stairSurface(a, b, outward, row, shift) {
  const { z0, z1, bay } = STAIR, reach = a.distanceTo(b), points = [a.clone().setZ(z0), a.clone().setZ(z1), b.clone().setZ(z1), b.clone().setZ(z0)]
  const g = facing(...points, outward), p = g.attributes.position
  const v = i => (row + .08 + Math.hypot(p.getX(i) - a.x, p.getY(i) - a.y) / reach * Math.min(.84, reach / 1.5)) / 6
  for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, (p.getZ(i) - z0) / (bay * 3) + shift / 3, v(i))
  return g
}

function gripStrips(s, M, x, y) {
  for (let z = STAIR.z0 + STAIR.bay / 2; z < STAIR.z1; z += STAIR.bay) {
    const m = new T.Matrix4().setPosition(x, y, z)
    s.place('stair grip frame', GRIP.frame, M.bright, m); s.place('stair grip ribs', GRIP.ribs, M.gasket, m)
  }
}

const PIT = { curb: merge([-1, 1].flatMap(k => [chamfer(3.6, .16, .12, .01, 0, .05, k * .94), chamfer(.12, .16, 1.76, .01, k * 1.74, .05, 0)])), soil: box(3.4, .06, 1.8, 0, .03, 0) }

function grounds(M) {
  const s = new Section('Lower grounds')
  const inner = [V(-88, 10.3, -108.4), W.nwBase, W.n2, W.n3, W.neBase, W.e1Base, W.e2Base, W.se2, W.se3, W.s3, W.sBase, V(-37.4, 12.2, 113)]
  const outer = [V(-124, 10, -140), V(-98, 10, -142), V(34, 9.7, -142), V(108, 9.7, -132), V(166, 10.6, -84), V(172, 10.8, -14), V(172, 10.8, 24), V(168, 11, 62), V(124, 12, 130), V(76, 12.3, 134), V(-32, 12, 146), V(-37.5, 12, 146)]
  const low = (p, i) => p.clone().setY(Math.min(p.y, i === 0 ? 10.3 : 99) - .02)
  const slopes = []
  for (let i = 0; i + 1 < inner.length; i++) {
    const [a, b, c, d] = [low(inner[i], i), low(inner[i + 1], i + 1), low(outer[i + 1], 1), low(outer[i], 1)]
    slopes.push([a, b, d], [b, c, d])
    pave(s, M, [a, b, d], FIELD_GRID); pave(s, M, [b, c, d], FIELD_GRID)
  }
  const ground = (x, z) => {
    const [p, q, k] = slopes.find(t => within({ x, z }, t)) ?? slopes.reduce((best, t) => t.reduce((m, v) => Math.min(m, Math.hypot(v.x - x, v.z - z)), 1e9) < best[1] ? [t, t.reduce((m, v) => Math.min(m, Math.hypot(v.x - x, v.z - z)), 1e9)] : best, [null, 1e9])[0]
    const n = q.clone().sub(p).cross(k.clone().sub(p))
    return p.y - (n.x * (x - p.x) + n.z * (z - p.z)) / n.y
  }
  const spot = (x, z) => V(x, ground(x, z), z)
  outer.slice(1).forEach((b, i) => { const a = outer[i]; s.beam(M.granite, a, b, .6, 1.4); const o = mix(a, b, .5).setY(0); s.add(M.concrete, facing(a, b, b.clone().setY(8.5), a.clone().setY(8.5), o, 5)) })
  const e = [V(131.5, deck, -13), V(134.5, deck, 20.8)], x = 151
  pave(s, M, [e[0], V(x, deck, -17), V(x, deck, 25), e[1]], FIELD_GRID)
  s.add(M.concrete, facing(e[0], V(x, deck, -17), V(x, 10, -17), e[0].clone().setY(10), V(0, 0, -1), 5), facing(e[1], V(x, deck, 25), V(x, 10, 25), e[1].clone().setY(10), V(0, 0, 1), 5))
  const steps = 38, rise = (deck - 10.75) / steps, pours = [M.paver, M.paverWarm, M.paverWorn]
  for (let i = 0; i < steps; i++) {
    const d = i * .33 + (i > 18 ? 1.8 : 0), top = deck - (i + 1) * rise, run = i === 18 ? 2.16 : .34
    const edge = x + (i + 1) * .33 + (i >= 18 ? 1.8 : 0), foot = V(x + d, top, 0), lip = V(edge, top, 0), pour = pours[Math.floor(hash(i, 23) * 3)], row = Math.floor(hash(i, 7) * 6), shift = i % 3
    s.add(pour, stairSurface(foot, lip, V(0, 1, 0), row, shift), stairSurface(lip, V(edge, top - rise, 0), V(1, 0, 0), (row + 2) % 6, shift))
    gripStrips(s, M, edge - .055, top + .002)
  }
  gripStrips(s, M, x - .055, deck + .002)
  s.add(M.paverWarm, stairSurface(V(x, deck, 0), V(x, deck - rise, 0), V(1, 0, 0), 2, 0))
  s.block(M.shadow, V(x - 1.1, deck + .003, 4), .7, .004, 41.6)
  for (let z = -16.6; z < 24.7; z += .1) for (const o of [-1.36, -1.22, -1.08, -.94]) s.place('tactile dome', DOME, M.bright, new T.Matrix4().setPosition(x + o + .08, deck + .005, z))
  s.add(M.concrete, facing(V(x - .02, deck - .04, -17), V(x - .02, deck - .04, 25), V(x - .02, 10, 25), V(x - .02, 10, -17), V(1, 0, 0), 5))
  const slope = steps * rise, end = x + steps * .33 + 1.8
  for (const z of [-17.3, 25.3]) {
    const mid = x + 18 * .33 + 1.1, low = deck - 19 * rise
    const loop = [V(x - .4, 10, z), V(end + .8, 10, z), V(end + .8, 11.3, z), V(mid + 1, low + .75, z), V(mid - 1, low + .75, z), V(x - .4, deck + .55, z)]
    for (const k of [-1, 1]) s.add(M.concrete, face(loop.map(p => p.clone().add(V(0, 0, k * .3))), V(0, 0, k), { tile: 4 }))
    for (let k = 1; k < 5; k++) s.beam(M.granite, loop[k].clone().add(V(0, k === 1 ? 0 : .04, 0)), loop[k + 1].clone().add(V(0, .04, 0)), .7, k === 1 ? .62 : .1)
  }
  for (const z of [-16.4, -6.3, 4, 14.3, 24.4]) {
    const at = (d, y) => V(x + d, y, z)
    for (const [a, b] of [[at(0, deck), at(18 * .33, deck - 18 * rise)], [at(18 * .33 + 1.9, deck - 19 * rise), at(steps * .33 + 1.8, 10.8)]]) {
      for (const [h, w] of [[.95, .048], [.72, .032]]) {
        s.tube(M.bright, a.clone().add(V(0, h, 0)), b.clone().add(V(0, h, 0)), w)
        s.tube(M.bright, a.clone().add(V(-.32, h, 0)), a.clone().add(V(0, h, 0)), w); s.tube(M.bright, b.clone().add(V(0, h, 0)), b.clone().add(V(.32, h, 0)), w)
      }
      for (const [p, k] of [[a, -.32], [b, .32]]) s.tube(M.bright, p.clone().add(V(k, .95, 0)), p.clone().add(V(k, .72, 0)), .048)
      for (const t of [0, .25, .5, .75, 1]) { const p = mix(a, b, t); s.tube(M.bright, p, p.clone().add(V(0, .95, 0)), .045); s.tube(M.bright, p.clone().add(V(0, -.02, 0)), p.clone().add(V(0, .02, 0)), .12) }
    }
  }
  railing(s, M, [e[0].clone().add(V(.8, 0, -.3)), V(x, deck, -17)], { cables: 5 }); railing(s, M, [e[1].clone().add(V(.8, 0, .3)), V(x, deck, 25)], { cables: 5 })
  const put = (kit, key, p, out) => { const m = localFrame(p, out).matrix; for (const [part, mat] of kit[1]) s.place(key + ' ' + part, kit[0][part], mat, m) }
  const N = V(0, 0, -1), S = V(0, 0, 1)
  for (let i = 0; i < 8; i++) put(LAMP_KIT(M), 'street lamp', spot(-80 + i * 25, -132), S)
  for (let i = 0; i < 6; i++) put(LAMP_KIT(M), 'street lamp', spot(-20 + i * 24, 132), N)
  for (const z of [-60, -34, 42]) put(LAMP_KIT(M), 'street lamp', spot(162, z), V(-1, 0, 0))
  const pit = (x, z, k) => {
    const y = ground(x, z)
    const m = new T.Matrix4().makeRotationY(k * 1.7).scale(V(1, 1, 1).multiplyScalar(.86 + hash(k, 5) * .26)).setPosition(x, y, z), flat = new T.Matrix4().setPosition(x, y, z)
    s.place('tree pit curb', PIT.curb, M.granite, flat); s.place('tree pit soil', PIT.soil, M.soil, flat)
    tree(s, M, m)
    for (let j = 0; j < 26; j++) { const u = hash(k + j, 3) - .5, v = hash(j, k + 8) - .5; if (Math.hypot(u, v) > .1) s.place('ornamental grass', BLADE, M.planting, new T.Matrix4().makeRotationY(j).setPosition(x + u * 3, y + .06, z + v * 1.5)) }
  }
  for (let i = 0; i < 7; i++) pit(-67.5 + i * 25, -129.4, i)
  for (let i = 0; i < 5; i++) pit(-8 + i * 24, 129.2, i + 9)
  for (const [i, z] of [-72, -47, -21, 55].entries()) pit(159.5, z, i + 17)
  const seat = [BENCH, [['stone', M.granite], ['slats', M.timber], ['steel', M.bright]]]
  for (let i = 0; i < 6; i++) put(seat, 'bench', spot(-61.2 + i * 25, -129.4), S)
  for (let i = 0; i < 4; i++) put(seat, 'bench', spot(-2 + i * 24, 129.2), N)
  const post = [BOLLARD, [['body', M.cement], ['dark', M.shadow]]]
  for (let i = 0; i < 62; i++) put(post, 'bollard', spot(-58 + i * 1.83, -126), N)
  for (let i = 0; i < 44; i++) put(post, 'bollard', spot(-22 + i * 1.83, 126), S)
  return s
}

export const buildSite = M => [plaza(M), grounds(M)]
