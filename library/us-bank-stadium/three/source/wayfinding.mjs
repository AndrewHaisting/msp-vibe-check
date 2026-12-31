import * as T from 'three'
import { V, UP, chamfer, merge, facing, geometry } from './kit.mjs'
import { mount, letters, number } from './letters.mjs'
export { number }
import { rod, localFrame } from './entries.mjs'
import { SCREEN_CELLS } from './textures.mjs'

const MAIN = [[-73.5, 101], [-57.75, 101], [-40.75, 103], [-24.5, 103], [-9, 105], [-7, 106], [-5.25, 107], [4.75, 111], [6.25, 112], [8.25, 113], [18.75, 114], [37.75, 114], [54.25, 116], [71.5, 116], [81.25, 118], [86.75, 119], [92, 120], [97.25, 121], [103, 122], [121.25, 122], [141.25, 124], [160, 124], [171.25, 126], [172.75, 128], [174.25, 130], [186.25, 131], [188.25, 133], [191.25, 135], [205, 136], [225, 136], [241.25, 138], [257.75, 138], [263, 140], [268.25, 141], [273.25, 142], [278.5, 143]]
const UPPER = [[-73, 301], [-64, 302], [-55.5, 303], [-47.25, 304], [-38.25, 305], [-29.75, 306], [-21, 307], [-10.5, 308], [-7.25, 309], [-5, 310], [-2.75, 311], [-.25, 312], [2.25, 313], [4.25, 314], [6.75, 315], [9, 316], [17.75, 317], [26.75, 318], [36.25, 319], [45.25, 320], [53.75, 321], [63.25, 322], [72, 323], [78.75, 324], [82.5, 325], [92.25, 327], [96.5, 328], [101, 329], [108.25, 330], [117.5, 331], [126.25, 332], [135, 333], [144.5, 334], [154.25, 335], [161.5, 336], [171, 337], [173.5, 338], [175.5, 339], [177.75, 340], [180.25, 341], [182.75, 342], [185, 343], [187.25, 344], [190.5, 345], [200.75, 346], [209.75, 347], [218.75, 348], [227.25, 349]]
const nearest = list => angle => list.reduce((best, [a, label]) => { const gap = Math.abs(((angle - a + 540) % 360 + 360) % 360 - 180); return gap < best[0] ? [gap, label] : best }, [1e9])[1]
export const sectionAt = nearest(MAIN)
export const upperSectionAt = nearest(UPPER)
export const signTint = (M, label) => (label < 200 ? label <= 119 : label < 300 ? label <= 224 : label <= 325) ? M.stencil : M.purpleSign
const UPPER_STANDS = { 301: 'GRAY DUCK BAR', 304: 'NORTH STAR GRILL', 307: 'POTHOLE PIZZA', 310: '1ST AND FRY', 313: 'NORTH STAR GRILL', 315: 'POPPED CORN', 317: 'SOUL BOWL', 324: 'TOP DOG', 328: 'NORTH STAR GRILL', 334: 'STEAK AND CHEESE', 339: '1ST AND FRY', 344: 'HERITAGE TEA HOUSE', 345: 'NORTH STAR GRILL', 349: 'POTHOLE PIZZA' }
export const upperStand = nearest(UPPER.filter(([, label]) => UPPER_STANDS[label]).map(([a, label]) => [a, UPPER_STANDS[label]]))

function cell([u0, v0, u1, v1]) {
  const g = facing(V(-.5, -.5, 0), V(.5, -.5, 0), V(.5, .5, 0), V(-.5, .5, 0), V(0, 0, 1)), uv = g.attributes.uv, p = g.attributes.position
  for (let i = 0; i < 4; i++) uv.setXY(i, u0 + (u1 - u0) * (p.getX(i) + .5), v1 - (v1 - v0) * (p.getY(i) + .5))
  return g
}
const PICTURES = { wide: SCREEN_CELLS.wide.map(cell), tall: SCREEN_CELLS.tall.map(cell) }
const SIZES = { wide: [1.6, .9], tall: [.95, 1.69] }
const SHELLS = Object.fromEntries(Object.entries(SIZES).map(([k, [w, h]]) => [k, merge([chamfer(w + .06, h + .06, .05, .008, 0, 0, .06), chamfer(w * .4, h * .4, .05, .006, 0, 0, .02)])]))

