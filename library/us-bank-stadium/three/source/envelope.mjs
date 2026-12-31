import * as T from 'three'
import { V, mix, UP, Section, slab, face, facing, glaze, ruled, clad, cladRuled, planeFrame, merge } from './kit.mjs'
import { W, R, PLAZA, westWall, WEST_OUT, DOOR_LINES, doorTop, roofY } from './survey.mjs'
import { mount } from './letters.mjs'
import { wordmark } from './mark.mjs'
import { portal } from './entries.mjs'

const NORTH = V(0, .1, -1), SOUTH = V(0, .1, 1), EAST = V(1, .1, 0), NW = V(-.8, .1, -.6)

export function inset(p, d) {
  const h = V(-p.x, 0, -p.z).normalize()
  return p.clone().addScaledVector(h, d)
}
const atHeight = (a, b, y) => mix(a, b, (y - a.y) / (b.y - a.y))

function louvers(section, M, f, x, y, w, h) {
  const p = (a, b, d) => f.to3(a, b, d)
  for (const [a, b, c, d] of [[0, 0, w, 0], [0, h, w, h], [0, 0, 0, h], [w, 0, w, h]]) section.beam(M.trim, p(x + a, y + b, .06), p(x + c, y + d, .06), .12, .16, f.n)
  section.add(M.gasket, face([p(x, y, .02), p(x + w, y, .02), p(x + w, y + h, .02), p(x, y + h, .02)], f.n))
  const n = Math.round(h / .24)
  for (let i = 0; i < n; i++) section.beam(M.trim, p(x, y + (i + .5) * h / n, .06), p(x + w, y + (i + .5) * h / n, .06), .16, .035, f.n.clone().addScaledVector(f.v, .8))
}

function wall(section, M, points, out, { vents = [], seams = true, pinch } = {}) {
  const f = planeFrame(points, out), center = points.reduce((sum, p) => sum.add(p), V(0, 0, 0)).divideScalar(points.length)
  const inner = p => (p === pinch ? mix(p, center, .09) : p.clone()).addScaledVector(f.n, -1.7)
  section.add(M.zinc, clad(points, out, { seed: Math.round(Math.abs(points[0].x * 13 + points[1].z * 7)) }))
  section.add(M.shadow, face(points, out, { offset: -.045 }))
  section.add(M.lining, face(points.map(inner), out, { flip: true, tile: 6 }))
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length]
    section.add(M.trim, ...[facing(p, q, inner(q), inner(p), q.clone().sub(p).cross(f.n).multiplyScalar(planeSide(points, i, f)))])
    if (seams) section.beam(M.trim, p, q, .15, .17, f.n)
  })
  for (const [px, py, pz, w, h] of vents) {
    const c = f.to2(V(px, py, pz))
    louvers(section, M, f, c.x - w / 2, c.y - h / 2, w, h)
  }
  return f
}
function planeSide(points, i, f) {
  const c = points.reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(points.length)
  const p = points[i], q = points[(i + 1) % points.length]
  return q.clone().sub(p).cross(f.n).dot(mix(p, q, .5).sub(c)) > 0 ? 1 : -1
}

function sign(section, M, f, center, size, stacked, lift = .25) {
  const g = wordmark({ size, stacked, depth: Math.min(.45, size * .14) })
  const c = f.to2(center)
  const o = f.to3(c.x - g.width / 2, c.y, lift)
  section.add(M.white, mount(g.white, o, f.u, f.v))
}

