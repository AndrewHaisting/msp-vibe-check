import * as T from 'three'
import { V, mix, UP, Section, glaze, box, chamfer, merge } from './kit.mjs'
import { W, R, PLAZA, westWall, WEST_OUT, DOOR_LINES, doorTop } from './survey.mjs'
import { portal, localFrame, rod, rodZ } from './entries.mjs'

const PITCH = 16.04 * 1.0264 / 10
const westTop = z => R.w.y - .6 - (z + 1.6) * .2554
const ring = (outer, inner, h, seg = 40) => {
  const shape = new T.Shape().absarc(0, 0, outer, 0, Math.PI * 2), hole = new T.Path().absarc(0, 0, inner, 0, Math.PI * 2)
  shape.holes.push(hole)
  return new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: seg }).rotateX(-Math.PI / 2)
}
const bolts = (n, r, d, h, y) => Array.from({ length: n }, (_, i) => rod(d, h, r * Math.cos(i * 2 * Math.PI / n), y, r * Math.sin(i * 2 * Math.PI / n), 6))
const PIVOT = {
  paint: merge([rod(.62, .1, 0, .2, 0, 32), rod(.5, .55, 0, .5, 0, 32), chamfer(1.02, .05, 1.02, .008, 0, .13, 0), ...[0, 1, 2, 3].map(i => { const g = new T.ExtrudeGeometry(new T.Shape([new T.Vector2(.24, 0), new T.Vector2(.48, 0), new T.Vector2(.48, .06), new T.Vector2(.27, .46), new T.Vector2(.24, .46)]), { depth: .028, bevelEnabled: false }).translate(0, .155, -.014); return g.rotateY(i * Math.PI / 2 + Math.PI / 4) })]),
  bright: merge([ring(.56, .36, .03), rod(.44, .1, 0, .06, 0, 40), ...bolts(16, .46, .036, .028, .04), ...bolts(4, .6, .05, .05, .175).map(g => g.rotateY(Math.PI / 4))]),
  dark: merge([ring(.62, .565, .012)]),
}
const LATCH = {
  plate: merge([chamfer(.13, .46, .012, .003, 0, 0, 0)]),
  bright: merge([rodZ(.055, .03, 0, .1, .01, 24), rodZ(.03, .05, 0, .1, .016, 20), chamfer(.03, .16, .022, .005, 0, -.06, .02), ...[-.19, .19].flatMap(y => [-.045, .045].map(x => rodZ(.018, .006, x, y, .008, 6)))]),
}
const GUSSET = new T.ExtrudeGeometry(new T.Shape([[-.3, -.22], [.1, -.22], [.3, -.06], [.3, .06], [.1, .22], [-.3, .22]].map(p => new T.Vector2(...p))), { depth: .02, bevelEnabled: false }).translate(0, 0, -.01)
const GUSSET_BOLTS = merge([-.2, -.08, .04].flatMap(x => [-.12, .12].flatMap(y => [-.018, .018].map(z => rodZ(.034, .018, x, y, z, 6)))))
const FOOT = {
  plate: merge([chamfer(1.25, .06, 1.05, .008, 0, .03, 0), ...[-1, 1].flatMap(k => [-1, 1].map(m => { const g = new T.ExtrudeGeometry(new T.Shape([[0, 0], [.24, 0], [.24, .05], [.05, .42], [0, .42]].map(p => new T.Vector2(...p))), { depth: .024, bevelEnabled: false }); return (k > 0 ? g : g.rotateY(Math.PI)).translate(k * .32, .06, m * .22) }))]),
  bolts: merge([-1, 0, 1].flatMap(x => [-1, 1].flatMap(z => [rod(.075, .05, x * .5, .085, z * .42, 6), rod(.04, .1, x * .5, .13, z * .42, 12)]))),
  grout: box(1.4, .05, 1.2, 0, -.005, 0),
}
const MONITOR = { shell: merge([chamfer(1.24, .74, .06, .012), chamfer(.3, .3, .1, .01, 0, 0, -.07), box(.06, .06, .4, 0, 0, -.28)]), glass: new T.PlaneGeometry(1.18, .67).translate(0, 0, .0315) }
{ const uv = MONITOR.glass.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)) }
export const SCANNER = {
  metal: merge([chamfer(.42, .02, .34, .005, 0, .01, 0), rod(.09, .96, 0, .5, 0, 20), chamfer(.2, .34, .11, .02, 0, 1.12, 0).applyMatrix4(new T.Matrix4().makeRotationX(-.12)).translate(0, 0, .134), rod(.05, .36, 0, 1.45, -.02, 14)]),
  dark: merge([chamfer(.16, .2, .008, .003, 0, 1.15, .0).applyMatrix4(new T.Matrix4().makeRotationX(-.12)).translate(0, 0, .192), rod(.07, .05, 0, 1.65, -.02, 16)]),
}

