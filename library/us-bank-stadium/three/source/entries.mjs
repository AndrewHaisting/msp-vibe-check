import * as T from 'three'
import { V, box, chamfer, merge, UP } from './kit.mjs'
import { letters, mount, number } from './letters.mjs'

export const DOOR = { w: .94, h: 2.36 }
const PAIR = DOOR.w * 2 + .13

export const rod = (d, h, x, y, z, seg = 16) => new T.CylinderGeometry(d / 2, d / 2, h, seg).translate(x, y, z)
export const rodX = (d, w, x, y, z, seg = 16) => new T.CylinderGeometry(d / 2, d / 2, w, seg).rotateZ(Math.PI / 2).translate(x, y, z)
export const rodZ = (d, l, x, y, z, seg = 16) => new T.CylinderGeometry(d / 2, d / 2, l, seg).rotateX(Math.PI / 2).translate(x, y, z)
const bendX = (r, d, x, y, z, turn) => new T.TorusGeometry(r, d / 2, 8, 8, Math.PI / 2).rotateY(Math.PI / 2).rotateX(turn).translate(x, y, z)

function finish(g, hand) {
  const p = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, Math.min(.998, Math.max(.002, p.getX(i) * hand / DOOR.w + .5)), Math.min(.998, Math.max(.002, 1 - p.getY(i) / DOOR.h)))
  return g
}

function doorLeaf(hand) {
  const { w, h } = DOOR
  const stile = .095, t = .05, inner = w - stile * 2, latch = -hand * (w / 2 - stile / 2), hang = hand * (w / 2 - .01), y0 = .012
  const top = h - .06, low = .15, glassLow = .29, glassHigh = h - .125, mid = (glassLow + glassHigh) / 2, tall = glassHigh - glassLow
  const metal = merge([
    chamfer(stile, h, t, .004, -w / 2 + stile / 2 + .003, h / 2 + y0, 0), chamfer(stile, h, t, .004, w / 2 - stile / 2 - .003, h / 2 + y0, 0),
    chamfer(inner, .125, t - .002, .003, 0, top, 0), chamfer(inner, .28, t - .002, .003, 0, low, 0),
    ...[1, -1].flatMap(k => [
      chamfer(.014, tall, .016, .004, -inner / 2 + .007, mid, k * .016), chamfer(.014, tall, .016, .004, inner / 2 - .007, mid, k * .016),
      chamfer(inner, .014, .016, .004, 0, glassLow + .007, k * .016), chamfer(inner, .014, .016, .004, 0, glassHigh - .007, k * .016),
      chamfer(inner - .01, .19, .003, .001, 0, .15, k * (t / 2 + .001)),
    ]),
  ])
  const bar = 1.02, grip = latch + hand * .015
  const bright = merge([
    rod(.032, .92, grip, 1.17, .098), ...[.71, 1.63].flatMap(y => [rodZ(.032, .05, grip, y, .052), rodZ(.062, .007, grip, y, .029, 20)]),
    bendX(.024, .032, grip, 1.63, .074, 0), bendX(.024, .032, grip, .71, .074, Math.PI / 2),
    chamfer(inner - .1, .052, .04, .01, -hand * .03, bar, -.078), chamfer(.085, .078, .072, .008, hand * (inner / 2 - .01), bar, -.062), chamfer(.085, .078, .072, .008, -hand * (inner / 2 + .02), bar, -.062),
    rod(.022, h - .05, hang, h / 2 + .01, .031, 12),
    rodZ(.044, .012, latch, 1.0, .03, 24), rodZ(.026, .02, latch, 1.0, .032, 18),
    chamfer(.29, .062, .05, .008, hand * .2, h - .075, -.055), chamfer(.31, .014, .02, .003, hand * .06, h - .036, -.12), chamfer(.05, .02, .09, .004, hand * .2, h - .036, -.085),
  ])
  const dark = merge([
    box(.005, h, t * .7, -w / 2, h / 2 + .01, 0), box(.005, h, t * .7, w / 2, h / 2 + .01, 0), box(w - .02, .02, .012, 0, .006, .006),
    ...[1, -1].flatMap(k => [box(.006, tall - .028, .004, -inner / 2 + .017, mid, k * .01), box(.006, tall - .028, .004, inner / 2 - .017, mid, k * .01), box(inner - .03, .006, .004, 0, glassLow + .017, k * .01), box(inner - .03, .006, .004, 0, glassHigh - .017, k * .01)]),
    box(.004, .016, .004, latch, .999, .043),
    ...[-1, 1].flatMap(a => [.075, .225].map(y => rodZ(.009, .002, a * (inner / 2 - .025), y, t / 2 + .0035, 8))),
    ...Array.from({ length: 6 }, (_, i) => rodX(.006, .001, hang + hand * .011, .3 + i * .36, .031, 6)),
  ])
  const dots = []
  for (let i = 0; i < 9; i++) for (const y of [1.42, 1.48]) dots.push(new T.CircleGeometry(.011, 10).translate((i - 4) * .078, y, .005))
  dots.push(letters('PULL', { size: .026, weight: .2, gap: .2, depth: 0, align: .5 }).translate(grip + hand * .125, 1.22, .005))
  const glass = new T.PlaneGeometry(inner - .02, tall - .02).translate(0, mid, 0)
  return { metal: finish(metal, hand), bright, dark, glass, decal: merge(dots) }
}
const LEAVES = { '1': doorLeaf(1), '-1': doorLeaf(-1) }