function prow(M) {
  const s = new Section('West prow')
  const pts = [R.tip, R.w, W.prowBase]
  const out = V(-1, -.25, .7)
  const f = planeFrame(pts, out)
  const row = (y, t) => mix(atHeight(R.tip, W.prowBase, y), atHeight(R.w, W.prowBase, y), t)
  const screen = [row(59.5, .3), row(57.5, .89), row(41, .9), row(43.5, .33)]
  const flat = screen.map(p => { const q = f.to2(p); return f.to3(q.x, q.y) })
  s.add(M.zinc, clad(pts, out, { holes: [flat], seed: 77 }))
  s.add(M.shadow, slab(pts.map(p => p.clone().addScaledVector(f.n, -.045)), out, 1, { holes: [flat.map(p => p.clone().addScaledVector(f.n, -.045))], back: false }))
  s.add(M.lining, face(pts, out, { offset: -1.05, holes: [flat], flip: true, tile: 6 }))
  const deep = flat.map(p => p.clone().addScaledVector(f.n, -.75))
  const uvFace = face(deep, out)
  const [a, b, c, d] = deep.map(f.to2)
  const pos = uvFace.attributes.position, uv = uvFace.attributes.uv
  const minX = Math.min(a.x, b.x, c.x, d.x), maxX = Math.max(a.x, b.x, c.x, d.x), minY = Math.min(a.y, b.y, c.y, d.y), maxY = Math.max(a.y, b.y, c.y, d.y)
  for (let i = 0; i < pos.count; i++) {
    const q = f.to2(V().fromBufferAttribute(pos, i))
    uv.setXY(i, (q.x - minX) / (maxX - minX), 1 - (q.y - minY) / (maxY - minY))
  }
  s.add(M.display, uvFace)
  s.add(M.lining, face(flat.map(p => p.clone().addScaledVector(f.n, -1.04)), out, { flip: true }))
  const lift = (p, o) => p.clone().addScaledVector(f.n, o)
  const mid = flat.reduce((q, p) => q.add(p), V(0, 0, 0)).divideScalar(4)
  const grow = (p, k) => { const q = f.to2(p), c0 = f.to2(mid), l = q.clone().sub(c0); return f.to3(q.x + Math.sign(l.x) * k, q.y + Math.sign(l.y) * k * .8) }
  const rimOut = flat.map(p => grow(p, .55)), rimIn = flat.map(p => grow(p, -.16))
  const cheek = (a, b, deepA, deepB, toward) => s.add(M.black, facing(lift(a, deepA), lift(b, deepA), lift(b, deepB), lift(a, deepB), toward))
  for (let k = 0; k < 4; k++) {
    const n = (k + 1) % 4, away = mix(rimOut[k], rimOut[n], .5).sub(mid)
    s.add(M.black, facing(lift(rimOut[k], .62), lift(rimOut[n], .62), lift(rimIn[n], .5), lift(rimIn[k], .5), f.n))
    cheek(rimOut[k], rimOut[n], .62, -.05, away)
    cheek(rimIn[k], rimIn[n], .5, -.76, away.clone().negate())
    s.beam(M.trim, lift(rimOut[k], .63), lift(rimOut[n], .63), .07, .05, f.n)
    const parts = Math.round(rimOut[k].distanceTo(rimOut[n]) / 2.4)
    for (let q = 1; q < parts; q++) s.beam(M.gasket, lift(mix(rimOut[k], rimOut[n], q / parts), .625), lift(mix(rimIn[k], rimIn[n], q / parts), .505), .02, .012, f.n)
  }
  const fall = rimOut[3].clone().sub(rimOut[0]).normalize(), heel = rimOut[3].clone().addScaledVector(fall, 9.5)
  const widthways = rimIn[3].clone().sub(rimOut[3]).normalize()
  const blade = [rimOut[3], rimOut[3].clone().addScaledVector(widthways, .8), heel.clone().addScaledVector(widthways, .38), heel]
  s.add(M.black, facing(...blade.map((p, k) => lift(p, k < 2 ? .6 : .3)), f.n))
  for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; s.add(M.black, facing(lift(blade[k], k < 2 ? .6 : .3), lift(blade[n], n < 2 ? .6 : .3), lift(blade[n], -.05), lift(blade[k], -.05), mix(blade[k], blade[n], .5).sub(mix(blade[0], blade[2], .5)))) }
  const cell = (q, t) => mix(mix(deep[0], deep[1], q), mix(deep[3], deep[2], q), t)
  for (let k = 1; k < 12; k++) s.beam(M.black, lift(cell(k / 12, 0), .012), lift(cell(k / 12, 1), .012), .012, .008, f.n)
  for (let k = 1; k < 9; k++) s.beam(M.black, lift(cell(0, k / 9), .012), lift(cell(1, k / 9), .012), .012, .008, f.n)
  sign(s, M, f, row(77.6, .56), 3.05, true)
  for (const [p, q] of [[R.tip, R.w], [R.w, W.prowBase], [R.tip, W.prowBase]]) s.beam(M.trim, p, q, q === W.prowBase && p === R.tip ? .42 : .13, q === W.prowBase && p === R.tip ? .4 : .16, f.n)
  return s
}