function fixedGlass(s, M) {
  const o = { M, du: PITCH, heavy: 0, tilt: .009, width: .04, joint: .075 }
  const c = -4.9, d = 75.3, top = PLAZA + 3.8
  const side = z => ({ voids: [{ center: westWall(z, PLAZA), width: 6.5, top }] })
  const crest = westWall(c, 74.7)
  glaze(s, [westWall(c, PLAZA), crest, W.prowBase], WEST_OUT, { ...o, seed: 41, frame: 0, ...side(-10) })
  glaze(s, [westWall(c, doorTop(c)), westWall(d, doorTop(d)), westWall(88.05, doorTop(d)), W.swTop.clone(), R.w.clone(), crest], WEST_OUT, { ...o, seed: 42, frame: 0 })
  glaze(s, [westWall(d, PLAZA), W.swBase.clone(), westWall(88.05, doorTop(d)), westWall(d, doorTop(d))], WEST_OUT, { ...o, seed: 43, frame: 0, ...side(81.3) })
  s.beam(M.leaf, W.swBase, W.swTop, .9, .7, WEST_OUT)
  s.beam(M.trim, W.prowBase, R.w, .45, .5, WEST_OUT)
  s.beam(M.leaf, westWall(c, doorTop(c) + .22, .12), westWall(d, doorTop(d) + .22, .12), .5, .55, WEST_OUT)
  s.beam(M.gasket, westWall(c, doorTop(c) - .06, .16), westWall(d, doorTop(d) - .06, .16), .07, .35, WEST_OUT)
  let sill = -18.2
  for (const [from, to] of [[-13.2, -6.8], ...DOOR_LINES.slice(0, 5).map((z, i) => [(z + DOOR_LINES[i + 1]) / 2 - 5.2, (z + DOOR_LINES[i + 1]) / 2 + 5.2]), [78.1, 84.5], [87.4]]) { s.beam(M.trim, westWall(sill, PLAZA + .05), westWall(from, PLAZA + .05), .5, .12); sill = to }
}

