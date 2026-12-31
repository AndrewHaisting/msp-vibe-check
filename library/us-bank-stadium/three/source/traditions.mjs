import * as T from 'three'
import { V, UP, geometry, chamfer, merge, mix } from './kit.mjs'
import { rod, rodX } from './entries.mjs'
import { mount, letters } from './letters.mjs'
import { roofY } from './survey.mjs'

const HORN_LINE = new T.CatmullRomCurve3([V(-1.95, 1.4, 0), V(-1.25, 1.33, 0), V(-.4, 1.4, 0), V(.45, 1.72, 0), V(1.15, 2.26, 0), V(1.55, 2.78, 0)])
const hornRadius = t => .035 + .13 * t + .29 * t ** 2.2

function hornSkin(from, to, swell, steps, sides = 36, inside = false) {
  const pos = [], idx = []
  for (let i = 0; i <= steps; i++) {
    const t = from + (to - from) * i / steps, c = HORN_LINE.getPoint(t), tan = HORN_LINE.getTangent(t), across = V(-tan.y, tan.x, 0), r = hornRadius(t) + swell
    for (let k = 0; k <= sides; k++) { const a = k / sides * Math.PI * 2, p = c.clone().addScaledVector(across, r * Math.cos(a)).add(V(0, 0, r * Math.sin(a))); pos.push(p.x, p.y, p.z) }
  }
  for (let i = 0; i < steps; i++) for (let k = 0; k < sides; k++) { const a = i * (sides + 1) + k, b = a + sides + 1; inside ? idx.push(a, b + 1, a + 1, a, b, b + 1) : idx.push(a, a + 1, b + 1, a, b + 1, b) }
  return geometry(pos, null, null, idx)
}
function hornCollar(t, inner, outer, facing) {
  const pos = [], idx = [], c = HORN_LINE.getPoint(t), tan = HORN_LINE.getTangent(t), across = V(-tan.y, tan.x, 0), n = 36
  for (let k = 0; k <= n; k++) for (const r of [hornRadius(t) + inner, hornRadius(t) + outer]) { const a = k / n * Math.PI * 2, p = c.clone().addScaledVector(across, r * Math.cos(a)).add(V(0, 0, r * Math.sin(a))); pos.push(p.x, p.y, p.z) }
  for (let k = 0; k < n; k++) { const a = k * 2; facing > 0 ? idx.push(a, a + 1, a + 3, a, a + 3, a + 2) : idx.push(a, a + 3, a + 1, a, a + 2, a + 3) }
  return geometry(pos, null, null, idx)
}

export function ceremonialHorn(s, M, f) {
  const put = (m, ...g) => s.add(m, ...g.map(q => q.applyMatrix4(f)))
  put(M.ivory, hornSkin(0, 1, 0, 44))
  put(M.shadow, hornSkin(.62, 1, -.022, 12, 36, true))
  put(M.ivory, hornCollar(1, -.022, 0, 1))
  for (const [a, b, swell] of [[0, .035, .018], [.3, .34, .02], [.7, .735, .022], [.86, .985, .02]]) put(M.satin, hornSkin(a, b, swell, 4), hornCollar(b, 0, swell, 1), hornCollar(a, 0, swell, -1))
  for (const t of [.885, .96]) put(M.bright, hornSkin(t - .006, t + .006, .034, 1), hornCollar(t + .006, .02, .034, 1), hornCollar(t - .006, .02, .034, -1))
  for (const t of [.32, .8]) {
    const c = HORN_LINE.getPoint(t), top = c.clone().add(V(0, hornRadius(t) + .03, 0)).applyMatrix4(f), high = roofY(top.x, top.z) - 2.3
    s.tube(M.timber, top, top.clone().setY(high), .035)
    s.tube(M.bright, top, top.clone().add(V(0, .16, 0)), .06)
    const side = V(4.6, 0, .4)
    s.beam(M.steel, top.clone().setY(high).add(side), top.clone().setY(high).sub(side), .14, .2)
  }
}

const shellRadius = y => .93 + .12 * Math.cos((y - .25) * 1.45) - .1 * Math.max(0, -y)
function interlace(phase, y0, swing, turns) {
  const pts = Array.from({ length: 161 }, (_, i) => { const a = i / 160 * Math.PI * 2, y = y0 + swing * Math.sin(a * turns + phase), r = shellRadius(y) + .006 + .008 * Math.cos(a * turns * 2 + phase * 2); return V(r * Math.sin(a), y, r * Math.cos(a)) })
  return new T.TubeGeometry(new T.CatmullRomCurve3(pts.slice(0, -1), true), 200, .024, 6, true)
}
function coil(angle, y, size, hand) {
  const pts = Array.from({ length: 28 }, (_, i) => { const t = i / 27, r = size * (1 - .82 * t), q = t * Math.PI * 3.4 * hand, h = y + r * Math.sin(q), a = angle + r * Math.cos(q) / shellRadius(h); return V((shellRadius(h) + .008) * Math.sin(a), h, (shellRadius(h) + .008) * Math.cos(a)) })
  return new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, .018, 6, false)
}
const hoop = (y, r, h, swell) => new T.LatheGeometry([[r, y - h / 2], [r + swell, y - h / 2 + .006], [r + swell, y + h / 2 - .006], [r, y + h / 2]].map(([a, b]) => new T.Vector2(a, b)), 64)