function northwest(M) {
  const s = new Section('Northwest glass')
  const opts = { M, metal: M.anodised }
  const edge = (y, out = 0) => atHeight(W.nwBase, W.prowK, y).addScaledVector(V(-.8, 0, -.45), out)
  const roofline = 29
  const a = atHeight(W.nwBase, W.prowK, roofline), b = atHeight(W.prowK, W.prowBase, roofline)
  glaze(s, [a, b, W.prowK], NW, { ...opts, du: 1.7, dy: 1.65, heavy: 6, seed: 3, tilt: .01 })
  const foot = [V(-99, PLAZA, -96), V(-128.8, PLAZA, -64.2), V(-136.3, PLAZA, -56.5), V(-135.1, PLAZA, -45.3), W.prowBase.clone()]
  const head = [a.clone(), V(-131, roofline, -62.5), V(-138.6, roofline, -55.6), V(-137.2, roofline, -44.2), b.clone()]
  foot.slice(1).forEach((q, i) => {
    const p = foot[i], out = V(-(p.z - q.z), 0, p.x - q.x).multiplyScalar(1)
    if (out.dot(mix(p, q, .5)) < 0) out.negate()
    const nu = Math.max(2, Math.round(p.distanceTo(q) / 1.6)), doors = [[.55, 6], [.5, 3]][i], along = q.clone().sub(p).normalize()
    const half = doors && doors[1] * 2.01 / 2 + .2, gap = doors && { center: mix(p, q, doors[0]), along, half, top: PLAZA + 4.62 }
    ruled(s, p, q, head[i], head[i + 1], { ...opts, nu, nv: 8, outward: out, gap })
    for (const [m, n] of [...(gap ? [[p, gap.center.clone().addScaledVector(along, -half)], [gap.center.clone().addScaledVector(along, half), q]] : [[p, q]]), [q, head[i + 1]], [head[i], head[i + 1]]]) s.beam(M.trim, m, n, .35, .35)
    const c = atHeight(p, head[i], 22.4), d = atHeight(q, head[i + 1], 22.4)
    s.beam(M.trim, c, d, .5, .7)
  })
  s.add(M.trim, slab([...head], UP, .7))
  s.add(M.zinc, clad([a, W.nwBase, foot[0]], NW, { seed: 131 }))
  s.add(M.shadow, face([a, W.nwBase, foot[0]], NW, { offset: -.045 }))
  s.add(M.lining, face([a, W.nwBase, foot[0]], NW, { offset: -.05, flip: true }))
  const c = mix(foot[0], foot[1], .55), n = V(foot[0].z - foot[1].z, 0, foot[1].x - foot[0].x)
  if (n.dot(c) < 0) n.negate()
  portal(s, M, c.addScaledVector(n.clone().normalize(), .9), n, 6, { text: 'NORTHWEST GATE', depth: 2.4, header: 2.05, back: 1.9 })
  const e = mix(foot[1], foot[2], .5), m = V(foot[1].z - foot[2].z, 0, foot[2].x - foot[1].x)
  if (m.dot(e) < 0) m.negate()
  portal(s, M, e.addScaledVector(m.clone().normalize(), .7), m, 3, { depth: 2, header: 2.05, back: 1.7 })
  const l0 = inset(W.nwTop, 2.2).setY(57.2), u0 = inset(V(R.nw.x, R.nw.y - 3.9, R.nw.z), 3.2)
  ruled(s, l0, W.prowK, u0, W.prowSoffit, { ...opts, nu: 58, nv: 5, outward: NW })
  return s
}