const WHEELCHAIR = merge([
  new T.CircleGeometry(.105, 20).translate(-.03, .4, 0),
  new T.PlaneGeometry(.09, .34).rotateZ(.08).translate(-.01, .14, 0), new T.PlaneGeometry(.26, .06).translate(.11, .16, 0),
  new T.PlaneGeometry(.3, .075).translate(.14, 0, 0), new T.PlaneGeometry(.075, .32).rotateZ(.2).translate(.3, -.14, 0), new T.PlaneGeometry(.13, .06).translate(.38, -.29, 0),
  new T.RingGeometry(.225, .285, 28, 1, Math.PI * .72, Math.PI * 1.2).translate(-.01, -.13, 0),
])
const ACCESS = {
  field: chamfer(.15, .15, .001, .0004, 0, 0, 0),
  figure: WHEELCHAIR.clone().scale(.135, .135, .135).translate(-.006, -.004, .0012),
  box: chamfer(.118, .118, .03, .004, 0, 0, .015),
  plate: merge([chamfer(.108, .108, .008, .003, 0, 0, .036), ...[-1, 1].map(k => rodZ(.007, .003, k * .045, .045, .041, 8))]),
  ink: WHEELCHAIR.clone().scale(.085, .085, .085).translate(-.004, -.006, .0406),
}

const POST = merge([chamfer(.13, DOOR.h + .06, .15, .006, 0, (DOOR.h + .06) / 2, 0)])
const POST_SHOE = merge([chamfer(.136, .15, .156, .003, 0, .076, 0)])
const SILL = merge([chamfer(PAIR, .018, .3, .006, 0, .009, 0), ...[-.09, -.05, .05, .09].map(z => chamfer(PAIR, .006, .014, .002, 0, .02, z))])
const DOWNLIGHT = new T.CylinderGeometry(.062, .062, .012, 24)
const TRIM_RING = new T.TorusGeometry(.074, .012, 8, 28).rotateX(Math.PI / 2)
const CAMERA = merge([new T.SphereGeometry(.07, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), rod(.17, .03, 0, .014, 0, 24)])

export function localFrame(origin, out) {
  const n = out.clone().setY(0).normalize()
  const right = UP.clone().cross(n)
  const matrix = new T.Matrix4().makeBasis(right, UP, n).setPosition(origin)
  return { matrix, right, n, at: (x, y, z) => origin.clone().addScaledVector(right, x).addScaledVector(UP, y).addScaledVector(n, z) }
}