const DRUM = (() => {
  const tilt = g => g.rotateX(.86).translate(0, 1.62, 0), top = .92, low = -.92
  const wedge = new T.Shape([[-.98, .46], [.98, .46], [.17, 1.66], [-.17, 1.66]].map(([a, b]) => new T.Vector2(a, b)))
  const side = k => new T.ExtrudeGeometry(wedge, { depth: .07, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(k * 1.2 + .035, 0, 0)
  const strut = (a, b, w, h) => { const l = a.distanceTo(b); return chamfer(w, h, l, .01).applyMatrix4(new T.Matrix4().lookAt(b, a, V(1, 0, 0))).translate(...mix(a, b, .5).toArray()) }
  const each = (list, make) => [-1, 1].flatMap(k => list.map(x => make(k, x)))
  return {
    carved: tilt(merge([new T.LatheGeometry(Array.from({ length: 21 }, (_, i) => { const y = low + (top - low) * i / 20; return new T.Vector2(shellRadius(y), y) }), 72), new T.CircleGeometry(shellRadius(low), 48).rotateX(Math.PI / 2).translate(0, low, 0)])),
    relief: tilt(merge([interlace(0, .5, .13, 9), interlace(Math.PI, .5, .13, 9), interlace(0, -.62, .1, 11), interlace(Math.PI, -.62, .1, 11), ...Array.from({ length: 12 }, (_, i) => coil(i * Math.PI / 6, -.06 + (i % 2 ? .06 : -.06), .23, i % 2 ? 1 : -1))])),
    iron: merge([tilt(merge([hoop(top - .07, shellRadius(top) - .004, .16, .035), hoop(low + .05, shellRadius(low) - .004, .1, .025), hoop(.24, shellRadius(.24) - .006, .05, .02), hoop(-.38, shellRadius(-.38) - .006, .05, .02), ...Array.from({ length: 12 }, (_, i) => chamfer(.09, .26, .05, .008, 0, 0, shellRadius(top) + .045).translate(0, top - .12, 0).rotateY(i * Math.PI / 6))])),
      ...[-1, 1].flatMap(k => [rodX(.3, .16, k * 1.17, 1.62, 0, 24), rodX(.13, .1, k * 1.27, 1.62, 0, 20)]),
      ...each([-1.02, 1.02], (k, z) => new T.TorusGeometry(.36, .045, 10, 40).rotateY(Math.PI / 2).translate(k * 1.3, .41, z)), ...each([-1.02, 1.02], (k, z) => rodX(.16, .16, k * 1.3, .41, z, 20)), ...each([-1.02, 1.02], (k, z) => chamfer(.3, .05, .5, .008, k * 1.3, .025, z)),
      ...[-1, 1].flatMap(k => [strut(V(k * 1.21, .46, -1), V(k * 1.21, 1.7, -.16), .1, .1), strut(V(k * 1.21, .46, 1), V(k * 1.21, 1.7, .16), .1, .1), chamfer(.13, .2, 2.3, .012, k * 1.21, .42, 0)]), ...[-.9, .9].map(z => chamfer(2.4, .16, .16, .012, 0, .42, z))]),
    pine: merge([...[-1, 1].map(side), ...each([-1.02, 1.02], (k, z) => rodX(.64, .06, k * 1.3, .41, z, 32))]),
    head: tilt(new T.CylinderGeometry(shellRadius(top) + .012, shellRadius(top) + .012, .03, 64).translate(0, top + .02, 0)),
  }
})()

export function skolDrum(s, M, frame) {
  const rise = .78, put = (m, ...g) => s.add(m, ...g.map(q => q.clone().applyMatrix4(frame)))
  put(M.pad, chamfer(4.2, rise - .03, 3.8, .02, 0, (rise - .03) / 2, 0))
  put(M.stage, chamfer(4.26, .03, 3.86, .008, 0, rise - .015, 0))
  put(M.black, ...[0, 1].map(i => chamfer(1.3, .2 + .26 * i, .32, .01, 1.2, (.2 + .26 * i) / 2, -2.4 + .32 * i)))
  put(M.stencil, ...[1, -1].map(k => mount(letters('SKOL', { size: .34, weight: .24, depth: .012, align: .5 }), V(0, .2, k * 1.9), V(k, 0, 0), UP)))
  const raise = g => g.clone().translate(0, rise, 0)
  for (const [key, m] of [['carved', M.carved], ['relief', M.relief], ['iron', M.satin], ['pine', M.pine], ['head', M.hide]]) put(m, raise(DRUM[key]))
  const posts = [[-2.7, 2.5], [0, 2.5], [2.7, 2.5], [2.7, 0], [2.7, -2.7], [-2.7, 0], [-2.7, -2.7]]
  put(M.black, ...posts.flatMap(([x, z]) => [rod(.06, 1, x, .5, z, 14), rod(.34, .03, x, .015, z, 28), rod(.075, .06, x, .98, z, 14)]))
  const at = ([x, z], y) => V(x, y, z).applyMatrix4(frame)
  for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6]]) s.beam(M.black, at(posts[i], .93), at(posts[j], .93), .008, .05)
}

const FLAG = merge([chamfer(.84, .84, .035, .006, .5, 2.72, 0)])
const FLAG_POLE = merge([rod(.1, 3.16, 0, 1.58, 0, 18), rod(.13, .03, 0, 3.17, 0, 18), chamfer(.26, .02, .26, .004, 0, .01, 0), ...[2.42, 3.02].map(y => chamfer(.16, .07, .07, .008, .06, y, 0))])
export function sectionFlag(s, M, frame, number) {
  s.place('section flag panel', FLAG, M.pad, frame.matrix)
  s.place('section flag pole', FLAG_POLE, M.leaf, frame.matrix)
  for (const k of [1, -1]) s.add(M.decal, mount(letters(String(number), { size: .33, weight: .24, depth: .004, align: .5 }), frame.at(.5, 2.52, k * .018), frame.right.clone().multiplyScalar(k), UP))
}