function walls(M) {
  const s = new Section('Zinc envelope')
  wall(s, M, [W.nwTop, W.prowK, W.nwBase], NW, { pinch: W.prowK, vents: [[-74, 36, -111, 5, 3], [-81, 36, -106, 5, 3], [-80, 27, -109, 5, 3.4], [-88, 27, -103, 4, 3.4], [-91.5, 47, -98, 1.4, 1]] })
  const north = wall(s, M, [W.nwTop, W.n1, W.nwBase], NORTH, { vents: [[-35, 38, -110, 5, 3], [-24, 38, -110, 5, 3], [-61, 27, -112, 6, 3.4], [-50, 27, -112, 6, 3.4], [8, 38.5, -109, 1.4, .8]] })
  sign(s, M, north, V(-39.4, 46.1, -109), 2.64, false)
  wall(s, M, [W.n1, W.n2, W.n3], NORTH, { vents: [[60, 24.5, -105, 6, 3.4]] })
  wall(s, M, [W.n1, W.n3, W.neBase, W.neTop], V(.5, 0, -.8), { vents: [[90, 37, -98, 4, 3], [98, 37, -92, 4, 3], [105, 23.5, -84, 9, 3.6], [116, 23.5, -76, 9, 3.6]] })
  wall(s, M, [W.neTop, W.neBase, W.e1Base, W.e1Top], EAST, { vents: [[129, 37, -36, 5, 3], [129, 37, -45, 5, 3], [131, 24, -30, 7, 3.4], [129, 38, -59, 3, 3]] })
  const south = wall(s, M, [W.e2Top, W.e2Base, W.se2, W.se1], EAST, { vents: [[127, 36.5, 40, 5, 3], [127, 36.5, 30, 5, 3], [122, 37, 68, 6, 3.6]] })
  sign(s, M, south, V(126, 52.7, 24.9), 2, true)
  wall(s, M, [W.se1, W.se2, W.se3], V(.7, 0, .6), { vents: [[118, 22, 76, 16, 2]] })
  wall(s, M, [W.se1, W.se3, W.s3], SOUTH, { vents: [[88, 22.5, 97, 5, 3.4]] })
  const long = wall(s, M, [W.se1, W.sBase, W.sTop], SOUTH, { vents: [[0, 38, 109, 5, 3], [6.5, 38, 109, 5, 3], [18, 38, 107, 4, 3], [1, 24.5, 112, 6, 3.6], [-14, 24.5, 113, 10, 3.6]] })
  sign(s, M, long, V(17, 42.7, 105), 1.85, false)
  wall(s, M, [W.swTop, W.sBase, W.sTop], V(-.2, 0, 1), { vents: [[-55, 38.5, 103, 4, 3], [-42, 38.5, 105, 4, 3], [-35, 38.5, 106, 4, 3], [-28, 24.5, 112, 6, 3.6]] })
  const band = (a, b, ha, hb, out) => {
    const lift = out.clone().normalize().multiplyScalar(.14)
    s.add(M.stripe, slab([a.clone().add(V(0, ha, 0)), b.clone().add(V(0, hb, 0)), b.clone().add(V(0, -hb, 0)), a.clone().add(V(0, -ha, 0))].map(p => p.add(lift)), out, .1, { back: false }))
    const n = lift.clone().normalize(), skin = (t, y) => mix(a, b, t).add(V(0, y * (ha + (hb - ha) * t), 0)).add(lift).addScaledVector(n, .004), count = Math.round(a.distanceTo(b) / 3.6)
    for (let k = 1; k < count; k++) s.beam(M.shadow, skin(k / count, -1), skin(k / count, 1), .014, .008, out)
    s.beam(M.stripe, skin(0, 1.03), skin(1, 1.03), .05, .12, out)
    s.beam(M.shadow, skin(0, -1.06), skin(1, -1.06), .05, .06, out)
  }
  const ne = atHeight(W.neTop, W.neBase, 34.4), n3 = atHeight(W.n1, W.n3, 29.4)
  band(ne, n3, .45, .45, V(.55, 0, -.83))
  band(n3, atHeight(W.n1, W.n2, 26.2), .45, .4, planeFrame([W.n1, W.n2, W.n3], NORTH).n)
  band(ne, atHeight(W.e1Top, W.e1Base, 24.4), .45, .5, planeFrame([W.neTop, W.neBase, W.e1Base, W.e1Top], EAST).n)
  band(atHeight(W.e2Top, W.e2Base, 26.5), atHeight(W.se1, W.se2, 35.2), .4, .4, south.n)
  return s
}