function pivotLeaf(s, M, i) {
  const [z0, z1] = [DOOR_LINES[i] + .16, DOOR_LINES[i + 1] - .16]
  const lo = PLAZA + .16, w = z1 - z0
  const P = (z, y, out = .3) => westWall(z, y, out)
  const top = z => doorTop(z) - .16
  const beam = (a, b, bw, bh, m = M.leaf) => s.beam(m, a, b, bw, bh, WEST_OUT)
  const f = .34
  const glassOut = .3, girtOut = .06, inner = -1.15
  glaze(s, [P(z0 + f, lo + .3), P(z1 - f, lo + .3), P(z1 - f, top(z1) - f), P(z0 + f, top(z0) - f)], WEST_OUT, { M, du: w * 1.0264 / 10, shift: -f, base: PLAZA, frame: 0, seed: 60 + i, tilt: .01, backing: false, voids: [{ center: P((z0 + z1) / 2, PLAZA), width: 10.55, top: PLAZA + 3.78 }] })
  const open = [(z0 + z1) / 2 - 5.14, (z0 + z1) / 2 + 5.14], lintel = PLAZA + 3.78
  const split = (y, a, b) => y > lintel ? [[a, b]] : [[a, Math.min(b, open[0])], [Math.max(a, open[1]), b]].filter(([p, q]) => q - p > .1)
  for (const z of open) beam(P(z, lo, .2), P(z, lintel, .2), .14, .3)
  beam(P(open[0], lintel + .1, .2), P(open[1], lintel + .1, .2), .2, .3)
  beam(P(open[0] - .09, lintel + .12, inner), P(open[1] + .09, lintel + .12, inner), .18, .18)
  beam(P(open[0] - .09, lintel + .12, girtOut - .06), P(open[1] + .09, lintel + .12, girtOut - .06), .16, .16)
  for (const z of open) {
    beam(P(z, lo, inner), P(z, lintel + .12, inner), .18, .18)
    for (const y of [lo + .1, lo + 1.75, lintel + .12]) beam(P(z, y, girtOut), P(z, y, inner), .1, .1)
    beam(P(z, lo + .1, inner), P(z, lo + 1.75, girtOut), .085, .085); beam(P(z, lo + 1.75, girtOut), P(z, lintel + .12, inner), .085, .085)
  }
  const jamb = (z, side) => {
    beam(P(z + side * f / 2, lo), P(z + side * f / 2, top(z)), f, .46)
    beam(P(z + side * (f + .012), lo + .3, glassOut + .06), P(z + side * (f + .012), top(z) - f, glassOut + .06), .024, .2, M.mullion)
    beam(P(z - side * .012, lo, glassOut - .06), P(z - side * .012, top(z), glassOut - .06), .024, .2, M.gasket)
    beam(P(z - side * .03, lo, glassOut + .13), P(z - side * .03, top(z), glassOut + .13), .05, .05, M.gasket)
    beam(P(z + side * .05, lo, glassOut + .236), P(z + side * .05, top(z), glassOut + .236), .04, .012, M.bright)
  }
  jamb(z0, 1); jamb(z1, -1)
  beam(P(z0, top(z0) - f / 2), P(z1, top(z1) - f / 2), f, .46)
  for (const [a, b] of split(lo, z0, z1)) {
    beam(P(a, lo + .15), P(b, lo + .15), .3, .46)
    beam(P(a, lo - .05, glassOut + .1), P(b, lo - .05, glassOut + .1), .13, .03, M.gasket)
    beam(P(a + .02, lo + .02, glassOut + .24), P(b - .02, lo + .02, glassOut + .24), .05, .014, M.bright)
  }
  const rows = []
  for (let y = PLAZA + 1.65; y < top(z0) - .7; y += 1.65) rows.push(y)
  const reach = y => y < top(z1) - .5 ? z1 - f : z0 + (28.4 - .16 - .5 - y) / (5.8 / 80.2) - (z0 + 4.9)
  const stations = [z0 + f / 2, z0 + w * .345, z0 + w * .655, z1 - f / 2]
  for (const z of stations) {
    const floor = z > open[0] && z < open[1] ? lintel + .12 : lo + .15
    beam(P(z, floor, girtOut - .06), P(z, top(z) - f, girtOut - .06), .16, .16)
    beam(P(z, floor, inner), P(z, top(z) - .3, inner), .18, .18)
    rows.concat(top(z) - .3).forEach((y, k) => {
      if (y > top(z) - .28 || y < floor) return
      const last = Math.max(floor, k ? rows[k - 1] : 0)
      beam(P(z, y, girtOut), P(z, y, inner), .1, .1)
      beam(k % 2 ? P(z, last, girtOut) : P(z, last, inner), k % 2 ? P(z, y, inner) : P(z, y, girtOut), .085, .085)
      const m = localFrame(P(z, y, inner), V(-WEST_OUT.z, 0, WEST_OUT.x)).matrix
      s.place('node gusset', GUSSET, M.leaf, m)
    })
    beam(P(z, floor, girtOut), P(z, floor, inner), .14, .14)
  }
  rows.forEach((y, k) => {
    const end = Math.min(z1 - f / 2, reach(y))
    if (end - z0 < 2) return
    for (const [a, b] of split(y, z0 + f / 2, end)) beam(P(a, y, girtOut + .03), P(b, y, girtOut + .03), .11, .15)
    if (k % 2 || y < lintel) return
    beam(P(z0 + f / 2, y, inner), P(end, y, inner), .13, .13)
    const n = Math.max(2, Math.round((end - z0) / 1.35))
    for (let q = 0; q < n; q++) {
      const at = (t, o) => P(z0 + f / 2 + (end - z0 - f / 2) * t, y, o)
      beam(at(q / n, q % 2 ? girtOut : inner), at((q + 1) / n, q % 2 ? inner : girtOut), .07, .07)
    }
  })
  const pivotZ = z0 + 2.6
  s.tube(M.leaf, P(pivotZ, lo + .55, -.55), P(pivotZ, top(pivotZ) - .1, -.55), .36)
  const { matrix } = localFrame(P(pivotZ, PLAZA + .012, -.55), WEST_OUT)
  const cap = localFrame(P(pivotZ, top(pivotZ) + .16, -.55), WEST_OUT).matrix.multiply(new T.Matrix4().makeRotationX(Math.PI))
  for (const m of [matrix, cap]) { s.place('pivot housing', PIVOT.paint, M.leaf, m); s.place('pivot bearing', PIVOT.bright, M.bright, m); s.place('pivot seal', PIVOT.dark, M.gasket, m) }
  for (const y of [rows[0], rows[2], rows[4]].filter(Boolean)) { beam(P(pivotZ, y, -.55), P(pivotZ, y, inner), .16, .2); beam(P(pivotZ, y, -.55), P(pivotZ, y, girtOut), .16, .2); s.tube(M.leaf, P(pivotZ, y - .14, -.55), P(pivotZ, y + .14, -.55), .44) }
  s.tube(M.leaf, P(pivotZ - .38, lo + 1.25, -.95), P(pivotZ - 1.42, lo + 1.25, -2.15), .19)
  s.tube(M.bright, P(pivotZ - .1, lo + 1.25, -.64), P(pivotZ - .42, lo + 1.25, -1.0), .085)
  s.tube(M.black, P(pivotZ - .9, lo + 1.33, -1.55), P(pivotZ - .9, lo + 1.33, -1.55).add(V(0, .16, 0)), .06)
  s.add(M.leaf, chamfer(.5, 1.5, .55, .02, 0, .75, 0).applyMatrix4(localFrame(P(pivotZ - 1.6, PLAZA + .02, -2.38), WEST_OUT).matrix))
  for (const [z, side] of [[z1 - f / 2, 1], [z0 + f / 2, -1]]) for (const y of [lo + 1.05, lo + (top(z) - lo) * .52, top(z) - 1.4]) {
    const m = localFrame(P(z + side * .04, y, glassOut + .236), WEST_OUT).matrix
    s.place('flush latch plate', LATCH.plate, M.bright, m)
    s.place('flush latch', LATCH.bright, M.bright, m)
  }
  for (const y of rows.filter((_, k) => k % 2)) for (const z of [z0 + f / 2, z1 - f / 2]) if (y < top(z) - .5) s.beam(M.gasket, P(z - f / 2, y, glassOut + .2305), P(z + f / 2, y, glassOut + .2305), .007, .003, WEST_OUT)
  const mid = (z0 + z1) / 2
  const text = [null, 'LEGACY GATE', null, 'LEGACY GATE', null][i]
  for (const [a, b] of [[z0, mid - 5.2], [mid + 5.2, z1]]) s.beam(M.shadow, P(a, PLAZA + .05, -.1), P(b, PLAZA + .05, -.1), .1, .5, UP)
  s.beam(M.bright, P(z0, PLAZA + .014, -.36), P(z1, PLAZA + .014, -.36), .5, .012, UP)
  s.beam(M.gasket, P(z0, PLAZA + .012, -.2), P(z1, PLAZA + .012, -.2), 1.0, .008, UP)
  portal(s, M, westWall(mid, PLAZA + .012, .62), WEST_OUT, 5, { text, lettering: i === 3 ? M.violet : M.gold, header: 1.15, depth: .9, size: .54, first: 4 + i * 5, open: [2] })
}