export function portal(section, M, origin, out, pairs, { text, lettering = M.gold, depth = 1.1, header = 1.15, size = .5, back = 0, first = 0, open = [] } = {}) {
  const f = localFrame(origin, out)
  const { w, h } = DOOR
  const total = pairs * PAIR + .13, head = h + .2, D = depth * .5
  const put = (key, g, m, x, y, z, turn = 0) => section.place(key, g, m, f.matrix.clone().multiply(new T.Matrix4().makeTranslation(x, y, z)).multiply(new T.Matrix4().makeRotationY(turn)))
  const solid = (m, x, y, z, bw, bh, bd, c = .012) => section.add(m, chamfer(bw, bh, bd, c, x, y, z).applyMatrix4(f.matrix))
  for (let i = 0; i <= pairs; i++) {
    const x = -total / 2 + .065 + i * PAIR
    put('door jamb post', POST, M.door, x, 0, 0)
    put('door jamb shoe', POST_SHOE, M.bright, x, 0, 0)
  }
  solid(M.door, 0, h + .09, 0, total, .13, .16, .006)
  solid(M.gasket, 0, h + .018, .012, total - .1, .016, .1, .002)
  solid(M.shadow, 0, head - .024, .05, total + .06, .034, D + .02, .004)
  const bays = pairs, bay = (total + .16) / bays
  for (let i = 0; i < bays; i++) solid(M.leaf, -(total + .16) / 2 + (i + .5) * bay, head + header / 2, .06, bay - .012, header - .012, D, .01)
  solid(M.shadow, 0, head + header / 2, .06, total + .13, header - .03, D - .03, .004)
  solid(M.leaf, 0, head + header + .035, .1, total + .36, .05, D + .3, .012)
  solid(M.trim, 0, head + header + .068, .1, total + .4, .018, D + .34, .004)
  solid(M.leaf, 0, head + .03, .06, total + .19, .06, D + .03, .008)
  for (const s of [-1, 1]) {
    solid(M.leaf, s * (total / 2 + .075), (head + header) / 2, .02, .15, head + header, D * .92, .012)
    solid(M.bright, s * (total / 2 + .075), .11, .02, .158, .2, D * .92 + .008, .004)
    solid(M.gasket, s * (total / 2 - .002), h / 2, .02, .008, h, .1, .001)
  }
  if (back) {
    const tall = head + header, z = -back / 2
    for (const s of [-1, 1]) {
      solid(M.leaf, s * (total / 2 + .09), tall / 2, z, .12, tall, back, .01)
      solid(M.bright, s * (total / 2 + .09), .08, z, .13, .14, back, .004)
    }
    solid(M.leaf, 0, tall - .02, z, total + .3, .09, back, .01)
    solid(M.panel, 0, head + .02, z, total + .06, .05, back, .006)
    for (let i = 0; i < pairs; i++) solid(M.lamp, -total / 2 + (i + .5) * total / pairs, head - .012, z, 1.1, .02, .12, .004)
    solid(M.mat, 0, .004, z, total - .1, .012, back - .1, .002)
  }
  for (let i = 0; i < pairs; i++) {
    const c = -total / 2 + .13 + i * PAIR + w
    put('door sill', SILL, M.bright, c, 0, .02)
    for (const hand of [-1, 1]) {
      const swing = open.includes(i) ? hand * 1.48 : 0, m = f.matrix.clone().multiply(new T.Matrix4().makeRotationY(swing).setPosition(c + hand * w, .024, 0)).multiply(new T.Matrix4().makeTranslation(-hand * w / 2, 0, 0)), leaf = LEAVES[hand]
      section.place('door frame ' + hand, leaf.metal, M.doorLeaf, m)
      section.place('door hardware ' + hand, leaf.bright, M.bright, m)
      section.place('door seals ' + hand, leaf.dark, M.gasket, m)
      section.place('door decals ' + hand, leaf.decal, M.decal, m)
      section.place('door lite ' + hand, leaf.glass, M.clear, m)
    }
    if (first) number(section, M.decal, first + i, .062, f.at(c - w / 2, h - .067, .0255), f.right)
    if (i === pairs - 1) {
      for (const k of [-1, 1]) { put('accessible door vinyl', ACCESS.field, M.access, c + k * w / 2, 1.72, .007); put('accessible door figure', ACCESS.figure, M.decal, c + k * w / 2, 1.72, .007) }
      const jamb = total / 2 + .075, face = .02 + D * .46
      put('door operator box', ACCESS.box, M.black, jamb, 1.02, face); put('door operator plate', ACCESS.plate, M.bright, jamb, 1.02, face); put('door operator figure', ACCESS.ink, M.access, jamb, 1.02, face)
    }
    const z = Math.max(.16, D / 2 - .07)
    put('entry downlight', DOWNLIGHT, M.lamp, c, head - .047, z)
    put('downlight trim', TRIM_RING, M.bright, c, head - .044, z)
  }
  for (const s of [-1, 1]) put('camera dome', CAMERA, M.black, s * (total / 2 - .3), head + header - .05, .06 + D / 2 + .1)
  for (const s of [-1, 1]) solid(M.leaf, s * (total / 2 - .3), head + header - .03, .06 + D / 2 + .06, .05, .05, .14, .004)
  if (text) size = Math.min(size, size * (total - .5) / letters(text, { size, weight: .25, gap: .26, depth: 0 }).userData.width)
  if (text) section.add(lettering, mount(letters(text, { size, weight: .25, gap: .26, depth: .055, align: .5 }), f.at(0, head + header / 2 - size * .7, .06 + D / 2 + .022), f.right, UP))
  return { ...f, total, height: head + header }
}

export function railing(section, M, points, { height = 1.07, post = 1.5, cables = 6, mat = M.bright } = {}) {
  points.slice(1).forEach((b, i) => {
    const a = points[i], n = Math.max(1, Math.round(a.distanceTo(b) / post))
    const at = (t, y) => a.clone().lerp(b, t).add(V(0, y, 0))
    const along = b.clone().sub(a).normalize()
    for (let k = i ? 1 : 0; k <= n; k++) {
      section.beam(mat, at(k / n, 0), at(k / n, height - .05), .014, .06, along.clone().cross(UP))
      section.block(mat, at(k / n, .008), .12, .014, .12, Math.atan2(along.x, along.z))
      section.beam(mat, at(k / n, height - .06), at(k / n, height), .02, .02)
    }
    section.tube(mat, at(0, height), at(1, height), .05)
    for (let c = 1; c <= cables; c++) section.tube(mat, at(0, (height - .06) * c / (cables + 1)), at(1, (height - .06) * c / (cables + 1)), .009)
  })
}

export const BIN = {
  shell: merge([rod(.58, .86, 0, .5, 0, 28), rod(.62, .05, 0, .95, 0, 28), rod(.5, .06, 0, .05, 0, 24)]),
  slats: merge(Array.from({ length: 24 }, (_, k) => chamfer(.034, .78, .018, .004, 0, .5, .298).rotateY(k * Math.PI / 12))),
  mouth: merge([rod(.34, .012, 0, .98, 0, 24)]),
}