export function venueScreen(s, M, frame, shape, index, x, y, z = 0, scale = 1) {
  const [w, h] = SIZES[shape], list = PICTURES[shape], k = index % list.length
  const at = frame.clone().multiply(new T.Matrix4().makeTranslation(x, y, z))
  s.place('venue screen shell ' + shape, SHELLS[shape], M.black, at.clone().scale(V(scale, scale, 1)))
  s.place(`venue screen ${shape} ${k}`, list[k], M.venue, at.multiply(new T.Matrix4().makeTranslation(0, 0, .0865)).scale(V(w * scale, h * scale, 1)))
}

export function arrow(size, turn, depth = .004) {
  const points = [[-.5, -.16], [.02, -.16], [.02, -.46], [.52, 0], [.02, .46], [.02, .16], [-.5, .16]].map(([x, y]) => new T.Vector2(x * size, y * size))
  return new T.ExtrudeGeometry(new T.Shape(points), { depth, bevelEnabled: false }).rotateZ(turn)
}

const words = (text, size, align = .5) => letters(text, { size, depth: .004, align, weight: .2 })
const bothFaces = (frame, half) => [1, -1].map(k => ({ out: frame.right.clone().multiplyScalar(k), spot: (x, y) => frame.at(k * x, y, k * half), put: (g, x, y) => mount(g, frame.at(k * x, y, k * half), frame.right.clone().multiplyScalar(k), UP) }))
const BLADE = { w: 1.9, h: .4, d: .07 }

export function sectionBlade(s, M, frame, soffit, [near, far]) {
  const { w, h, d } = BLADE
  s.add(M.leaf, chamfer(w, h, d, .008).applyMatrix4(frame.matrix))
  for (const x of [-w * .36, w * .36]) { s.tube(M.leaf, frame.at(x, h / 2, 0), frame.at(x, 0, 0).setY(soffit), .028); s.block(M.leaf, frame.at(x, 0, 0).setY(soffit - .01), .14, .02, .14, Math.atan2(frame.n.x, frame.n.z)) }
  bothFaces(frame, d / 2).forEach(({ spot, out }, i) => { const [l, r] = i ? [near, far] : [far, near]; (l === r ? [[l, 0]] : [[l, -w * .34], [r, w * .34]]).forEach(([label, x]) => number(s, signTint(M, label), label, l === r ? .19 : .15, spot(x, l === r ? -.13 : -.105), out)) })
}

export function portalBlade(s, M, wall, x, y, value) {
  const frame = localFrame(wall.at(x, y, .98), wall.right), w = 1.5, h = .52, d = .07
  s.add(M.leaf, chamfer(w, h, d, .008).applyMatrix4(frame.matrix))
  for (const e of [-.15, .15]) s.beam(M.leaf, wall.at(x, y + e, 0), wall.at(x, y + e, .26), .05, .05)
  s.add(M.leaf, chamfer(.16, .5, .02, .004).applyMatrix4(localFrame(wall.at(x, y, .01), wall.n).matrix))
  bothFaces(frame, d / 2).forEach(({ put, spot, out }) => {
    const toWall = out.dot(wall.n) < 0 ? 1 : -1
    number(s, signTint(M, value), value, .24, spot(toWall * -.2, -.17), out)
    s.add(M.ink, put(arrow(.3, toWall > 0 ? 0 : Math.PI), toWall * .52, 0))
  })
}