function uprights(s, M) {
  DOOR_LINES.slice(0, 5).concat(75.3).forEach((z, i) => {
    const top = westTop(z) - 1
    const depth = y => y > 33 ? 3.1 : 1.6
    const inner = (y, d) => westWall(z, y, -d)
    const front = 1.55
    s.beam(M.steel, inner(PLAZA, front), inner(top, front), .5, .42, WEST_OUT)
    s.beam(M.steel, inner(PLAZA, front + 1.6), inner(33, front + 1.6), .42, .36, WEST_OUT)
    s.beam(M.steel, inner(36, front + 3.1), inner(top, front + 3.1), .42, .36, WEST_OUT)
    s.beam(M.steel, inner(33, front + 1.6), inner(36, front + 3.1), .42, .36, WEST_OUT)
    let y = PLAZA + .8, k = 0
    while (y < top - .5) {
      const step = y > 33 ? 3.4 : 2.2, y2 = Math.min(top, y + step)
      s.beam(M.steel, inner(y, front), inner(y, front + depth(y)), .22, .22, WEST_OUT)
      s.beam(M.steel, k % 2 ? inner(y, front) : inner(y, front + depth(y)), k % 2 ? inner(y2, front + depth(y2)) : inner(y2, front), .17, .17, WEST_OUT)
      y = y2; k++
    }
    for (const d of [front, front + 1.6]) {
      const m = localFrame(inner(PLAZA + .02, d), WEST_OUT).matrix
      s.place('column base plate', FOOT.plate, M.steel, m); s.place('column anchor bolts', FOOT.bolts, M.bright, m); s.place('column grout', FOOT.grout, M.precast, m)
    }
    const face = V(-WEST_OUT.z, 0, WEST_OUT.x)
    for (const [side, d] of [[1, front + .95], [-1, front + .95]]) {
      const n = face.clone().multiplyScalar(side).addScaledVector(WEST_OUT, -.55).normalize()
      const m = localFrame(inner(PLAZA + 3.7, d + .75).addScaledVector(face, side * .75), n).matrix
      s.place('column monitor shell', MONITOR.shell, M.black, m); s.place('column monitor', MONITOR.glass, M.board, m)
    }
    for (const o of [-.16, 0, .16]) s.tube(M.bright, inner(PLAZA + .4, front + 1.86).addScaledVector(face, o), inner(33, front + 1.86).addScaledVector(face, o), .035)
  })
  for (const y of [32.2, 42.1, 52, 61.9, 71.8]) {
    const z0 = -18.8 + (y - 16.6) * .2392 + 1, z1 = Math.min(87.5, -1.6 + (87.4 - y) / .2554)
    s.beam(M.steel, westWall(z0, y, -.5), westWall(z1, y, -.5), .3, .3, WEST_OUT)
    s.beam(M.steel, westWall(z0, y, -1.5), westWall(z1, y, -1.5), .2, .2, WEST_OUT)
    s.beam(M.uplight, westWall(z0 + 1, y + .2, -1.3), westWall(z1 - 1, y + .2, -1.3), .1, .1, WEST_OUT)
    const n = Math.round((z1 - z0) / 1.65)
    for (let k = 0; k < n; k++) {
      const at = (q, o) => westWall(z0 + (z1 - z0) * q, y, o)
      s.beam(M.steel, at(k / n, k % 2 ? -.5 : -1.5), at((k + 1) / n, k % 2 ? -1.5 : -.5), .09, .09, WEST_OUT)
    }
  }
}