function windows(M) {
  const s = new Section('Side glazing')
  const opts = { M }
  const back = (p, d) => inset(p, d)
  const door = (center, pairs, y) => ({ center, width: pairs * 2.01 + .3, top: y + 3.7 })
  const glassPlane = (pts, out, { widen = 0, ...o }) => {
    const c = pts.reduce((q, p) => q.add(p), V(0, 0, 0)).divideScalar(pts.length)
    glaze(s, pts.map(p => back(p, 1.1).add(V(0, 0, p.z < c.z ? -widen : widen * .25))), out, { ...opts, ...o })
  }
  glassPlane([W.n1, W.n2, W.nwBase], NORTH, { base: 10.4, heavy: 5, seed: 5, voids: [door(V(-6, 0, -111), 6, 10.43), door(V(-34, 0, -111), 4, 10.48)] })
  s.beam(M.stripe, back(atHeight(W.n1, W.n2, 26.2), .9), back(mix(W.n2, W.nwBase, .97).setY(11.6), .9), .5, .9, NORTH)
  glassPlane([W.sBase, W.s3, W.se1], SOUTH, { base: 12.5, heavy: 5, seed: 6, voids: [door(V(26, 0, 106), 7, 12.5)] })
  glassPlane([W.swTop, W.swBase, atHeight(W.swTop, W.sBase, PLAZA)], V(-.2, 0, 1), { heavy: 5, seed: 7, voids: [door(V(-78, 0, 95), 4, PLAZA)] })
  const e = [atHeight(W.e1Top, W.e1Base, PLAZA), atHeight(W.e2Top, W.e2Base, PLAZA)]
  glassPlane([W.e1Top, W.e2Top, e[1], e[0]], EAST, { heavy: 5, seed: 8, widen: .55, voids: [door(mix(e[0], e[1], .5), 7, PLAZA)] })
  s.beam(M.trim, back(atHeight(W.e1Top, W.e1Base, 31), .9), back(atHeight(W.e2Top, W.e2Base, 31), .9), .5, .9)
  const gate = (c, out, pairs, text, back = 0, depth = 2.6, first = 0) => portal(s, M, c, out, pairs, { text, depth, back, first, open: text ? [2] : [] })
  gate(mix(e[0], e[1], .5).add(V(.6, 0, 0)), EAST, 7, 'EAST GATE', 2.4, 2.6, 1)
  gate(V(-6, 10.43, -113.1), NORTH, 6, 'NORTH GATE', 3.3)
  gate(V(-34, 10.48, -113.3), NORTH, 4, undefined, 3.3)
  gate(V(26, 12.5, 107.6), V(.14, 0, 1), 7, 'SOUTH GATE', 3.4)
  gate(V(-78, PLAZA, 95.9), V(-.38, 0, 1), 4, 'UPPER SOUTH GATE', 2.4)
  gate(V(120.5, 11.79, 65.4), V(.86, 0, .5), 3)
  gate(V(108, 10.58, -82.5), V(.6, 0, -.8), 2)
  gate(V(58, 10.15, -106), V(.26, 0, -.97), 4)
  return s
}