export function overheadGuide(s, M, frame, soffit, sides) {
  const w = 3.3, h = .74, d = .08
  s.add(M.leaf, chamfer(w, h, d, .01).applyMatrix4(frame.matrix))
  for (const x of [-w * .4, w * .4]) s.tube(M.leaf, frame.at(x, h / 2, 0), frame.at(x, 0, 0).setY(soffit), .032)
  bothFaces(frame, d / 2).forEach(({ put }, i) => {
    const [first, last, other] = sides[i]
    s.add(M.ink, put(arrow(.26, Math.PI / 2), -w / 2 + .3, .17), put(words(first === last ? `SECTION ${first}` : `SECTIONS ${first}-${last}`, .135, 0), -w / 2 + .56, .08))
    s.add(M.ink, put(arrow(.2, other.turn), -w / 2 + .3, -.19), put(words(other.text, .1, 0), -w / 2 + .56, -.26))
  })
}

export function castColumn(width, height) {
  const c = .03, half = width / 2, sheets = []
  for (let k = 0; k < 4; k++) {
    const flat = facing(V(-half + c, 0, half), V(half - c, 0, half), V(half - c, height, half), V(-half + c, height, half), V(0, 0, 1), 5)
    const edge = facing(V(half - c, 0, half), V(half, 0, half - c), V(half, height, half - c), V(half - c, height, half), V(1, 0, 1).normalize(), 5)
    const uv = flat.attributes.uv, p = flat.attributes.position
    for (let i = 0; i < uv.count; i++) uv.setXY(i, .125 + (p.getX(i)) / 5 + k * .5, p.getY(i) / 5)
    const rim = edge.attributes.uv
    for (let i = 0; i < rim.count; i++) rim.setXY(i, .2 + i * .001, edge.attributes.position.getY(i) / 5)
    sheets.push(flat.rotateY(k * Math.PI / 2), edge.rotateY(k * Math.PI / 2))
  }
  return merge(sheets)
}

const STANCHION = merge([rod(.062, .98, 0, .5, 0, 16), rod(.36, .02, 0, .012, 0, 28), rod(.3, .02, 0, .03, 0, 28), rod(.078, .09, 0, .96, 0, 16)])
export function beltLine(s, M, points) {
  points.forEach((p, i) => {
    s.place('belt stanchion', STANCHION, M.black, new T.Matrix4().setPosition(p))
    if (i) s.beam(M.black, points[i - 1].clone().add(V(0, .955, 0)), p.clone().add(V(0, .955, 0)), .006, .05)
  })
}

const person = (skirt) => {
  const shapes = [[[-.055, .02], [-.055, -.17], [-.01, -.17], [-.01, -.02], [.01, -.02], [.01, -.17], [.055, -.17], [.055, .02]], skirt ? [[-.03, .115], [-.1, -.08], [.1, -.08], [.03, .115]] : [[-.07, .115], [-.07, -.02], [.07, -.02], [.07, .115]]]
  return merge([...shapes.map(points => new T.ShapeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))))), new T.CircleGeometry(.036, 18).translate(0, .16, .0001)])
}
export const PEOPLE = [person(false), person(true)]

const outline = points => new T.ShapeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))))
const bars = list => merge(list.map(([x, y, w, h]) => new T.PlaneGeometry(w, h).translate(x, y, 0)))
const radial = (n, r) => outline(Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n, q = i % 2 ? r * .42 : r; return [q * Math.sin(a), q * Math.cos(a)] }))
export const EMBLEMS = [
  outline([[0, .34], [.12, .16], [.1, .05], [.19, .12], [.22, -.06], [.13, -.24], [0, -.3], [-.13, -.24], [-.22, -.06], [-.15, .1], [-.07, .02]]),
  radial(4, .32),
  merge([bars([[-.04, -.04, .32, .42], [.19, .06, .05, .24], [.15, .16, .09, .045], [.15, -.04, .09, .045]]), ...[-.15, -.04, .07].map(x => new T.CircleGeometry(.09, 18).translate(x, .19, .0001))]),
  merge([bars([[0, -.1, .46, .3]]), outline([[-.3, .06], [-.2, .26], [.2, .26], [.3, .06]])]),
]