function prowFrame(s, M) {
  const lattice = (a0, a1, b0, b1, n, w) => {
    s.beam(M.steel, a0, a1, w, w); s.beam(M.steel, b0, b1, w, w)
    for (let k = 0; k < n; k++) {
      const p = mix(a0, a1, k / n), q = mix(b0, b1, k / n)
      s.beam(M.steel, p, q, w * .5, w * .5)
      s.beam(M.steel, k % 2 ? p : q, k % 2 ? mix(b0, b1, (k + 1) / n) : mix(a0, a1, (k + 1) / n), w * .45, w * .45)
    }
  }
  const foot = W.prowBase.clone().add(V(4, 0, 1))
  const headN = mix(R.tip, W.prowBase, .05).add(V(5, 0, 1.5)), headS = R.w.clone().add(V(2, -3, -1))
  lattice(foot, headN, foot.clone().add(V(5, 0, 0)), headN.clone().add(V(11, 0, 1)), 18, .7)
  lattice(foot.clone().add(V(1, 0, 2)), headS, foot.clone().add(V(6, 0, 2)), headS.clone().add(V(6, 0, 0)), 14, .6)
  const a = V(-108, PLAZA - .4, -30), b = V(-128, 78, -29), long = a.distanceTo(b), axis = b.clone().sub(a).normalize()
  const shaft = new T.CylinderGeometry(1.1, 1.1, long, 48, 1, true), uv = shaft.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * long / 4)
  const lean = new T.Quaternion().setFromUnitVectors(UP, axis)
  s.add(M.concrete, shaft.applyQuaternion(lean).translate(...mix(a, b, .5).toArray()))
  for (let q = 4; q < long; q += 6) s.add(M.shadow, new T.CylinderGeometry(1.101, 1.101, .025, 48, 1, true).applyQuaternion(lean).translate(...a.clone().addScaledVector(axis, q).toArray()))
  s.add(M.precast, rod(3.4, .16, -108.15, PLAZA + .06, -30, 48)); s.add(M.shadow, rod(3.46, .02, -108.15, PLAZA - .01, -30, 48))
  s.add(M.bright, new T.TorusGeometry(1.32, .03, 8, 48).rotateX(Math.PI / 2).translate(-108.25, PLAZA + .15, -30))
}