function clerestory(M) {
  const s = new Section('Clerestory and snow gutter')
  const roof = [R.nw, R.nne, R.ne, R.east, R.se, R.sse, R.s, R.sw]
  const top = [W.nwTop, W.n1, W.neTop, V(126.5, 66.8, -2), W.se1, mix(W.se1, W.sTop, .4), W.sTop, W.swTop]
  const drop = [3.6, 3.8, 3.6, 3.4, 3.6, 3.8, 3.6, .5]
  const fasciaLow = roof.map((p, i) => inset(p, .9).setY(p.y - drop[i]))
  const soffit = fasciaLow.map((p, i) => inset(p, i === 7 ? .4 : 1.3).add(V(0, .15, 0)))
  const ledge = top.map((p, i) => i === 7 ? inset(p, .8) : soffit[i].clone().setY(p.y - 3.1))
  const lip = top.map((p, i) => inset(p, i === 7 ? .3 : .7)), heel = lip.map((p, i) => p.clone().setY(ledge[i].y - (i === 7 ? 0 : .25)))
  for (let i = 0; i < 7; i++) {
    const j = i + 1, out = mix(roof[i], roof[j], .5).setY(0)
    const len = roof[i].distanceTo(roof[j])
    s.add(M.zinc, cladRuled(fasciaLow[i], fasciaLow[j], roof[i], roof[j], out, { seed: 90 + i }))
    s.add(M.shadow, facing(inset(fasciaLow[i], .05), inset(fasciaLow[j], .05), inset(roof[j], .05), inset(roof[i], .05), out))
    s.add(M.lining, facing(inset(fasciaLow[i], .3), inset(fasciaLow[j], .3), inset(roof[j], .3), inset(roof[i], .3), out.clone().negate(), 6))
    s.add(M.trim, facing(roof[i], roof[j], inset(roof[j], 1.1), inset(roof[i], 1.1), UP))
    s.add(M.zinc, facing(fasciaLow[i], fasciaLow[j], soffit[j], soffit[i], V(0, -1, 0), 4))
    s.add(M.trim, facing(top[i], top[j], lip[j], lip[i], UP))
    s.add(M.gutter, facing(lip[i], lip[j], heel[j], heel[i], out.clone().negate(), 3), facing(heel[i], heel[j], ledge[j], ledge[i], UP, 3))
    s.add(M.lining, facing(lip[i], lip[j], heel[j], heel[i], out, 6), facing(heel[i], heel[j], ledge[j], ledge[i], V(0, -1, 0), 6))
    ruled(s, ledge[i], ledge[j], soffit[i], soffit[j], { M, nu: Math.round(len / 1.6), nv: 2, outward: out })
    s.beam(M.trim, roof[i], roof[j], .28, .5)
    s.beam(M.uplight, inset(mix(ledge[i], soffit[i], .1), .5), inset(mix(ledge[j], soffit[j], .1), .5), .1, .08)
    s.beam(M.steel, inset(mix(ledge[i], soffit[i], .06), .5), inset(mix(ledge[j], soffit[j], .06), .5), .2, .12)
    s.beam(M.trim, top[i], top[j], .5, .8)
    const n = Math.round(len / 7)
    for (let k = 1; k < n; k++) s.beam(M.galvanised, mix(lip[i], lip[j], k / n), mix(soffit[i], soffit[j], Math.min(1, (k + .25) / n)), .22, .22)
    const rungs = Math.round(len / 1.75), out2 = p => p.clone().add(V(0, .34, 0))
    for (let k = 1; k < rungs; k++) s.beam(M.trim, out2(mix(roof[i], roof[j], k / rungs)), out2(inset(mix(roof[i], roof[j], k / rungs), 1.3)), .12, .3)
    s.beam(M.trim, out2(roof[i]), out2(roof[j]), .14, .5)
  }
  const tipLow = mix(R.tip, W.prowBase, .034)
  const nwLow = fasciaLow[0]
  s.add(M.zinc, cladRuled(nwLow, tipLow, R.nw, R.tip, NW, { seed: 120 }))
  s.add(M.shadow, facing(inset(nwLow, .05), inset(tipLow, .05), inset(R.tip, .05), inset(R.nw, .05), NW))
  s.add(M.lining, facing(inset(nwLow, .3), inset(tipLow, .3), inset(R.tip, .3), inset(R.nw, .3), NW.clone().negate(), 6))
  s.add(M.copper, facing(nwLow, tipLow, W.prowSoffit, soffit[0], V(0, -1, 0), 4), facing(nwLow, tipLow, W.prowSoffit, soffit[0], UP, 4))
  s.beam(M.trim, R.nw, R.tip, .28, .5)
  s.add(M.trim, facing(W.nwTop, mix(W.nwTop, W.prowK, .994), mix(ledge[0], W.prowK, .994), ledge[0], UP), facing(W.nwTop, mix(W.nwTop, W.prowK, .994), mix(ledge[0], W.prowK, .994), ledge[0], V(0, -1, 0)))
  s.beam(M.mullion, W.nwTop, mix(W.nwTop, W.prowK, .994), .3, .3)
  s.beam(M.mullion, R.w, R.sw, .5, 1.1, WEST_OUT)
  s.beam(M.trim, R.w.clone().add(V(0, .6, 0)), R.sw.clone().add(V(0, .6, 0)), .9, .25)
  return s
}

export const buildEnvelope = M => [prow(M), northwest(M), walls(M), windows(M), clerestory(M)]