function arrival(s, M) {
  for (const [z, pairs] of [[-10, 3], [3.05, 5], [19.1, 5], [35.25, 5], [51.35, 5], [67.35, 5], [81.3, 3]]) {
    const width = pairs * 2.01 + .6
    s.beam(M.mat, westWall(z - width / 2, PLAZA + .004, -1.95), westWall(z + width / 2, PLAZA + .004, -1.95), 4.4, .012)
    for (let k = 0; k < pairs; k++) {
      const m = localFrame(westWall(z - (pairs - 1) * 1.005 + k * 2.01, PLAZA + .01, -4.6), WEST_OUT).matrix
      s.place('ticket scanner', SCANNER.metal, M.bright, m); s.place('ticket scanner face', SCANNER.dark, M.black, m)
    }
  }
}

export function buildWest(M) {
  const s = new Section('Legacy Gate')
  fixedGlass(s, M)
  for (let i = 0; i < 5; i++) pivotLeaf(s, M, i)
  portal(s, M, westWall(-10, PLAZA + .012, .5), WEST_OUT, 3, { first: 1, text: 'LEGACY GATE', size: .42, header: 1.15, depth: .9 })
  portal(s, M, westWall(81.3, PLAZA + .012, .5), WEST_OUT, 3, { first: 29, text: 'LEGACY GATE', lettering: M.violet, size: .42, header: 1.15, depth: .9 })
  arrival(s, M)
  const frame = new Section('West wall steel')
  uprights(frame, M)
  prowFrame(frame, M)
  return [s, frame]
}
